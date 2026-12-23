# -*- coding: utf-8 -*-
"""MemoryLab · AI 出题服务（exam-ai）。

做什么：从「资料」（文档解析库）或「知识库」里取原文 → 让模型先提炼考点，
再按考试卷的选择题形式出题（题干（ ）+ A/B/C/D + 答案 + 解析）→
直接写入记忆实验室的复习卡（卡型 MCQ，front 带选项，选择题模式可直接点选）。

HTTP API（默认 127.0.0.1:18083，只依赖 Python 标准库）：
  GET  /api/health
  GET  /api/sources                      资料 & 知识库列表
  GET  /api/kb-files?kb=操作系统          某个知识库的文件列表
  POST /api/generate                     {source_type, doc_id|kb+file, topic, count, save}
"""
import json
import os
import re
import sqlite3
import sys
import threading
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

def _resolve_app_dir():
    """Directory of the executable (installed / PyInstaller) or source folder."""
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent


def _resolve_data_root():
    """Find the Memory Lab data directory.

    Installed layout: <install>/exam-ai/ExamAI.exe + <install>/data/
    Launcher always passes MEMORYLAB_DATA_DIR explicitly; the discovery below
    also makes the dev source and the PyInstaller dist folder work standalone.
    """
    env = (os.environ.get("MEMORYLAB_DATA_DIR") or os.environ.get("EXAM_AI_DATA_ROOT") or "").strip()
    if env:
        return Path(env)
    bases = []
    for base in (APP_DIR, APP_DIR.parent, APP_DIR.parent.parent):
        if base not in bases:
            bases.append(base)
    for base in bases:
        candidates = [base / "data"]
        dist = base / "desktop" / "dist"
        try:
            if dist.exists():
                candidates = sorted(dist.glob("MemoryLab-*/data"), reverse=True) + candidates
        except Exception:
            pass
        di = base / "data"
        if (di / "docs" / "tutor.db").exists() or (di / "docs").exists():
            return di
        for c in candidates:
            try:
                if (c / "docs" / "tutor.db").exists() or (c / "docs").exists():
                    return c
            except Exception:
                pass
    return APP_DIR.parent / "data"


APP_DIR = _resolve_app_dir()
DATA_ROOT = _resolve_data_root()
DATA_DIR = DATA_ROOT / "exam-ai"
GEN_DIR = DATA_DIR / "generations"
LOG_FILE = DATA_DIR / "exam-ai.log"
GEN_DIR.mkdir(parents=True, exist_ok=True)

# ---- 本机服务地址（便携版/安装版 Memory Lab 的实际端口）----
DOCS_DB = Path(os.environ.get("MEMORYLAB_DOCS_DB") or (DATA_ROOT / "docs" / "tutor.db"))
MEMORY_API = (os.environ.get("EXAM_AI_MEMORY_API") or "http://127.0.0.1:18082/api/v1").rstrip("/")
KB_API = (os.environ.get("EXAM_AI_KB_API") or "http://127.0.0.1:8001/api").rstrip("/")
HOST = os.environ.get("EXAM_AI_HOST", "127.0.0.1")
try:
    PORT = int(os.environ.get("EXAM_AI_PORT", "18083"))
except Exception:
    PORT = 18083

LEGACY_AI_ROOT_NAME = "AI 出题（卷式选择题）"
SUBJECT_ROOT_DESC = ("AI 出题按课程自动归档的书籍：按来源资料/知识库识别课程（如 操作系统、计算机网络、深度学习）；"
                     "可按本书筛选复习，或在 REVIEW 的“不复习的书籍”里跳过本课程。")
SUBJECT_FALLBACK = "综合"
# 课程名 -> 可识别关键词（按优先级；先匹配更具体的课程）。
COURSE_ALIASES = [
    ("操作系统", ["操作系统"]),
    ("计算机网络", ["计算机网络", "计网"]),
    ("计算机组成原理", ["计算机组成原理", "计算机组成", "计组"]),
    ("数据结构", ["数据结构"]),
    ("数据库", ["数据库"]),
    ("软件工程", ["软件工程"]),
    ("编译原理", ["编译原理"]),
    ("离散数学", ["离散数学"]),
    ("高等数学", ["高等数学", "高数"]),
    ("线性代数", ["线性代数"]),
    ("概率论与数理统计", ["概率论与数理统计", "概率论", "概率统计"]),
    ("机器学习", ["机器学习"]),
    ("深度学习", ["深度学习"]),
    ("人工智能", ["人工智能"]),
    ("数据分析与可视化", ["数据分析与可视化", "数据分析"]),
    ("计算机图形学", ["计算机图形学"]),
    ("网络安全", ["网络安全"]),
    ("计算机系统结构", ["计算机系统结构", "计算机体系结构"]),
    ("数字逻辑", ["数字逻辑", "数字电路"]),
    ("微机原理", ["微机原理"]),
    ("算法设计与分析", ["算法设计与分析", "算法设计"]),
]
GENERIC_SUBJECTS = {"资料", "文档", "知识库", "文件", "讲义", "精讲", "教材", "课件", "试卷", "题目", "综合", "AI 出题"}
BUDGET = 11000          # 送入模型的资料字数上限
MAX_TOPIC_CHARS = 40
GEN_LOCK = threading.Lock()
LLM_SESSION = "ses_" + uuid.uuid4().hex


def log(msg):
    line = time.strftime("%Y-%m-%d %H:%M:%S ") + str(msg)
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass
    print(line, flush=True)


