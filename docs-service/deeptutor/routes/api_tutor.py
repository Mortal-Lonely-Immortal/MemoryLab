"""
AI导师API路由
=============
提供AI导师功能的REST API端点：

  GET  /api/tutor/config       - 获取当前LLM配置
  POST /api/tutor/config       - 更新LLM配置（API Key/Base URL/Model）
  POST /api/tutor/chat         - 发送问题给AI导师，返回回答
  GET  /api/tutor/history      - 获取对话历史
  POST /api/tutor/history/clear - 清空对话历史
"""
import json
import os
import re
import uuid

from flask import Blueprint, request, jsonify, session, current_app, Response
from deeptutor.services.llm_service import shared_llm as llm
from deeptutor.config import Config
from deeptutor.database import get_db, set_setting
from deeptutor.tutor_output_rules import INSPECT_OUTPUT_RULES, VIBE_DIAGRAM_RULES
from deeptutor.new_learning import record_event as record_new_learning_event, heatmap as new_learning_heatmap

# 创建蓝图，所有路由以 /api/tutor 为前缀
tutor_bp = Blueprint('tutor', __name__)


@tutor_bp.route('/new-learning/event', methods=['POST'])
def new_learning_event():
    """记录新学事件：文档阅读（doc_read）或 AI 出题（ai_quiz）。"""
    data = request.get_json(silent=True) or {}
    try:
        evt = record_new_learning_event(
            event_type=data.get('event_type'),
            seconds=data.get('seconds') or 0,
            questions=data.get('questions') or 0,
            source=data.get('source') or '',
            title=data.get('title') or '',
            user_id=data.get('user_id') or 1,
            event_date=data.get('date') or data.get('event_date'),
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": "记录新学数据失败：" + str(e)}), 500
    return jsonify({"status": "ok", "event": evt})


@tutor_bp.route('/new-learning/heatmap', methods=['GET'])
def new_learning_heatmap_route():
    """返回一年内新学热力图数据与摘要。"""
    try:
        days = int(request.args.get('days', 365))
    except Exception:
        days = 365
    try:
        user_id = int(request.args.get('user_id', 1))
    except Exception:
        user_id = 1
    try:
        data = new_learning_heatmap(days=days, user_id=user_id)
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": "读取新学热力数据失败：" + str(e)}), 500


@tutor_bp.route('/config', methods=['GET'])
def get_config():
    """
    获取当前LLM API配置（来自数据库持久化配置或Config默认值）。
    API Key只返回前8位+省略号，避免完整密钥泄露到前端。
    """
    return jsonify({
        "api_key": llm.api_key[:8] + "..." if llm.api_key else "",
        "api_base": llm.api_base,
        "model": llm.model
    })


@tutor_bp.route('/config', methods=['POST'])
def set_config():
    """
    更新LLM API配置。
    用户可在前端"设置"页面修改API Key、Base URL和Model名称。
    修改同时持久化到数据库，服务重启后自动恢复。
    """
    data = request.json
    if data.get('api_key'):
        llm.api_key = data['api_key']
        set_setting('llm_api_key', data['api_key'])
    if data.get('api_base'):
        base = data['api_base'].strip().rstrip('/')
        if base.endswith('/chat/completions'):
            base = base[:-len('/chat/completions')].rstrip('/')
        llm.api_base = base
        set_setting('llm_api_base', base)
    if data.get('model'):
        llm.model = data['model']
        set_setting('llm_model', data['model'])
    return jsonify({"status": "ok", "message": "API配置已保存"})


@tutor_bp.route('/chat', methods=['POST'])
def chat():
    """
    AI导师对话端点。

    处理流程：
      1. 验证问题不为空
      2. 从数据库获取最近20条对话历史作为上下文
      3. 调用LLM的ask_tutor方法（带教学System Prompt）
      4. 将用户问题和AI回答存入数据库
      5. 返回AI回答给前端

    请求格式：{"question": "...", "user_id": 1}
    响应格式：{"answer": "..."}
    """
    data = request.json
    question = data.get('question', '').strip()
    if not question:
        return jsonify({"error": "请输入问题"}), 400

    user_id = data.get('user_id', 1)

    # 获取最近20条历史对话作为上下文
    conn = get_db()
    history = conn.execute('''SELECT role, content FROM chat_history
        WHERE user_id = ? ORDER BY id DESC LIMIT 20''', (user_id,)).fetchall()
    conn.close()

    # 反转顺序：数据库是最新在前，LLM需要最早在前
    chat_history = [{"role": h['role'], "content": h['content']} for h in reversed(history)]

    # 调用LLM获取回答
    answer = llm.ask_tutor(question, chat_history)

    # 保存本轮对话到数据库
    conn = get_db()
    conn.execute('INSERT INTO chat_history (user_id, role, content) VALUES (?, ?, ?)',
                 (user_id, 'user', question))
    conn.execute('INSERT INTO chat_history (user_id, role, content) VALUES (?, ?, ?)',
                 (user_id, 'assistant', answer))
    conn.commit()
    conn.close()

    return jsonify({"answer": answer})


@tutor_bp.route('/inspect', methods=['POST'])
def inspect_selection():
    """划线提问：解释选中的词/句，或检索教材知识点。

    请求：{"text": "...", "context": "...", "action": "explain" | "search"}
    - explain：调用 LLM 做短解释，不写入 chat_history
    - search：只用本地 SQLite 的 document_blocks 检索，不依赖 API Key
    """
    data = request.get_json(silent=True) or {}
    text = str(data.get('text') or '').strip()
    context = str(data.get('context') or '').strip()
    action = data.get('action') or 'explain'
    if not text:
        return jsonify({"error": "请先选中一段文字"}), 400
    if len(text) > 300:
        text = text[:300]

    if action == 'search':
        return jsonify({"text": text, "results": _search_knowledge(text)})

    if not llm.api_key:
        return jsonify({"error": "未配置模型，暂时不能解释；可以先检索知识库。"}), 503

    prompt = (
        "你是 Memory Lab 的学习导师。用户在导师回答中选中了下面这段文字：\n"
        f"【选中内容】{text}\n"
        f"【原句上下文】{context[:500] or '（无）'}\n\n"
        "请只做两件事：1）用不超过 120 个中文字解释它的含义；"
        "2）如果它是术语，补一句它在本课程/本系统中的用途。"
        "不要寒暄，不要展开成长篇。"
    )
    try:
        answer = llm.format_answer(llm.chat([
            {"role": "system", "content": "你是中文学习导师。" + INSPECT_OUTPUT_RULES},
            {"role": "user", "content": prompt},
        ], temperature=0.2, max_tokens=420))
    except Exception as e:
        return jsonify({"error": f"解释失败：{str(e)}"}), 500
    return jsonify({"text": text, "answer": answer})


def _search_terms(text):
    """从选中的句子中抽出 2~5 个可用于 LIKE 检索的词。

    没有引入分词器：按常见疑问词/动词/助词切开，保留实词片段。
    例：FSRS 的稳定度是什么意思 → ["FSRS", "稳定度"]
    """
    parts = re.split(
        r'(?:是什么|什么意思|怎么|为什么|如何|决定|影响|包括|属于|表示|用于|可以|请|一下|这个|那个|的|是|了|吗|呢)',
        text
    )
    terms = []
    for part in parts:
        part = re.sub(r'[^\u4e00-\u9fffA-Za-z0-9_]+', ' ', part).strip()
        for token in part.split():
            if len(token) < 2:
                continue
            candidates = [token] if len(token) <= 12 else [token[:8], token[-8:]]
            for c in candidates:
                if c and c not in terms:
                    terms.append(c)
    if not terms:
        cleaned = re.sub(r'[^\u4e00-\u9fffA-Za-z0-9_]+', ' ', text).strip()
        terms = [cleaned[:30] or text[:30]]
    return terms[:5]


def _search_knowledge(text):
    """在文档服务的 document_blocks 中检索原文/简化文，返回知识点片段。"""
    from deeptutor.database import get_db
    results, seen = [], set()
    try:
        conn = get_db()
        for term in _search_terms(text):
            rows = conn.execute(
                """SELECT db.id, db.document_id, db.chapter_title,
                          db.original_text, db.simplified_text, d.original_name
                   FROM document_blocks db
                   JOIN documents d ON db.document_id = d.id
                   WHERE db.original_text LIKE ? OR db.simplified_text LIKE ?
                   ORDER BY db.block_order
                   LIMIT 6""",
                (f"%{term}%", f"%{term}%")
            ).fetchall()
            for r in rows:
                key = (r["document_id"], r["id"])
                if key in seen:
                    continue
                seen.add(key)
                body = r["simplified_text"] or r["original_text"] or ""
                pos = body.find(term)
                start = max(0, pos - 60) if pos >= 0 else 0
                snippet = body[start:start + 220]
                if len(body) > start + 220:
                    snippet += "..."
                results.append({
                    "block_id": r["id"],
                    "document_id": r["document_id"],
                    "document": r["original_name"],
                    "chapter": r["chapter_title"] or "未分章",
                    "term": term,
                    "snippet": snippet,
                })
                if len(results) >= 8:
                    conn.close()
                    return results
        conn.close()
    except Exception as e:
        return [{"error": f"检索知识库失败：{str(e)}"}]
    return results


def _json_payload_candidates(raw):
    """Yield JSON-looking substrings from a model reply, including fenced JSON."""
    text = str(raw or '').strip()
    text = re.sub(r'^```(?:json)?\s*', '', text, flags=re.I)
    text = re.sub(r'\s*```$', '', text)
    yield text
    for start, ch in enumerate(text):
        if ch not in '[{':
            continue
        stack = []
        in_str = False
        escaped = False
        for end in range(start, len(text)):
            c = text[end]
            if in_str:
                if escaped:
                    escaped = False
                elif c == '\\':
                    escaped = True
                elif c == '"':
                    in_str = False
                continue
            if c == '"':
                in_str = True
            elif c in '[{':
                stack.append(c)
            elif c in ']}':
                if not stack:
                    break
                expect = '[' if c == ']' else '{'
                if stack[-1] != expect:
                    break
                stack.pop()
                if not stack:
                    yield text[start:end + 1]
                    break


def _cards_from_payload(payload):
    if isinstance(payload, list):
        return payload
    if isinstance(payload, dict):
        for key in ('cards', 'items', 'data', 'result'):
            value = payload.get(key)
            if isinstance(value, list):
                return value
        if payload.get('front') and payload.get('back'):
            return [payload]
    return []


def _parse_card_payload(raw):
    for candidate in _json_payload_candidates(raw):
        try:
            payload = json.loads(candidate)
        except Exception:
            continue
        cards = _cards_from_payload(payload)
        if cards:
            return cards
    return []


@tutor_bp.route('/cards', methods=['POST'])
def cards_from_tutor():
    """把导师回答保存后的内容转成卡片候选。

    请求：{"text": "...", "title": "..."}
    响应：{"cards": [{"front": "...", "back": "..."}]}
    只生成候选，不直接写业务库；前端确认后再 POST /api/v1/cards。
    """
    data = request.get_json(silent=True) or {}
    text = str(data.get('text') or '').strip()
    title = str(data.get('title') or '').strip()
    if not text:
        return jsonify({"error": "保存内容为空"}), 400
    if len(text) > 12000:
        text = text[:12000]
    if not llm.api_key:
        return jsonify({"error": "未配置模型，不能自动生成卡片；可以先保存到笔记。"}), 503

    prompt = (
        "你是 Memory Lab 的卡片制作助手。把下面导师回答拆成 3～5 张可独立复习的问答卡。\n"
        "要求：\n"
        "1. front 是一个具体问题，back 是简洁答案；\n"
        "2. 每张卡只考一个点，不要照抄整段；\n"
        "3. 保留关键术语、公式或步骤；\n"
        "4. 只输出 JSON 数组，不要 Markdown 代码块，不要解释。\n"
        "格式：[{\"front\":\"问题\",\"back\":\"答案\"}]\n\n"
        f"标题：{title or '导师回答'}\n"
        f"内容：\n{text}"
    )
    items = []
    raw = ''
    for attempt in range(2):
        current_prompt = prompt
        if attempt:
            current_prompt = (
                "上一次输出不符合要求。只输出 JSON，不要 Markdown 代码块，不要解释。\n"
                "必须是数组：格式为 [{\"front\":\"问题\",\"back\":\"答案\"}]。\n"
                "如果内容很多，只给 3 张最关键的卡。\n\n" + prompt
            )
        try:
            raw = llm.chat([
                {"role": "system", "content": "你只输出严格 JSON，不要输出其他文字。"},
                {"role": "user", "content": current_prompt},
            ], temperature=0.1 if attempt else 0.2, max_tokens=1800,
               reasoning_effort='none' if attempt == 0 else None)
        except Exception as e:
            return jsonify({"error": f"生成卡片失败：{str(e)}"}), 500
        if not isinstance(raw, str) or raw.strip().startswith(('API错误:', '请求失败:', '请求超时')):
            if attempt == 0:
                continue
            return jsonify({"error": raw if isinstance(raw, str) else "模型没有返回内容"}), 502
        items = _parse_card_payload(raw)
        if items:
            break
        current_app.logger.warning("cards parse attempt %s failed: %s", attempt + 1, raw[:500])
    if not items:
        return jsonify({"error": "模型没有返回卡片格式，请重试一次或换一段内容"}), 422

    cards, seen = [], set()
    for item in items:
        if not isinstance(item, dict):
            continue
        front = str(item.get('front') or '').strip()
        back = str(item.get('back') or '').strip()
        if not front or not back:
            continue
        key = (front, back)
        if key in seen:
            continue
        seen.add(key)
        cards.append({"front": front[:300], "back": back[:1200]})
        if len(cards) >= 5:
            break
    if not cards:
        return jsonify({"error": "没有生成有效卡片，请换一段内容或手动建卡"}), 422
    return jsonify({"cards": cards})


@tutor_bp.route('/rewrite', methods=['POST'])
def rewrite_tutor_answer():
    """Two-stage rewrite: draft -> Classical Chinese -> modern Chinese.

    Only the final modern Chinese is returned. Markdown tables are removed.
    """
    data = request.get_json(silent=True) or {}
    text = str(data.get('text') or '').strip()
    if not text:
        return jsonify({"error": "导师回答为空"}), 400
    if len(text) > 8000:
        text = text[:8000]
    if not llm.api_key:
        return jsonify({"error": "未配置模型，不能改写。"}), 503

    modern = ''
    last = ''
    for attempt in range(2):
        kwargs = {"temperature": 0.2, "max_tokens": 4096}
        if attempt == 0:
            kwargs["reasoning_effort"] = "none"
        try:
            classical_raw = llm.chat([
                {"role": "system", "content": "你是古文改写器。把导师回答改写成简洁文言文，保留公式、数字、英文术语、代码和专有名词；禁止表格；只输出文言文，不要解释。"},
                {"role": "user", "content": "把下面内容改写成文言文：\n\n" + text},
            ], **kwargs)
            classical = _clean_rewrite_text(classical_raw)
            if not classical or _is_llm_error(classical):
                last = classical or '<empty classical>'
                continue
            modern_raw = llm.chat([
                {"role": "system", "content": "你是白话文译者。把文言文译成自然、准确的现代白话文；保留公式、数字、英文术语、代码和专有名词；禁止表格；只输出白话正文，不要解释翻译过程。"},
                {"role": "user", "content": "把下面文言文译成白话文：\n\n" + classical},
            ], **kwargs)
            candidate = _clean_rewrite_text(modern_raw)
            if candidate and not _is_llm_error(candidate):
                modern = llm.format_answer(candidate)
                break
            last = candidate or '<empty modern>'
        except Exception as e:
            last = f"{type(e).__name__}: {e}"
            current_app.logger.warning("rewrite attempt %s exception: %s", attempt + 1, last[:400])

    if not modern:
        current_app.logger.warning("rewrite failed after retries: %s", str(last)[:400])
        return jsonify({"error": "白话改写暂时不可用，请稍后重试"}), 502
    modern = llm.preserve_visuals(text, modern)
    return jsonify({"modern": modern})

def _clean_rewrite_text(raw):
    if not isinstance(raw, str):
        return ''
    text = raw.strip()
    text = re.sub(r'^```(?:text|markdown)?\s*', '', text, flags=re.I)
    text = re.sub(r'\s*```$', '', text)
    return text.strip()


def _is_llm_error(text):
    return str(text).strip().startswith(('API错误:', '请求失败:', '请求超时', '请先在设置中配置API密钥'))


def _figures_dir():
    path = os.path.join(Config.DATA_DIR, 'figures')
    os.makedirs(path, exist_ok=True)
    return path


def _figure_row(row, include_html=False):
    item = {
        "id": row["id"], "note_id": row["note_id"], "title": row["title"],
        "caption": row["caption"], "figure_type": row["figure_type"],
        "created_at": row["created_at"],
        "url": "/api/tutor/figures/%s/file" % row["id"],
    }
    if include_html:
        item["html"] = row["html_content"]
        item["source_text"] = row["source_text"]
    return item


@tutor_bp.route('/figures', methods=['POST'])
def save_tutor_figure():
    """把导师生成的 HTML/SVG 图解保存成笔记文件。"""
    data = request.get_json(silent=True) or {}
    html = str(data.get('html') or '').strip()
    if not html:
        return jsonify({"error": "图解内容为空"}), 400
    if len(html) > 1500000:
        return jsonify({"error": "图解过大"}), 413
    if re.search(r'<script\b', html, re.I):
        return jsonify({"error": "图解包含脚本，已拒绝保存"}), 400
    title = str(data.get('title') or data.get('caption') or '导师图解').strip()[:200]
    caption = str(data.get('caption') or title)[:500]
    source = str(data.get('source_text') or '')[:8000]
    figure_type = str(data.get('figure_type') or 'html').lower()
    if figure_type not in ('html', 'svg', 'mermaid'):
        figure_type = 'html'
    note_id = data.get('note_id')
    try:
        note_id = int(note_id) if note_id not in (None, '', 0, '0') else None
    except (TypeError, ValueError):
        note_id = None
    conn = get_db()
    try:
        cur = conn.execute(
            "INSERT INTO tutor_figures (user_id, note_id, title, caption, figure_type, html_content, file_name, source_text) VALUES (1, ?, ?, ?, ?, ?, '', ?)",
            (note_id, title, caption, figure_type, html, source))
        fig_id = cur.lastrowid
        file_name = 'fig_%s.html' % fig_id
        with open(os.path.join(_figures_dir(), file_name), 'w', encoding='utf-8') as f:
            f.write(html)
        conn.execute("UPDATE tutor_figures SET file_name=? WHERE id=?", (file_name, fig_id))
        conn.commit()
        row = conn.execute("SELECT * FROM tutor_figures WHERE id=?", (fig_id,)).fetchone()
        return jsonify({"figure": _figure_row(row)}), 201
    except Exception as e:
        conn.rollback()
        current_app.logger.warning("save figure failed: %s", str(e)[:300])
        return jsonify({"error": "保存图解失败，请重试"}), 500
    finally:
        conn.close()


@tutor_bp.route('/figures', methods=['GET'])
def list_tutor_figures():
    note_id = request.args.get('note_id')
    conn = get_db()
    try:
        if note_id:
            rows = conn.execute("SELECT * FROM tutor_figures WHERE user_id=1 AND note_id=? ORDER BY id DESC LIMIT 200", (note_id,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM tutor_figures WHERE user_id=1 ORDER BY id DESC LIMIT 200").fetchall()
        return jsonify({"figures": [_figure_row(r) for r in rows]})
    finally:
        conn.close()


@tutor_bp.route('/figures/<int:fig_id>', methods=['GET'])
def get_tutor_figure(fig_id):
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM tutor_figures WHERE id=? AND user_id=1", (fig_id,)).fetchone()
        if not row:
            return jsonify({"error": "图解不存在"}), 404
        return jsonify({"figure": _figure_row(row, include_html=True)})
    finally:
        conn.close()


@tutor_bp.route('/figures/<int:fig_id>/file', methods=['GET'])
def get_tutor_figure_file(fig_id):
    conn = get_db()
    try:
        row = conn.execute("SELECT html_content FROM tutor_figures WHERE id=? AND user_id=1", (fig_id,)).fetchone()
        if not row:
            return jsonify({"error": "图解不存在"}), 404
        resp = Response(row["html_content"], mimetype='text/html')
        resp.headers['Content-Security-Policy'] = "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:"
        resp.headers['X-Content-Type-Options'] = 'nosniff'
        return resp
    finally:
        conn.close()


@tutor_bp.route('/figures/<int:fig_id>', methods=['DELETE'])
def delete_tutor_figure(fig_id):
    conn = get_db()
    try:
        row = conn.execute("SELECT file_name FROM tutor_figures WHERE id=? AND user_id=1", (fig_id,)).fetchone()
        if not row:
            return jsonify({"error": "图解不存在"}), 404
        conn.execute("DELETE FROM tutor_figures WHERE id=? AND user_id=1", (fig_id,))
        conn.commit()
        if row["file_name"]:
            try:
                os.remove(os.path.join(_figures_dir(), row["file_name"]))
            except OSError:
                pass
        return jsonify({"ok": True})
    finally:
        conn.close()


@tutor_bp.route('/history', methods=['GET'])
def get_history():
    """
    获取对话历史。
    按时间正序返回，前端直接渲染为聊天记录。
    """
    user_id = request.args.get('user_id', 1)
    conn = get_db()
    rows = conn.execute('''SELECT role, content, created_at FROM chat_history
        WHERE user_id = ? ORDER BY id ASC''', (user_id,)).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@tutor_bp.route('/history/clear', methods=['POST'])
def clear_history():
    """清空指定用户的全部对话历史"""
    user_id = request.json.get('user_id', 1)
    conn = get_db()
    conn.execute('DELETE FROM chat_history WHERE user_id = ?', (user_id,))
    conn.commit()
    conn.close()
    return jsonify({"status": "ok"})

@tutor_bp.route('/visualize', methods=['POST'])
def visualize_answer():
    """Plan teaching diagrams from a finished tutor answer.

    Default renderer: the bundled diagram-design skill (editorial HTML/SVG,
    paper/ink/accent tokens). If the learner explicitly asks for Mermaid, the
    planner returns Mermaid instead. The frontend inserts the result at
    [[FIGURE:n]] markers or appends it at the end.
    """
    data = request.get_json(silent=True) or {}
    text = str(data.get('text') or '').strip()
    title = str(data.get('title') or '').strip()
    question = str(data.get('question') or '').strip()
    if len(text) < 40:
        return jsonify({"figures": []})
    if not llm.api_key:
        return jsonify({"error": "LLM is not configured"}), 503

    wants_mermaid = bool(re.search(r'(?i)mermaid|美人鱼|流程图代码', question))
    style = (
        "DEFAULT VISUAL LANGUAGE: diagram-design (editorial, no Mermaid layout). "
        "Paper #f5f5f5; ink #2d3142; muted #4f5d75; accent #bf4520 used on 1-2 focal nodes only; "
        "link #2e5aa8; hairline rgba(45,49,66,.12). No shadows. Radius 0-8px. "
        "Fonts: 'Instrument Serif', 'Noto Serif SC', Georgia for titles; "
        "'Geist','Noto Sans SC','Microsoft YaHei',sans-serif for labels; "
        "'Geist Mono','Consolas',monospace for ports/URLs/field types. "
        "Density 4/10; if more than 9 nodes, split or simplify. Every node is a distinct idea; "
        "remove lines that layout already implies. No cyan/purple glow, no identical cards for everything. "
        "Pick the nearest diagram type: architecture, flowchart, sequence, state, ER, steps, timeline, "
        "swimlane, quadrant, layers, tree, nested, data-flow, deployment, dependency, UML class, process, "
        "sankey, fishbone, heatmap, bar/line/scatter, Gantt, Venn, pyramid, treemap, kanban, journey. "
        "Use semantic Chinese labels and keep the whole diagram inside one 1200x800 canvas."
    )
    if wants_mermaid:
        system = (
            "You are a teaching diagram planner. The learner explicitly asked for Mermaid, "
            "so use Mermaid only. Read the answer and design at most 1 diagram. "
            "Return JSON only, no markdown fences: "
            '{"figures":[{"id":1,"type":"mermaid","caption":"short Chinese caption",'
            '"code":"flowchart TD\\n A-->B"}]}. '
            "Mermaid code must be valid Mermaid 10 syntax. Do not invent facts. "
            + VIBE_DIAGRAM_RULES +
            'If no structural content, return {"figures":[]}.'
        )
    else:
        system = (
            "You are diagram-design, an editorial information designer. Read a Chinese tutor answer "
            "and design at most 1 teaching diagram that makes its structure easier to understand. "
            + style + " " + VIBE_DIAGRAM_RULES +
            " Return JSON only, no markdown fences: "
            '{"figures":[{"id":1,"type":"html","caption":"short Chinese caption",'
            '"html":"<!doctype html><html><body>...inline SVG...</body></html>"}]}. '
            "The html must be self-contained: inline CSS and inline SVG, no <script>, no external links, "
            "no remote fonts or images. Use a viewBox and preserveAspectRatio so it fits 1200x800. "
            "Do not reproduce Mermaid's automatic layout. Do not invent facts not in the answer. "
            'If the answer has no structural content, return {"figures":[]}.'
        )
    user = ("Learner question: " + (question or "(not provided)") +
            "\nTitle: " + (title or "Tutor answer") +
            "\n\nAnswer:\n" + text[:6000])
    try:
        raw = llm.chat([
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ], temperature=0.1, max_tokens=3200, reasoning_effort="none")
    except Exception as e:
        return jsonify({"error": "visual planning failed: " + str(e)}), 500

    figures = _parse_figures(raw, allow_mermaid=wants_mermaid)
    return jsonify({"figures": figures})


def _parse_figures(raw, allow_mermaid=False):
    text = str(raw or "").strip()
    if not text:
        return []
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.I)
    text = re.sub(r"\s*```$", "", text)
    start = text.find("{")
    end = text.rfind("}")
    if start < 0 or end <= start:
        return []
    try:
        data = json.loads(text[start:end + 1])
    except Exception:
        return []
    items = data.get("figures") if isinstance(data, dict) else None
    if not isinstance(items, list):
        return []
    out = []
    for i, item in enumerate(items[:2]):
        if not isinstance(item, dict):
            continue
        kind = str(item.get("type") or ("mermaid" if allow_mermaid else "html")).lower()
        try:
            fid = int(item.get("id") or (i + 1))
        except Exception:
            fid = i + 1
        caption = str(item.get("caption") or ("Figure " + str(fid)))[:80]
        if kind == "mermaid" and allow_mermaid:
            code = str(item.get("code") or "").strip()
            code = re.sub(r"^```(?:mermaid)?\s*", "", code, flags=re.I)
            code = re.sub(r"\s*```$", "", code)
            if code and len(code) <= 4000:
                out.append({"id": fid, "type": "mermaid", "caption": caption, "code": code})
            continue
        if kind in ("html", "svg") or item.get("html") or item.get("svg"):
            html = str(item.get("html") or item.get("svg") or item.get("code") or "").strip()
            html = re.sub(r"^```(?:html|svg)?\s*", "", html, flags=re.I)
            html = re.sub(r"\s*```$", "", html)
            if html and len(html) <= 50000:
                out.append({"id": fid, "type": "html", "caption": caption, "html": html})
    return out