# ---------------------------------------------------------------- HTTP 小工具
def http_raw(method, url, data=None, timeout=120, headers=None, raw_body=None):
    h = dict(headers or {})
    body = None
    if raw_body is not None:
        body = raw_body
    elif data is not None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        h.setdefault("Content-Type", "application/json")
    req = urllib.request.Request(url, data=body, method=method, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def http_json(method, url, data=None, timeout=120, headers=None):
    txt = http_raw(method, url, data, timeout, headers)
    return json.loads(txt) if txt.strip() else None


def mem(method, path, data=None, timeout=60):
    r = http_json(method, MEMORY_API + path, data, timeout)
    if isinstance(r, dict) and "code" in r:
        if r.get("code") != 0:
            raise RuntimeError(f"memory api {path}: {r.get('message')}")
        return r.get("data")
    return r


def kb_get(path, timeout=120):
    return http_json("GET", KB_API + path, timeout=timeout)


def kb_text(kb, filename, timeout=180):
    url = (KB_API + "/knowledge-bases/" + urllib.parse.quote(kb) +
           "/file-preview-text/" + urllib.parse.quote(filename))
    return http_raw("GET", url, timeout=timeout, headers={"Accept": "text/plain,*/*"})


# ---------------------------------------------------------------- 模型配置
def llm_config():
    key = base = model = ""
    try:
        con = sqlite3.connect("file:" + str(DOCS_DB) + "?mode=ro", uri=True)
        d = dict(con.execute("SELECT key, value FROM app_settings").fetchall())
        con.close()
        key = (d.get("llm_api_key") or "").strip()
        base = (d.get("llm_api_base") or "").strip()
        model = (d.get("llm_model") or "").strip()
    except Exception as e:
        log("read llm config failed: %r" % (e,))
    if not key:
        key = os.environ.get("LLM_API_KEY", "")
        base = base or os.environ.get("LLM_API_BASE", "")
        model = model or os.environ.get("LLM_MODEL", "")
    return key, base.rstrip("/"), model


def call_llm(prompt, max_tokens=16000, temperature=0.55):
    key, base, model = llm_config()
    if not key or not base:
        raise RuntimeError("未配置模型（docs 的 tutor.db 中没有 llm_api_key）")
    h = {"Authorization": "Bearer " + key, "Content-Type": "application/json",
         "x-opencode-session": LLM_SESSION, "User-Agent": "python-requests/2.32.3"}
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "你只输出严格 JSON，不要代码块，不要解释。"},
            {"role": "user", "content": prompt},
        ],
        "temperature": temperature,
        "max_tokens": max_tokens,
    }
    t = time.time()
    r = http_json("POST", base + "/chat/completions", payload, timeout=360, headers=h)
    dt = time.time() - t
    if not isinstance(r, dict):
        raise RuntimeError("模型返回空")
    first = (r.get("choices") or [{}])[0]
    msg = first.get("message") or {}
    content = msg.get("content") or ""
    reasoning = msg.get("reasoning_content") or ""
    finish = first.get("finish_reason") or ""
    usage = r.get("usage") or {}
    log("llm %.1fs model=%s finish=%s usage=%s content=%d reasoning=%d" % (
        dt, model, finish, {k: usage.get(k) for k in ("prompt_tokens", "completion_tokens", "total_tokens")},
        len(content), len(reasoning)))
    return content, reasoning, dt, usage, finish


# ---------------------------------------------------------------- 资料 / 知识库
def list_docs():
    """资料库（便携版 docs 数据库）：按文件名去重保留最新一份。"""
    out, seen = [], set()
    try:
        con = sqlite3.connect("file:" + str(DOCS_DB) + "?mode=ro", uri=True)
        con.row_factory = sqlite3.Row
        rows = con.execute(
            """SELECT d.id, d.original_name, d.created_at,
                      (SELECT COUNT(*) FROM document_blocks b WHERE b.document_id=d.id) AS blocks,
                      (SELECT COALESCE(SUM(LENGTH(COALESCE(b.simplified_text, b.original_text, ''))), 0)
                         FROM document_blocks b WHERE b.document_id=d.id) AS chars
               FROM documents d ORDER BY d.id DESC""").fetchall()
        con.close()
        for r in rows:
            name = (r["original_name"] or "").strip()
            if not name or name in seen or not r["blocks"]:
                continue
            seen.add(name)
            out.append({"type": "doc", "id": r["id"], "name": name, "blocks": r["blocks"],
                        "chars": r["chars"], "created_at": r["created_at"]})
    except Exception as e:
        log("list_docs failed: %r" % (e,))
    return out


def list_kbs():
    out = []
    try:
        kbs = kb_get("/knowledge-bases", timeout=60) or []
        for k in kbs:
            st = k.get("statistics") or {}
            n = st.get("raw_documents") or 0
            if not n:
                continue
            out.append({"type": "kb", "name": k.get("name"), "files": n})
    except Exception as e:
        log("list_kbs failed: %r" % (e,))
    return out


def kb_files(kb):
    fl = kb_get("/knowledge-bases/" + urllib.parse.quote(kb) + "/files", timeout=60) or {}
    files = []
    for f in fl.get("files") or []:
        name = f.get("name") or ""
        if not name or name.startswith("~$") or name.startswith("."):
            continue
        if not re.search(r"\.(docx|txt|md|pdf)$", name, re.I):
            continue
        files.append({"name": name, "size": f.get("size") or 0})
    return files


def default_kb_file(files):
    """默认挑最像「课本/讲义」的那份。"""
    pref = ["精讲", "讲义", "记忆手册", "速记", "一页纸", "完整版"]
    for key in pref:
        for f in files:
            if key in f["name"]:
                return f["name"]
    return files[0]["name"] if files else ""


# ---------------------------------------------------------------- 结构：章节 / 页码 / 选段
CH_PREFIX_RE = re.compile(r"^\s*(第\s*\d+\s*章|附录\s*[A-Z])")
SEC_NUM_RE = re.compile(r"^\s*(\d+\.\d+)")
PAGE_MARK_RE = re.compile(r"--- Page (\d+) ---")


def norm_chapter(text):
    """把「第 6 章　虚拟存储器」归一成章节键「第6章」；附录 A → 附录A。"""
    t = str(text or "").replace("\u3000", " ")
    m = CH_PREFIX_RE.match(t)
    if not m:
        return ""
    return re.sub(r"\s+", "", m.group(1))


def parse_toc(lines):
    """从目录行解析 章节→起始页、小节→起始页。目录行形如「第 6 章　虚拟存储器 64」「6.1　… 64」。"""
    chap, titles, sec, mx = {}, {}, {}, 0
    for raw in lines:
        l = str(raw or "").replace("\t", " ").strip()
        m = re.match(r"^(第\s*\d+\s*章|附录\s*[A-Z])\s*[　 ]*(.*?)\s+(\d+)\s*$", l)
        if m:
            k = norm_chapter(m.group(1))
            p = int(m.group(3))
            if k and k not in chap:
                chap[k] = p
                titles[k] = (m.group(1).strip() + "　" + m.group(2).strip()) if m.group(2).strip() else m.group(1).strip()
            mx = max(mx, p)
            continue
        m = re.match(r"^(\d+\.\d+)\s*[　 ]*(.*?)\s+(\d+)\s*$", l)
        if m:
            sec.setdefault(m.group(1), int(m.group(3)))
            mx = max(mx, int(m.group(3)))
    return chap, titles, sec, mx


def parse_text_sections(text):
    """把知识库预览文本按「第X章 / x.y」切成节；跳过目录行。"""
    lines = [l.replace("\t", " ").strip() for l in text.split("\n")]
    lines = [l for l in lines if l]
    secs, cur, ch_key, ch_title = [], None, "", ""
    for l in lines:
        is_ch = CH_PREFIX_RE.match(l)
        is_sec = re.match(r"^(\d+\.\d+)[\s　]+(.+)$", l)
        if bool(re.search(r"\s\d+$", l)) and (is_ch or is_sec):
            continue  # 目录行
        if is_ch and len(l) < 60:
            ch_key, ch_title = norm_chapter(l), l
            cur = {"title": l, "chapter": ch_key, "chapter_title": ch_title, "lines": [], "kind": "chapter"}
            secs.append(cur)
        elif is_sec and len(l) < 80:
            cur = {"title": l, "chapter": ch_key, "chapter_title": ch_title, "lines": [], "kind": "section"}
            secs.append(cur)
        elif cur is not None:
            cur["lines"].append(l)
    return [s for s in secs if s["lines"]]


def doc_sections(doc_id):
    """资料库 docx：heading 块开新节，text 块并入；跳过目录/封面。"""
    con = sqlite3.connect("file:" + str(DOCS_DB) + "?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    rows = con.execute(
        "SELECT block_order, block_type, COALESCE(simplified_text, original_text, '') AS t, chapter_title "
        "FROM document_blocks WHERE document_id=? ORDER BY block_order", (doc_id,)).fetchall()
    con.close()
    secs, cur, ch_key, ch_title = [], None, "", ""
    for r in rows:
        raw = r["t"] or ""
        t = raw.strip()
        if not t:
            continue
        bt = (r["block_type"] or "").lower()
        # 目录行（带制表符 + 页码）不进正文
        if "\t" in raw and re.match(r"^(第\s*\d+\s*章|附录\s*[A-Z]|\d+\.\d+)[\s　].*?\s+\d+\s*$", t):
            continue
        if bt == "heading":
            k = norm_chapter(t)
            if k:
                ch_key, ch_title = k, t
            cur = {"title": t, "chapter": ch_key, "chapter_title": ch_title or (r["chapter_title"] or ""),
                   "lines": [], "kind": "heading"}
            secs.append(cur)
        else:
            if cur is None:
                cur = {"title": "正文", "chapter": ch_key, "chapter_title": ch_title, "lines": [], "kind": "text"}
                secs.append(cur)
            cur["lines"].append(t)
    return [s for s in secs if s["lines"]]


def doc_toc_lines(doc_id):
    con = sqlite3.connect("file:" + str(DOCS_DB) + "?mode=ro", uri=True)
    rows = con.execute(
        "SELECT COALESCE(simplified_text, original_text, '') AS t FROM document_blocks "
        "WHERE document_id=? ORDER BY block_order", (doc_id,)).fetchall()
    con.close()
    return [r[0] for r in rows if r[0]]


def pdf_page_sections(text):
    """PDF 预览文本：按 `--- Page N ---` 切页，每页作为一节。"""
    parts = PAGE_MARK_RE.split(text)
    pages = [(int(parts[i]), parts[i + 1]) for i in range(1, len(parts) - 1, 2)]
    if not pages:
        return None, None
    secs, ch_key, ch_title = [], "", ""
    for pno, body in pages:
        lines = [l.replace("\t", " ").strip() for l in body.split("\n") if l.strip()]
        for l in lines:
            k = norm_chapter(l)
            if k and len(l) < 80 and k != ch_key:
                ch_key, ch_title = k, l
        secs.append({"title": "第 %d 页" % pno, "chapter": ch_key, "chapter_title": ch_title,
                     "lines": lines, "kind": "page", "page_start": pno, "page_end": pno})
    return secs, (pages[0][0], pages[-1][0])


def assign_pages(secs, chap_map, toc_titles, sec_map, page_max):
    """按目录给小节的 page_start / page_end 填页码（近似：节起始页到下一个更大起始页-1）。"""
    prev = None
    for s in secs:
        pg = None
        is_chap_head = (s.get("kind") == "chapter") or (bool(norm_chapter(s["title"])) and s.get("chapter") == norm_chapter(s["title"]))
        if is_chap_head:
            pg = chap_map.get(s.get("chapter") or norm_chapter(s["title"]))
        else:
            m = SEC_NUM_RE.match(s["title"])
            if m:
                pg = sec_map.get(m.group(1))
        if pg is None:
            pg = prev
        s["page_start"] = pg
        if pg is not None:
            prev = pg
    starts = [s.get("page_start") for s in secs]
    for i, s in enumerate(secs):
        a = s.get("page_start")
        if a is None:
            s["page_end"] = None
            continue
        nxt = None
        for j in range(i + 1, len(secs)):
            b = starts[j]
            if b is not None and b > a:
                nxt = b
                break
        s["page_end"] = (nxt - 1) if nxt is not None else page_max
    return secs


def derive_chapters(secs, toc_titles=None):
    out, seen = [], {}
    toc_titles = toc_titles or {}
    for s in secs:
        k = s.get("chapter") or ""
        if not k:
            continue
        if k not in seen:
            title = s.get("chapter_title") or toc_titles.get(k) or k
            seen[k] = {"key": k, "title": title, "page_start": s.get("page_start"), "page_end": None}
            out.append(seen[k])
        ent = seen[k]
        if s.get("page_start") is not None and (ent["page_start"] is None or s["page_start"] < ent["page_start"]):
            ent["page_start"] = s["page_start"]
        if s.get("page_end") is not None and (ent["page_end"] is None or s["page_end"] > ent["page_end"]):
            ent["page_end"] = s["page_end"]
    return out


def build_document(source_type, doc_id, kb, filename):
    """读一份资料 → 结构化：sections（含章节/页码）+ chapters + 页码范围。"""
    if source_type == "doc":
        docs = {d["id"]: d for d in list_docs()}
        if doc_id not in docs:
            raise RuntimeError("找不到这份资料（可能尚未解析完成）")
        meta = docs[doc_id]
        lines = doc_toc_lines(doc_id)
        toc_chap, toc_titles, toc_sec, toc_max = parse_toc(lines)
        secs = doc_sections(doc_id)
        label, sname, fname = meta["name"], meta["name"], meta["name"]
    elif source_type == "kb":
        kb = (kb or "").strip()
        files = kb_files(kb)
        if not files:
            raise RuntimeError("知识库「%s」里没有可读文件" % kb)
        names = [f["name"] for f in files]
        if not filename or filename not in names:
            filename = default_kb_file(files)
        text = kb_text(kb, filename)
        label, sname, fname = "知识库「%s」/ %s" % (kb, filename), kb, filename
        if PAGE_MARK_RE.search(text):
            secs, pr = pdf_page_sections(text)
            if not secs:
                raise RuntimeError("PDF 里没有解析出文本")
            return {"label": label, "sections": secs, "chapters": derive_chapters(secs),
                    "source_name": sname, "file": fname, "pages_supported": True,
                    "page_kind": "markers", "page_min": pr[0], "page_max": pr[1]}
        lines = [l.replace("\t", " ").strip() for l in text.split("\n")]
        toc_chap, toc_titles, toc_sec, toc_max = parse_toc(lines)
        secs = parse_text_sections(text)
    else:
        raise RuntimeError("source_type 只能是 doc 或 kb")
    if not secs:
        raise RuntimeError("资料里没有解析出可用文本（可能未解析/为空）")
    pages_supported = bool(toc_chap or toc_sec)
    if pages_supported:
        assign_pages(secs, toc_chap, toc_titles, toc_sec, toc_max)
        page_min = min(list(toc_chap.values()) + list(toc_sec.values()) or [1])
        page_max = toc_max
    else:
        for s in secs:
            s.setdefault("page_start", None)
            s.setdefault("page_end", None)
        page_min = page_max = None
    chapters = derive_chapters(secs, toc_titles)
    return {"label": label, "sections": secs, "chapters": chapters, "source_name": sname,
            "file": fname, "pages_supported": pages_supported,
            "page_kind": "toc" if pages_supported else "none", "page_min": page_min, "page_max": page_max}


def outline_data(source_type, doc_id, kb, filename):
    doc = build_document(source_type, doc_id, kb, filename)
    return {"ok": True, "label": doc["label"], "chapters": doc["chapters"],
            "pages": {"supported": doc["pages_supported"], "kind": doc["page_kind"],
                      "min": doc["page_min"], "max": doc["page_max"]},
            "sections": len(doc["sections"])}


SYNONYMS = {
    "存储管理": ["存储器管理", "内存管理"], "内存管理": ["存储器管理", "内存管理"],
    "文件系统": ["文件管理", "文件"], "输入输出": ["输入/输出", "I/O"], "io": ["输入/输出", "I/O"],
    "i/o": ["输入/输出", "I/O"], "进程管理": ["进程描述", "进程控制", "进程同步", "处理机调度"],
    "设备管理": ["输入/输出系统", "I/O"], "虚拟存储": ["虚拟存储器"],
    "页表": ["分页", "快表", "多级页表"], "调度": ["处理机调度", "调度算法"],
    "同步": ["进程同步", "信号量", "管程"], "磁盘": ["磁盘存储器管理", "磁盘调度", "磁盘"],
}


def topic_keywords(topic):
    topic = (topic or "").strip()
    if not topic:
        return [], None
    cha = None
    m = re.search(r"第\s*(\d+)\s*章", topic)
    if m:
        cha = "第" + m.group(1) + "章"
    kws = set()
    for tok in re.split(r"[\s、，,+/;；|]+", topic):
        tok = re.sub(r"^第\s*\d+\s*章\s*", "", tok).strip()
        if not tok:
            continue
        kws.add(tok)
        for part in re.split(r"[与和及、]", tok):
            part = part.strip()
            if len(part) >= 2:
                kws.add(part)
        for extra in SYNONYMS.get(tok.lower(), []) + SYNONYMS.get(tok, []):
            kws.add(extra)
    kws = {k for k in kws if len(k) >= 2}
    return sorted(kws, key=len, reverse=True), cha


def even_pick(secs, budget):
    groups = {}
    for s in secs:
        groups.setdefault(s.get("chapter") or "", []).append(s)
    if len(groups) >= 3:
        order, maxlen = [], max(len(v) for v in groups.values())
        for i in range(maxlen):
            for g in groups.values():
                if i < len(g):
                    order.append(g[i])
    else:
        step = max(1, len(secs) // 8)
        order = secs[::step]
    picked, used = [], 0
    for s in order:
        body = "\n".join(s["lines"])
        if used + len(body) > budget and picked:
            continue
        picked.append(s)
        used += len(body)
        if used >= budget * 0.9:
            break
    return picked, used


def pick_sections(secs, topic, budget=BUDGET):
    kws, cha = topic_keywords(topic)
    if kws or cha:
        strong, weak = [], []
        for s in secs:
            title = s["title"]
            ch = s.get("chapter_title") or s.get("chapter") or ""
            blob = title + "\n" + ch + "\n" + "\n".join(s["lines"])
            title_hit = any(k in title for k in kws)
            chap_hit = any(k in ch for k in kws) or bool(cha and cha in (ch + title).replace(" ", "").replace("\u3000", ""))
            ts = sum(4 for k in kws if k in title) + sum(2 for k in kws if k in ch)
            cs = sum(min(blob.count(k), 10) for k in kws)
            bonus = 25 if (cha and cha in (ch + title).replace(" ", "").replace("\u3000", "")) else 0
            sc = ts * 4 + cs + bonus
            if sc > 0:
                item = (sc, title_hit, chap_hit, s)
                (strong if (title_hit or chap_hit) else weak).append(item)
        pool = strong if strong else weak
        pool.sort(key=lambda x: (-x[0], secs.index(x[3])))
        picked, used = [], 0
        for sc, th, chh, s in pool:
            body = "\n".join(s["lines"])
            if used + len(body) > budget and picked:
                continue
            picked.append(s)
            used += len(body)
            if used >= budget * 0.92:
                break
        if not picked:
            picked, used = even_pick(secs, budget)
    else:
        picked, used = even_pick(secs, budget)
    picked.sort(key=lambda s: secs.index(s))
    return picked, used


def build_source(source_type, doc_id, kb, filename, topic, chapter="", page_from=None, page_to=None):
    doc = build_document(source_type, doc_id, kb, filename)
    secs = list(doc["sections"])
    scope = []
    chap_key = norm_chapter(chapter) or str(chapter or "").strip()
    if chap_key:
        sel = [s for s in secs if (s.get("chapter") or "") == chap_key]
        if not sel:
            raise RuntimeError("没有找到章节「%s」" % chapter)
        secs = sel
        ct = next((s.get("chapter_title") for s in secs if s.get("chapter_title")), "") or chapter
        scope.append(ct)
    if page_from or page_to:
        if not doc["pages_supported"]:
            raise RuntimeError("该资料没有页码信息（docx 无目录页码、非 PDF）；请改用章节或主题")
        pmin, pmax = doc["page_min"], doc["page_max"]
        a = int(page_from) if page_from else pmin
        b = int(page_to) if page_to else pmax
        if a > b:
            a, b = b, a
        a2, b2 = max(a, pmin), min(b, pmax)
        if a2 > b2:
            raise RuntimeError("页码范围应在 %s–%s 之间" % (pmin, pmax))
        sel = [s for s in secs if s.get("page_start") is not None and s["page_start"] <= b2
               and (s.get("page_end") if s.get("page_end") is not None else s["page_start"]) >= a2]
        if not sel:
            raise RuntimeError("所选范围内没有第 %s–%s 页的内容（该资料页码 %s–%s）" % (a2, b2, pmin, pmax))
        secs = sel
        scope.append("p.%d–%d" % (a2, b2))
    explicit = bool(scope)
    budget = 15000 if explicit else BUDGET
    picked, used = pick_sections(secs, topic, budget)
    if not picked:
        raise RuntimeError("所选范围内没有可用内容")
    digest = "\n\n".join("### " + s["title"] + "\n" + "\n".join(s["lines"]) for s in picked)
    return {"label": doc["label"], "sections": [s["title"] for s in picked], "chars": len(digest),
            "digest": digest, "source_name": doc["source_name"], "file": doc["file"],
            "scope": " · ".join(scope), "chapter": chap_key,
            "page_from": (int(page_from) if page_from else None), "page_to": (int(page_to) if page_to else None)}


# ---------------------------------------------------------------- 提示词
EXEMPLARS = """考试卷选择题样题（只示意问法与选项形式，不要照抄；输出里不要出现年份、考试名或「真题」字样）：
1. 内存中的多个进程在一段时间内同时执行，体现了操作系统的（ ）特征。A.并发 B.并行 C.共享 D.异步  [答案 A]
2. 下列关于进程描述正确的是（ ）。A.进程是程序的执行，多次执行该程序产生的进程是同一个 B.进程是程序和数据的组合 C.进程不会随时间而改变 D.进程之间可以并发执行  [答案 D]
4. 下列情况不一定会发生进程调度的是（ ）。A.当前进程执行了 exit() 函数 B.当前进程执行 P 操作阻塞了 C.当前进程执行时间片到 D.当前进程执行了 V 操作唤醒了另一个进程  [答案 D]
5. 进程发生死锁时，下列哪种情况不会出现（ ）A.进程之间要互斥使用某种资源 B.进程执行需要的资源还有没申请到 C.进程正在使用的资源不能收回 D.每个进程都是按照固定顺序申请的资源  [答案 D]
7. 访问一次内存需要 100ns，一次快表查询速度是 20ns，缺页中断处理时间是 2000ns，若快表命中率 80%，缺页率为 40%，忽略快表更新时间，内存有效访问时间为（ ）ns。A.300 B.120 C.220 D.250  [答案 A]
8. I/O 控制方式中，CPU 与 I/O 设备、控制器并行程度最高的是（ ）。A.程序轮询 I/O B.中断 I/O C.DMA 方式 D.通道方式  [答案 D]
9. 下列（ ）文件进行随机存取效率比较低，只能进行顺序存取。A.连续 B.链接 C.索引 D.记录  [答案 B]
10. 目录文件中存放的信息是（ ）。A.某一个文件的文件说明信息 B.某一个文件的文件目录 C.该目录下所有文件的文件说明信息 D.该目录文件的文件说明信息  [答案 C]"""


def build_prompt(source, topic, count):
    scope = source.get("scope") or ""
    scope_line = ""
    if scope:
        scope_line = "资料范围：%s（只从该范围出题）" % scope
        if topic:
            scope_line += "；主题聚焦：%s" % topic
        scope_line += "。\n"
    p = f"""你是本门课程的命题老师。下面是从课程资料中摘出的内容（节选，约 {source['chars']} 字）。
{scope_line}请完成两步：

【第一步】从资料中提炼需要掌握的核心考点（6–12 个）：概念辨析、成立条件与反例、易错点、公式与数值、算法步骤/适用场景。只提炼资料真正写到的内容。

【第二步】按考试卷选择题的风格（问法与选项形式参照下方样题；样题只作格式示例），出 {count} 道单项选择题（每题 4 个选项 A/B/C/D，只有一个正确答案）。

命题要求（务必遵守）：
1. 风格贴近真题：题干多用「下列关于……描述正确的是（ ）」「下列情况（不）会……的是（ ）」「……至少需要（ ）」「……最先被换出的是（ ）」「……存放的信息是（ ）」「……效率最高/最低的是（ ）」等；也可是小计算（EAT、资源数 N(k−1)<M、页号/偏移、索引/位示图、磁盘移臂等）。
2. 考点取自资料里标注「一句话」「易错」「要点」「公式/数值」「对比表」的内容，优先出资料强调的易错点；不要出资料之外的冷门知识；若限定了章节/页码/主题，只在该范围内出题。
3. 干扰项要有考试题的迷惑性：来自相近概念、常见误解、漏掉条件、数字变体（如并发/并行、进程/线程、FCFS/SJF、内部/外部碎片混在一起）。四个选项同一维度、长度大致相当；不要用「以上都对/都不对/无法确定」凑数。
4. 不出重复题；{count} 题尽量覆盖范围内不同考点/小节；资料中有可用公式或数值时，至少出 1–2 道小计算题。
5. 题干必须含（ ）且不泄露答案；options 只写选项正文，不要带 "A." 前缀；answer 只能是 A/B/C/D，正确项位置随机分布、不要集中在同一字母。
6. explanation 写 1–3 句：先给结论/公式，再说明正确项为什么对、主要错项错在哪（哪一步/哪个概念混了）；计算题要给出关键数字与算式。
7. ref 写资料里的章节号/标题（如「2.6 线程」）；point 写考点名。
8. 只依据以下资料，资料没讲到的不要出题；资料不足时宁缺毋滥（可少出 1–2 道），不要编造。
9. 题目必须结合资料重新命制，不要照抄样题；输出里不要出现年份、考试名、「真题」「A 卷」等字样；ref 只写资料中的章节号/标题。

【样题（只作风格参照）】
{EXEMPLARS}

【资料摘录】
{source['digest']}

只输出严格 JSON（不要 Markdown 代码块、不要任何解释文字），结构：
{{"knowledge_points":[{{"point":"考点名","ref":"章节","why":"一句话说明为什么必考"}}],"questions":[{{"no":1,"point":"考点名","type":"概念|辨析|计算","stem":"题干（ ）","options":["选项1","选项2","选项3","选项4"],"answer":"A","explanation":"解析","ref":"2.6 线程"}}]}}
"""
    return p


# ---------------------------------------------------------------- 解析与校验
def _json_candidates(raw):
    text = str(raw or "").strip()
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.I)
    text = re.sub(r"\s*```$", "", text)
    yield text
    for start, ch in enumerate(text):
        if ch not in "[{":
            continue
        depth, instr, esc = 0, False, False
        for end in range(start, len(text)):
            c = text[end]
            if instr:
                if esc:
                    esc = False
                elif c == "\\":
                    esc = True
                elif c == '"':
                    instr = False
                continue
            if c == '"':
                instr = True
            elif c in "[{":
                depth += 1
            elif c in "]}":
                depth -= 1
                if depth == 0:
                    yield text[start:end + 1]
                    break


def parse_json(raw):
    for c in _json_candidates(raw):
        try:
            obj = json.loads(c)
        except Exception:
            continue
        if isinstance(obj, dict) and ("questions" in obj or "knowledge_points" in obj):
            return obj
        if isinstance(obj, list) and obj and isinstance(obj[0], dict) and ("options" in obj[0] or "stem" in obj[0]):
            return {"questions": obj}
    return None


def _clean(s, limit=600):
    return re.sub(r"\s+", " ", str(s or "")).strip()[:limit]


def normalize_payload(data, count, source_ref):
    kps, qs, seen = [], [], set()
    raw_kps = data.get("knowledge_points") if isinstance(data, dict) else None
    for kp in raw_kps or []:
        if isinstance(kp, dict):
            point = _clean(kp.get("point") or kp.get("name"), 120)
            if point:
                kps.append({"point": point, "ref": _clean(kp.get("ref"), 80),
                            "why": _clean(kp.get("why") or kp.get("reason"), 200)})
        elif isinstance(kp, str) and _clean(kp, 120):
            kps.append({"point": _clean(kp, 120), "ref": "", "why": ""})
    raw_qs = data.get("questions") if isinstance(data, dict) else (data if isinstance(data, list) else [])
    for q in raw_qs or []:
        if not isinstance(q, dict):
            continue
        stem = _clean(q.get("stem") or q.get("question") or q.get("title"), 600)
        if not stem:
            continue
        opts = q.get("options") or q.get("choices") or q.get("opts") or []
        if isinstance(opts, dict):
            opts = [opts.get(k) for k in ("A", "B", "C", "D")]
        opts = [_clean(re.sub(r"^[A-Da-d][\.、．:：\)]\s*", "", _clean(o, 400)), 400) for o in opts if _clean(o, 400)]
        if len(opts) != 4 or len(set(opts)) != 4:
            continue
        ans = _clean(q.get("answer") or q.get("correct") or q.get("correct_answer"), 120)
        letter = ""
        m = re.match(r"^([A-Da-d])(?:[\.、．:：\)\s]|$)", ans)
        if m:
            letter = m.group(1).upper()
        if not letter:
            for i, o in enumerate(opts):
                if o and (o == ans or (len(ans) >= 2 and ans in o) or (len(o) >= 2 and o in ans)):
                    letter = "ABCD"[i]
                    break
        if letter not in "ABCD":
            continue
        expl = _clean(q.get("explanation") or q.get("analysis") or q.get("why"), 900)
        if not expl:
            expl = "正确答案：" + letter + "。"
        if "（" not in stem and "(" not in stem:
            stem = stem.rstrip("。．.；; ") + "（ ）"
        key = re.sub(r"[\s\W_]+", "", stem)
        if key in seen:
            continue
        seen.add(key)
        qs.append({
            "no": len(qs) + 1,
            "point": _clean(q.get("point") or q.get("knowledge_point") or q.get("kp"), 120),
            "type": _clean(q.get("type"), 20) or "概念",
            "stem": stem,
            "options": opts,
            "answer": letter,
            "explanation": expl,
            "ref": _clean(q.get("ref") or q.get("reference") or q.get("chapter"), 80) or source_ref,
        })
        if len(qs) >= count:
            break
    return kps, qs


# ---------------------------------------------------------------- 存入复习卡
def ensure_deck(parent_id, name, description):
    decks = mem("GET", "/decks") or []
    for d in decks:
        if d.get("name") == name and int(d.get("parentId") or 0) == int(parent_id):
            return d
    return mem("POST", "/decks", {"name": name, "description": description, "parentId": parent_id})


def _norm_subject_text(text):
    return re.sub(r"\s+", "", str(text or "")).lower()


def match_course(text):
    """Return canonical course name contained in text, or ''."""
    t = _norm_subject_text(text)
    if not t:
        return ""
    for subject, aliases in COURSE_ALIASES:
        if _norm_subject_text(subject) in t:
            return subject
        for alias in aliases:
            if _norm_subject_text(alias) in t:
                return subject
    return ""


def _clean_subject_name(raw):
    """Best-effort book name for unknown sources: strip path/ext/chapter/suffixes."""
    t = str(raw or "").strip()
    t = re.sub(r"\.(pdf|docx?|pptx?|txt|md)$", "", t, flags=re.I)
    t = t.replace("\\", "/").split("/")[-1].strip()
    t = re.sub(r"^(知识库|资料|文件)\s*[「『\"]?", "", t).strip()
    t = t.strip(" 「」『』\"'")
    t = re.sub(r"(第\s*\d+\s*章.*)$", "", t).strip(" -_·|:：")
    if not t:
        return ""
    parts = re.split(r"[-–—_·|（(]", t)
    if parts:
        t = parts[0].strip()
    t = re.sub(r"(精讲|讲义|复习|重构|题库|资料|笔记|教材|课件|完整版|考试版|必背|速记|基础|强化|冲刺)+$", "", t)
    t = t.strip(" -_·:：")
    return t[:24].strip()


def subject_for_source(source):
    """Identify the course book (e.g. 操作系统 / 计算机网络) for a generation source."""
    source = source or {}
    for cand in (source.get("source_name"), source.get("file"), source.get("label")):
        s = match_course(cand)
        if s:
            return s
    for cand in (source.get("source_name"), source.get("file")):
        s = _clean_subject_name(cand)
        if s and s not in GENERIC_SUBJECTS:
            return s
    return SUBJECT_FALLBACK


def subject_from_description(desc):
    """Recover a course book for legacy AI children from their saved description.

    Match the explicit 课程/来源 first, never the topic/考点 text: a 深度学习
    chapter about 张量、线性代数 must stay under 深度学习, not 线性代数.
    """
    desc = str(desc or "")
    m_course = re.search(r"课程：([^｜|]+)", desc)
    if m_course:
        s = match_course(m_course.group(1)) or _clean_subject_name(m_course.group(1))
        if s and s not in GENERIC_SUBJECTS:
            return s
    m = re.search(r"来源：([^｜|]+)", desc)
    raw = m.group(1) if m else desc
    s = match_course(raw)
    if s:
        return s
    m2 = re.search(r"「([^」]+)」", raw)
    if m2:
        s = match_course(m2.group(1)) or _clean_subject_name(m2.group(1))
        if s and s not in GENERIC_SUBJECTS:
            return s
    s = _clean_subject_name(raw)
    if s and s not in GENERIC_SUBJECTS:
        return s
    s = match_course(desc)
    if s:
        return s
    return SUBJECT_FALLBACK


def save_cards(source, topic, kps, qs, count):
    subject = subject_for_source(source)
    root = ensure_deck(0, subject, SUBJECT_ROOT_DESC)
    now = time.localtime()
    stamp = time.strftime("%m-%d %H:%M", now)
    scope = (source.get("scope") or "").strip()
    scope_short = scope.replace(" · ", " ").strip()
    theme = (topic or "").strip()
    if scope_short:
        theme = (theme + " " + scope_short).strip() if theme else scope_short
    theme = theme or "综合"
    child_name = ("AI 出题 · %s · %s · %d题" % (stamp, theme[:40], len(qs)))[:80]
    kp_text = "；".join(k["point"] for k in kps[:6])
    scope_desc = ("｜范围：" + scope) if scope else ""
    desc = ("AI 出题｜课程：%s｜来源：%s%s｜主题：%s｜%d 题｜考点：%s｜生成：%s" % (
        subject, source["label"], scope_desc, theme, len(qs), kp_text, time.strftime("%Y-%m-%d %H:%M")))
    child = ensure_deck(root["id"], child_name, desc[:900])
    card_ids = []
    for q in qs:
        front = "%d. %s\nA. %s\nB. %s\nC. %s\nD. %s" % (
            q["no"], q["stem"], q["options"][0], q["options"][1], q["options"][2], q["options"][3])
        idx = "ABCD".index(q["answer"])
        back = "%s. %s\n解析：%s" % (q["answer"], q["options"][idx], q["explanation"])
        extra = "AI 出题 · 卷式选择题 · %s" % (q.get("ref") or "")
        r = mem("POST", "/cards", {"deckId": child["id"], "cardType": "MCQ", "front": front,
                                   "back": back, "extra": extra[:200]})
        if isinstance(r, dict) and r.get("id"):
            card_ids.append(r["id"])
    return root, child, card_ids


# ---------------------------------------------------------------- 旧数据迁移 / 课程书籍
_MIGRATION_LOCK = threading.Lock()
_MIGRATION_DONE = False


def migrate_legacy_ai_decks():
    """Move legacy 'AI 出题（卷式选择题）' children under per-course books.

    Version 1.0.23 and older stored every AI quiz chapter under one root book.
    This one-time migration reparents each chapter to its subject book
    (操作系统 / 计算机网络 / 深度学习 / ...), adds the 'AI 出题 · ' prefix and
    removes the empty legacy root. It is idempotent and safe to retry.
    """
    decks = mem("GET", "/decks") or []
    legacy = next((d for d in decks
                   if (d.get("name") or "").strip() == LEGACY_AI_ROOT_NAME
                   and int(d.get("parentId") or 0) == 0), None)
    if not legacy:
        return {"moved": 0, "removed": False}
    children = [d for d in decks if int(d.get("parentId") or 0) == int(legacy["id"])]
    moved = 0
    for d in children:
        desc = d.get("description") or ""
        subject = subject_from_description(desc)
        root = ensure_deck(0, subject, SUBJECT_ROOT_DESC)
        name = (d.get("name") or "").strip()
        if not name.startswith("AI 出题"):
            name = ("AI 出题 · " + name)[:80]
        mem("PUT", "/decks/%d" % int(d["id"]), {
            "name": name,
            "description": desc[:900],
            "parentId": int(root["id"]),
        })
        moved += 1
    removed = False
    try:
        decks2 = mem("GET", "/decks") or []
        left = [d for d in decks2 if int(d.get("parentId") or 0) == int(legacy["id"])]
        if not left:
            mem("DELETE", "/decks/%d" % int(legacy["id"]))
            removed = True
    except Exception as e:
        log("legacy AI root cleanup skipped: %r" % (e,))
    return {"moved": moved, "removed": removed, "legacy": legacy.get("id")}


def ensure_migrated():
    """Run the legacy migration at most once after the backend is reachable."""
    global _MIGRATION_DONE
    if _MIGRATION_DONE:
        return
    with _MIGRATION_LOCK:
        if _MIGRATION_DONE:
            return
        try:
            res = migrate_legacy_ai_decks()
            if res.get("moved") or res.get("removed"):
                log("legacy AI decks migrated: moved=%s removed=%s" % (res.get("moved"), res.get("removed")))
            _MIGRATION_DONE = True
        except Exception as e:
            log("legacy AI migration pending: %r" % (e,))


def _migration_worker():
    for _ in range(60):
        ensure_migrated()
        if _MIGRATION_DONE:
            return
        time.sleep(3)


# ---------------------------------------------------------------- 主流程
def generate(req):
    source_type = (req.get("source_type") or "kb").strip()
    topic = _clean(req.get("topic"), MAX_TOPIC_CHARS)
    count = int(req.get("count") or 10)
    count = max(3, min(15, count))
    save = req.get("save", True) is not False
    if not GEN_LOCK.acquire(blocking=False):
        raise RuntimeError("上一批题还在生成中，请稍等片刻再试")
    try:
        t0 = time.time()
        doc_id = req.get("doc_id")
        kb = req.get("kb")
        filename = req.get("file")
        chapter = (req.get("chapter") or "").strip()
        page_from = req.get("page_from")
        page_to = req.get("page_to")
        if page_from in ("", None):
            page_from = None
        else:
            page_from = int(page_from)
        if page_to in ("", None):
            page_to = None
        else:
            page_to = int(page_to)
        if source_type == "doc" and doc_id is not None:
            doc_id = int(doc_id)
        source = build_source(source_type, doc_id, kb, filename, topic, chapter, page_from, page_to)
        log("generate source=%s scope=%r sections=%s chars=%s topic=%r count=%d" % (
            source["label"], source.get("scope") or "", len(source["sections"]), source["chars"], topic, count))
        prompt = build_prompt(source, topic, count)
        content, reasoning, dt, usage, finish = call_llm(prompt)
        data = parse_json(content)
        if data is None or finish == "length":
            log("first attempt unusable (finish=%s parse=%s); retry with shorter-output instruction" % (
                finish, data is not None))
            retry_prompt = ("上一次输出不完整或不是合法 JSON（可能因为太长被截断）。"
                            "这次请把解析写短一些（每题 explanation 控制在 60 字内），确保完整输出一个 JSON 对象；"
                            "不要任何解释文字或代码块。\n\n" + prompt)
            content2, reasoning2, dt2, usage2, finish2 = call_llm(retry_prompt, max_tokens=20000)
            dt += dt2
            content = content2 or content
            data = parse_json(content)
        if data is None:
            try:
                (GEN_DIR / ("failed-" + time.strftime("%Y%m%d-%H%M%S") + ".json")).write_text(
                    json.dumps({"source": source["label"], "sections": source["sections"],
                                "topic": topic, "content": content[:20000], "finish": finish},
                               ensure_ascii=False, indent=1), encoding="utf-8")
            except Exception:
                pass
            raise RuntimeError("模型没有返回可解析的 JSON（已重试一次，可再点一次）")
        kps, qs = normalize_payload(data, count, (source["sections"][0] if source["sections"] else ""))
        if not qs:
            try:
                (GEN_DIR / ("failed-" + time.strftime("%Y%m%d-%H%M%S") + ".json")).write_text(
                    json.dumps({"source": source["label"], "sections": source["sections"],
                                "topic": topic, "data": data, "content": content[:20000], "finish": finish},
                               ensure_ascii=False, indent=1), encoding="utf-8")
            except Exception:
                pass
            raise RuntimeError("模型没有产出格式合格的选择题（已重试，可再点一次）")
        result = {
            "ok": True,
            "elapsed": round(time.time() - t0, 1),
            "llm_seconds": round(dt, 1),
            "source": {"type": source_type, "label": source["label"], "file": source["file"],
                       "topic": topic, "sections": source["sections"], "chars": source["chars"],
                       "scope": source.get("scope") or "", "chapter": source.get("chapter") or "",
                       "page_from": source.get("page_from"), "page_to": source.get("page_to")},
            "knowledge_points": kps,
            "questions": qs,
            "requested": count,
        }
        if save:
            ensure_migrated()
            root, child, card_ids = save_cards(source, topic, kps, qs, count)
            result["book"] = {"id": root["id"], "name": root["name"]}
            result["deck"] = {"id": child["id"], "name": child["name"]}
            result["course"] = root["name"]
            result["saved"] = len(card_ids)
            result["card_ids"] = card_ids
        else:
            result["saved"] = 0
        rec = {"at": time.strftime("%Y-%m-%d %H:%M:%S"), "request": req, "result": result,
               "source_sections": source["sections"], "digest_chars": source["chars"]}
        try:
            (GEN_DIR / (time.strftime("%Y%m%d-%H%M%S") + ".json")).write_text(
                json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
        except Exception:
            pass
        return result
    finally:
        GEN_LOCK.release()


# ---------------------------------------------------------------- HTTP 服务
class Handler(BaseHTTPRequestHandler):
    server_version = "MemoryLabExamAI/1.0"

    def _send(self, code, obj):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "content-type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(data)
        except Exception:
            pass

    def log_message(self, fmt, *args):
        pass

    def do_OPTIONS(self):
        self._send(200, {"ok": True})

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(u.query)
        try:
            if u.path == "/api/health":
                key, base, model = llm_config()
                self._send(200, {"ok": True, "service": "exam-ai", "port": PORT,
                                 "model": model, "llm_configured": bool(key and base),
                                 "docs_db": DOCS_DB.exists(), "memory_api": MEMORY_API})
            elif u.path == "/api/sources":
                ensure_migrated()
                docs = list_docs()
                kbs = list_kbs()
                self._send(200, {"ok": True, "docs": docs, "kbs": kbs,
                                 "default": {"source_type": "kb", "kb": "操作系统",
                                             "file": "操作系统原理-精讲（重构版）.docx",
                                             "doc_id": docs[0]["id"] if docs else None}})
            elif u.path == "/api/kb-files":
                kb = (qs.get("kb") or [""])[0]
                files = kb_files(kb)
                self._send(200, {"ok": True, "kb": kb, "files": files,
                                 "default": default_kb_file(files)})
            elif u.path == "/api/outline":
                st = (qs.get("source_type") or ["kb"])[0]
                doc_id = qs.get("doc_id", [None])[0]
                doc_id = int(doc_id) if doc_id not in (None, "") else None
                kb = (qs.get("kb") or [""])[0]
                fn = (qs.get("file") or [""])[0]
                self._send(200, outline_data(st, doc_id, kb, fn))
            else:
                self._send(404, {"ok": False, "error": "not found"})
        except Exception as e:
            log("GET %s error: %r" % (u.path, e))
            self._send(500, {"ok": False, "error": str(e)})

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        try:
            n = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(n).decode("utf-8", "replace") if n else "{}"
            req = json.loads(raw or "{}")
        except Exception:
            self._send(400, {"ok": False, "error": "请求体不是合法 JSON"})
            return
        if u.path != "/api/generate":
            self._send(404, {"ok": False, "error": "not found"})
            return
        try:
            res = generate(req)
            self._send(200, res)
        except RuntimeError as e:
            log("generate runtime error: %s" % (e,))
            self._send(200, {"ok": False, "error": str(e)})
        except Exception as e:
            log("generate error: %r\n%s" % (e, traceback.format_exc()))
            self._send(500, {"ok": False, "error": "服务异常：" + str(e)[:200]})


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    log("exam-ai starting on %s:%d (pid=%d)" % (HOST, PORT, os.getpid()))
    threading.Thread(target=_migration_worker, daemon=True).start()
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    srv.daemon_threads = True
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
