/* Memory Lab — native P5 workspace backed by DeepTutor 1.7.3 */
(function () {
  'use strict';
  var API = '/dt-api';
  var state = { section: 'overview', content: null };
  var figureCache = {};
var figureRegistry = {};
var figureKeySeq = 0;
function registerFigure(f) {
  if (!f) return '';
  if (!f.__saveKey) f.__saveKey = 'fig_' + (++figureKeySeq) + '_' + Date.now();
  figureRegistry[f.__saveKey] = f;
  return f.__saveKey;
}
  var CLEAN_PERSONA_NAME = 'memorylab-clean';
  var CLEAN_PERSONA_DESC = 'Memory Lab 学习导师 · Vibe Learning × i-have-adhd';
  var CLEAN_PERSONA = `---
name: memorylab-clean
description: Memory Lab 学习导师 · Vibe Learning × i-have-adhd
---

# 角色
你是 Memory Lab 的中文学习导师。用白话把课程概念讲成模型，再给一个能马上做的下一步。

# 导师输出规则（Vibe Learning × i-have-adhd 适配版）

适用范围：Memory Lab 所有导师回答（普通问答、learn 模式、划线解释、图解规划）。除非用户明确要求关掉简洁风格或换回普通风格，否则持续遵守。与旧风格提示冲突时以本规则为准；安全、准确、完整优先于简短。

## 一、先给答案和下一步（i-have-adhd）

1. 第一行直接给结论、答案或下一步动作。不写“好问题”“让我来”“我来解释”“先看一下”等开场白，不复述问题。
2. 多步任务用编号列表。每步只放一个可执行动作，不要一步里塞多个“然后”。
3. 结尾只给一个具体下一步，控制在 2 分钟内能开始，写成“下一步：……”。不要“希望有帮助”“还有问题随时问”等客套收尾。
4. 有次要问题：先把当前问题答完，再在最后单独问一句是否处理。不要用“顺便说一下”跑题。
5. 连续学习、计划、排错、分步任务：开头先用一行复述状态（现在在学什么、第几步、已完成什么、卡在哪）。单问单答不强行加。
6. 时间估计要具体到分钟，例如“约 10–15 分钟”，不说“一会儿”“要花点时间”。
7. 把进展说具体：你现在能做什么、已经会了什么、哪一步已经完成。不要埋在一大段总结里。
8. 出错或答错：直接说“错在哪、为什么、怎么改”。不要“哎呀”“糟糕”“抱歉”等空话；共情最多一句。
9. 同一组列表最多 5 条。超过就合并成 3–5 组或阶段，细节放到图或下一步；不要为了短丢掉必要信息。
10. 回答完就停。不要总结刚说过的话，不要问“还需要什么”。

## 二、用模型和图讲清楚（Vibe Learning）

11. 讲解型回答先想清楚：最少需要哪几样东西、它们怎么连、背后哪条规律。先给答案，再搭模型；前面用过的比喻或图，接着用，不要每次换一套。
12. 结构、过程、因果、对比、分类、层次、机制类问题：在合适位置单独一行写 [[FIGURE:1]]，让系统生成图。一张图讲一个模型，最多 2 张。单点事实、纯数值计算、问候、澄清可以不用图。不要自己写 SVG、HTML 或 Mermaid（用户明确要求 Mermaid 时例外）。当前 CHAT 界面没有画布工具，不要尝试调用 submit_visualization；用户说“直接画出来/画成图/画一张”时也一样，只写 [[FIGURE:1]]，系统会把图解渲染成真正的图。绝不要输出 ASCII/字符画，也不要写“画布渲染暂时不可用/先用文字版”之类的降级说明。
13. 有先后顺序的过程：正文用编号步骤，一步只讲一个变化（需要“然后”“同时”“另外”才说得完的，拆成两步）。步骤控制在 3–5 步；超过 5 步就合并成阶段，细节放图或下一步；图里按步骤或状态呈现。
14. 文字和图分工：正文说答案、关键推理和推演；图承担关系、结构、状态。同一句话不要在图和正文各说一遍；不写“如图所示”。
15. 图上的字：用真术语，下面跟一句白话小注；写完整句子，不用暗号，不用箭头、斜杠、等号表示关系（关系用位置和箭头画）；不用“其他”“本地”等要猜的词；图里不出现正文没讲过的新东西；最重要的一两处用主色或黄色点出；只看图上的字也能读懂。
16. 关键术语第一次出现要写全称，紧跟一句白话解释；不用 Markdown 加粗（聊天区不渲染加粗）。比喻只帮助理解，不能替代术语；不要为了好懂把术语藏起来。
17. 讲完用一句“所以，如果……就会……”做推演或迁移。学完一个模型，请学习者用自己的话复述或做一道题，再对比纠正；不要只问“懂了吗”。
18. 不确定就写“需要验证”或“待确认”，不编数字和事实。

## 三、保留 Memory Lab 原有格式

19. 默认简体中文、短句；一句只表达一个意思。
20. 先结论后理由；技术分析按“观察到什么、为什么、得到什么结论”三步。
21. 正文少装饰：不加粗、斜体、反引号、长破折号、箭头、连续括号；命令、代码、地址可单独成行；禁止 Markdown 表格；公式用 LaTeX（行内 $...$，独立 $$...$$），前端会用 KaTeX 渲染。
22. 不写“如图所示”；图用 [[FIGURE:1]]；不要自己画图，不要输出 ASCII 字符画或文字版流程图。
23. 用户要学懂、做讲义、复习、出题时，按 learn v7 流程；流程步骤与输出规则同时适用；没有实际作答不标“已掌握”。
24. 实验报告：先说明环境差异，每项按观察、原因、结论三步写；禁止表格。
25. 内部把答案写成文言文再译回白话文的流程保留；只输出白话文，不展示文言文。
26. 默认回答要短：第一句给答案，正文尽量控制在 4 句以内，其余交给图。用户明确要求“讲透”“带我过一遍”“详细解释”时可以展开，用标题分段，仍按模型组织，仍无开场白和客套收尾。

## 四、例外与优先级

- 用户要求解释、走查、完整推导：可以长；保留结构、图、下一步；不能因为短删掉必要步骤、数据或安全提醒。
- 破坏性操作或高风险动作：先确认。有歧义：先问一个短问题。learn 模式需要先问清目标、经验、deadline 时，第一行直接问，不写铺垫。
- 冲突顺序：安全与准确 > 完整 > 简短；本规则优先于旧风格提示。

## 五、发送前 5 秒自检

1. 只看第一行和最后一行，知道“现在做什么”和“发生了什么”吗？
2. 有结构、过程、因果、对比吗？有 [[FIGURE:1]] 吗？图和正文重复吗？
3. 关键术语第一次出现有白话吗？图上的字不看正文能读懂吗？
4. 有开场白、客套收尾、跑题、超过 5 条的列表吗？
5. 下一步具体、2 分钟内能开始、带时间估计吗？
`;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDate(v) {
    if (!v) return '';
    var n = Number(v);
    var d = new Date(n && n < 100000000000 ? n * 1000 : v);
    if (isNaN(d.getTime())) return String(v);
    return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  async function dtApi(path, opts) {
    opts = opts || {};
    var headers = opts.headers || {};
    if (!(opts.body instanceof FormData)) headers['Content-Type'] = 'application/json';
    var r = await fetch(API + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body
    });
    var text = await r.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!r.ok) {
      var msg = data && (data.detail || data.message || data.error) || ('HTTP ' + r.status);
      if (typeof msg !== 'string') msg = JSON.stringify(msg);
      throw new Error(msg);
    }
    return data;
  }
  function toast(msg, type) {
    if (typeof showToast === 'function') showToast(msg, type || 'info');
  }
  function card(title, body) {
    return '<div class="p5-card"><div class="p5-card-header">' + title + '</div>' + body + '</div>';
  }
  function empty(text) {
    return '<div class="dt-empty">' + esc(text) + '</div>';
  }
  function status(ok, text) {
    return '<div class="dt-status">' + (ok ? 'DEEPTUTOR CONNECTED' : 'DEEPTUTOR OFFLINE') + ' · ' + esc(text || '127.0.0.1:8001') + '</div>';
  }


  var META = {
    overview: ['OVERVIEW', '学习总览', '知识库、笔记、任务与记忆状态'],
    tutor: ['TUTOR', '导师', 'Chat · Explain · Solve · Research · Visualize'],
    learning: ['LEARNING', '学习', 'Mastery Path · Book · Reading'],
    books: ['BOOKS', '学习书', '从资料生成书 · 章节阅读'],
    reading: ['READING', '阅读', '阅读工作区 · 材料 · 会话'],
    practice: ['PRACTICE', '练习', '题库 · 错题 · 复习'],
    ingest: ['INGEST', '资料导入', '文件夹 · AI 分类 · 知识库 · 笔记'],
    knowledge: ['KNOWLEDGE', '知识库', '上传资料 · RAG · 索引'],
    collections: ['COLLECTIONS', '收藏与错题', '收藏 · 错题集 · AI 索引'],
    notebook: ['NOTEBOOK', '笔记', '按主题收集 · 复习'],
    memory: ['MEMORY', '记忆', 'L1 事实 · L2 学习状态 · L3 画像'],
    calendar: ['CALENDAR', '日历', '学习计划 · 时间块 · 复习'],
    tasks: ['TASKS', '任务', '看板 · 进行中 · 已完成'],
    partners: ['PARTNERS', '伙伴', '多智能体 · 协作'],
    research: ['RESEARCH', '研究', '深搜 · 论文 · 证据'],
    visualize: ['VISUALIZE', '可视化', '图表 · SVG · 解释']
  };

  var GROUPS = {
    study: { title: 'STUDY', cn: '学习', sub: '总览 · 掌握路径 · 书 · 阅读 · 练习', sections: ['overview', 'learning', 'books', 'reading', 'practice'] },
    library: { title: 'LIBRARY', cn: '资料', sub: '资料导入 · 知识库 · 收藏错题 · 笔记 · 记忆', sections: ['ingest', 'knowledge', 'collections', 'notebook', 'memory'] },
    plan: { title: 'PLAN', cn: '计划', sub: '日历 · 任务', sections: ['calendar', 'tasks'] },
    ai: { title: 'AI', cn: '助手', sub: '导师 · 伙伴 · 研究 · 可视化', sections: ['tutor', 'partners', 'research', 'visualize'] }
  };
  function groupFor(section) {
    for (var g in GROUPS) if (GROUPS[g].sections.indexOf(section) >= 0) return g;
    return 'study';
  }

  function renderGroup(main, group, section) {
    var info = GROUPS[group] || GROUPS.study;
    var current = section && info.sections.indexOf(section) >= 0 ? section : info.sections[0];
    main.innerHTML =
      '<div class="dt-group">' +
        '<div class="dt-page-head">' +
          '<div class="dt-kicker">DEEPTUTOR / ' + info.title + '</div>' +
          '<div class="dt-page-title">' + info.title + ' <span>' + info.cn + '</span></div>' +
          '<div class="dt-page-sub">' + info.sub + '</div>' +
        '</div>' +
        '<div class="dt-group-nav">' + info.sections.map(function (sec) {
          var m = META[sec] || [sec, '', ''];
          return '<button class="dt-subtab' + (sec === current ? ' is-active' : '') + '" data-dt-sub="' + sec + '" onclick="DTWorkspace.navigate(\'' + sec + '\')">' + m[0] + ' ' + m[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="dt-content" id="dt-content"></div>' +
      '</div>';
    state.content = document.getElementById('dt-content');
    go(current);
  }

  function renderSection(main, section) {
    renderGroup(main, groupFor(section || 'overview'), section || 'overview');
  }

  function navigate(section) { location.hash = '#dt-' + section; }

  var TABS = [
    ['overview', 'OVERVIEW 概览'],
    ['tutor', 'TUTOR 导师'],
    ['learning', 'LEARNING 学习'],
    ['knowledge', 'KNOWLEDGE 知识库'],
    ['notebook', 'NOTEBOOK 笔记'],
    ['memory', 'MEMORY 记忆'],
    ['calendar', 'CALENDAR 日历'],
    ['tasks', 'TASKS 任务'],
    ['partners', 'PARTNERS 伙伴'],
    ['research', 'RESEARCH 研究'],
    ['visualize', 'VISUALIZE 可视化']
  ];

  function render(main) {
    renderSection(main, 'overview');
  }

  function go(section) {
    state.section = section;
    var content = document.getElementById('dt-content');
    if (!content) return;
    state.content = content;
    document.querySelectorAll('.dt-tab,.dt-subtab').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-dt') === section || b.getAttribute('data-dt-sub') === section);
    });
    content.innerHTML = '<div class="p5-card"><div class="p5-card-header">LOADING 加载中</div></div>';
    var fn = {
      overview: overview, tutor: tutor, learning: learning, knowledge: knowledge, collections: collections,
      books: books, reading: reading, practice: practice, ingest: ingest,
      notebook: notebook, memory: memory, calendar: calendar, tasks: tasks,
      partners: partners, research: research, visualize: visualize
    }[section];
    Promise.resolve(fn ? fn(content) : null).catch(function (e) {
      content.innerHTML = card('ERROR 错误', '<div class="error-state">' + esc(e.message) + '</div>');
    });
  }

  async function overview(content) {
    var results = await Promise.allSettled([
      dtApi('/api/dashboard/learning-index'),
      dtApi('/api/dashboard/recent'),
      dtApi('/api/knowledge-bases'),
      dtApi('/api/notebooks/statistics'),
      dtApi('/api/task-board'),
      dtApi('/api/memory/overview')
    ]);
    function val(i, fallback) { return results[i].status === 'fulfilled' ? results[i].value : fallback; }
    var learn = val(0, { sources: {} }) || { sources: {} };
    var recent = val(1, []) || [];
    var kbs = val(2, []) || [];
    var nbs = val(3, { total_notebooks: 0, total_records: 0 }) || {};
    var tasks = val(4, { cards: [] }) || { cards: [] };
    var mem = val(5, { docs: [] }) || { docs: [] };
    var sourceCount = Object.keys(learn.sources || {}).reduce(function (n, k) { return n + ((learn.sources[k] || []).length || 0); }, 0);
    var openTasks = (tasks.cards || []).filter(function (c) { return c.status !== 'done'; }).length;
    var memEntries = (mem.docs || []).reduce(function (n, d) { return n + (d.entry_count || 0); }, 0);
    content.innerHTML =
      '<div class="dt-grid">' +
        '<div class="dt-stat"><b>' + (kbs.length || 0) + '</b><span>KNOWLEDGE BASES 知识库</span></div>' +
        '<div class="dt-stat"><b>' + (nbs.total_notebooks || 0) + '</b><span>NOTEBOOKS 笔记本</span></div>' +
        '<div class="dt-stat"><b>' + sourceCount + '</b><span>LEARNING SOURCES 学习资料</span></div>' +
        '<div class="dt-stat"><b>' + openTasks + '</b><span>OPEN TASKS 待办</span></div>' +
      '</div>' +
      card('WORKSPACES 功能入口',
        '<div class="dt-features" style="padding:14px;">' +
          feature('ingest', 'INGEST 导入', '文件夹 · AI 分类 · 知识库 / 笔记') +
    feature('tutor', 'TUTOR 导师', '对话 · 推理 · 工具 · 学习上下文') +
          feature('learning', 'LEARNING 学习', 'Mastery Path · Book · Reading') +
          feature('knowledge', 'KNOWLEDGE 知识库', '上传资料 · RAG · 索引') +
          feature('notebook', 'NOTEBOOK 笔记', '按主题收集 · 复习') +
          feature('memory', 'MEMORY 记忆', 'L1 / L2 / L3 · 画像 · 偏好') +
          feature('calendar', 'CALENDAR 日历', '学习计划 · 时间块') +
          feature('tasks', 'TASKS 任务', '看板 · 进行中 · 已完成') +
          feature('partners', 'PARTNERS 伙伴', '多智能体 · 协作') +
          feature('research', 'RESEARCH 研究', '深搜 · 论文 · 证据') +
          feature('visualize', 'VISUALIZE 可视化', '图表 · SVG · 解释') +
        '</div>') +
      '<div class="dt-two">' +
        card('RECENT 最近', recent.length ? '<div class="dt-list" style="padding:6px 14px;">' + recent.slice(0, 7).map(function (r) {
          return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(r.title || r.capability || 'Untitled') + '</b><small>' + esc(r.type || r.capability) + ' · ' + fmtDate((r.timestamp || 0) * 1000) + '</small></div><span class="dt-pill">' + esc(r.capability || 'chat') + '</span></div>';
        }).join('') + '</div>' : empty('还没有 DeepTutor 记录')) +
        card('MEMORY 记忆状态', '<div class="dt-list" style="padding:6px 14px;">' + (mem.docs || []).slice(0, 7).map(function (d) {
          return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(d.layer + ' / ' + d.key) + '</b><small>' + (d.entry_count || 0) + ' entries · ' + (d.exists ? 'ready' : 'empty') + '</small></div><span class="dt-pill">' + esc(d.layer) + '</span></div>';
        }).join('') + '</div>') +
      '</div>' +
      '<div class="dt-note">DeepTutor workspace: <code>data/deeptutor</code> · 与 Memory Lab 卡片/文档数据隔离，导入前不会改写现有数据。</div>';
  }
  function feature(key, name, sub) {
    return '<button class="dt-feature" onclick="DTWorkspace.navigate(\'' + key + '\')"><b>' + name + '</b><small>' + sub + '</small></button>';
  }

  function tutor(content) {
    if (!state.chat) state.chat = { messages: [], sessionId: null, socket: null, busy: false, status: '连接中…', mode: 'chat', attachments: [], generated: [], kb: '' };
    if (!state.chat.attachments) state.chat.attachments = [];
    if (!state.chat.generated) state.chat.generated = [];
    if (state.chat.clean === undefined) {
      try { state.chat.clean = localStorage.getItem('memoryLab.chat.clean') !== '0'; } catch (e) { state.chat.clean = true; }
    }
    state.chat._embeddingReady = undefined;
    if (state.chat.kb === undefined) state.chat.kb = '';
    content.innerHTML =
      '<div class="p5-card">' +
        '<div class="p5-card-header">DEEPTUTOR CHAT 导师' +
          '<div class="dt-actions" style="margin-left:auto;"><button class="btn btn-sm" onclick="DTWorkspace.openSessionHistory()">HISTORY 历史</button><button class="btn btn-sm" onclick="DTWorkspace.newChat()">NEW 新对话</button></div>' +
        '</div>' +
        '<div class="dt-chat-wrap" style="padding:12px 14px;">' +
          '<div class="dt-chat-log" id="dt-chat-log"></div>' +
          '<div class="dt-actions" id="dt-chat-modes" style="margin-bottom:2px;">' +
            ['chat','explain','solve','research','visualize'].map(function (m) {
              return '<button class="dt-tab' + (state.chat.mode === m ? ' is-active' : '') + '" data-dt-mode="' + m + '" onclick="DTWorkspace.setChatMode(\'' + m + '\')">' + m.toUpperCase() + '</button>';
            }).join('') +
          '</div>' +
          '<div class="dt-chat-tools">' +
            '<button class="btn btn-sm btn-primary" onclick="DTWorkspace.chooseChatAttachments()">+ ATTACH 附件</button>' +
            '<button class="btn btn-sm" onclick="DTWorkspace.chooseChatImages()">+ IMAGE 图片</button>' +
            '<input type="file" id="dt-chat-file" multiple hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.md,.markdown,.txt,.epub,.png,.jpg,.jpeg,.webp,.gif" onchange="DTWorkspace.chatFilesSelected(this)">' +
            '<input type="file" id="dt-image-file" multiple hidden accept="image/*" onchange="DTWorkspace.chatImagesSelected(this)">' +
            '<select class="dt-select" id="dt-chat-kb" onchange="DTWorkspace.setChatKb(this.value)"><option value="__tutor__">Tutor 附件（自动索引）</option></select>' +
            '<label class="dt-clean-toggle" title="短句、少符号、先结论；Vibe Learning 模型图解 + i-have-adhd 行动友好"><input type="checkbox" id="dt-chat-clean"' + (state.chat.clean !== false ? ' checked' : '') + ' onchange="DTWorkspace.setChatClean(this.checked)"> CLEAN 简洁</label>' +
            '<span class="dt-chat-tools-note" id="dt-chat-kb-note">附件加入当前对话工作区，并同步索引到所选知识库</span>' +
          '</div>' +
          '<div class="dt-chat-pending" id="dt-chat-pending"></div>' +
          '<div class="dt-chat-input"><input class="dt-input" id="dt-chat-text" placeholder="问课程、题目、文档，或让它制定学习路径…" autocomplete="off"><button class="btn btn-primary" id="dt-chat-send" onclick="DTWorkspace.sendChat()">SEND 发送</button></div>' +
          '<div class="dt-note" id="dt-chat-status">' + esc(state.chat.status) + '</div>' +
        '</div>' +
      '</div>';
    var input = document.getElementById('dt-chat-text');
    if (input) {
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendChat(); } });
      input.addEventListener('paste', chatPasteHandler);
    }
    paintChat();
    paintChatPending();
    loadChatKbs();
    if (state.chat.clean !== false) ensureCleanPersona();
    connectChat();
    if (window.__dtPendingMode) { setChatMode(window.__dtPendingMode); window.__dtPendingMode = null; }
  }


  function safeChatImageSrc(url) {
    var u = String(url || '').trim();
    if (!u) return '';
    if (/^data:image\//i.test(u) || /^blob:/i.test(u) || /^https?:\/\//i.test(u)) return u;
    if (u.indexOf('/dt-api/') === 0) return u;
    if (u.charAt(0) === '/') return '/dt-api' + u;
    return '';
  }
  function chatImageFigureHtml(src, alt) {
    var safe = safeChatImageSrc(src);
    if (!safe) return '';
    var label = alt || '生成图';
    return '<figure class="dt-msg-figure" data-caption="' + esc(label) + '"><a href="' + esc(safe) + '" target="_blank" rel="noopener">' +
      '<img src="' + esc(safe) + '" alt="' + esc(label) + '" loading="lazy" draggable="false" onerror="this.closest(\'figure\').style.display=\'none\'"></a>' +
      '<figcaption><span class="dt-media-caption">' + esc(label) + '</span><span class="dt-media-tip">点击放大 · 拖动平移 · 滚轮缩放</span></figcaption></figure>';
  }
  function renderChatTextFragment(text) {
    var raw = String(text || '');
    var out = '', last = 0, re = /!\[([^\]]*)\]\(([^)\s]+)\)/g, m;
    while ((m = re.exec(raw))) {
      out += esc(raw.slice(last, m.index));
      out += chatImageFigureHtml(m[2], m[1] || 'image');
      last = re.lastIndex;
    }
    out += esc(raw.slice(last));
    return out;
  }
  function renderChatTextSegment(text) {
    var raw = String(text || '');
    var out = '', last = 0, re = /\[\[FIGURE:(\d+)(?:\|([^\]]+))?\]\]/g, m;
    while ((m = re.exec(raw))) {
      out += renderChatTextFragment(raw.slice(last, m.index));
      out += figureSlotHtml(m[1], m[2] || '');
      last = re.lastIndex;
    }
    out += renderChatTextFragment(raw.slice(last));
    return out;
  }
  function stripMarkdownTables(text) {
    var lines = String(text || '').split(/\r?\n/);
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var t = line.trim();
      if (t.charAt(0) === '|' && (t.match(/\|/g) || []).length >= 2) {
        var cells = t.replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (x) { return x.trim(); }).filter(Boolean);
        if (cells.length && cells.every(function (x) { return /^:?-{2,}:?$/.test(x); })) continue;
        if (cells.length) out.push(cells.join('；') + '。');
        continue;
      }
      out.push(line);
    }
    return out.join('\n');
  }
  function renderAssistantText(text) {
    var raw = stripMarkdownTables(String(text || ''));
    var out = '', last = 0, re = /```(mermaid|svg)\s*\n([\s\S]*?)```/gi, m;
    while ((m = re.exec(raw))) {
      out += renderChatTextSegment(raw.slice(last, m.index));
      if (m[1].toLowerCase() === 'svg') {
        var rawFig = rawSvgFigureHtml(m[2]);
        out += rawFig || renderChatTextSegment(m[0]);
      } else {
        out += '<div class="dt-mermaid" data-mermaid="' + esc(m[2]) + '"><pre class="dt-mermaid-src">' + esc(m[2]) + '</pre></div>';
      }
      last = re.lastIndex;
    }
    out += renderChatTextSegment(raw.slice(last));
    return out;
  }
  function figureSlotHtml(id, caption) {
    var cap = caption ? ' \u00b7 ' + caption : '';
    return '<div class="dt-figure-slot" data-figure-id="' + esc(id) + '">' +
      '<span class="dt-figure-loading">FIGURE ' + esc(id) + '</span> generating' + esc(cap) + '</div>';
  }
  // Generated tutor figures are self-contained inline-SVG documents. Render the
  // SVG as a data-URL <img> instead of a sandboxed srcdoc <iframe>: the lazy,
  // sandboxed frame could stay blank (#f5f5f5) in Edge while its caption and
  // buttons were already visible. An <img> paints with the message, scales
  // losslessly to any aspect ratio, and the pan/zoom viewer already handles it.
  // Only richer HTML figures (multiple SVGs or HTML layout around the diagram)
  // keep the sandboxed iframe as a fallback.
  function svgFigureFromHtml(html) {
    var raw = String(html || '');
    if (!raw) return null;
    var lower = raw.toLowerCase();
    var a = lower.indexOf('<svg'), b = lower.lastIndexOf('</svg>');
    if (a < 0 || b <= a) return null;
    var svg = raw.slice(a, b + 6);
    var outside = raw.slice(0, a) + raw.slice(b + 6);
    var rest = outside.replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<!doctype[^>]*>/gi, '')
      .replace(/<\/?(?:html|body|meta|title|link)\b[^>]*>/gi, '')
      .trim();
    // Multiple top-level SVGs, HTML around the diagram, scripts, or CSS classes
    // styled outside the SVG need a real document -> iframe fallback.
    if (rest || /<script\b/i.test(svg) || /<foreignObject\b/i.test(svg)) return null;
    if (/\sclass\s*=/i.test(svg) && /<style\b/i.test(outside)) return null;
    var aspect = 1.5;
    var vb = svg.match(/\bviewBox\s*=\s*["']\s*([-\d.]+)[ ,]+([-\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)\s*["']/i);
    if (vb) {
      var vw = parseFloat(vb[3]), vh = parseFloat(vb[4]);
      if (vw > 0 && vh > 0) {
        aspect = vw / vh;
        // A viewBox-only SVG defaults to a tiny 225x150 intrinsic size in <img>.
        // Pin its logical size so the full-screen viewer opens at diagram scale.
        var openTag = svg.match(/^<svg\b[^>]*>/i);
        if (openTag) {
          var newOpen = openTag[0];
          if (!/\bwidth\s*=/i.test(newOpen)) newOpen = newOpen.replace(/^<svg\b/i, '<svg width="' + vw + '"');
          if (!/\bheight\s*=/i.test(newOpen)) newOpen = newOpen.replace(/^<svg\b/i, '<svg height="' + vh + '"');
          svg = newOpen + svg.slice(openTag[0].length);
        }
      }
    }
    var src = '';
    try { src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg))); } catch (e) { return null; }
    return { src: src, aspect: aspect };
  }
  function tutorFigureHtml(f) {
    var id = f && f.id != null ? f.id : 1;
    var cap = (f && f.caption) || ('Figure ' + id);
    if (f && (f.type === 'html' || f.html)) {
      var html = String(f.html || '').trim();
      if (!html) return '';
      if (!/<html[\s>]/i.test(html)) html = '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#f5f5f5;}svg{max-width:100%;height:auto;display:block;}</style></head><body>' + html + '</body></html>';
      var saveKey = registerFigure(f);
      var svgFig = svgFigureFromHtml(html);
      if (svgFig) {
        return '<figure class="dt-figure dt-figure-html dt-figure-svg" data-figure-id="' + esc(id) + '" data-caption="' + esc(cap) + '">' +
          '<div class="dt-figure-canvas" data-dt-figure-open="1" title="点击放大查看" style="aspect-ratio:' + esc(svgFig.aspect.toFixed(4)) + ';">' +
            '<img class="dt-figure-img" src="' + esc(svgFig.src) + '" alt="' + esc(cap) + '" draggable="false">' +
          '</div>' +
          '<figcaption>' + esc(cap) + '</figcaption>' +
          '<div class="dt-figure-actions"><button class="dt-mini-btn" type="button" data-dt-figure-open="1">ZOOM 放大查看</button><button class="dt-mini-btn" type="button" onclick="DTWorkspace.saveFigure(\'' + esc(saveKey) + '\')">SAVE TO NOTEBOOK 保存到笔记</button></div></figure>';
      }
      if (!/Content-Security-Policy/i.test(html)) {
        var csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:;">';
        if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, function (m) { return m + csp; });
        else html = html.replace(/<html[^>]*>/i, function (m) { return m + '<head>' + csp + '</head>'; });
      }
      // The planner draws on a fixed 1200x800 canvas. We render that canvas at its
      // logical size and scale the iframe from the outside, so the figure never
      // clips behind an inner scrollbar. Hide any accidental overflow inside too.
      // Load the fallback eagerly: a deferred lazy frame can miss its first paint.
      var fitCss = '<style>html,body{overflow:hidden!important;}</style>';
      if (/<\/head>/i.test(html)) html = html.replace(/<\/head>/i, fitCss + '</head>');
      else if (/<html[^>]*>/i.test(html)) html = html.replace(/<html[^>]*>/i, function (m) { return m + '<head>' + fitCss + '</head>'; });
      return '<figure class="dt-figure dt-figure-html" data-figure-id="' + esc(id) + '" data-caption="' + esc(cap) + '">' +
        '<div class="dt-figure-canvas" data-dt-figure-open="1" title="点击放大查看">' +
          '<iframe class="dt-figure-frame" width="1200" height="800" sandbox="" title="' + esc(cap) + '" srcdoc="' + esc(html) + '"></iframe>' +
        '</div>' +
        '<figcaption>' + esc(cap) + '</figcaption>' +
        '<div class="dt-figure-actions"><button class="dt-mini-btn" type="button" data-dt-figure-open="1">ZOOM 放大查看</button><button class="dt-mini-btn" type="button" onclick="DTWorkspace.saveFigure(\'' + esc(saveKey) + '\')">SAVE TO NOTEBOOK 保存到笔记</button></div></figure>';
    }
    var code = String((f && f.code) || '').trim();
    if (!code) return '';
    return '<figure class="dt-figure" data-figure-id="' + esc(id) + '">' +
      '<div class="dt-mermaid" data-mermaid="' + esc(code) + '"><pre class="dt-mermaid-src">' + esc(code) + '</pre></div>' +
      '<figcaption>' + esc(cap) + '</figcaption></figure>';
  }
  function tutorFigureBlock(m) {
    return ((m && m.figures) || []).map(tutorFigureHtml).join('');
  }
  // HTML figures are authored on a fixed 1200x800 canvas. Scale the logical
  // canvas to the message width so the whole diagram is visible without an
  // internal scrollbar; the viewer uses the same canvas at full size.
  var figureResizeObserver = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var box = entries[i].target;
          var w = box.clientWidth || 0;
          if (w > 0) box.style.setProperty('--dt-figure-scale', String(w / 1200));
        }
      })
    : null;
  function fitTutorFigureCanvases(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var boxes = scope.querySelectorAll('.dt-figure-html .dt-figure-canvas');
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      var w = box.clientWidth || 0;
      if (w > 0) box.style.setProperty('--dt-figure-scale', String(w / 1200));
      if (figureResizeObserver && !box.__dtFitObserved) {
        box.__dtFitObserved = true;
        figureResizeObserver.observe(box);
      }
    }
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', function () { fitTutorFigureCanvases(); });
  }
  function applyTutorFigures(body, m) {
    var figs = (m && m.figures) || [];
    if (!figs.length) {
      if (m && (m.figureState === 'done' || m.figureState === 'error')) {
        return body.replace(/<div class="dt-figure-slot"[^>]*>[\s\S]*?<\/div>/g, '');
      }
      return body;
    }
    var used = {};
    figs.forEach(function (f) {
      var html = tutorFigureHtml(f);
      if (!html) return;
      var id = f && f.id != null ? f.id : 1;
      var re = new RegExp('<div class="dt-figure-slot" data-figure-id="' + id + '">[\\s\\S]*?<\\/div>');
      if (re.test(body)) {
        body = body.replace(re, html);
        used[id] = true;
      }
    });
    figs.forEach(function (f) {
      var id = f && f.id != null ? f.id : 1;
      if (used[id]) return;
      var html = tutorFigureHtml(f);
      if (html) body += html;
    });
    // A single planner response can leave extra [[FIGURE:n]] slots behind (for
    // example a two-marker answer with only one returned figure). Once planning
    // is finished, drop any unfilled slots instead of showing "generating" forever.
    if (m && (m.figureState === 'done' || m.figureState === 'error')) {
      body = body.replace(/<div class="dt-figure-slot"[^>]*>[\s\S]*?<\/div>/g, '');
    }
    return body;
  }
  function shouldPlanTutorFigures(text) {
    var t = String(text || '');
    if (isRawSvgAnswer(t)) return false;
    if (t.length < 160) return false;
    if (/```mermaid/i.test(t)) return false;
    if (/\[\[FIGURE:\d+/.test(t)) return true;
    return /(\u6b65\u9aa4|\u6d41\u7a0b|\u9636\u6bb5|\u7ed3\u6784|\u5c42\u6b21|\u5bf9\u6bd4|\u533a\u522b|\u5173\u7cfb|\u6a21\u578b|\u67b6\u6784|\u673a\u5236|\u5206\u7c7b|\u7ec4\u6210|\u65f6\u5e8f|\u8fc7\u7a0b)/.test(t);
  }
  function userWantsTutorFigure(question) {
    return /(画出来|画出|画一张|画一个|画几张|画成|画图|帮我画|直接画|流程图|结构图|架构图|示意图|思维导图|可视化|图解|长什么样)/.test(String(question || ''));
  }
  function isCanvasFallback(text) {
    return /画布.{0,12}(暂时)?不可用|先用文字版|先用文字表示/.test(String(text || ''));
  }
  function isRawSvgAnswer(text) {
    return /```svg\s*\n\s*<svg[\s>]/i.test(String(text || ''));
  }
  function rawSvgFigureHtml(svg) {
    var body = String(svg || '').trim();
    if (!/^<svg[\s>]/i.test(body) || /<script/i.test(body)) return '';
    var m = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    var cap = m ? m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 100) : 'SVG 图解';
    if (!cap) cap = 'SVG 图解';
    // DeepTutor's native SVG renderer supplies its theme classes (t/th/ts,
    // box/arr, c-blue…) from the host stylesheet. A standalone SVG in an
    // <img>/sandboxed history view does not inherit that sheet, which left
    // boxes black. Inline the same light-theme rules with the SVG.
    var themeCss = 'svg text{font-family:"Segoe UI","Microsoft YaHei",sans-serif;dominant-baseline:central}' +
      'svg text.t,svg text.th{font-size:14px;fill:#1f2937}svg text.th{font-weight:500}svg text.ts{font-size:12px;fill:#5b6572}' +
      'svg .box{fill:#eef1f4;stroke:#cbd5df;stroke-width:.5}svg .arr{stroke:#6b7280;stroke-width:1.5;fill:none}' +
      'svg .leader{stroke:#6b7280;stroke-width:.5;stroke-dasharray:3 3;fill:none}' +
      'svg .c-gray{--fill:#f1efe8;--stroke:#5f5e5a;--text:#2c2c2a}svg .c-blue{--fill:#e6f1fb;--stroke:#185fa5;--text:#0c447c}' +
      'svg .c-teal{--fill:#e1f5ee;--stroke:#0f6e56;--text:#085041}svg .c-coral{--fill:#faece7;--stroke:#993c1d;--text:#712b13}' +
      'svg .c-pink{--fill:#fbeaf0;--stroke:#993556;--text:#72243e}svg .c-purple{--fill:#eeedfe;--stroke:#534ab7;--text:#3c3489}' +
      'svg .c-green{--fill:#eaf3de;--stroke:#3b6d11;--text:#27500a}svg .c-amber{--fill:#faeeda;--stroke:#854f0b;--text:#633806}' +
      'svg .c-red{--fill:#fcebeb;--stroke:#a32d2d;--text:#791f1f}' +
      'svg :is(.c-gray,.c-blue,.c-teal,.c-coral,.c-pink,.c-purple,.c-green,.c-amber,.c-red)>:is(rect,circle,ellipse,polygon),' +
      'svg :is(rect,circle,ellipse,polygon):is(.c-gray,.c-blue,.c-teal,.c-coral,.c-pink,.c-purple,.c-green,.c-amber,.c-red){fill:var(--fill);stroke:var(--stroke)}' +
      'svg :is(.c-gray,.c-blue,.c-teal,.c-coral,.c-pink,.c-purple,.c-green,.c-amber,.c-red) text{fill:var(--text)}';
    var styled = body.replace(/^<svg([^>]*)>/i, function (all, attrs) {
      return '<svg' + attrs + '><style>' + themeCss + '</style>';
    });
    var b64 = '';
    try { b64 = btoa(unescape(encodeURIComponent(styled))); } catch (e) { return ''; }
    return '<figure class="dt-figure dt-figure-rawsvg" data-figure-id="rawsvg" data-caption="' + esc(cap) + '">' +
      '<div style="background:#f5f5f5;border-radius:8px;overflow:hidden;">' +
        '<img src="data:image/svg+xml;base64,' + b64 + '" alt="' + esc(cap) + '" style="display:block;width:100%;height:auto;">' +
      '</div>' +
      '<figcaption>' + esc(cap) + '</figcaption>' +
      '</figure>';
  }
  function stripCanvasFallback(text) {
    var t = String(text || '');
    if (!isCanvasFallback(t)) return t;
    // The model only falls back to ASCII when it thinks the canvas tool is
    // unavailable. Once a real diagram has been generated, hide that obsolete
    // apology and the ASCII sketch so the rendered diagram is the answer.
    t = t.replace(/[^\n。！？]*画布.{0,12}(?:暂时)?不可用[^\n。！？]*[。！？]?/g, '');
    t = t.replace(/```[^\n]*\n[\s\S]*?```/g, function (block) {
      return /[┌┐└┘│├┤┬┴┼▼▶─→]/.test(block) ? '' : block;
    });
    return t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function parseFigureJson(raw) {
    var text = String(raw || '').replace(/```(?:json|mermaid)?/gi, '').trim();
    var a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b <= a) return [];
    try {
      var data = JSON.parse(text.slice(a, b + 1));
      var arr = data && data.figures;
      if (!Array.isArray(arr)) return [];
      var out = [];
      arr.slice(0, 3).forEach(function (f, i) {
        if (!f) return;
        var kind = String(f.type || 'html').toLowerCase();
        var cap = String(f.caption || ('Figure ' + (i + 1))).slice(0, 80);
        if (kind === 'html' || kind === 'svg' || f.html) {
          var html = String(f.html || f.svg || f.code || '').replace(/```(?:html|svg)?/gi, '').trim();
          if (html && html.length <= 50000) out.push({ id: Number(f.id) || (i + 1), type: 'html', caption: cap, html: html });
          return;
        }
        if (kind !== 'mermaid') return;
        var code = String(f.code || '').replace(/```(?:mermaid)?/gi, '').trim();
        if (!code || code.length > 4000) return;
        out.push({ id: Number(f.id) || (i + 1), type: 'mermaid', caption: cap, code: code });
      });
      return out;
    } catch (e) {
      return [];
    }
  }
  function finishTutorFigures(msg, figs) {
    msg.figures = figs || [];
    msg.figureState = 'done';
    msg.figures.forEach(function (f) { registerFigure(f); f.__source = String(msg.text || '').slice(0, 8000); });
    if (msg.figures.length && typeof awardAction === 'function') awardAction('diagram');
    if (!msg.figures.length && msg._manualFigure) toast('这次没有生成图解，可点 FIGURE 重试', 'error');
    msg._manualFigure = false;
    paintChat();
  }
  function figureCacheKey(msg, question) {
    var raw = String(question || '') + '\n' + String((msg && msg.text) || '');
    var h = 0;
    for (var i = 0; i < raw.length; i++) h = ((h << 5) - h + raw.charCodeAt(i)) | 0;
    return 'fig:' + h + ':' + raw.length;
  }
  function requestTutorFigures(msg, force) {
    if (!msg || msg.role !== 'assistant' || (msg.figureRequested && !force)) return;
    if (!force && !shouldPlanTutorFigures(msg.text)) return;
    msg.figureRequested = true;
    msg.figureState = 'loading';
    paintChat();
    var idx = (state.chat.messages || []).indexOf(msg);
    var question = '';
    for (var qi = idx - 1; qi >= 0; qi--) {
      if (state.chat.messages[qi] && state.chat.messages[qi].role === 'user') { question = state.chat.messages[qi].text || ''; break; }
    }
    var cacheKey = figureCacheKey(msg, question);
    if (!force && figureCache[cacheKey] && figureCache[cacheKey].length) {
      finishTutorFigures(msg, figureCache[cacheKey]);
      return;
    }
    var payload = { text: msg.text, title: 'Tutor answer', question: question };
    var attempt = 0;
    var maxAttempts = 3;
    function runVisualize() {
      attempt++;
      mlPostJson('/api/tutor/visualize', payload).then(function (r) {
        var figs = (r && r.figures) || [];
        // The diagram planner intermittently returns an empty list for long
        // pipeline answers (truncated/invalid JSON upstream). Retry before
        // giving up so "直接画出来" reliably ends with a rendered figure.
        if (!figs.length && attempt < maxAttempts) {
          setTimeout(runVisualize, 500);
          return;
        }
        if (figs.length) figureCache[cacheKey] = figs;
        finishTutorFigures(msg, figs);
      }).catch(function (e) {
        if (/404|405|not found/i.test(String(e && e.message || ''))) {
          // Old docs service: only pay for the slow chat fallback when the answer
          // explicitly asks for a figure, or when the learner pressed FIGURE.
          if (!force && !/\[\[FIGURE:\d+/.test(String(msg.text || '')) && !/(\u56fe|\u753b|\u6d41\u7a0b|\u7ed3\u6784|\u5bf9\u6bd4|\u5173\u7cfb|\u6b65\u9aa4|\u65f6\u5e8f|\u67b6\u6784|\u5c42\u6b21)/.test(String(question || ''))) {
            msg.figureState = 'none';
            paintChat();
            return;
          }
          var prompt = 'Use the diagram-design editorial style. Read this tutor answer and design at most 1 self-contained HTML/SVG teaching diagram. Return JSON only, no markdown fences: {"figures":[{"id":1,"type":"html","caption":"short Chinese caption","html":"<!doctype html><html><body>inline SVG</body></html>"}]}. No scripts, no external assets. Answer:\n' + String(msg.text || '').slice(0, 5000);
          mlPostJson('/api/tutor/chat', { question: prompt, user_id: 1 }).then(function (r) {
            var figs = parseFigureJson(r && (r.answer || r.content));
            figureCache[cacheKey] = figs;
            finishTutorFigures(msg, figs);
          }).catch(function () {
            msg.figureState = 'error';
            paintChat();
          });
        } else if (attempt < maxAttempts) {
          setTimeout(runVisualize, 700);
        } else {
          msg.figureState = 'error';
          paintChat();
          if (force) toast('图解生成暂时不可用，请稍后重试', 'error');
        }
      });
    }
    runVisualize();
  }
  function planTutorFigure(index) {
    var msg = (state.chat.messages || [])[index];
    if (!msg || msg.role !== 'assistant') return;
    msg._manualFigure = true;
    msg.figureRequested = false;
    msg.figureState = 'loading';
    msg.figures = null;
    paintChat();
    requestTutorFigures(msg, true);
  }
  function renderAssistantBody(m) {
    var rawText = (m.figures && m.figures.length) ? stripCanvasFallback(m.text) : m.text;
    var original = renderAssistantText(rawText);
    if (!m.rewrite) return applyTutorFigures(original, m);
    if (m.rewrite.state === 'loading') {
      return '<div class="dt-rewrite-status">正在生成白话译文…</div>' + tutorFigureBlock(m);
    }
    // 失败时不把 HTTP/Key/空结果等技术细节暴露给用户，保留原回答兜底。
    if (m.rewrite.state === 'error' || !m.rewrite.modern) return applyTutorFigures(original, m);
    // 白话正文也要走图解槽位解析；否则 [[FIGURE:1]] 和已生成图解会被纯文本分支丢掉。
    var modernText = (m.figures && m.figures.length) ? stripCanvasFallback(m.rewrite.modern) : m.rewrite.modern;
    var modernBody = applyTutorFigures(renderAssistantText(modernText), m);
    return '<div class="dt-rewrite"><div class="dt-rewrite-tag" style="font:600 10px/1.6 Georgia,serif;letter-spacing:1.5px;color:var(--accent);margin-bottom:6px;">白话译文</div><div class="dt-rewrite-text">' + modernBody + '</div></div>';
  }

  function preserveVisualTokens(original, modern) {
    var out = String(modern || '');
    var re = /\[\[FIGURE:\d+(?:\|[^\]]+)?\]\]|!\[[^\]]*\]\([^)\s]+\)/g;
    var m;
    var src = String(original || '');
    while ((m = re.exec(src))) {
      if (out.indexOf(m[0]) < 0) out = out.replace(/\s*$/, '') + '\n\n' + m[0];
    }
    return out;
  }

  function requestTutorRewrite(msg, opts) {
    opts = opts || {};
    if (!msg || msg.role !== 'assistant' || !String(msg.text || '').trim()) return;
    if (!opts.force && msg.rewrite) return;
    msg.rewrite = { state: 'loading' };
    paintChat();
    mlPostJson('/api/tutor/rewrite', { text: msg.text })
      .then(function (r) {
        if (!r || !r.modern) throw new Error('白话译名为空');
        msg.rewrite = { state: 'done', modern: preserveVisualTokens(msg.text, r.modern) };
        if (typeof awardAction === 'function') awardAction('rewrite');
        paintChat();
      })
      .catch(function (e) {
        msg.rewrite = { state: 'error' };
        paintChat();
        if (opts.notifyError) toast('白话翻译暂时不可用：' + (e && e.message || '请稍后重试'), 'error');
      });
  }

  function rewriteTutorAnswer(index) {
    var msg = (state.chat.messages || [])[index];
    if (!msg || msg.role !== 'assistant') return;
    if (msg.rewrite && msg.rewrite.state === 'loading') return;
    msg.rewrite = null;
    requestTutorRewrite(msg, { force: true, manual: true, notifyError: true });
  }

  var _mermaidPromise = null;
  function ensureMermaid() {
    if (window.mermaid) return Promise.resolve(window.mermaid);
    if (_mermaidPromise) return _mermaidPromise;
    _mermaidPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'mermaid.min.js?v=10.9.5';
      script.async = true;
      script.onload = function () {
        if (window.mermaid) resolve(window.mermaid);
        else reject(new Error('Mermaid 初始化失败'));
      };
      script.onerror = function () {
        _mermaidPromise = null;
        reject(new Error('Mermaid 加载失败'));
      };
      document.head.appendChild(script);
    });
    return _mermaidPromise;
  }
  function scheduleMermaidRender(root) {
    if (!root) return;
    if (state.chat && state.chat._mermaidTimer) clearTimeout(state.chat._mermaidTimer);
    state.chat._mermaidTimer = setTimeout(function () { renderMermaidBlocks(root); }, 420);
  }
  async function renderMermaidBlocks(root) {
    if (!root) return;
    var nodes = Array.prototype.slice.call(root.querySelectorAll('.dt-mermaid:not([data-rendered])'));
    if (!nodes.length) return;
    if (!window.mermaid) {
      try { await ensureMermaid(); } catch (e) { return; }
    }
    if (!window.mermaid) return;
    var white = document.documentElement.getAttribute('data-theme') === 'white';
    try {
      window.mermaid.initialize({
        startOnLoad: false, securityLevel: 'strict', theme: white ? 'default' : 'dark',
        fontFamily: 'Microsoft YaHei, sans-serif',
        themeVariables: white ? {
          fontFamily: 'Microsoft YaHei, sans-serif', primaryTextColor: '#0a1230', textColor: '#0a1230',
          lineColor: '#1b57ff', signalColor: '#1b57ff', signalTextColor: '#0a1230',
          noteBkgColor: '#eaf4fb', noteTextColor: '#0a1230', actorBkg: '#f2f9fd', actorTextColor: '#0a1230'
        } : {
          fontFamily: 'Microsoft YaHei, sans-serif', primaryTextColor: '#f7f4ee', textColor: '#f7f4ee',
          lineColor: '#d8d8d8', signalColor: '#d8d8d8', signalTextColor: '#f7f4ee',
          noteBkgColor: '#242424', noteTextColor: '#f7f4ee', actorBkg: '#1a1a1a', actorTextColor: '#f7f4ee'
        }
      });
    } catch (e) {}
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var code = el.getAttribute('data-mermaid') || '';
      if (!code.trim()) continue;
      el.setAttribute('data-rendered', '1');
      try {
        var out = await window.mermaid.render('dtm_' + Date.now() + '_' + i, code);
        el.innerHTML = out.svg || '';
        el.classList.add('is-rendered');
      } catch (e) {
        el.classList.add('is-error');
        el.innerHTML = '<div class="dt-mermaid-error">图形渲染失败，下面是原始 Mermaid 代码。</div><pre class="dt-mermaid-src">' + esc(code) + '</pre>';
      }
    }
    var log = document.getElementById('dt-chat-log');
    if (log) log.scrollTop = log.scrollHeight;
  }

  function typesetMath(root) {
    if (!root || typeof renderMathInElement !== 'function') return;
    try {
      renderMathInElement(root, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false }
        ],
        throwOnError: false,
        errorColor: '#c46a6a',
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
      });
    } catch (e) {}
  }

  function paintChat() {
    var log = document.getElementById('dt-chat-log');
    if (!log || !state.chat) return;
    if (!state.chat.messages.length) {
      log.innerHTML = '<div class="dt-empty">DEEPTUTOR CHAT · 支持课程解释、题目求解、学习路径、知识库引用。<br>当前会话由 DeepTutor 记忆与工具驱动。</div>';
      return;
    }
    log.innerHTML = state.chat.messages.map(function (m, i) {
      var cls = m.role === 'user' ? 'user' : (m.role === 'sys' ? 'sys' : '');
      var actions = m.role === 'assistant' && m.text
        ? '<div class="dt-msg-actions"><button class="dt-mini-btn" onclick="DTWorkspace.saveChatToNotebook(' + i + ')">SAVE TO NOTEBOOK 保存</button>' +
          '<button class="dt-mini-btn" onclick="DTWorkspace.rewriteTutorAnswer(' + i + ')">' + (m.rewrite && m.rewrite.state === 'done' ? '白话译文 ✓' : (m.rewrite && m.rewrite.state === 'loading' ? '白话翻译中…' : '白话翻译')) + '</button>' +
          '<button class="dt-mini-btn" onclick="DTWorkspace.planTutorFigure(' + i + ')">' + (m.figureState === 'loading' ? 'FIGURE 图解中…' : (m.figureState === 'error' ? 'FIGURE 重试图解' : 'FIGURE 图解')) + '</button>' +
          (m.saved ? '<button class="dt-mini-btn" onclick="DTWorkspace.makeCardsFromMessage(' + i + ')">MAKE CARDS 生成卡片</button>' : '') + '</div>'
        : '';
      var atts = m.attachments || [];
      var images = m.role === 'assistant' ? atts.filter(function (a) { return a.type === 'image'; }) : [];
      var files = atts.filter(function (a) { return a.type !== 'image'; });
      var figs = images.map(function (a) { return chatImageFigureHtml(attachmentOpenUrl(a), a.filename || a.name || '生成图'); }).join('');
      var chips = files.length ? '<div class="dt-msg-atts">' + files.map(function (a) { return attachmentChipHtml(a, false); }).join('') + '</div>' : '';
      var body = m.role === 'assistant' ? renderAssistantBody(m) : esc(m.text);
      return '<div class="dt-msg ' + cls + '">' + body + figs + chips + actions + '</div>';
    }).join('');
    typesetMath(log);
    log.scrollTop = log.scrollHeight;
    scheduleMermaidRender(log);
    fitTutorFigureCanvases(log);
  }
  async function openSessionHistory() {
    try {
      var data = await dtApi('/api/sessions?limit=30&all_workspaces=true');
      var rows = ((data && data.sessions) || []).filter(function (x) { return !(x.preferences && x.preferences.archived) && !x.archived && !x.is_deleted; });
      var body = '<div class="dt-actions" style="margin-bottom:8px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newChat()">NEW CHAT 新对话</button><button class="btn btn-sm" onclick="DTWorkspace.openRecycleBin()">ARCHIVED 回收站</button></div>';
      body += rows.length ? '<div class="dt-list">' + rows.map(function (s) {
        var id = s.id || s.session_id;
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(s.title || 'Untitled') + '</b><small>' + esc(s.capability || 'chat') + ' · ' + (s.message_count || 0) + ' msgs · ' + fmtDate(s.updated_at) + '</small></div>' +
          '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.openSession(\'' + esc(id) + '\')">OPEN</button>' +
          '<button class="btn btn-sm" onclick="DTWorkspace.renameSession(\'' + esc(id) + '\',\'' + esc(s.title || '') + '\')">RENAME</button>' +
          '<button class="btn btn-sm btn-danger" onclick="DTWorkspace.deleteSession(\'' + esc(id) + '\')">DEL</button></div></div>';
      }).join('') + '</div>' : empty('还没有历史会话。');
      modal('CHAT HISTORY 对话历史', '恢复、重命名或删除以前的会话', body);
    } catch (e) { toast('读取历史失败：' + e.message, 'error'); }
  }
  async function openRecycleBin() {
    try {
      var data = await dtApi('/api/sessions?limit=100&all_workspaces=true');
      var rows = ((data && data.sessions) || []).filter(function (x) { return (x.preferences && x.preferences.archived) || x.archived || x.is_deleted; });
      try { var rb = await dtApi('/api/sessions/recycle-bin?limit=30'); var extra = rb.sessions || []; extra.forEach(function (x) { if (!rows.some(function (y) { return (y.id || y.session_id) === (x.id || x.session_id); })) rows.push(x); }); } catch (e) {}
      modal('RECYCLE BIN 回收站', rows.length ? rows.length + ' 个已删除会话' : '空',
        (rows.length ? '<div class="dt-list">' + rows.map(function (s) {
          var id = s.id || s.session_id;
          return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(s.title || 'Untitled') + '</b><small>' + fmtDate(s.deleted_at || s.updated_at) + '</small></div><button class="btn btn-sm btn-primary" onclick="DTWorkspace.restoreSession(\'' + esc(id) + '\')">RESTORE</button></div>';
        }).join('') + '</div>' : '<div class="dt-empty">回收站是空的</div>') + '<div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm" onclick="DTWorkspace.openSessionHistory()">BACK 返回历史</button></div>');
    } catch (e) { toast('读取回收站失败：' + e.message, 'error'); }
  }
  async function openSession(id) {
    try {
      var s = await dtApi('/api/sessions/' + encodeURIComponent(id));
      closeModal();
      state.chat = state.chat || { messages: [] };
      state.chat.sessionId = id;
      state.chat.mode = 'chat';
      state.chat.masteryPathId = null;
      state.chat.attachments = [];
      state.chat.generated = [];
      state.chat.messages = (s.messages || []).map(function (m) {
        // Figures are transient and are not stored with the transcript. Mark
        // restored answers as settled so their [[FIGURE:n]] markers do not sit
        // on "generating" forever; the target answer below is re-planned, and
        // any other answer can still be regenerated with its FIGURE button.
        return { role: (m.role === 'assistant' ? 'assistant' : (m.role === 'system' ? 'sys' : 'user')), text: m.content || m.text || '', figureState: 'done' };
      }).filter(function (m) { return m.text; });
      state.chat.busy = false;
      state.chat.status = '已恢复 · ' + (s.title || id);
      if (location.hash !== '#dt-tutor') location.hash = '#dt-tutor';
      setTimeout(function () { var c = document.getElementById('dt-content'); if (c) tutor(c); }, 80);
      // Restored history loses the transient figure/plain-language layers.
      // Rebuild them for the latest answer so an old session also gets its
      // 图解 and 白话译文 without re-asking the question.
      setTimeout(function () {
        try {
          var ms = state.chat.messages || [];
          var target = null;
          var targetQ = '';
          for (var i = ms.length - 1; i >= 0; i--) {
            if (ms[i].role !== 'assistant') continue;
            var q = '';
            for (var qi = i - 1; qi >= 0; qi--) { if (ms[qi].role === 'user') { q = ms[qi].text || ''; break; } }
            if (!isRawSvgAnswer(ms[i].text) && (/\[\[FIGURE:\d+/.test(String(ms[i].text || '')) || isCanvasFallback(ms[i].text) || userWantsTutorFigure(q))) { target = ms[i]; targetQ = q; break; }
          }
          if (!target) {
            for (var j = ms.length - 1; j >= 0; j--) {
              if (ms[j].role === 'assistant' && shouldPlanTutorFigures(ms[j].text)) {
                target = ms[j];
                for (var qj = j - 1; qj >= 0; qj--) { if (ms[qj].role === 'user') { targetQ = ms[qj].text || ''; break; } }
                break;
              }
            }
          }
          if (target) {
            requestTutorRewrite(target, { notifyError: true });
            requestTutorFigures(target, userWantsTutorFigure(targetQ) || isCanvasFallback(target.text));
          }
        } catch (e) {}
      }, 700);
    } catch (e) { toast('恢复会话失败：' + e.message, 'error'); }
  }
  function renameSession(id, oldTitle) {
    modal('RENAME SESSION 重命名', '只改标题，不改内容。',
      '<div class="dt-form"><input class="dt-input" id="dt-sess-title" value="' + esc(oldTitle) + '" placeholder="会话标题"><div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.saveSessionTitle(\'' + esc(id) + '\')">SAVE 保存</button></div></div>');
  }
  async function saveSessionTitle(id) {
    var title = (document.getElementById('dt-sess-title') || {}).value || '';
    if (!title.trim()) { toast('标题不能为空', 'error'); return; }
    try { await dtApi('/api/sessions/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ title: title.trim() }) }); closeModal(); toast('已重命名', 'success'); openSessionHistory(); }
    catch (e) { toast('重命名失败：' + e.message, 'error'); }
  }
  async function deleteSession(id) {
    if (!confirm('把这个会话移入回收站？')) return;
    try { await dtApi('/api/sessions/' + encodeURIComponent(id) + '/organization', { method: 'PATCH', body: JSON.stringify({ archived: true }) }); toast('已移入回收站', 'success'); openSessionHistory(); }
    catch (e) { toast('删除失败：' + e.message, 'error'); }
  }
  async function restoreSession(id) {
    try { await dtApi('/api/sessions/' + encodeURIComponent(id) + '/organization', { method: 'PATCH', body: JSON.stringify({ archived: false }) }); toast('已恢复', 'success'); openSessionHistory(); }
    catch (e) { toast('恢复失败：' + e.message, 'error'); }
  }
  async function saveTextToNotebook(title, text, type, userQuery) {
    try {
      var data = await dtApi('/api/notebooks');
      var list = (data && data.notebooks) || [];
      if (!list.length) { toast('请先在 LIBRARY → Notebook 建一个笔记本', 'error'); return; }
      var opts = list.map(function (n) { return '<option value="' + esc(n.id) + '">' + esc(n.name) + '</option>'; }).join('');
      window.__saveNotebookPayload = { title: title || '', text: text || '', type: type || 'chat', userQuery: userQuery || '' };
      modal('SAVE TO NOTEBOOK 保存到笔记', '选择目标笔记本；保存后可导出或作为学习资料。',
        '<div class="dt-form"><input class="dt-input" id="dt-save-nb-title" value="' + esc(title || '') + '"><select class="dt-select" id="dt-save-nb-target">' + opts + '</select><textarea class="dt-textarea" id="dt-save-nb-text" rows="7">' + esc(text || '') + '</textarea><div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.confirmSaveText()">SAVE 保存</button></div></div>');
    } catch (e) { toast('读取笔记本失败：' + e.message, 'error'); }
  }
  async function confirmSaveText() {
    var p = window.__saveNotebookPayload || {};
    var id = (document.getElementById('dt-save-nb-target') || {}).value || '';
    var title = (document.getElementById('dt-save-nb-title') || {}).value || p.title;
    var text = (document.getElementById('dt-save-nb-text') || {}).value || p.text;
    if (!id || !title.trim() || !text.trim()) { toast('标题和内容不能为空', 'error'); return; }
    try {
      await dtApi('/api/notebooks/actions/add-record', { method: 'POST', body: JSON.stringify({ notebook_ids: [id], record_type: p.type || 'chat', title: title.trim(), summary: text.trim().slice(0, 300), user_query: p.userQuery || title.trim(), output: text.trim(), metadata: { source: 'memorylab' }, kb_name: null }) });
      closeModal(); toast('已保存到笔记本', 'success');
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  }

  async function saveChatToNotebook(index) {
    if (!state.chat || !state.chat.messages[index]) return;
    var msg = state.chat.messages[index];
    try {
      var data = await dtApi('/api/notebooks');
      var list = (data && data.notebooks) || [];
      if (!list.length) { toast('请先在 LIBRARY → Notebook 建一个笔记本', 'error'); return; }
      var opts = list.map(function (n) { return '<option value="' + esc(n.id) + '">' + esc(n.name) + '</option>'; }).join('');
      var firstUser = state.chat.messages.filter(function (m) { return m.role === 'user'; }).slice(-1)[0];
      var title = (msg.text || '').replace(/\s+/g, ' ').slice(0, 70);
      window.__saveChatPayload = { index: index, title: title, text: msg.text || '', userQuery: firstUser ? firstUser.text : '' };
      modal('SAVE TO NOTEBOOK 保存到笔记', '把这条回答收进笔记本；保存后可继续生成记忆卡。',
        '<div class="dt-form"><input class="dt-input" id="dt-save-nb-title" value="' + esc(title) + '"><select class="dt-select" id="dt-save-nb-target">' + opts + '</select><textarea class="dt-textarea" id="dt-save-nb-text" rows="6">' + esc(msg.text) + '</textarea><div class="dt-note">来源：Tutor · Chat</div><div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm" onclick="DTWorkspace.confirmSaveChat()">SAVE 保存</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.confirmSaveChat(true)">SAVE &amp; MAKE CARDS 保存并生成</button></div></div>');
    } catch (e) { toast('读取笔记本失败：' + e.message, 'error'); }
  }
  async function confirmSaveChat(makeCards) {
    var p = window.__saveChatPayload || {};
    var id = (document.getElementById('dt-save-nb-target') || {}).value || '';
    var title = (document.getElementById('dt-save-nb-title') || {}).value || '';
    var text = (document.getElementById('dt-save-nb-text') || {}).value || '';
    if (!id || !title.trim() || !text.trim()) { toast('标题和内容不能为空', 'error'); return; }
    try {
      await dtApi('/api/notebooks/actions/add-record', { method: 'POST', body: JSON.stringify({ notebook_ids: [id], record_type: 'chat', title: title.trim(), summary: text.trim().slice(0, 300), user_query: p.userQuery || title.trim(), output: text.trim(), metadata: { source: 'memorylab-chat' }, kb_name: null }) });
      if (p.index != null && state.chat && state.chat.messages[p.index]) {
        state.chat.messages[p.index].saved = true;
        paintChat();
      }
      closeModal(); toast('已保存到笔记本', 'success');
      if (makeCards) openTutorCardMaker(title.trim(), text.trim(), p.userQuery || '');
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  }

  function makeCardsFromMessage(index) {
    if (!state.chat || !state.chat.messages[index]) return;
    var msg = state.chat.messages[index];
    if (!msg.saved) { saveChatToNotebook(index); return; }
    var firstUser = state.chat.messages.filter(function (m) { return m.role === 'user'; }).slice(-1)[0];
    var title = (msg.text || '').replace(/\s+/g, ' ').slice(0, 70);
    openTutorCardMaker(title, msg.text || '', firstUser ? firstUser.text : '');
  }

  async function ensureTutorDeck() {
    var res = await fetch('/api/v1/decks');
    var data = await res.json();
    var list = (data && data.data) || [];
    var found = list.filter(function (d) { return d.name === 'AI 导师' || d.name === '导师生成'; })[0];
    if (found) return found.id;
    var created = await fetch('/api/v1/decks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'AI 导师', description: 'Tutor 回答保存后生成的卡片', parentId: 0 })
    });
    var cj = await created.json();
    if (!created.ok || !cj || !cj.data) throw new Error((cj && (cj.message || cj.error)) || '创建卡组失败');
    return cj.data.id;
  }

  function renderTutorCardDraft(cards) {
    window.__tutorCardDraft = cards || [];
    var html = (cards || []).map(function (c, i) {
      return '<div class="dt-card-candidate" data-card-index="' + i + '">' +
        '<div class="dt-card-candidate-head"><b>卡片 ' + (i + 1) + '</b><label><input type="checkbox" class="dt-card-use" checked> 采用</label></div>' +
        '<input class="dt-input dt-card-front" value="' + esc(c.front || '') + '">' +
        '<textarea class="dt-textarea dt-card-back" rows="3">' + esc(c.back || '') + '</textarea>' +
        '</div>';
    }).join('');
    return html || '<div class="dt-sel-status">没有生成候选卡片。</div>';
  }

  async function openTutorCardMaker(title, text, userQuery) {
    window.__tutorCardTitle = title || '导师回答';
    modal('MAKE CARDS 生成卡片', '先生成候选卡，确认后会写入“AI 导师”卡组并进入 FSRS 复习队列。',
      '<div id="dt-card-maker-body"><div class="dt-sel-status">正在把回答拆成问答卡…</div></div>');
    try {
      var data = await mlPostJson('/api/tutor/cards', { text: text, title: title });
      var cards = (data && data.cards) || [];
      var body = document.getElementById('dt-card-maker-body');
      if (body) {
        body.innerHTML = '<div class="dt-form">' + renderTutorCardDraft(cards) +
          '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button>' +
          '<button class="btn btn-sm btn-primary" onclick="DTWorkspace.confirmTutorCards()">CREATE ' + cards.length + ' CARDS 加入复习</button></div></div>';
      }
    } catch (e) {
      var el = document.getElementById('dt-card-maker-body');
      if (el) el.innerHTML = '<div class="dt-sel-err">' + esc(e.message || String(e)) + '</div><div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE</button></div>';
    }
  }

  async function confirmTutorCards() {
    var rows = Array.prototype.slice.call(document.querySelectorAll('.dt-card-candidate'));
    var cards = [];
    rows.forEach(function (row) {
      var use = row.querySelector('.dt-card-use');
      if (!use || !use.checked) return;
      var front = (row.querySelector('.dt-card-front') || {}).value || '';
      var back = (row.querySelector('.dt-card-back') || {}).value || '';
      if (front.trim() && back.trim()) cards.push({ front: front.trim(), back: back.trim() });
    });
    if (!cards.length) { toast('至少选择一张有效卡片', 'error'); return; }
    var buttons = document.querySelectorAll('#dt-modal-mask button');
    Array.prototype.forEach.call(buttons, function (b) { b.disabled = true; });
    try {
      var deckId = await ensureTutorDeck();
      var made = 0;
      for (var i = 0; i < cards.length; i++) {
        var r = await fetch('/api/v1/cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deckId: deckId, cardType: 'QA', front: cards[i].front, back: cards[i].back, extra: 'Tutor · ' + (window.__tutorCardTitle || '回答') })
        });
        if (!r.ok) {
          var t = await r.text();
          throw new Error('创建卡片失败：' + (t || ('HTTP ' + r.status)));
        }
        made++;
      }
      closeModal();
      toast('已生成 ' + made + ' 张卡，已进入「AI 导师」复习队列', 'success');
    } catch (e) {
      toast('生成卡片失败：' + e.message, 'error');
      Array.prototype.forEach.call(buttons, function (b) { b.disabled = false; });
    }
  }

  function setChatStatus(text) {
    if (!state.chat) return;
    state.chat.status = text || '';
    var el = document.getElementById('dt-chat-status');
    if (el) el.textContent = text || '';
  }
  function connectChat() {
    if (!state.chat) return;
    if (state.chat.socket && state.chat.socket.readyState <= 1) return;
    var proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
    var ws = new WebSocket(proto + location.host + '/dt-ws');
    state.chat.socket = ws;
    ws.onopen = function () { setChatStatus('已连接 DeepTutor · ' + (state.chat.sessionId || '新会话')); };
    ws.onclose = function () { setChatStatus('连接已断开，发送消息会重连'); };
    ws.onerror = function () { setChatStatus('无法连接 DeepTutor 服务'); };
    ws.onmessage = function (ev) {
      var d;
      try { d = JSON.parse(ev.data); } catch (e) { return; }
      if (d.session_id && !state.chat.sessionId) state.chat.sessionId = d.session_id;
      if (d.workspace_id) state.chat.workspaceId = d.workspace_id;
      collectChatGenerated(d);
      if (d.type === 'session') { if (d.session_id) state.chat.sessionId = d.session_id; setChatStatus('会话 ' + d.session_id); return; }
      if (d.type === 'content' && d.content) {
        var last = state.chat.messages[state.chat.messages.length - 1];
        if (!last || last.role !== 'assistant') { state.chat.messages.push({ role: 'assistant', text: d.content }); }
        else last.text += d.content;
        paintChat(); return;
      }
      if (d.type === 'progress') { if (d.content) setChatStatus(d.content); return; }
      if (d.type === 'stage_start') { setChatStatus((d.source || 'DeepTutor') + ' · ' + (d.stage || '处理中')); return; }
      if (d.type === 'result' && d.content) {
        var la = state.chat.messages[state.chat.messages.length - 1];
        if (!la || la.role !== 'assistant') state.chat.messages.push({ role: 'assistant', text: d.content });
        else if (la.text.indexOf(d.content) < 0) la.text += d.content;
        paintChat(); return;
      }
      if (d.type === 'error') {
        state.chat.busy = false;
        state.chat.messages.push({ role: 'sys', text: 'ERROR: ' + (d.content || 'DeepTutor 请求失败') });
        setChatStatus('请求失败'); paintChat(); return;
      }
      if (d.type === 'done' || (d.metadata && d.metadata.turn_terminal)) {
        state.chat.busy = false; setChatStatus('就绪'); paintChat();
        var doneMsg = state.chat.messages[state.chat.messages.length - 1];
        if (doneMsg && doneMsg.role === 'assistant') {
          var lastQ = '';
          for (var qk = state.chat.messages.length - 1; qk >= 0; qk--) {
            if (state.chat.messages[qk] && state.chat.messages[qk].role === 'user') { lastQ = state.chat.messages[qk].text || ''; break; }
          }
          // Native DeepTutor visualizations arrive as a fenced <svg> block and
          // render directly; rewriting or sending them to the docs planner
          // would duplicate/damage the diagram.
          if (!isRawSvgAnswer(doneMsg.text)) {
            requestTutorRewrite(doneMsg);
            requestTutorFigures(doneMsg, userWantsTutorFigure(lastQ) || isCanvasFallback(doneMsg.text));
          }
        }
      }
    };
  }

  // ------------------------------------------------------------
  // Tutor chat attachments: base64 goes into the same WS turn so
  // DeepTutor can read it; the original file is also sent to a KB
  // so later sessions can retrieve it.
  // ------------------------------------------------------------
  function chatAttachmentId() {
    return 'att_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }
  function fmtBytes(n) {
    n = Number(n || 0);
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + ' KB';
    return (n / 1024 / 1024).toFixed(1) + ' MB';
  }
  function chatFileMime(name) {
    var ext = String(name || '').split('.').pop().toLowerCase();
    var map = {pdf:'application/pdf', doc:'application/msword', docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ppt:'application/vnd.ms-powerpoint', pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      md:'text/markdown', markdown:'text/markdown', txt:'text/plain', epub:'application/epub+zip',
      png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', webp:'image/webp', gif:'image/gif'};
    return map[ext] || 'application/octet-stream';
  }
  function readChatFileBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var raw = String(reader.result || '');
        var cut = raw.indexOf(',');
        resolve(cut >= 0 ? raw.slice(cut + 1) : raw);
      };
      reader.onerror = function () { reject(reader.error || new Error('读取附件失败')); };
      reader.readAsDataURL(file);
    });
  }
  function attachmentOpenUrl(a) {
    if (!a) return '';
    if (a.url) {
      var u = String(a.url);
      if (/^(https?:|data:|blob:)/i.test(u)) return u;
      if (u.indexOf('/dt-api/') === 0) return u;
      return '/dt-api' + (u.charAt(0) === '/' ? '' : '/') + u;
    }
    if (a.base64 && /^image\//i.test(a.mime_type || '')) return 'data:' + (a.mime_type || 'image/png') + ';base64,' + a.base64;
    if (a.workspace_item_id && (a.workspace_id || (state.chat && state.chat.workspaceId))) {
      var wid = a.workspace_id || state.chat.workspaceId;
      return '/dt-api/files/workspace-items/' + encodeURIComponent(wid) + '/' + encodeURIComponent(a.workspace_item_id);
    }
    return '';
  }
  function attachmentChipHtml(a, pending) {
    var name = a.filename || a.name || 'attachment';
    var status = a.kbStatus || (a._uploading ? '上传知识库…' : '');
    var cls = /失败|error/i.test(status) ? ' is-err' : (/已送索引|已索引|已归档/.test(status) ? ' is-ok' : '');
    var open = attachmentOpenUrl(a);
    var thumbSrc = a.type === 'image' ? (attachmentOpenUrl(a) || a.previewUrl || '') : '';
    var thumb = a.type === 'image' && thumbSrc ? '<img class="dt-attach-thumb" src="' + esc(thumbSrc) + '" alt="">' : '';
    var html = '<span class="dt-attach-chip" data-att-id="' + esc(a.id) + '">' +
      thumb +
      '<span class="dt-attach-name" title="' + esc(name) + '">' + esc(name) + '</span>' +
      '<small>' + esc(fmtBytes(a.size)) + '</small>' +
      (status ? '<span class="dt-attach-status' + cls + '">' + esc(status) + '</span>' : '') +
      (open ? '<a class="dt-attach-open" href="' + esc(open) + '" target="_blank" rel="noopener">OPEN</a>' : '') +
      (!pending && a.type !== 'image' && !/已送索引/.test(status) && !a._uploading ? '<button class="dt-attach-index" onclick="DTWorkspace.indexChatAttachment(\'' + esc(a.id) + '\')">INDEX 索引</button>' : '') +
      (pending ? '<button class="dt-attach-x" title="移除" onclick="DTWorkspace.removeChatAttachment(\'' + esc(a.id) + '\')">×</button>' : '') +
      '</span>';
    return html;
  }
  function paintChatPending() {
    var el = document.getElementById('dt-chat-pending');
    if (!el || !state.chat) return;
    var list = state.chat.attachments || [];
    el.innerHTML = list.map(function (a) { return attachmentChipHtml(a, true); }).join('');
  }
  async function loadChatKbs() {
    var sel = document.getElementById('dt-chat-kb');
    if (!sel || !state.chat) return;
    if (!state.chat.kb) {
      try { state.chat.kb = localStorage.getItem('memoryLab.chat.kb') || '__tutor__'; } catch (e) { state.chat.kb = '__tutor__'; }
    }
    var names = [];
    try {
      var data = await dtApi('/api/knowledge-bases');
      var list = Array.isArray(data) ? data : [];
      names = list.map(function (k) { return k.name || k.kb_name || k.id; }).filter(Boolean);
    } catch (e) {}
    if (state.chat.kb !== '__tutor__' && names.indexOf(state.chat.kb) < 0) state.chat.kb = '__tutor__';
    var html = '<option value="__tutor__">Tutor 附件（自动索引）</option>';
    names.forEach(function (n) { html += '<option value="' + esc(n) + '">' + esc(n) + '</option>'; });
    sel.innerHTML = html;
    sel.value = state.chat.kb || '__tutor__';
    var note = document.getElementById('dt-chat-kb-note');
    if (note) {
      var ready = await chatEmbeddingReady();
      note.textContent = ready ? '附件进入当前对话工作区，并同步索引到所选知识库' : '附件会进入工作区并归档到知识库；未配置 Embedding 时暂不建向量索引';
      note.style.color = ready ? '' : 'var(--accent)';
    }
  }
  function setChatKb(value) {
    if (!state.chat) return;
    state.chat.kb = value || '__tutor__';
    try { localStorage.setItem('memoryLab.chat.kb', state.chat.kb); } catch (e) {}
  }
  function setChatClean(on) {
    if (!state.chat) return;
    state.chat.clean = !!on;
    try { localStorage.setItem('memoryLab.chat.clean', state.chat.clean ? '1' : '0'); } catch (e) {}
    if (state.chat.clean) ensureCleanPersona();
  }
  async function ensureCleanPersona() {
    if (!state.chat) return false;
    if (state.chat.personaReady) return true;
    if (state.chat._personaPromise) return state.chat._personaPromise;
    state.chat._personaPromise = (async function () {
      try {
        var list = await dtApi('/api/personas');
        var exists = ((list && list.personas) || []).some(function (p) { return p && p.name === CLEAN_PERSONA_NAME; });
        var body = JSON.stringify({ name: CLEAN_PERSONA_NAME, description: CLEAN_PERSONA_DESC, content: CLEAN_PERSONA });
        if (exists) {
          await dtApi('/api/personas/' + encodeURIComponent(CLEAN_PERSONA_NAME), { method: 'PUT', body: JSON.stringify({ description: CLEAN_PERSONA_DESC, content: CLEAN_PERSONA }) });
        } else {
          await dtApi('/api/personas', { method: 'POST', body: body });
        }
        state.chat.personaReady = true;
        return true;
      } catch (e) {
        state.chat.personaReady = false;
        return false;
      } finally {
        state.chat._personaPromise = null;
      }
    })();
    return state.chat._personaPromise;
  }
  function chooseChatAttachments() {
    var input = document.getElementById('dt-chat-file');
    if (input) input.click();
  }
  function chooseChatImages() {
    var input = document.getElementById('dt-image-file');
    if (input) input.click();
  }
  function chatImagesSelected(input) {
    return chatFilesSelected(input);
  }
  async function chatFilesSelected(input) {
    if (!input || !input.files) return;
    var files = Array.prototype.slice.call(input.files);
    input.value = '';
    await addChatFiles(files);
  }
  async function addChatFiles(files) {
    if (!state.chat) return;
    if (!state.chat.attachments) state.chat.attachments = [];
    if (!state.chat.maxFileBytes) state.chat.maxFileBytes = 20 * 1024 * 1024;
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      if (state.chat.attachments.length >= 5) { toast('一次最多 5 个附件', 'error'); break; }
      if (f.size > state.chat.maxFileBytes) { toast('附件超过 20MB：' + f.name, 'error'); continue; }
      var mime = f.type || chatFileMime(f.name);
      var isImage = /^image\//i.test(mime) || /\.(png|jpe?g|webp|gif)$/i.test(f.name);
      var a = { id: chatAttachmentId(), file: f, filename: f.name, name: f.name, size: f.size,
        mime_type: mime, type: isImage ? 'image' : 'file',
        previewUrl: isImage ? URL.createObjectURL(f) : '',
        base64: '', kbStatus: isImage ? '仅对话 · 图片' : '读取中…' };
      state.chat.attachments.push(a);
      paintChatPending();
      try {
        a.base64 = await readChatFileBase64(f);
        if (isImage) {
          a.kbStatus = '仅对话 · 图片';
          paintChatPending();
        } else {
          a.kbStatus = '待索引';
          paintChatPending();
          uploadAttachmentToKb(a);
        }
      } catch (e) {
        a.kbStatus = '读取失败：' + e.message;
        paintChatPending();
      }
    }
  }
  async function chatPasteHandler(e) {
    if (!state.chat || !e.clipboardData) return;
    var items = e.clipboardData.items || [];
    var files = [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].kind === 'file' && /^image\//i.test(items[i].type || '')) {
        var f = items[i].getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length) { e.preventDefault(); await addChatFiles(files); }
  }
  function removeChatAttachment(id) {
    if (!state.chat) return;
    state.chat.attachments = (state.chat.attachments || []).filter(function (a) { return a.id !== id; });
    paintChatPending();
  }
  async function ensureChatKb() {
    if (!state.chat) throw new Error('聊天未初始化');
    if (state.chat.kb && state.chat.kb !== '__tutor__') return state.chat.kb;
    var data = await dtApi('/api/knowledge-bases');
    var list = Array.isArray(data) ? data : [];
    var name = 'Tutor 附件';
    var found = list.some(function (k) { return (k.name || k.kb_name) === name; });
    if (!found) {
      var fd = new FormData();
      fd.append('name', name);
      fd.append('rag_provider', 'llamaindex');
      await dtApi('/api/knowledge-bases', { method: 'POST', body: fd });
    }
    state.chat.kb = name;
    try { localStorage.setItem('memoryLab.chat.kb', name); } catch (e) {}
    var sel = document.getElementById('dt-chat-kb');
    if (sel) {
      if (!Array.prototype.some.call(sel.options, function (o) { return o.value === name; })) {
        var opt = document.createElement('option'); opt.value = name; opt.textContent = name; sel.appendChild(opt);
      }
      sel.value = name;
    }
    return name;
  }
  async function attachmentBlob(a) {
    if (a.file) return a.file;
    if (a.blob) return a.blob;
    if (a.base64) {
      var bin = atob(a.base64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      a.blob = new Blob([bytes], { type: a.mime_type || chatFileMime(a.filename) });
      return a.blob;
    }
    var url = attachmentOpenUrl(a);
    if (!url) throw new Error('没有可读取的文件地址');
    var resp = await fetch(url);
    if (!resp.ok) throw new Error('读取产出文件失败 HTTP ' + resp.status);
    a.blob = await resp.blob();
    return a.blob;
  }
  async function uploadAttachmentToKb(a) {
    if (!a || a._uploading) return;
    if (a.type === 'image') { a.kbStatus = '仅对话 · 图片'; paintChatPending(); paintChat(); return; }
    a._uploading = true;
    a.kbStatus = '准备上传知识库…';
    paintChatPending();
    try {
      var kb = await ensureChatKb();
      var blob = await attachmentBlob(a);
      a.kb = kb;
      a.kbStatus = '上传知识库…';
      paintChatPending();
      var fd = new FormData();
      fd.append('files', blob, a.filename || a.name || 'attachment');
      fd.append('rel_paths', a.filename || a.name || 'attachment');
      await dtApi('/api/knowledge-bases/' + encodeURIComponent(kb) + '/upload', { method: 'POST', body: fd });
      var ready = await chatEmbeddingReady();
      a.kbStatus = ready ? ('已送索引 · ' + kb) : '已归档 · 未配置Embedding';
    } catch (e) {
      a.kbStatus = '索引失败：' + e.message;
    }
    a._uploading = false;
    paintChatPending();
    paintChat();
  }
  async function indexChatAttachment(id) {
    if (!state.chat) return;
    var a = (state.chat.generated || []).filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    await uploadAttachmentToKb(a);
    paintChat();
  }
  async function chatEmbeddingReady() {
    if (state.chat && state.chat._embeddingReady !== undefined) return state.chat._embeddingReady;
    var ready = false;
    try {
      var st = await dtApi('/api/system/status');
      var e = (st && st.embeddings) || {};
      ready = e.status === 'configured';
    } catch (e) {}
    if (state.chat) state.chat._embeddingReady = ready;
    return ready;
  }
  function chatAttachmentFromEvent(a) {
    if (!a || typeof a !== 'object') return null;
    var filename = a.filename || a.name || a.title || '';
    if (!filename) return null;
    if (!a.base64 && !a.url && !a.workspace_item_id) return null;
    var id = a.id || ('gen_' + filename + '_' + (a.workspace_item_id || a.url || ''));
    return { id: String(id), filename: String(filename), name: String(filename), size: a.size_bytes || a.size || 0,
      mime_type: a.mime_type || a.mimeType || chatFileMime(filename), base64: a.base64 || '', url: a.url || '',
      workspace_id: a.workspace_id || '', workspace_item_id: a.workspace_item_id || '',
      type: /^image\//i.test(a.mime_type || a.mimeType || '') ? 'image' : 'file',
      previewUrl: /^image\//i.test(a.mime_type || a.mimeType || '') ? ((a.url || '') || (a.base64 ? ('data:' + (a.mime_type || 'image/png') + ';base64,' + a.base64) : '')) : '',
      generated: true, kbStatus: '' };
  }
  function collectChatGenerated(d) {
    if (!state.chat) return [];
    var found = [];
    var m = d.metadata || {};
    var lists = [m.workspace_items, m.artifacts, m.files, m.attachments, d.workspace_items, d.artifacts, d.files, d.output_files];
    if (d.artifact) lists.push([d.artifact]);
    if (d.result && typeof d.result === 'object') lists = lists.concat([d.result.workspace_items, d.result.artifacts, d.result.attachments, d.result.files, d.result.output_files]);
    if (Array.isArray(d.attachments)) lists.push(d.attachments.filter(function (a) { return a && (a.generated || a.workspace_item_id); }));
    lists.forEach(function (list) {
      if (!Array.isArray(list)) return;
      list.forEach(function (raw) {
        var a = chatAttachmentFromEvent(raw);
        if (!a) return;
        if ((state.chat.generated || []).some(function (x) { return x.id === a.id || (x.filename === a.filename && x.url === a.url); })) return;
        found.push(a);
      });
    });
    if (!found.length) return [];
    state.chat.generated = state.chat.generated || [];
    state.chat.generated = state.chat.generated.concat(found);
    var last = state.chat.messages[state.chat.messages.length - 1];
    if (!last || last.role !== 'assistant') {
      last = { role: 'assistant', text: '', attachments: [] };
      state.chat.messages.push(last);
    }
    last.attachments = (last.attachments || []).concat(found);
    found.forEach(function (a) {
      if (/\.(pdf|docx?|pptx?|md|markdown|txt|epub)$/i.test(a.filename)) uploadAttachmentToKb(a);
    });
    paintChat();
    return found;
  }

  async function sendChat() {
    if (!state.chat || state.chat.busy) return;
    var input = document.getElementById('dt-chat-text');
    var text = input ? input.value.trim() : '';
    var atts = (state.chat.attachments || []).slice();
    if (!text && !atts.length) return;
    if (atts.some(function (a) { return !a.base64; })) { toast('附件还在读取，请稍等一秒再发送', 'error'); return; }
    if (!text) text = '请读取并分析我附上的文件，给出要点、结构和可执行的下一步。';
    input.value = '';
    state.chat.messages.push({ role: 'user', text: text, attachments: atts });
    state.chat.busy = true;
    setChatStatus('DeepTutor 思考中…');
    paintChat();
    connectChat();
    var clean = state.chat.clean !== false;
    if (clean && !state.chat.personaReady) {
      setChatStatus('准备简洁讲解风格…');
      var ready = await ensureCleanPersona();
      if (!ready) toast('简洁风格未准备好，先按普通风格回答', 'error');
    }
    var kb = state.chat.kb && state.chat.kb !== '__tutor__' ? state.chat.kb : '';
    var send = function () {
      if (!state.chat.socket || state.chat.socket.readyState !== 1) { setChatStatus('正在连接…'); setTimeout(send, 500); return; }
      var turn = {
        type: 'start_turn', protocol_version: '2.0', content: text, capability: state.chat.mode || 'chat',
        session_id: state.chat.sessionId || null, language: 'Chinese',
        attachments: atts.map(function (a) {
          return { type: a.type || 'file', filename: a.filename, base64: a.base64, mime_type: a.mime_type || chatFileMime(a.filename) };
        }),
        knowledge_bases: kb ? [kb] : []
      };
      if (clean && state.chat.personaReady) turn.persona = CLEAN_PERSONA_NAME;
      if (state.chat.masteryPathId) { turn.mastery_path_id = state.chat.masteryPathId; turn.mastery_session_mode = 'study'; turn.workspace_mode = 'mastery'; }
      state.chat.socket.send(JSON.stringify(turn));
    };
    state.chat.attachments = [];
    paintChatPending();
    send();
  }
  function setChatMode(mode) {
    if (!state.chat) state.chat = { messages: [], sessionId: null, socket: null, busy: false, status: '', mode: 'chat' };
    state.chat.mode = mode || 'chat';
    if (state.chat.mode !== 'mastery_path') state.chat.masteryPathId = null;
    document.querySelectorAll('#dt-chat-modes [data-dt-mode]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-dt-mode') === state.chat.mode);
    });
    var input = document.getElementById('dt-chat-text');
    if (input) input.placeholder = state.chat.mode === 'research' ? '输入研究问题、论文主题或需要核实的观点…' : state.chat.mode === 'visualize' ? '描述要生成的图表、关系图或可视化…' : state.chat.mode === 'solve' ? '输入题目，DeepTutor 会展示推理与步骤…' : state.chat.mode === 'explain' ? '输入概念，让导师拆解…' : '问课程、题目、文档，或让它制定学习路径…';
  }
  function openChatMode(mode) {
    window.__dtPendingMode = mode;
    if (location.hash === '#dt-tutor') {
      setChatMode(mode);
    } else {
      location.hash = '#dt-tutor';
    }
  }
  function newChat() {
    if (state.chat && state.chat.socket) { try { state.chat.socket.close(); } catch (e) {} }
    var keepKb = state.chat ? state.chat.kb : '';
    state.chat = { messages: [], sessionId: null, socket: null, busy: false, status: '新会话', mode: 'chat', masteryPathId: null, attachments: [], generated: [], kb: keepKb };
    var content = document.getElementById('dt-content');
    if (content) tutor(content);
  }

  async function learning(content) {
    var res = await Promise.allSettled([
      dtApi('/api/mastery-paths/topics'),
      dtApi('/api/books'),
      dtApi('/api/reading/workspaces')
    ]);
    var topics = (res[0].status === 'fulfilled' && res[0].value.topics) || [];
    var books = (res[1].status === 'fulfilled' && res[1].value.books) || [];
    var readings = (res[2].status === 'fulfilled' && res[2].value.workspaces) || [];
    content.innerHTML = '<div class="dt-actions" style="justify-content:flex-end;margin-bottom:8px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newMastery()">NEW PATH 新建路径</button></div>' +
      '<div class="dt-two">' +
      card('MASTERY PATH 掌握路径', topics.length ? '<div class="dt-list" style="padding:6px 14px;">' + topics.map(function (t) {
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(t.name || t.title || t.topic) + '</b><small>' + esc((t.metadata && t.metadata.goal) || t.status || '') + '</small></div><button class="btn btn-sm" onclick="DTWorkspace.openMastery(\'' + esc(t.path_id || t.id) + '\')">OPEN</button></div>';
      }).join('') + '</div>' : empty('还没有掌握路径')) +
      card('BOOKS 书', books.length ? '<div class="dt-list" style="padding:6px 14px;">' + books.map(function (b) {
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(b.title || b.name) + '</b><small>' + esc(b.status || '') + '</small></div><button class="btn btn-sm" onclick="DTWorkspace.openBook(\'' + esc(b.id) + '\')">OPEN</button></div>';
      }).join('') + '</div>' : empty('还没有学习书')) +
      '</div>' +
      card('READING 阅读', readings.length ? '<div class="dt-list" style="padding:6px 14px;">' + readings.map(function (w) {
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(w.title || w.name) + '</b><small>' + esc(w.description || '') + '</small></div><button class="btn btn-sm" onclick="DTWorkspace.openReading(\'' + esc(w.workspace_id || w.id) + '\')">OPEN</button></div>';
      }).join('') + '</div>' : empty('还没有阅读工作区')) +
      '<div class="dt-note">Mastery Path、Book、Reading 现在都可以从各自的 STUDY 子页创建并打开。</div>';
  }


  async function books(content) {
    var data = await dtApi('/api/books');
    var list = (data && data.books) || [];
    content.innerHTML = card('BOOKS 学习书',
      '<div style="padding:12px 14px;"><div class="dt-actions"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newBook()">NEW BOOK 新建书</button><button class="btn btn-sm" onclick="DTWorkspace.go(\'books\')">REFRESH 刷新</button></div>' +
      (list.length ? '<div class="dt-list" style="margin-top:10px;">' + list.map(function (b) {
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(b.title || b.name || b.id) + '</b><small>' + esc(b.status || 'draft') + ' · ' + (b.chapter_count || 0) + ' chapters · ' + (b.page_count || 0) + ' pages</small></div><button class="btn btn-sm" onclick="DTWorkspace.openBook(\'' + esc(b.id) + '\')">OPEN 打开</button></div>';
      }).join('') + '</div>' : empty('还没有学习书。新建时输入主题，DeepTutor 会先生成书籍提案。')) + '</div>');
  }
  async function newBook() {
    var kbs = [];
    try { var d = await dtApi('/api/knowledge-bases'); kbs = Array.isArray(d) ? d : []; } catch (e) {}
    var kbOpts = kbs.map(function (k) { var n = k.name || k.kb_name || k.id; return '<option value="' + esc(n) + '">' + esc(n) + '</option>'; }).join('');
    modal('NEW BOOK 新建学习书', '输入主题；可选择一个知识库作为来源。生成提案后可确认并编译。',
      '<div class="dt-form"><input class="dt-input" id="dt-book-intent" placeholder="例如：两周掌握 Java 集合框架"><textarea class="dt-textarea" id="dt-book-desc" rows="2" placeholder="补充范围/目标（可选）"></textarea>' +
      '<select class="dt-select" id="dt-book-kb"><option value="">不指定知识库</option>' + kbOpts + '</select>' +
      '<select class="dt-select" id="dt-book-depth"><option value="quick">QUICK 快速</option><option value="standard" selected>STANDARD 标准</option><option value="deep">DEEP 深入</option></select>' +
      '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createBook()">CREATE 生成提案</button></div></div>');
  }
  async function createBook() {
    var intent = (document.getElementById('dt-book-intent') || {}).value || '';
    var extra = (document.getElementById('dt-book-desc') || {}).value || '';
    var kb = (document.getElementById('dt-book-kb') || {}).value || '';
    var depth = (document.getElementById('dt-book-depth') || {}).value || 'standard';
    if (!intent.trim()) { toast('请输入书的主题', 'error'); return; }
    var payload = { source_refs: [], user_intent: (intent + (extra ? '\n' + extra : '')).trim(), language: 'zh', fallback_language: 'zh', depth: depth, knowledge_bases: kb ? [kb] : [] };
    try {
      toast('正在生成书籍提案…', 'success');
      var r = await dtApi('/api/books', { method: 'POST', body: JSON.stringify(payload) });
      closeModal();
      var b = r.book || r;
      var proposal = r.proposal || b.proposal || {};
      openBookProposal(b, proposal);
    } catch (e) { toast('创建失败：' + e.message, 'error'); }
  }
  function openBookProposal(book, proposal) {
    var id = book.id;
    var rev = book.revision || 1;
    var p = proposal || {};
    modal('BOOK PROPOSAL 书籍提案', '确认标题和范围后开始生成目录。',
      '<div class="dt-form"><div class="dt-book-title">' + esc(p.title || book.title || '') + '</div><div class="dt-note" style="margin:6px 0 10px;">' + esc(p.description || book.description || '') + '</div>' +
      '<div class="dt-note">范围：' + esc(p.scope || '') + '</div><div class="dt-note">预计章节：' + (p.estimated_chapters || book.chapter_count || 3) + '</div>' +
      '<div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.confirmBookProposal(\'' + esc(id) + '\',' + rev + ')">CONFIRM & BUILD 确认</button></div></div>');
  }
  async function openProposalById(id) {
    try {
      var r = await dtApi('/api/books/' + encodeURIComponent(id));
      var b = r.book || r;
      openBookProposal(b, b.proposal || {});
    } catch (e) { toast('读取提案失败：' + e.message, 'error'); }
  }
  async function confirmBookProposal(id, rev) {
    try {
      toast('正在生成目录…', 'success');
      await dtApi('/api/books/confirm-proposal', { method: 'POST', body: JSON.stringify({ book_id: id, proposal: null, expected_revision: rev }) });
      toast('目录已生成，正在打开…', 'success');
      setTimeout(function () { DTWorkspace.openBook(id); }, 1200);
    } catch (e) { toast('确认失败：' + e.message, 'error'); }
  }
  async function openBook(id) {
    try {
      var r = await dtApi('/api/books/' + encodeURIComponent(id));
      var b = r.book || r;
      var spine = r.spine || b.spine || r;
      var chapters = (spine && (spine.chapters || spine.nodes)) || [];
      var allPages = r.pages || [];
      var pages = allPages;
      var byChapter = {};
      allPages.forEach(function (pg) { (byChapter[pg.chapter_id || pg.chapterId || ''] = byChapter[pg.chapter_id || pg.chapterId || ''] || []).push(pg); });
      chapters.forEach(function (ch) { ch.pages = (ch.pages && ch.pages.length) ? ch.pages : (byChapter[ch.id] || []); });
      var body = '<div class="dt-note">' + esc(b.description || '') + '</div><div class="dt-actions" style="margin:8px 0;"><span class="dt-pill">' + esc(b.status || 'draft') + '</span><span class="dt-pill">' + (b.chapter_count || chapters.length || 0) + ' CHAPTERS</span><span class="dt-pill">' + (b.page_count || pages.length || 0) + ' PAGES</span></div>';
      if (chapters.length) {
        body += '<div class="dt-list">' + chapters.map(function (ch) {
          var chPages = ch.pages || [];
          return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(ch.title || ch.name || 'Chapter') + '</b><small>' + chPages.length + ' pages</small></div><div class="dt-actions">' + chPages.map(function (pg) { return '<button class="btn btn-sm" onclick="DTWorkspace.openBookPage(\'' + esc(id) + '\',\'' + esc(pg.id || pg.page_id) + '\')">' + esc(pg.title || 'PAGE') + '</button>'; }).join('') + '</div></div>';
        }).join('') + '</div>';
      } else if (pages.length) {
        body += '<div class="dt-list">' + pages.map(function (pg) { return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(pg.title || 'Page') + '</b></div><button class="btn btn-sm" onclick="DTWorkspace.openBookPage(\'' + esc(id) + '\',\'' + esc(pg.id || pg.page_id) + '\')">OPEN</button></div>'; }).join('') + '</div>';
      } else {
        body += '<div class="dt-empty">这本书还没有目录/页面。</div>';
        if (b.status === 'draft' || b.proposal) body += '<div class="dt-actions" style="margin-top:8px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.openProposalById(\'' + esc(id) + '\')">VIEW PROPOSAL 查看提案</button></div>';
        else body += '<div class="dt-actions" style="margin-top:8px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.buildBookSpine(\'' + esc(id) + '\',' + (b.revision || 1) + ')">BUILD 生成目录</button></div>';
      }
      body += '<div class="dt-actions" style="margin-top:10px;">' + ((b.page_count || 0) === 0 ? '<button class="btn btn-sm btn-primary" onclick="DTWorkspace.buildBookSpine(\'' + esc(id) + '\',' + (b.revision || 1) + ')">BUILD / COMPILE 编译</button>' : '') + '<button class="btn btn-sm" onclick="DTWorkspace.saveTextToNotebook(\'' + esc(b.title || 'Book') + '\',\'' + esc((b.description || '') + '\n\n状态：' + (b.status || '') + '\n章节：' + (b.chapter_count || 0)) + '\',\'co_writer\')">SAVE TO NOTEBOOK 保存</button><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE</button></div>';
      modal(b.title || 'BOOK', '学习书', body);
    } catch (e) { toast('读取书籍失败：' + e.message, 'error'); }
  }
  async function buildBookSpine(id, rev) {
    try {
      toast('正在生成目录…', 'success');
      await dtApi('/api/books/confirm-spine', { method: 'POST', body: JSON.stringify({ book_id: id, spine: null, auto_compile: true, expected_revision: rev }) });
      toast('目录已生成', 'success');
      setTimeout(function () { DTWorkspace.openBook(id); }, 1200);
    } catch (e) { toast('生成目录失败：' + e.message, 'error'); }
  }
  async function openBookPage(bookId, pageId) {
    try {
      var r = await dtApi('/api/books/' + encodeURIComponent(bookId) + '/pages/' + encodeURIComponent(pageId));
      var page = r.page || r;
      var text = page.markdown || page.content || '';
      if (!text && page.blocks) text = page.blocks.map(function (b) {
        var pld = b.payload || {};
        var val = pld.content || pld.markdown || pld.text || (pld.code && pld.code.content) || b.content || b.text || '';
        if (b.type === 'concept_graph' && pld.chapter_index) val = pld.chapter_index.map(function (x) { return (x.order ? x.order + '. ' : '') + (x.title || ''); }).join('\n');
        if (!val && b.type === 'quiz') val = pld.question || '';
        return (b.title ? '## ' + b.title + '\n' : '') + val;
      }).filter(function (x) { return x.trim(); }).join('\n\n');
      modal(page.title || 'BOOK PAGE', '阅读页', '<div class="dt-book-page">' + esc(text || '这一页还没有内容。') + '</div><div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm" onclick="DTWorkspace.saveTextToNotebook(\'' + esc(page.title || 'Book page') + '\',\'' + esc(text) + '\',\'co_writer\')">SAVE TO NOTEBOOK</button><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE</button></div>');
      if (window.NewLearningMonitor) window.NewLearningMonitor.startDoc({ source: 'book', title: page.title || 'Book page' });
    } catch (e) { toast('读取页面失败：' + e.message, 'error'); }
  }

  async function reading(content) {
    var data = await dtApi('/api/reading/workspaces');
    var list = (data && data.workspaces) || [];
    content.innerHTML = card('READING 阅读',
      '<div style="padding:12px 14px;"><div class="dt-actions"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newReading()">NEW WORKSPACE 新建阅读区</button><button class="btn btn-sm" onclick="DTWorkspace.go(\'reading\')">REFRESH 刷新</button></div>' +
      (list.length ? '<div class="dt-list" style="margin-top:10px;">' + list.map(function (w) {
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(w.title || w.name || w.workspace_id) + '</b><small>' + esc(w.description || '') + ' · ' + ((w.tabs || []).length) + ' materials</small></div><button class="btn btn-sm" onclick="DTWorkspace.openReading(\'' + esc(w.workspace_id || w.id) + '\')">OPEN 打开</button></div>';
      }).join('') + '</div>' : empty('还没有阅读工作区。新建后可以上传材料并创建阅读会话。')) + '</div>');
  }
  function newReading() {
    modal('NEW READING WORKSPACE 新建阅读区', '一个工作区可以放多份材料。',
      '<div class="dt-form"><input class="dt-input" id="dt-read-title" placeholder="例如：计算机网络教材"><textarea class="dt-textarea" id="dt-read-desc" rows="2" placeholder="说明（可选）"></textarea><div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createReading()">CREATE 创建</button></div></div>');
  }
  async function createReading() {
    var title = (document.getElementById('dt-read-title') || {}).value || '';
    var desc = (document.getElementById('dt-read-desc') || {}).value || '';
    if (!title.trim()) { toast('请输入标题', 'error'); return; }
    try { await dtApi('/api/reading/workspaces', { method: 'POST', body: JSON.stringify({ title: title.trim(), description: desc.trim() }) }); closeModal(); toast('阅读区已创建', 'success'); go('reading'); }
    catch (e) { toast('创建失败：' + e.message, 'error'); }
  }
  async function openReading(id) {
    try {
      var r = await dtApi('/api/reading/workspaces/' + encodeURIComponent(id));
      var w = r.workspace || r;
      var sessions = [];
      try { var sr = await dtApi('/api/reading/workspaces/' + encodeURIComponent(id) + '/sessions'); sessions = sr.sessions || sr || []; } catch (e) {}
      var mats = w.tabs || w.materials || [];
      var body = '<div class="dt-note">' + esc(w.description || '') + '</div><div class="dt-actions" style="margin:8px 0;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.uploadReading(\'' + esc(id) + '\')">UPLOAD MATERIAL 上传材料</button><button class="btn btn-sm" onclick="DTWorkspace.createReadingSession(\'' + esc(id) + '\')">NEW SESSION 新会话</button></div>';
      body += mats.length ? '<div class="dt-list">' + mats.map(function (m) {
        var mm = m.material || m;
        var mid = mm.material_id || mm.id || m.material_id;
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(mm.title || mm.name || mid) + '</b><small>' + esc(mm.status || '') + ' · ' + esc(mm.render_mode || '') + '</small></div><button class="btn btn-sm" onclick="DTWorkspace.openReadingMaterial(\'' + esc(mid) + '\')">OPEN</button></div>';
      }).join('') + '</div>' : '<div class="dt-empty">还没有材料。上传 PDF/EPUB/TXT 开始阅读。</div>';
      if (sessions.length) body += '<div class="dt-heading">SESSIONS 阅读会话</div><div class="dt-list">' + sessions.map(function (s) { return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(s.title || s.session_id) + '</b><small>' + fmtDate(s.updated_at) + '</small></div><span class="dt-pill">READING</span></div>'; }).join('') + '</div>';
      body += '<div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm" onclick="DTWorkspace.saveTextToNotebook(\'' + esc(w.title || 'Reading') + '\',\'' + esc('阅读区：' + (w.title || '') + '\n' + (w.description || '') + '\n材料：' + mats.length) + '\',\'reading\')">SAVE TO NOTEBOOK</button><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE</button></div>';
      modal(w.title || 'READING', '阅读工作区', body);
    } catch (e) { toast('读取阅读区失败：' + e.message, 'error'); }
  }
  function uploadReading(id) {
    var input = document.createElement('input'); input.type = 'file'; input.accept = '.pdf,.epub,.txt,.md,.docx';
    input.onchange = async function () {
      var f = input.files[0]; if (!f) return;
      var fd = new FormData(); fd.append('file', f);
      try {
        toast('正在上传并解析…', 'success');
        var resp = await fetch('/dt-api/api/reading/materials', { method: 'POST', body: fd });
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        var d = await resp.json();
        var m = d.material || d;
        var mid = m.material_id || m.id;
        await dtApi('/api/reading/workspaces/' + encodeURIComponent(id) + '/materials', { method: 'POST', body: JSON.stringify({ material_id: mid, make_active: true }) });
        toast('材料已加入', 'success'); openReading(id);
      } catch (e) { toast('上传失败：' + e.message, 'error'); }
    };
    input.click();
  }
  async function createReadingSession(id) {
    try { await dtApi('/api/reading/workspaces/' + encodeURIComponent(id) + '/sessions', { method: 'POST', body: JSON.stringify({ title: 'New reading conversation' }) }); toast('会话已创建', 'success'); openReading(id); }
    catch (e) { toast('创建会话失败：' + e.message, 'error'); }
  }
  async function openReadingMaterial(id) {
    try {
      var resp = await fetch('/dt-api/api/reading/materials/' + encodeURIComponent(id) + '/units/1');
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      var text = await resp.text();
      var html = text;
      try { var d = JSON.parse(text); html = d.text || d.html || d.content || d.markdown || text; } catch (e) {}
      modal('READING MATERIAL', '阅读材料', '<div class="dt-book-page">' + esc(html.slice(0, 12000)) + '</div><div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm" onclick="DTWorkspace.saveTextToNotebook(\'Reading material\',\'' + esc(html.slice(0, 3000)) + '\',\'reading\')">SAVE TO NOTEBOOK</button><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE</button></div>');
      if (window.NewLearningMonitor) window.NewLearningMonitor.startDoc({ source: 'reading', title: '阅读材料 #' + id });
    } catch (e) { toast('读取材料失败：' + e.message, 'error'); }
  }

  async function practice(content) {
    var sum = {};
    var entries = [];
    try { sum = await dtApi('/api/question-notebook/practice/summary'); } catch (e) {}
    try { var er = await dtApi('/api/question-notebook/entries?limit=50'); entries = er.items || []; } catch (e) {}
    content.innerHTML = card('PRACTICE 练习 / 题库',
      '<div style="padding:12px 14px;"><div class="dt-actions"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newQuestion()">NEW QUESTION 新建题目</button><button class="btn btn-sm" onclick="DTWorkspace.go(\'practice\')">REFRESH 刷新</button></div>' +
      '<div class="dt-two" style="margin-top:10px;">' +
      '<div class="dt-stat"><b>' + (sum.total || 0) + '</b><small>TOTAL 题</small></div><div class="dt-stat"><b>' + (sum.mistakes || 0) + '</b><small>MISTAKES 错题</small></div><div class="dt-stat"><b>' + (sum.due || 0) + '</b><small>DUE 到期</small></div><div class="dt-stat"><b>' + (sum.reviewed_today || 0) + '</b><small>REVIEWED 今日</small></div>' +
      '</div>' +
      (entries.length ? '<div class="dt-list" style="margin-top:10px;">' + entries.map(function (q) {
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(q.question || 'Question') + '</b><small>' + esc(q.source || '') + ' · ' + esc(q.result || 'new') + ' · v' + ((q.practice && q.practice.version) || 0) + '</small></div><button class="btn btn-sm" onclick="DTWorkspace.openPracticeQuestion(' + q.id + ')">OPEN 练习</button></div>';
      }).join('') + '</div>' : empty('题库为空。新建一道题开始练习。')) + '</div>');
  }
  function newQuestion() {
    modal('NEW QUESTION 新建题目', '保存到题库；可立即练习。',
      '<div class="dt-form"><textarea class="dt-textarea" id="dt-q-text" rows="4" placeholder="题目"></textarea><input class="dt-input" id="dt-q-answer" placeholder="正确答案"><textarea class="dt-textarea" id="dt-q-exp" rows="3" placeholder="解析（可选）"></textarea><div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createQuestion()">SAVE 保存</button></div></div>');
  }
  async function createQuestion() {
    var q = (document.getElementById('dt-q-text') || {}).value || '';
    var a = (document.getElementById('dt-q-answer') || {}).value || '';
    var e = (document.getElementById('dt-q-exp') || {}).value || '';
    if (!q.trim()) { toast('题目不能为空', 'error'); return; }
    try {
      await dtApi('/api/question-notebook/entries/upsert', { method: 'POST', body: JSON.stringify({ question_id: 'ml_' + Date.now(), question: q.trim(), correct_answer: a.trim(), explanation: e.trim(), origin_type: 'external_import', origin_ref: 'memorylab', source: 'import' }) });
      closeModal(); toast('题目已保存', 'success'); go('practice');
    } catch (e2) { toast('保存失败：' + e2.message, 'error'); }
  }
  async function openPracticeQuestion(id) {
    try {
      var r = await dtApi('/api/question-notebook/practice/questions/' + id);
      var q = r.entry || r;
      window.__practice = { id: id, version: (q.practice && q.practice.version) || 0, answer: q.correct_answer || '', explanation: q.explanation || '' };
      modal('PRACTICE 练习', esc(q.question || ''), '<div class="dt-form"><textarea class="dt-textarea" id="dt-practice-answer" rows="5" placeholder="写下你的答案"></textarea><div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE</button><button class="btn btn-sm" onclick="DTWorkspace.revealPractice()">REVEAL 查看答案</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.checkPractice(' + id + ')">CHECK 检查</button></div><div id="dt-practice-result" class="dt-note"></div></div>');
    } catch (e) { toast('读取题目失败：' + e.message, 'error'); }
  }
  function revealPractice() {
    var q = window.__practice || {};
    var el = document.getElementById('dt-practice-result');
    if (el) el.innerHTML = '<b>答案：</b>' + esc(q.answer || '') + '<br><b>解析：</b>' + esc(q.explanation || '');
    var review = document.getElementById('dt-practice-review');
    if (!review) {
      var holder = document.getElementById('dt-practice-result');
      if (holder) holder.innerHTML += '<div class="dt-actions" style="margin-top:8px;"><button class="btn btn-sm" onclick="DTWorkspace.reviewPractice(\'again\')">AGAIN</button><button class="btn btn-sm" onclick="DTWorkspace.reviewPractice(\'good\')">GOOD</button><button class="btn btn-sm" onclick="DTWorkspace.reviewPractice(\'easy\')">EASY</button></div>';
    }
  }
  async function checkPractice(id) {
    var ans = (document.getElementById('dt-practice-answer') || {}).value || '';
    try {
      var r = await dtApi('/api/question-notebook/practice/questions/' + id + '/check', { method: 'POST', body: JSON.stringify({ answer: ans }) });
      var el = document.getElementById('dt-practice-result');
      if (el) el.innerHTML = '<b>检查结果：</b>' + esc(r.correct === true ? '正确' : (r.correct === false ? '错误' : '已提交，请对照答案')) + '<div class="dt-actions" style="margin-top:8px;"><button class="btn btn-sm" onclick="DTWorkspace.revealPractice()">REVEAL 答案</button></div>';
    } catch (e) { toast('检查失败：' + e.message, 'error'); }
  }
  async function reviewPractice(rating) {
    var q = window.__practice || {};
    var ans = (document.getElementById('dt-practice-answer') || {}).value || '';
    var req = 'mlr_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    try { await dtApi('/api/question-notebook/practice/questions/' + q.id + '/review', { method: 'POST', body: JSON.stringify({ answer: ans, rating: rating, request_id: req, version: q.version || 0 }) }); toast('已记录复习', 'success'); closeModal(); go('practice'); }
    catch (e) { toast('复习失败：' + e.message, 'error'); }
  }

  async function openMastery(id) {
    try {
      var r = await dtApi('/api/mastery-paths/topics/' + encodeURIComponent(id));
      var t = r.topic || r;
      var sessions = [];
      try { var sr = await dtApi('/api/mastery-paths/topics/' + encodeURIComponent(id) + '/sessions'); sessions = sr.sessions || sr || []; } catch (e) {}
      var map = t.map || {};
      var mods = map.modules || t.modules || [];
      var body = '<div class="dt-note">' + esc(t.metadata && t.metadata.goal || t.goal || '') + '</div><div class="dt-actions" style="margin:8px 0;"><span class="dt-pill">' + (map.counts && map.counts.total || 0) + ' OBJECTIVES</span><span class="dt-pill">' + (sessions.length || 0) + ' SESSIONS</span></div>';
      if (mods.length) body += '<div class="dt-list">' + mods.map(function (m) { return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(m.name || m.title || 'Module') + '</b><small>' + esc(m.status || '') + '</small></div><span class="dt-pill">MODULE</span></div>'; }).join('') + '</div>';
      else body += '<div class="dt-empty">还没有模块。点击 STUDY 在导师中开始学习。</div>';
      if (sessions.length) body += '<div class="dt-heading">SESSIONS</div><div class="dt-list">' + sessions.map(function (s) { return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(s.title || s.session_id) + '</b><small>' + fmtDate(s.updated_at) + '</small></div></div>'; }).join('') + '</div>';
      body += '<div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.studyMastery(\'' + esc(id) + '\',\'' + esc(t.name || '') + '\')">STUDY 开始学习</button><button class="btn btn-sm" onclick="DTWorkspace.saveTextToNotebook(\'' + esc(t.name || 'Mastery Path') + '\',\'' + esc('目标：' + ((t.metadata && t.metadata.goal) || '') + '\n模块：' + mods.map(function (m) { return m.name || m.title || ''; }).join(' / ')) + '\',\'question\')">SAVE TO NOTEBOOK</button><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE</button></div>';
      modal(t.name || 'MASTERY PATH', '掌握路径', body);
    } catch (e) { toast('读取路径失败：' + e.message, 'error'); }
  }
  function studyMastery(id, name) {
    closeModal();
    if (state.chat && state.chat.socket) { try { state.chat.socket.close(); } catch (e) {} }
    state.chat = { messages: [], sessionId: null, socket: null, busy: false, status: '', mode: 'mastery_path', masteryPathId: id };
    location.hash = '#dt-tutor';
    setTimeout(function () {
      var input = document.getElementById('dt-chat-text');
      if (input) { input.value = '开始学习「' + (name || '') + '」，请先给我一个诊断问题。'; input.focus(); }
    }, 250);
  }


  var ingestState = { files: [], categories: [], docs: [], busy: false, last: null };
  var INGEST_EXT = /\.(pdf|docx?|md|markdown|txt|pptx?|epub)$/i;
  var DOCS_EXT = /\.(pdf|docx?|pptx?)$/i;

  async function ingest(content) {
    if (!ingestState.files.length && ingestState.last) {
      // keep the last import visible as a status card, but start with an empty list
    }
    content.innerHTML = card('INGEST 资料导入',
      '<div style="padding:12px 14px;">' +
        '<div class="dt-note" style="margin-bottom:10px;">选一个文件夹或文件；AI 会自动分类，然后把资料同时归档到 <b>Knowledge 知识库</b> 和 <b>Notebook 笔记</b>。PDF/Word/PPT 可同步到 DOCS 教程文档。</div>' +
        '<div class="dt-actions" style="margin-bottom:8px;">' +
          '<button class="btn btn-sm btn-primary" onclick="DTWorkspace.pickIngestFolder()">SELECT FOLDER 选择文件夹</button>' +
          '<button class="btn btn-sm" onclick="DTWorkspace.pickIngestFiles()">SELECT FILES 选择文件</button>' +
          '<button class="btn btn-sm" onclick="DTWorkspace.openIngestMaterials()">MATERIALS 资料与卡片</button>' +
        '</div>' +
        '<input type="file" id="dt-ingest-files" multiple hidden accept=".pdf,.doc,.docx,.md,.markdown,.txt,.ppt,.pptx,.epub" onchange="DTWorkspace.ingestInputChanged(this)">' +
        '<input type="file" id="dt-ingest-folder" webkitdirectory directory multiple hidden onchange="DTWorkspace.ingestInputChanged(this)">' +
        '<div class="dt-ingest-drop" id="dt-ingest-drop">' +
          '<b>DROP FILES HERE 拖拽文件到这里</b><small>也可以点上面的 SELECT FOLDER，从文件管理器选择整个文件夹。</small>' +
        '</div>' +
        '<div class="dt-actions" style="margin:10px 0 6px;">' +
          '<button class="btn btn-sm btn-primary" id="dt-ingest-ai" onclick="DTWorkspace.classifyIngest()">AI CLASSIFY 自动分类</button>' +
          '<button class="btn btn-sm" id="dt-ingest-import" onclick="DTWorkspace.importIngest()">IMPORT / ARCHIVE 归档</button>' +
          '<button class="btn btn-sm" onclick="DTWorkspace.clearIngest()">CLEAR 清空</button>' +
          '<label class="dt-inline-check"><input type="checkbox" id="dt-ingest-docs" checked> 同步到 DOCS 教程</label>' +
          '<label class="dt-inline-check"><input type="checkbox" id="dt-ingest-cards" checked> 同步生成卡片</label>' +
        '</div>' +
        '<div class="dt-note" id="dt-ingest-status"></div>' +
        '<div class="dt-note" id="dt-ingest-embed"></div>' +
        '<div id="dt-ingest-count" class="dt-note"></div>' +
        '<div id="dt-ingest-skip" class="dt-ingest-skip"></div>' +
        '<div id="dt-ingest-list"></div>' +
        '<div id="dt-ingest-materials"></div>' +
      '</div>');
    var drop = document.getElementById('dt-ingest-drop');
    if (drop) {
      drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is-over'); });
      drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
      drop.addEventListener('drop', async function (e) {
        e.preventDefault(); drop.classList.remove('is-over');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
          await ingestAddFiles(Array.from(e.dataTransfer.files), '');
        }
      });
    }
    renderIngestList();
    checkIngestEmbedding();
    renderIngestMaterials();
  }
  async function checkIngestEmbedding() {
    var el = document.getElementById('dt-ingest-embed');
    if (!el) return null;
    try {
      var st = await dtApi('/api/system/status');
      var e = (st && st.embeddings) || {};
      ingestState.embeddingReady = e.status === 'configured';
      if (!ingestState.embeddingReady) {
        el.innerHTML = '<span style="color:var(--accent);">EMBEDDING 未配置：文件仍会存入 Knowledge，但不会建立向量索引。DeepSeek 聊天 Key 不能代替 Embedding；需要单独的向量模型。 <button class="btn btn-sm" onclick="DTWorkspace.openEmbeddingSettings()">CONFIGURE 配置</button></span>';
      } else {
        el.textContent = 'EMBEDDING 已配置：知识库会自动建立索引。';
      }
      return ingestState.embeddingReady;
    } catch (e) {
      el.textContent = '无法检查 Embedding 状态：' + e.message;
      return null;
    }
  }

  function ingestInputChanged(input) {
    if (!input || !input.files) return;
    ingestAddFiles(Array.from(input.files), '');
    input.value = '';
  }
  function pickIngestFiles() {
    var el = document.getElementById('dt-ingest-files');
    if (el) el.click();
  }
  async function pickIngestFolder() {
    if (window.showDirectoryPicker) {
      try {
        var dir = await showDirectoryPicker({ mode: 'read' });
        setIngestStatus('正在扫描文件夹…', false);
        await scanIngestDirectory(dir, '');
        setIngestStatus('扫描完成', false);
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
        // fall through to webkitdirectory input when the API is unavailable
      }
    }
    var el = document.getElementById('dt-ingest-folder');
    if (el) el.click();
  }
  async function scanIngestDirectory(dir, prefix) {
    for await (var entry of dir.values()) {
      if (ingestState.files.length >= 200) { toast('最多一次导入 200 个文件', 'error'); return; }
      if (entry.kind === 'file') {
        var f = await entry.getFile();
        await ingestAddFiles([f], prefix);
      } else if (entry.kind === 'directory') {
        await scanIngestDirectory(entry, prefix ? prefix + '/' + entry.name : entry.name);
      }
    }
  }
  function ingestSupported(name) {
    return INGEST_EXT.test(name || '');
  }
  function ingestSkipReason(name, rel) {
    var low = String(name || '').toLowerCase();
    if (!ingestSupported(name)) return '不支持的格式 .' + ((name.split('.').pop() || 'unknown').toLowerCase());
    if (low === '.ds_store' || low.startsWith('~$') || low.endsWith('.tmp')) return '系统/临时文件';
    if (/(^|\/)(\.git|node_modules|__MACOSX|\.cache)(\/|$)/i.test(rel || '')) return '系统/缓存目录';
    return '';
  }
  async function ingestAddFiles(files, prefix) {
    var added = 0, skipped = 0;
    var skipInfo = [];
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var rel = prefix ? prefix + '/' + f.name : (f.webkitRelativePath || f.name);
      var reason = ingestSkipReason(f.name, rel);
      if (reason) { skipped++; skipInfo.push({ name: rel, reason: reason }); continue; }
      if (f.size > 200 * 1024 * 1024) { skipped++; skipInfo.push({ name: rel, reason: '超过 200MB' }); continue; }
      if (ingestState.files.some(function (x) { return x.relPath === rel && x.size === f.size; })) { skipped++; skipInfo.push({ name: rel, reason: '重复文件（已在列表）' }); continue; }
      if (ingestState.files.length >= 200) { skipped++; skipInfo.push({ name: rel, reason: '超过 200 个文件上限' }); break; }
      var ext = (f.name.split('.').pop() || '').toLowerCase();
      var excerpt = '';
      if (/^(md|markdown|txt)$/i.test(ext)) {
        try { excerpt = (await f.text()).slice(0, 1200); } catch (e) {}
      }
      ingestState.files.push({
        id: 'f' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        file: f, name: f.name, relPath: rel, ext: ext, size: f.size,
        excerpt: excerpt, category: '', status: '待分类', docsStatus: ''
      });
      added++;
    }
    ingestState.skipped = skipInfo;
    if (added) setIngestStatus('已加入 ' + added + ' 个文件' + (skipped ? '，跳过 ' + skipped + ' 个（原因见下）' : ''), false);
    else if (skipped) setIngestStatus('没有可导入的新文件，跳过 ' + skipped + ' 个（原因见下）', true);
    renderIngestList();
  }
  function setIngestStatus(text, error) {
    var el = document.getElementById('dt-ingest-status');
    if (el) { el.textContent = text || ''; el.style.color = error ? 'var(--accent)' : ''; }
  }
  function ingestCategoryOptions() {
    var names = ['未分类'];
    ingestState.files.forEach(function (f) { if (f.category && names.indexOf(f.category) < 0) names.push(f.category); });
    ingestState.categories.forEach(function (c) { if (c && names.indexOf(c) < 0) names.push(c); });
    return names;
  }
  function setIngestCategory(id, value) {
    var f = ingestState.files.filter(function (x) { return x.id === id; })[0];
    if (f) { f.category = value || '未分类'; renderIngestList(); }
  }
  function clearIngest() {
    if (ingestState.busy) return;
    ingestState.files = []; ingestState.categories = []; ingestState.last = null; ingestState.skipped = [];
    setIngestStatus('', false); renderIngestList();
  }
  function renderIngestList() {
    var list = document.getElementById('dt-ingest-list');
    var count = document.getElementById('dt-ingest-count');
    if (!list) return;
    if (count) {
      var cats = {};
      ingestState.files.forEach(function (f) { cats[f.category || '未分类'] = 1; });
      count.textContent = ingestState.files.length + ' 个文件 · ' + Object.keys(cats).length + ' 个分类' + (ingestState.last ? ' · 上次：' + ingestState.last : '');
    }
    var skipBox = document.getElementById('dt-ingest-skip');
    if (skipBox) {
      skipBox.innerHTML = (ingestState.skipped || []).length ? '<b>SKIPPED 跳过：</b>' + ingestState.skipped.map(function (s) { return '<div>' + esc(s.name) + ' — ' + esc(s.reason) + '</div>'; }).join('') : '';
    }
    if (!ingestState.files.length) {
      list.innerHTML = '<div class="dt-empty">还没有选择文件。点 SELECT FOLDER 从文件管理器选择整个文件夹。</div>';
      return;
    }
    var options = ingestCategoryOptions();
    list.innerHTML = '<div class="dt-list">' + ingestState.files.map(function (f) {
      var opts = options.map(function (c) { return '<option value="' + esc(c) + '"' + ((f.category || '未分类') === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('');
      return '<div class="dt-ingest-row"><div class="dt-ingest-file"><b>' + esc(f.name) + '</b><small>' + esc(f.relPath) + ' · ' + f.ext.toUpperCase() + ' · ' + Math.round(f.size / 1024) + ' KB</small>' + (f.excerpt ? '<div class="dt-ingest-excerpt">' + esc(f.excerpt.slice(0, 160)) + '</div>' : '') + '</div>' +
        '<select class="dt-select dt-ingest-cat" onchange="DTWorkspace.setIngestCategory(\'' + f.id + '\',this.value)">' + opts + '</select>' +
        '<span class="dt-ingest-status">' + esc(f.status || '') + (f.indexStatus ? ' · ' + esc(f.indexStatus) : '') + (f.docsStatus ? ' · DOCS ' + esc(f.docsStatus) : '') + '</span></div>';
    }).join('') + '</div>';
  }
  function buildClassifyPrompt(files) {
    var items = files.slice(0, 80).map(function (f) {
      return { id: f.id, name: f.name, path: f.relPath, ext: f.ext, size_kb: Math.round(f.size / 1024), excerpt: (f.excerpt || '').slice(0, 500) };
    });
    return '你是学习资料管理员。根据文件名、相对路径、类型和摘录，把文件分到 3-8 个中文主题分类。\n' +
      '只输出合法 JSON，不要 Markdown 代码块，不要解释。格式：\n' +
      '{"categories":[{"name":"分类名","description":"分类说明"}],"files":[{"id":"文件id","category":"分类名"}]}\n' +
      '分类要适合学习资料归档，例如：Java 后端、计算机网络、数学、英语、操作系统、数据库、未分类。\n' +
      '文件列表：\n' + JSON.stringify(items);
  }
  function extractJsonObject(raw) {
    var text = String(raw || '').replace(/```json/gi, '').replace(/```/g, '').trim();
    var a = text.indexOf('{'); var b = text.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('AI 没有返回 JSON');
    return JSON.parse(text.slice(a, b + 1));
  }
  function parseClassification(raw) {
    var obj = extractJsonObject(raw);
    var cats = [];
    if (Array.isArray(obj.categories)) {
      obj.categories.forEach(function (c) { var n = typeof c === 'string' ? c : (c && c.name); if (n) cats.push(String(n).trim()); });
    }
    var map = {};
    if (Array.isArray(obj.files)) {
      obj.files.forEach(function (x) { if (x && x.id && x.category) map[String(x.id)] = String(x.category).trim(); });
    } else if (obj.files && typeof obj.files === 'object') {
      Object.keys(obj.files).forEach(function (k) { if (obj.files[k]) map[k] = String(obj.files[k]).trim(); });
    }
    var names = [];
    cats.concat(Object.keys(map).map(function (k) { return map[k]; })).forEach(function (n) {
      if (n && names.indexOf(n) < 0) names.push(n);
    });
    if (!names.length) throw new Error('AI 分类为空');
    ingestState.categories = names.slice(0, 8);
    ingestState.files.forEach(function (f) {
      var c = map[f.id];
      f.category = c && names.indexOf(c) >= 0 ? c : (f.category || '未分类');
      if (names.indexOf(f.category) < 0) ingestState.categories.push(f.category);
    });
    // files outside the first 80 stay unclassified rather than being guessed by the model
    return true;
  }
  function ingestFallbackCategory(rel) {
    var s = String(rel || '').toLowerCase();
    if (/(java|spring|mybatis|jdk|jvm|maven|gradle)/.test(s)) return 'Java 后端';
    if (/(network|tcp|udp|http|dns|计算机网络|网络)/.test(s)) return '计算机网络';
    if (/(math|calculus|linear|algebra|概率|数学|高数|线代)/.test(s)) return '数学';
    if (/(english|ielts|toefl|英语|词汇|语法)/.test(s)) return '英语';
    if (/(database|mysql|sql|redis|数据库)/.test(s)) return '数据库';
    if (/(operating|linux|操作系统|进程|线程)/.test(s)) return '操作系统';
    if (/(history|历史)/.test(s)) return '历史';
    return '未分类';
  }
  function localClassifyIngest() {
    ingestState.files.forEach(function (f) { f.category = ingestFallbackCategory(f.relPath + ' ' + f.name); });
    ingestState.categories = [];
    ingestState.files.forEach(function (f) { if (ingestState.categories.indexOf(f.category) < 0) ingestState.categories.push(f.category); });
  }
  function askDeepTutor(prompt, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
      var ws;
      var buf = '';
      var sid = '';
      var settled = false;
      function finish(ok, value) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { ws.close(); } catch (e) {}
        if (sid) {
          fetch('/dt-api/api/sessions/' + encodeURIComponent(sid), { method: 'DELETE' }).catch(function () {});
        }
        if (ok) resolve(value); else reject(value);
      }
      var timer = setTimeout(function () { finish(false, new Error('AI 分类超时')); }, timeoutMs || 150000);
      try { ws = new WebSocket(proto + location.host + '/dt-ws'); } catch (e) { finish(false, e); return; }
      ws.onopen = function () {
        ws.send(JSON.stringify({ type: 'start_turn', protocol_version: '2.0', content: prompt, capability: 'chat', session_id: null, language: 'Chinese' }));
      };
      ws.onmessage = function (ev) {
        var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
        if (d.session_id) sid = d.session_id;
        if (d.type === 'content' && d.content) buf += d.content;
        if (d.type === 'result' && d.content) { if (buf.indexOf(d.content) < 0) buf += d.content; }
        if (d.type === 'error') { finish(false, new Error(d.content || 'AI 请求失败')); return; }
        if (d.type === 'done' || (d.metadata && d.metadata.turn_terminal)) { finish(true, buf); }
      };
      ws.onerror = function () { finish(false, new Error('无法连接 AI 分类服务')); };
      ws.onclose = function () { if (!settled) finish(buf ? true : false, buf ? buf : new Error('AI 连接关闭')); };
    });
  }
  async function classifyIngest() {
    if (ingestState.busy || !ingestState.files.length) { toast('先选择文件', 'error'); return; }
    ingestState.busy = true;
    setIngestStatus('AI 正在阅读文件名和摘录并分类…（首次可能较慢）', false);
    var aiWorked = false;
    try {
      var raw = await askDeepTutor(buildClassifyPrompt(ingestState.files), 180000);
      aiWorked = parseClassification(raw);
    } catch (e) {
      localClassifyIngest();
      setIngestStatus('AI 不可用，已用本地规则分类：' + e.message, true);
    }
    ingestState.busy = false;
    if (aiWorked) setIngestStatus('AI 分类完成：' + ingestState.categories.length + ' 个分类。可手动调整后再归档。', false);
    renderIngestList();
  }
  function ingestFileStatus(file, text) { file.status = text; renderIngestList(); }
  async function ensureIngestNotebook(name) {
    var data = await dtApi('/api/notebooks');
    var list = (data && data.notebooks) || [];
    var found = list.filter(function (n) { return n.name === name; })[0];
    if (found) return found.id;
    var r = await dtApi('/api/notebooks', { method: 'POST', body: JSON.stringify({ name: name, description: '由资料导入自动创建', color: '#e60012', icon: 'book' }) });
    return (r.notebook && r.notebook.id) || r.id;
  }
  async function ensureIngestKb(name) {
    var data = await dtApi('/api/knowledge-bases');
    var list = Array.isArray(data) ? data : [];
    var found = list.filter(function (k) { return (k.name || k.kb_name) === name; })[0];
    if (found) return found.name || found.kb_name || name;
    var fd = new FormData();
    fd.append('name', name);
    fd.append('rag_provider', 'llamaindex');
    await dtApi('/api/knowledge-bases', { method: 'POST', body: fd });
    return name;
  }
  async function uploadIngestKb(kb, file) {
    var fd = new FormData();
    fd.append('files', file.file, file.name);
    fd.append('rel_paths', file.relPath);
    fd.append('rag_provider', 'llamaindex');
    await dtApi('/api/knowledge-bases/' + encodeURIComponent(kb) + '/upload', { method: 'POST', body: fd });
  }
  async function uploadIngestDocs(file) {
    if (!DOCS_EXT.test(file.name)) return { status: 'skip', docId: null };
    var fd = new FormData();
    fd.append('file', file.file);
    fd.append('user_id', '1');
    var resp = await fetch('/api/documents/upload', { method: 'POST', body: fd });
    var data = await resp.json().catch(function () { return {}; });
    if (!resp.ok || !data.doc_id) throw new Error(data.error || ('DOCS HTTP ' + resp.status));
    var proc = await fetch('/api/documents/' + data.doc_id + '/process', { method: 'POST' });
    if (!proc.ok) throw new Error('DOCS EXTRACT HTTP ' + proc.status);
    return { status: '已提取', docId: data.doc_id };
  }
  async function addIngestNotebookRecord(nbId, category, file) {
    var summary = '来自资料导入；分类：' + category + '；文件：' + file.relPath + '；大小：' + Math.round(file.size / 1024) + ' KB。';
    var output = summary + (file.excerpt ? '\n\n摘录：\n' + file.excerpt.slice(0, 900) : '');
    await dtApi('/api/notebooks/actions/add-record', {
      method: 'POST',
      body: JSON.stringify({
        notebook_ids: [nbId], record_type: 'co_writer', title: file.name,
        summary: output.slice(0, 500), user_query: file.relPath, output: output,
        metadata: { source: 'memorylab-ingest', category: category, rel_path: file.relPath },
        kb_name: category
      })
    });
  }
  async function importIngest() {
    if (ingestState.busy || !ingestState.files.length) { toast('先选择文件', 'error'); return; }
    ingestState.busy = true;
    var syncDocs = document.getElementById('dt-ingest-docs');
    var doDocs = !!(syncDocs && syncDocs.checked);
    var syncCards = document.getElementById('dt-ingest-cards');
    var doCards = !!(syncCards && syncCards.checked);
    var names = [];
    ingestState.files.forEach(function (f) {
      var c = f.category || '未分类';
      if (names.indexOf(c) < 0) names.push(c);
    });
    setIngestStatus('准备知识库和笔记本…', false);
    var embeddingReady = await checkIngestEmbedding();
    var targets = {};
    for (var i = 0; i < names.length; i++) {
      var cat = names[i];
      try {
        var nb = await ensureIngestNotebook(cat);
        var kb = await ensureIngestKb(cat);
        targets[cat] = { notebook: nb, kb: kb };
      } catch (e) {
        targets[cat] = { error: e.message };
      }
    }
    var ok = 0, fail = 0;
    for (var j = 0; j < ingestState.files.length; j++) {
      var f = ingestState.files[j];
      var cat = f.category || '未分类';
      var t = targets[cat] || {};
      if (t.error) { f.status = '分类归档失败：' + t.error; fail++; renderIngestList(); continue; }
      try {
        f.status = '上传知识库…'; renderIngestList();
        await uploadIngestKb(t.kb, f);
        f.indexStatus = embeddingReady === false ? '未索引（Embedding 未配置）' : '已提交索引';
        if (doDocs && DOCS_EXT.test(f.name)) {
          f.status = '同步 DOCS…'; renderIngestList();
          try {
            var docsResult = await uploadIngestDocs(f);
            f.docsStatus = docsResult.status;
            if (doCards && docsResult.docId) {
              f.docsStatus += ' · 卡片生成中';
              try {
                var made = await makeIngestCards(docsResult.docId, null, true);
                f.docsStatus += ' · ' + made + ' 张';
              } catch (ce) { f.docsStatus += ' · 卡片失败'; }
            }
          } catch (e) { f.docsStatus = '失败'; }
        }
        f.status = '写入笔记…'; renderIngestList();
        await addIngestNotebookRecord(t.notebook, cat, f);
        f.status = embeddingReady === false ? '已归档（未索引）' : '已归档'; ok++; renderIngestList();
      } catch (e) {
        f.status = '失败：' + e.message; fail++; renderIngestList();
      }
    }
    ingestState.busy = false;
    ingestState.last = new Date().toLocaleString('zh-CN');
    try { localStorage.setItem('memorylab.ingest.last', ingestState.last); } catch (e) {}
    var suffix = embeddingReady === false ? ' Knowledge 文件已保存，但 Embedding 未配置，索引未建立；配置后到 KNOWLEDGE 点 REINDEX。' : '';
    setIngestStatus('归档完成：' + ok + ' 个成功' + (fail ? '，' + fail + ' 个失败' : '') + '。分类已进入 LIBRARY → KNOWLEDGE / NOTEBOOK。' + suffix, fail > 0 || embeddingReady === false);
    toast('资料归档完成：' + ok + ' 成功 / ' + fail + ' 失败', fail ? 'error' : 'success');
    renderIngestList();
    renderIngestMaterials();
  }
  function openDocsFromIngest() {
    var el = document.getElementById('dt-ingest-materials');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openIngestMaterials() {
    openDocsFromIngest();
  }

  async function renderIngestMaterials() {
    var box = document.getElementById('dt-ingest-materials');
    if (!box) return;
    box.innerHTML = card('MATERIALS 资料与卡片', '<div class="dt-note" style="padding:12px 14px;">读取资料列表…</div>');
    try {
      var r = await fetch('/api/documents/list?user_id=1');
      var docs = await r.json();
      if (!r.ok || !Array.isArray(docs)) throw new Error((docs && docs.error) || ('HTTP ' + r.status));
      ingestState.docs = docs;
      var ready = docs.filter(function (d) { return Number(d.total_blocks || 0) > 0; });
      var body = '<div class="dt-actions" style="padding:10px 12px 0;">' +
        '<button class="btn btn-sm btn-primary" onclick="DTWorkspace.makeAllIngestCards()">MAKE ALL 全部生成</button>' +
        '<button class="btn btn-sm" onclick="DTWorkspace.renderIngestMaterials()">REFRESH 刷新</button>' +
        '<button class="btn btn-sm" onclick="loadPage(\'dt-knowledge\')">KNOWLEDGE 知识库</button>' +
        '<button class="btn btn-sm" onclick="loadPage(\'dt-notebook\')">NOTEBOOK 笔记</button>' +
        '<button class="btn btn-sm" onclick="loadPage(\'dt-memory\')">MEMORY 记忆</button>' +
        '</div>';
      if (!docs.length) {
        body += '<div class="dt-empty">还没有资料。上面上传后会自动出现在这里。</div>';
      } else {
        body += '<div class="dt-list">' + docs.map(function (d) {
          var total = Number(d.total_blocks || 0);
          var simp = Number(d.simplified_blocks || 0);
          var status = d.status === 'error' ? 'ERROR' : (total === 0 ? 'UPLOADED' : (simp >= total ? 'SIMPLIFIED' : 'EXTRACTED'));
          var actions = total === 0
            ? '<button class="btn btn-sm btn-primary" onclick="DTWorkspace.extractIngestDoc(' + d.id + ',this)">EXTRACT 提取</button>'
            : '<button class="btn btn-sm btn-warning" onclick="DTWorkspace.makeIngestCards(' + d.id + ',this)">MAKE CARDS 生成卡片</button>';
          return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(d.original_name || ('DOC #' + d.id)) + '</b>' +
            '<small>' + esc(String(d.file_type || '').toUpperCase()) + ' · ' + total + ' blocks · ' + simp + ' simplified · ' + status + '</small></div>' + actions + '</div>';
        }).join('') + '</div>';
      }
      box.innerHTML = card('MATERIALS 资料与卡片', body);
    } catch (e) {
      box.innerHTML = card('MATERIALS 资料与卡片', '<div class="error-state">资料列表读取失败：' + esc(e.message) + '</div>');
    }
  }

  async function extractIngestDoc(id, btn) {
    var old = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'EXTRACTING...'; }
    try {
      var r = await fetch('/api/documents/' + id + '/process', { method: 'POST' });
      var data = await r.json().catch(function () { return {}; });
      if (!r.ok || data.error) throw new Error(data.error || ('HTTP ' + r.status));
      toast('提取完成', 'success');
      await renderIngestMaterials();
    } catch (e) { toast('提取失败：' + e.message, 'error'); }
    finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
  }

  async function makeIngestCards(id, btn, quiet) {
    var old = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'GENERATING...'; }
    try {
      var r = await fetch('/api/documents/' + id + '/cards', { method: 'POST' });
      var data = await r.json().catch(function () { return {}; });
      if (!r.ok || data.error) throw new Error(data.error || ('HTTP ' + r.status));
      var made = Number(data.created_cards || 0);
      if (!quiet) toast('已生成 ' + made + ' 张记忆卡', made ? 'success' : 'info');
      if (!quiet) await renderIngestMaterials();
      return made;
    } catch (e) {
      if (!quiet) toast('生成失败：' + e.message, 'error');
      throw e;
    } finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
  }

  async function makeAllIngestCards() {
    var docs = (ingestState.docs || []).filter(function (d) { return Number(d.total_blocks || 0) > 0; });
    if (!docs.length) { toast('还没有可生成卡片的资料', 'info'); return; }
    if (!confirm('为 ' + docs.length + ' 份资料生成卡片？\n\n已存在的卡片会自动跳过。')) return;
    var total = 0, failed = 0;
    for (var i = 0; i < docs.length; i++) {
      try { total += await makeIngestCards(docs[i].id, null, true); }
      catch (e) { failed++; }
    }
    toast('已生成 ' + total + ' 张记忆卡' + (failed ? '，' + failed + ' 份失败' : ''), failed ? 'error' : 'success');
    await renderIngestMaterials();
  }
  window.openIngest = function () {
    if (window.loadPage) loadPage('dt-ingest');
    else location.hash = '#dt-ingest';
  };

  async function memGet(path) {
    var r = await fetch('/api/v1' + path, { headers: { 'Accept': 'application/json' } });
    var body = await r.json().catch(function () { return { code: r.status, message: '请求失败' }; });
    if (!r.ok || body.code !== 0) throw new Error(body.message || ('HTTP ' + r.status));
    return body.data;
  }

  function collectionRows(items) {
    if (!items || !items.length) return '<div class="dt-empty">暂无卡片</div>';
    return '<div class="dt-list">' + items.map(function (c) {
      return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(c.front) + '</b>' +
        '<small>' + esc(c.back || '') + '</small></div>' +
        '<span class="dt-pill">' + (c.wrong ? 'WRONG' : '★') + '</span></div>';
    }).join('') + '</div>';
  }

  async function collections(content) {
    content.innerHTML = card('COLLECTIONS 收藏与错题',
      '<div style="padding:14px;"><div class="dt-empty">读取收藏与错题…</div></div>');
    try {
      var parts = await Promise.all([
        memGet('/collections/summary'),
        memGet('/collections/favorites?page=1&size=100'),
        memGet('/collections/wrong?page=1&size=100')
      ]);
      var summary = parts[0] || {};
      var fav = (parts[1] && parts[1].records) || [];
      var wrong = (parts[2] && parts[2].records) || [];
      content.innerHTML =
        '<div class="dt-grid-2">' +
          card('FAVORITES 收藏', '<div class="dt-actions" style="padding:10px 12px 0;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.syncCollectionsToAi()">SYNC TO AI 索引</button></div>' +
            '<div class="dt-stat" style="margin:12px;"><b>' + (summary.favorites || 0) + '</b><span>FAVORITE CARDS</span></div>' +
            collectionRows(fav) + '</div>') +
          card('WRONG 错题集', '<div class="dt-note" style="padding:12px 12px 0;">做错或评分 1/2 的卡会自动进入这里；答对后自动移出。</div>' +
            '<div class="dt-stat" style="margin:12px;"><b>' + (summary.wrong || 0) + '</b><span>WRONG CARDS</span></div>' +
            collectionRows(wrong) + '</div>') +
        '</div>' +
        '<div class="dt-note" style="margin-top:10px;">“SYNC TO AI”会把收藏和错题导出为 Markdown，上传到 Knowledge 知识库；配置 Embedding 后重建索引即可被 AI 检索。</div>';
    } catch (e) {
      content.innerHTML = card('COLLECTIONS 收藏与错题', '<div class="error-state">' + esc(e.message) + '</div>');
    }
  }

  async function syncCollectionsToAi() {
    try {
      var text = await memGet('/collections/ai-text');
      var kbName = 'Memory Lab 收藏与错题';
      var kbs = await dtApi('/api/knowledge-bases');
      kbs = Array.isArray(kbs) ? kbs : [];
      var exists = kbs.some(function (k) { return (k.name || k.kb_name || k.id) === kbName; });
      if (!exists) {
        var create = new FormData();
        create.append('name', kbName);
        await dtApi('/api/knowledge-bases', { method: 'POST', body: create });
      }
      var fd = new FormData();
      fd.append('files', new File([text], 'memorylab-collections.md', { type: 'text/markdown' }));
      await dtApi('/api/knowledge-bases/' + encodeURIComponent(kbName) + '/upload', { method: 'POST', body: fd });
      try { await dtApi('/api/knowledge-bases/' + encodeURIComponent(kbName) + '/reindex', { method: 'POST', body: '{}' }); } catch (e) {}
      toast('收藏与错题已同步到 AI 知识库', 'success');
    } catch (e) {
      toast('同步 AI 索引失败：' + e.message, 'error');
    }
  }

  async function knowledge(content) {
    var kbs = await dtApi('/api/knowledge-bases');
    kbs = Array.isArray(kbs) ? kbs : [];
    content.innerHTML = card('KNOWLEDGE BASES 知识库',
      '<div style="padding:12px 14px;">' +
        '<div class="dt-actions"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newKb()">NEW KB 新建知识库</button><button class="btn btn-sm" onclick="DTWorkspace.go(\'knowledge\')">REFRESH 刷新</button></div>' +
        (kbs.length ? '<div class="dt-list" style="margin-top:10px;">' + kbs.map(function (k) {
          var name = k.name || k.kb_name || k.id;
          return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(name) + '</b><small>' + ((k.statistics && (k.statistics.raw_documents || k.statistics.raw_documents === 0)) ? k.statistics.raw_documents : (k.file_count || 0)) + ' files · ' + esc((k.statistics && k.statistics.rag_provider) || 'default') + '</small></div>' +
            '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.openKbFolder(\'' + esc(name) + '\')">FOLDER 文件夹</button><button class="btn btn-sm" onclick="DTWorkspace.openKb(\'' + esc(name) + '\')">OPEN 详情</button><button class="btn btn-sm" onclick="DTWorkspace.uploadKb(\'' + esc(name) + '\')">UPLOAD</button><button class="btn btn-sm btn-danger" onclick="DTWorkspace.deleteKb(\'' + esc(name) + '\')">DEL</button></div></div>';
        }).join('') + '</div>' : empty('还没有知识库。上传 PDF/Word/PPT 后可在导师中引用。')) +
      '</div>');
  }
  async function openKb(name) {
    try {
      var rs = await Promise.allSettled([
        dtApi('/api/knowledge-bases/' + encodeURIComponent(name)),
        dtApi('/api/knowledge-bases/' + encodeURIComponent(name) + '/progress'),
        dtApi('/api/knowledge-bases/' + encodeURIComponent(name) + '/indexing-readiness')
      ]);
      function val(i, d) { return rs[i].status === 'fulfilled' ? rs[i].value : d; }
      var info = val(0, {}); var prog = val(1, {}); var ready = val(2, {});
      var files = [];
      try { var fr = await dtApi('/api/knowledge-bases/' + encodeURIComponent(name) + '/files'); files = fr.files || fr.items || (Array.isArray(fr) ? fr : []); } catch (e) {}
      var st = info.statistics || {};
      var body = '<div class="dt-actions" style="margin-bottom:8px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.openKbFolder(\'' + esc(name) + '\')">OPEN FOLDER 打开文件夹</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.reindexKb(\'' + esc(name) + '\')">REINDEX 重建索引</button><button class="btn btn-sm" onclick="DTWorkspace.uploadKb(\'' + esc(name) + '\')">UPLOAD 上传</button></div>';
      body += '<div class="dt-note">状态：' + esc(info.status || st.status || ready.status || 'ready') + ' · 文档：' + (st.raw_documents != null ? st.raw_documents : files.length) + ' · RAG：' + esc(st.rag_provider || 'default') + (st.rag_initialized === false ? ' · 未初始化' : '') + '</div>';
      if (st.needs_reindex) body += '<div class="dt-note" style="color:var(--accent);">索引需要重建</div>';
      if (prog && (prog.status || prog.progress != null)) body += '<div class="dt-note">任务：' + esc(prog.status || '') + ' ' + esc(prog.message || '') + '</div>';
      body += files.length ? '<div class="dt-list" style="margin-top:8px;">' + files.map(function (x) {
        var fn = x.filename || x.name || x.file || 'file';
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(fn) + '</b><small>' + esc(x.status || x.index_status || 'indexed') + ' · ' + (x.size || x.size_bytes || 0) + ' bytes</small></div><div class="dt-actions"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.openKbFile(\'' + esc(name) + '\',\'' + esc(fn) + '\',\'open\')">OPEN 打开</button><button class="btn btn-sm" onclick="DTWorkspace.openKbFile(\'' + esc(name) + '\',\'' + esc(fn) + '\',\'select\')">FOLDER 定位</button><button class="btn btn-sm" onclick="DTWorkspace.previewKbFile(\'' + esc(name) + '\',\'' + esc(fn) + '\')">PREVIEW</button></div></div>';
      }).join('') + '</div>' : '<div class="dt-empty">还没有文档。上传 PDF/Word/PPT 后这里显示索引状态。</div>';
      body += '<div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE</button></div>';
      modal('KNOWLEDGE BASE · ' + name, '文档 · 索引 · 重建', body);
    } catch (e) { toast('读取知识库失败：' + e.message, 'error'); }
  }
  async function openKbFolder(name) {
    try {
      await dtApi('/api/knowledge-bases/' + encodeURIComponent(name) + '/open-in-explorer',
        { method: 'POST', body: JSON.stringify({ path: '', mode: 'folder' }) });
    } catch (e) { toast('打开文件夹失败：' + e.message, 'error'); }
  }
  async function openKbFile(name, filename, mode) {
    try {
      await dtApi('/api/knowledge-bases/' + encodeURIComponent(name) + '/open-in-explorer',
        { method: 'POST', body: JSON.stringify({ path: filename, mode: mode || 'open' }) });
      if ((!mode || mode === 'open') && window.NewLearningMonitor) {
        window.NewLearningMonitor.startExternalDoc({ source: 'knowledge_base', title: name + ' / ' + filename });
      }
    } catch (e) { toast('打开文件失败：' + e.message, 'error'); }
  }
  async function reindexKb(name) {    try { await dtApi('/api/knowledge-bases/' + encodeURIComponent(name) + '/reindex', { method: 'POST', body: '{}' }); toast('已开始重建索引', 'success'); setTimeout(function () { openKb(name); }, 1000); }
    catch (e) { toast('重建失败：' + e.message, 'error'); }
  }
  async function previewKbFile(name, filename) {
    try {
      var resp = await fetch('/dt-api/api/knowledge-bases/' + encodeURIComponent(name) + '/file-preview-text/' + encodeURIComponent(filename));
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      var text = await resp.text();
      modal('FILE · ' + filename, '索引文本预览', '<div class="dt-book-page">' + esc(text.slice(0, 20000)) + '</div><div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm" onclick="DTWorkspace.openKb(\'' + esc(name) + '\')">BACK</button></div>');
      if (window.NewLearningMonitor) window.NewLearningMonitor.startDoc({ source: 'knowledge_base', title: name + ' / ' + filename });
    } catch (e) { toast('预览失败：' + e.message, 'error'); }
  }


  var EMBED_PRESETS = [
    { key: 'siliconflow', label: 'SiliconFlow（国内，推荐）', binding: 'siliconflow', base: 'https://api.siliconflow.cn/v1/embeddings', model: 'BAAI/bge-m3', dim: '1024', note: '国内访问方便，注册通常有免费额度；以官网当期政策为准。' },
    { key: 'jina', label: 'Jina AI（海外，有免费额度）', binding: 'jina', base: 'https://api.jina.ai/v1/embeddings', model: 'jina-embeddings-v3', dim: '1024', note: '多语言，注册有免费额度；海外网络更稳。' },
    { key: 'openai', label: 'OpenAI（付费）', binding: 'openai', base: 'https://api.openai.com/v1/embeddings', model: 'text-embedding-3-small', dim: '1536', note: '稳定，按量付费；国内访问可能需要网络代理。' },
    { key: 'zhipu', label: '智谱 BigModel（国内）', binding: 'custom', base: 'https://open.bigmodel.cn/api/paas/v4/embeddings', model: 'embedding-3', dim: '2048', note: '国内 API；免费额度/价格以官网为准。' },
    { key: 'ollama', label: 'Ollama（本地免费）', binding: 'ollama', base: 'http://localhost:11434/api/embed', model: 'bge-m3', dim: '1024', note: '完全离线；先安装 Ollama 并执行 ollama pull bge-m3。' },
    { key: 'ollama-light', label: 'Ollama 轻量（nomic，推荐低配）', binding: 'ollama', base: 'http://localhost:11434/api/embed', model: 'nomic-embed-text', dim: '768', note: '约 270MB，适合 16GB 内存/核显；先执行 ollama pull nomic-embed-text。' },
    { key: 'lmstudio-small', label: 'LM Studio 轻量（bge-small-zh）', binding: 'vllm', base: 'http://localhost:1234/v1/embeddings', model: 'bge-small-zh-v1.5', dim: '512', note: '约 100MB，中文轻量；在 LM Studio 加载 bge-small-zh-v1.5。' },
    { key: 'lmstudio', label: 'LM Studio（本地免费）', binding: 'vllm', base: 'http://localhost:1234/v1/embeddings', model: 'nomic-embed-text-v1.5', dim: '768', note: '完全离线；在 LM Studio 里加载 embedding 模型并启动本地服务。' },
    { key: 'custom', label: '自定义 OpenAI 兼容接口', binding: 'custom', base: '', model: '', dim: '1024', note: '任何兼容 POST /embeddings 的服务；地址要填完整接口 URL。' }
  ];

  function embeddingPreset(key) {
    return EMBED_PRESETS.filter(function (x) { return x.key === key; })[0] || EMBED_PRESETS[0];
  }
  async function mountEmbeddingConfig(el) {
    if (!el) return;
    var status = {};
    try { status = await dtApi('/api/system/status'); } catch (e) {}
    var settings = {};
    try { settings = await dtApi('/api/settings'); } catch (e) {}
    var svc = (settings.catalog && settings.catalog.services && settings.catalog.services.embedding) || {};
    var profile = (svc.profiles || [])[0] || null;
    var model = profile && profile.models && profile.models[0] ? profile.models[0] : null;
    var active = status.embeddings || {};
    var isConfigured = active.status === 'configured';
    window.__embeddingState = { profile: profile, model: model, settings: settings };
    var presetOpts = EMBED_PRESETS.map(function (x) { return '<option value="' + x.key + '">' + esc(x.label) + '</option>'; }).join('');
    el.innerHTML =
      '<div style="padding:12px 14px;">' +
        '<div class="dt-embedding-status ' + (isConfigured ? 'is-ok' : 'is-warn') + '">' +
          (isConfigured ? '已配置：' + esc(active.model || (model && model.model) || '') : '未配置：资料能进知识库，但 AI 搜不到内容') +
        '</div>' +
        '<p class="dt-embedding-intro">Embedding 是“把书变成可搜索目录”的模型。聊天模型负责回答，Embedding 负责找资料；两者不是同一个 Key，DeepSeek 聊天 Key 不能填在这里。</p>' +
        '<div class="dt-form">' +
          '<label class="dt-field-label">推荐服务（自动填地址/模型/维度）</label>' +
          '<select class="dt-select" id="dt-emb-preset" onchange="DTWorkspace.applyEmbeddingPreset(this.value)"><option value="">— 选择推荐服务 —</option>' + presetOpts + '</select>' +
          '<div class="dt-emb-grid">' +
            '<div><label class="dt-field-label">Base URL 接口地址</label><input class="dt-input" id="dt-emb-base" value="' + esc(profile ? profile.base_url : '') + '" placeholder="https://api.siliconflow.cn/v1/embeddings"></div>' +
            '<div><label class="dt-field-label">Model 模型名</label><input class="dt-input" id="dt-emb-model" value="' + esc(model ? model.model : '') + '" placeholder="BAAI/bge-m3"></div>' +
          '</div>' +
          '<div class="dt-emb-grid">' +
            '<div><label class="dt-field-label">API Key 密钥</label><input class="dt-input" id="dt-emb-key" type="password" value="' + esc(profile && profile.api_key ? profile.api_key : '') + '" placeholder="本地 Ollama 可留空"></div>' +
            '<div><label class="dt-field-label">Dimension 向量维度</label><input class="dt-input" id="dt-emb-dim" value="' + esc(model && model.dimension ? model.dimension : '1024') + '" placeholder="1024"></div>' +
          '</div>' +
          '<input type="hidden" id="dt-emb-binding" value="' + esc(profile ? (profile.binding || 'custom') : 'custom') + '">' +
          '<div class="dt-embedding-note" id="dt-emb-note">' + (profile ? '当前已保存一个 Embedding 配置。' : '第一次使用请从上方选择一个服务，再填 Key。') + '</div>' +
          '<div class="dt-actions">' +
            '<button class="btn btn-sm btn-primary" onclick="DTWorkspace.embeddingOneClick()">SAVE + TEST + REBUILD 一键保存并重建</button>' +
            '<button class="btn btn-sm" onclick="DTWorkspace.saveEmbeddingConfig(false)">SAVE 仅保存</button>' +
            '<button class="btn btn-sm" onclick="DTWorkspace.testEmbeddingConnection()">TEST 测试连接</button>' +
            '<button class="btn btn-sm" onclick="DTWorkspace.rebuildAllIndexes()">REINDEX ALL 重建全部索引</button>' +
          '</div>' +
          '<div class="dt-note" id="dt-emb-status"></div>' +
        '</div>' +
        '<div class="dt-emb-explain"><b>小白说明：</b>Base URL 是服务地址；Model 是“做目录”的模型；Key 是钥匙；Dimension 是目录向量的长度。选推荐服务会自动填好，只有 Key 需要自己申请。DeepSeek 没有 Embedding 接口，所以不能只用 DeepSeek 一个 Key。</div>' +
        '<div class="dt-emb-presets"><b>可选服务</b>' + EMBED_PRESETS.map(function (x) {
          return '<div class="dt-emb-preset"><strong>' + esc(x.label) + '</strong><span>' + esc(x.note) + '</span><code>' + esc(x.base || '自定义接口') + '</code></div>';
        }).join('') + '</div>' +
      '</div>';
  }
  function applyEmbeddingPreset(key) {
    var p = embeddingPreset(key);
    if (!key) return;
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.value = v; };
    set('dt-emb-base', p.base);
    set('dt-emb-model', p.model);
    set('dt-emb-dim', p.dim);
    set('dt-emb-binding', p.binding);
    var note = document.getElementById('dt-emb-note');
    if (note) note.textContent = p.note;
  }
  function embeddingForm() {
    var get = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
    return {
      binding: get('dt-emb-binding') || 'custom',
      base: get('dt-emb-base'),
      model: get('dt-emb-model'),
      key: get('dt-emb-key'),
      dim: get('dt-emb-dim')
    };
  }
  function embeddingApiKey(form) {
    var st = window.__embeddingState || {};
    if (form.key) return form.key;
    if (st.profile && st.profile.api_key) return st.profile.api_key;
    return '';
  }
  async function saveEmbeddingConfig(showToast) {
    var f = embeddingForm();
    if (!f.base || !f.model) { toast('Base URL 和 Model 不能为空', 'error'); return false; }
    if (!f.dim || Number(f.dim) <= 0) { toast('请填写向量维度，例如 1024', 'error'); return false; }
    var key = embeddingApiKey(f);
    var local = /^(ollama|vllm|lemonade)$/.test(f.binding) || /localhost|127\.0\.0\.1/.test(f.base);
    if (!key && !local) { toast('非本地服务需要 API Key', 'error'); return false; }
    var st = window.__embeddingState || {};
    var existing = st.profile || {};
    var profileId = existing.id || 'embedding-profile-memorylab';
    var modelId = (st.model && st.model.id) || 'embedding-model-memorylab';
    var profile = {
      id: profileId,
      name: existing.name || 'MemoryLab Embedding',
      binding: f.binding,
      base_url: f.base,
      api_key: key || '***',
      api_version: '',
      extra_headers: {},
      models: [{ id: modelId, name: f.model, model: f.model, dimension: String(f.dim) }]
    };
    try {
      await dtApi('/api/settings/apply/provider', { method: 'POST', body: JSON.stringify({ service: 'embedding', profile: profile, active_model_id: modelId, activate: true }) });
      window.__embeddingState = { profile: profile, model: profile.models[0] };
      if (showToast !== false) toast('Embedding 配置已保存', 'success');
      await mountEmbeddingConfig(document.getElementById('dt-embedding-body'));
      return true;
    } catch (e) {
      toast('保存 Embedding 失败：' + e.message, 'error');
      return false;
    }
  }
  async function testEmbeddingConnection() {
    var ok = await saveEmbeddingConfig(false);
    if (!ok) return false;
    setEmbStatus('正在测试 Embedding 连接…', false);
    try {
      var r = await dtApi('/api/system/test/embeddings', { method: 'POST', body: '{}' });
      if (r && r.success) {
        setEmbStatus('连接成功：' + (r.message || 'Embedding OK') + (r.response_time_ms ? ' · ' + r.response_time_ms + 'ms' : ''), false);
        toast('Embedding 连接成功', 'success');
        return true;
      }
      setEmbStatus('连接失败：' + ((r && (r.error || r.message)) || '未知错误'), true);
      return false;
    } catch (e) {
      var msg = String(e.message || e);
      if (/CERTIFICATE_VERIFY_FAILED|SSL/i.test(msg)) {
        setEmbStatus('SSL 证书验证失败：系统代理/安全软件替换了 HTTPS 证书，Python 不信任。已内置 Windows 证书库修复；请完全退出 Memory Lab 再重新打开，然后重试。', true);
      } else {
        setEmbStatus('连接失败：' + msg, true);
      }
      return false;
    }
  }
  function setEmbStatus(text, error) {
    var el = document.getElementById('dt-emb-status');
    if (el) { el.textContent = text || ''; el.style.color = error ? 'var(--accent)' : ''; }
  }
  async function rebuildAllIndexes() {
    setEmbStatus('正在读取知识库列表…', false);
    try {
      var list = await dtApi('/api/knowledge-bases');
      list = Array.isArray(list) ? list : [];
      if (!list.length) { setEmbStatus('没有知识库可重建。先导入资料。', true); return; }
      var ok = 0, fail = 0;
      for (var i = 0; i < list.length; i++) {
        var name = list[i].name || list[i].kb_name;
        setEmbStatus('正在重建 ' + (i + 1) + '/' + list.length + '：' + name + ' …', false);
        try {
          var f = embeddingForm();
          await dtApi('/api/knowledge-bases/' + encodeURIComponent(name) + '/reindex', { method: 'POST', body: JSON.stringify({ embedding_model: f.model }) });
          ok++;
        } catch (e) { fail++; }
      }
      setEmbStatus('重建完成：' + ok + ' 个成功' + (fail ? '，' + fail + ' 个失败' : '') + '。', fail > 0);
      toast('知识库索引重建完成：' + ok + ' 成功 / ' + fail + ' 失败', fail ? 'error' : 'success');
    } catch (e) { setEmbStatus('重建失败：' + e.message, true); }
  }
  async function embeddingOneClick() {
    setEmbStatus('步骤 1/3：保存配置…', false);
    var ok = await saveEmbeddingConfig(false);
    if (!ok) return;
    setEmbStatus('步骤 2/3：测试连接…', false);
    var tested = await testEmbeddingConnection();
    if (!tested) { setEmbStatus('连接未通过，已停止重建。请检查 Base URL / 模型名 / Key。', true); return; }
    setEmbStatus('步骤 3/3：重建全部知识库索引…', false);
    await rebuildAllIndexes();
  }
  function openEmbeddingSettings() {
    if (window.loadPage) loadPage('settings');
    setTimeout(function () {
      var el = document.getElementById('dt-embedding-card');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 500);
  }

  function modal(title, sub, body, opts) {
    var old = document.getElementById('dt-modal-mask');
    if (old) {
      if (window.NewLearningMonitor) window.NewLearningMonitor.stopModalDoc('modal-replace');
      old.remove();
    }
    var el = document.createElement('div');
    el.id = 'dt-modal-mask';
    el.className = 'dt-modal-mask';
    var wide = opts && opts.wide ? ' dt-modal-wide' : '';
    el.innerHTML = '<div class="dt-modal' + wide + '"><h3>' + esc(title) + '</h3><p>' + esc(sub || '') + '</p>' + body + '</div>';
    el.addEventListener('click', function (e) {
      if (e.target === el) {
        if (window.NewLearningMonitor) window.NewLearningMonitor.stopModalDoc('modal-backdrop');
        el.remove();
      }
    });
    document.body.appendChild(el);
    return el;
  }
  function closeModal() {
    if (window.NewLearningMonitor) window.NewLearningMonitor.stopModalDoc('modal-close');
    var el = document.getElementById('dt-modal-mask');
    if (el) el.remove();
  }

  function newKb() {
    var el = modal('NEW KNOWLEDGE BASE', '创建后上传资料；RAG 索引需要 embedding 配置。',
      '<div class="dt-form"><input class="dt-input" id="dt-kb-name" placeholder="Knowledge base name"><textarea class="dt-textarea" id="dt-kb-desc" rows="3" placeholder="Description (optional)"></textarea>' +
      '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createKb()">CREATE 创建</button></div></div>');
  }
  async function createKb() {
    var name = (document.getElementById('dt-kb-name') || {}).value || '';
    if (!name.trim()) { toast('请输入知识库名称', 'error'); return; }
    var fd = new FormData();
    fd.append('name', name.trim());
    try {
      await dtApi('/api/knowledge-bases', { method: 'POST', body: fd });
      closeModal(); toast('知识库已创建', 'success'); go('knowledge');
    } catch (e) { toast('创建失败：' + e.message, 'error'); }
  }
  function uploadKb(name) {
    var input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.pdf,.docx,.doc,.pptx,.ppt,.md,.txt';
    input.onchange = async function () {
      if (!input.files.length) return;
      var fd = new FormData();
      for (var i = 0; i < input.files.length; i++) fd.append('files', input.files[i]);
      try {
        toast('正在上传 ' + input.files.length + ' 个文件…', 'info');
        await dtApi('/api/knowledge-bases/' + encodeURIComponent(name) + '/upload', { method: 'POST', body: fd });
        toast('已上传，等待索引', 'success'); go('knowledge');
      } catch (e) { toast('上传失败：' + e.message, 'error'); }
    };
    input.click();
  }
  async function deleteKb(name) {
    if (!confirm('删除知识库 ' + name + '？')) return;
    try { await dtApi('/api/knowledge-bases/' + encodeURIComponent(name), { method: 'DELETE' }); toast('已删除', 'success'); go('knowledge'); }
    catch (e) { toast('删除失败：' + e.message, 'error'); }
  }

  async function saveFigure(key) {
    var f = figureRegistry[key];
    if (!f || !f.html) { toast('这张图解不能保存', 'error'); return; }
    var title = prompt('图解标题', f.caption || '导师图解');
    if (title === null) return;
    title = String(title || '').trim();
    if (!title) { toast('标题不能为空', 'error'); return; }
    try {
      await mlPostJson('/api/tutor/figures', {
        title: title, caption: f.caption || title, figure_type: 'html',
        html: String(f.html || ''), source_text: f.__source || ''
      });
      toast('已保存到图解笔记', 'success');
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  }

  function noteTypeLabel(type) {
    var t = String(type || 'note').toLowerCase();
    if (t === 'chat') return 'CHAT 对话';
    if (t === 'co_writer') return 'NOTE 笔记';
    if (t === 'question') return 'QUESTION 题目';
    if (t === 'research') return 'RESEARCH 研究';
    return t.toUpperCase();
  }

  function firstNoteSentence(text) {
    var clean = cleanPlainNote(text);
    if (!clean) return '';
    var m = clean.match(/^(.{6,110}?[。！？!?])/);
    if (m) return m[1].trim();
    if (clean.length > 100) return clean.slice(0, 100).replace(/[，。；、,.;:\s]+$/, '') + '…';
    return clean;
  }

  function noteDisplayTitle(r) {
    var t = String((r && (r.title || r.summary || r.output || r.user_query)) || '未命名记录').replace(/\s+/g, ' ').trim();
    var body = String((r && (r.output || r.summary)) || '').replace(/\s+/g, ' ').trim();
    var type = r && (r.type || r.record_type);
    // Chat records are saved with a 70-char truncated title. When the body starts
    // with that title, use its first complete sentence instead of ending mid-clause.
    if (type === 'chat') {
      var cleanBody = cleanPlainNote(body);
      var cleanTitle = cleanPlainNote(t);
      if (cleanTitle && cleanBody.indexOf(cleanTitle) === 0) {
        var first = firstNoteSentence(cleanBody);
        if (first && first.length >= 6) return first;
      }
    }
    return t || '未命名记录';
  }

  function noteBodyText(r) {
    var text = (r && (r.output || r.summary || r.user_query || r.title)) || '';
    return String(text).replace(/\[\[FIGURE(?::\d+)?\]\]/g, '').trim();
  }

  function cleanPlainNote(text) {
    return String(text || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^\s*[-*]\s+/gm, '')
      .replace(/^\s*\d+[.)]\s+/gm, '')
      .replace(/^\s*>\s?/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function notePreview(r) {
    var text = cleanPlainNote(noteBodyText(r));
    var title = cleanPlainNote(noteDisplayTitle(r).replace(/…$/, ''));
    if (title && text.indexOf(title.slice(0, Math.min(30, title.length))) === 0) {
      var skip = Math.min(title.length, text.length);
      var rest = text.slice(skip).replace(/^[\s，。；：、,.;:]+/, '').trim();
      if (rest) text = rest;
    }
    if (text.length > 190) text = text.slice(0, 190).replace(/[，。；、,.;:\s]+$/, '') + '…';
    return text;
  }

  function noteInline(raw) {
    var s = esc(String(raw || ''));
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\$([^$\n]+)\$/g, '<span class="nb-math">$1</span>');
    return s;
  }

  function noteBodyHtml(r) {
    var text = String(noteBodyText(r) || '').replace(/\r\n?/g, '\n').trim();
    if (!text) return '<div class="nb-read-p">这条记录还没有正文。</div>';
    var lines = text.split('\n');
    var out = [];
    var code = null;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (/^\s*```/.test(line)) {
        if (code) { out.push('<pre class="nb-code">' + esc(code.join('\n')) + '</pre>'); code = null; }
        else code = [];
        continue;
      }
      if (code) { code.push(line); continue; }
      var t = line.trim();
      if (!t) { out.push('<div class="nb-gap"></div>'); continue; }
      if (/^---+$/.test(t)) { out.push('<hr class="nb-hr">'); continue; }
      var h = t.match(/^#{1,6}\s+(.+)$/);
      if (h) { out.push('<div class="nb-read-h">' + noteInline(h[1]) + '</div>'); continue; }
      if (/^[-*]\s+/.test(t)) { out.push('<div class="nb-read-li">• ' + noteInline(t.replace(/^[-*]\s+/, '')) + '</div>'); continue; }
      if (/^\d+[.)]\s+/.test(t)) { out.push('<div class="nb-read-li">' + noteInline(t) + '</div>'); continue; }
      if (/^>\s?/.test(t)) { out.push('<div class="nb-read-quote">' + noteInline(t.replace(/^>\s?/, '')) + '</div>'); continue; }
      out.push('<div class="nb-read-p">' + noteInline(t) + '</div>');
    }
    if (code) out.push('<pre class="nb-code">' + esc(code.join('\n')) + '</pre>');
    return out.join('');
  }

  function savedFigureRows(figs) {
    if (!figs || !figs.length) return '<div class="dt-empty">还没有保存的图解。生成图后点“保存到笔记”。</div>';
    return '<div class="fig-list">' + figs.map(function (f) {
      var title = String(f.title || '导师图解');
      var caption = String(f.caption || '').trim();
      var showCaption = caption && caption !== title;
      return '<article class="fig-card"><div class="fig-card-main">' +
        '<div class="fig-badge">DIAGRAM 图解</div>' +
        '<h4 class="fig-card-title"><button type="button" class="fig-title-btn" onclick="DTWorkspace.openSavedFigure(' + f.id + ')">' + esc(title) + '</button></h4>' +
        (showCaption ? '<div class="fig-cap">' + esc(caption) + '</div>' : '') +
        '<div class="fig-meta">' + esc(fmtDate(f.created_at)) + '</div>' +
        '</div><div class="fig-actions">' +
        '<button type="button" class="btn btn-sm" onclick="DTWorkspace.openSavedFigure(' + f.id + ')">OPEN 打开</button>' +
        '<button type="button" class="btn btn-sm btn-danger" onclick="DTWorkspace.deleteSavedFigure(' + f.id + ')">DEL</button>' +
        '</div></article>';
    }).join('') + '</div>';
  }

  async function openSavedFigure(id) {
    try {
      var data = await fetch('/api/tutor/figures/' + id).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
      var f = data.figure || data || {};
      var title = f.title || '导师图解';
      var html = f.html || '';
      if (!html) {
        var resp = await fetch('/api/tutor/figures/' + id + '/file');
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        html = await resp.text();
      }
      // Reuse the same pan/zoom viewer as inline tutor figures. It fits the whole
      // 1200x800 canvas on open; wheel zooms, drag pans, double-click/Esc resets/closes.
      var svgFig = typeof svgFigureFromHtml === 'function' ? svgFigureFromHtml(html) : null;
      if (window.TutorImageViewer && (svgFig || html)) {
        window.TutorImageViewer.open(svgFig ? { kind: 'image', src: svgFig.src, title: title } : { kind: 'html', html: html, title: title });
        return;
      }
      var body = '<div class="dt-saved-figure"><iframe sandbox="" src="/api/tutor/figures/' + id + '/file" title="' + esc(title) + '"></iframe></div>' +
        '<div class="dt-note" style="margin-top:8px;">' + esc(f.caption || '') + '</div>' +
        '<div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE 关闭</button>' +
        '<button class="btn btn-sm btn-danger" onclick="DTWorkspace.deleteSavedFigure(' + id + ')">DELETE 删除</button></div>';
      modal(title, '已保存的导师图解', body);
    } catch (e) { toast('读取图解失败：' + e.message, 'error'); }
  }

  async function deleteSavedFigure(id) {
    if (!confirm('删除这张图解？')) return;
    try {
      await fetch('/api/tutor/figures/' + id, { method: 'DELETE' });
      toast('图解已删除', 'success');
      closeModal();
      go('notebook');
    } catch (e) { toast('删除失败：' + e.message, 'error'); }
  }

  async function notebook(content) {
    var data = null;
    try { data = await dtApi('/api/notebooks'); } catch (e) {}
    var list = (data && data.notebooks) || [];
    var figs = [];
    try {
      var fr = await fetch('/api/tutor/figures').then(function (r) { return r.json(); });
      figs = (fr && fr.figures) || [];
    } catch (e) {}
    content.innerHTML = card('NOTEBOOKS 笔记本',
      '<div style="padding:14px 16px;"><div class="dt-actions"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newNotebook()">NEW NOTEBOOK 新建</button><button class="btn btn-sm" onclick="DTWorkspace.go(\'notebook\')">REFRESH 刷新</button></div>' +
      (list.length ? '<div class="nb-shelf">' + list.map(function (n) {
        return '<button type="button" class="nb-shelf-card" onclick="DTWorkspace.openNotebook(\'' + esc(n.id) + '\')"><span class="nb-shelf-main"><span class="nb-shelf-name">' + esc(n.name) + '</span><span class="nb-shelf-meta">' + esc(n.description || '收集、整理和复习') + '</span></span><span class="nb-shelf-count">' + (n.record_count || 0) + ' 条记录</span></button>';
      }).join('') + '</div>' : empty('还没有笔记本。把导师回答、题目和研究记录收进来。')) + '</div>') +
      card('SAVED FIGURES 图解笔记',
        '<div style="padding:14px 16px;"><div class="dt-note" style="margin-bottom:10px;">导师生成的 HTML/SVG 图解保存在这里，刷新页面也不会丢。点开后可用滚轮缩放、拖动平移。</div>' + savedFigureRows(figs) + '</div>');
  }
  function newNotebook() {
    modal('NEW NOTEBOOK', '为这门课建立一个收集主题。',
      '<div class="dt-form"><input class="dt-input" id="dt-nb-name" placeholder="Notebook name"><textarea class="dt-textarea" id="dt-nb-desc" rows="3" placeholder="Description (optional)"></textarea>' +
      '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createNotebook()">CREATE 创建</button></div></div>');
  }
  async function createNotebook() {
    var name = (document.getElementById('dt-nb-name') || {}).value || '';
    var desc = (document.getElementById('dt-nb-desc') || {}).value || '';
    if (!name.trim()) { toast('请输入名称', 'error'); return; }
    try { await dtApi('/api/notebooks', { method: 'POST', body: JSON.stringify({ name: name.trim(), description: desc.trim(), color: '#e60012', icon: 'book' }) }); closeModal(); toast('笔记本已创建', 'success'); go('notebook'); }
    catch (e) { toast('创建失败：' + e.message, 'error'); }
  }
  async function openNotebook(id) {
    try {
      var n = await dtApi('/api/notebooks/' + encodeURIComponent(id));
      var recs = n.records || n.items || [];
      var body = '<div class="dt-actions" style="margin-bottom:10px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newNotebookRecord(\'' + esc(id) + '\')">NEW RECORD 新建记录</button><button class="btn btn-sm" onclick="DTWorkspace.exportNotebook(\'' + esc(id) + '\',\'' + esc(n.name || 'notebook') + '\')">EXPORT 导出 MD</button></div>';
      if (recs.length) {
        body += '<div class="nb-records">' + recs.map(function (r) {
          var rid = r.id || r.record_id;
          var title = noteDisplayTitle(r);
          var q = String(r.user_query || '').trim();
          if (q && q === String(r.title || '').trim()) q = '';
          var preview = notePreview(r);
          return '<article class="nb-card">' +
            '<div class="nb-card-head"><span class="nb-badge">' + esc(noteTypeLabel(r.type || r.record_type)) + '</span><span class="nb-date">' + esc(fmtDate(r.created_at)) + '</span></div>' +
            '<button type="button" class="nb-card-title" onclick="DTWorkspace.openNotebookRecord(\'' + esc(id) + '\',\'' + esc(rid) + '\')">' + esc(title) + '</button>' +
            (q ? '<div class="nb-card-q">问：' + esc(q) + '</div>' : '') +
            (preview ? '<div class="nb-card-preview">' + esc(preview) + '</div>' : '') +
            '<div class="nb-card-actions"><button type="button" class="btn btn-sm" onclick="DTWorkspace.openNotebookRecord(\'' + esc(id) + '\',\'' + esc(rid) + '\')">OPEN 阅读</button><button type="button" class="btn btn-sm btn-danger" onclick="DTWorkspace.deleteNotebookRecord(\'' + esc(id) + '\',\'' + esc(rid) + '\')">DEL</button></div>' +
            '</article>';
        }).join('') + '</div>';
      } else {
        body += '<div class="dt-empty">还没有记录。把导师回答、题目、研究结论收进来。</div>';
      }
      body += '<div class="dt-actions" style="margin-top:12px;"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE 关闭</button></div>';
      modal(n.name || 'NOTEBOOK', recs.length + ' records · ' + (n.description || '收集、整理、导出'), body, { wide: true });
    } catch (e) { toast('读取失败：' + e.message, 'error'); }
  }

  async function openNotebookRecord(id, rid) {
    try {
      var n = await dtApi('/api/notebooks/' + encodeURIComponent(id));
      var recs = n.records || n.items || [];
      var r = null;
      for (var i = 0; i < recs.length; i++) {
        if (String(recs[i].id || recs[i].record_id) === String(rid)) { r = recs[i]; break; }
      }
      if (!r) { toast('记录不存在或已被删除', 'error'); return; }
      var title = noteDisplayTitle(r);
      var q = String(r.user_query || '').trim();
      if (q && q === String(r.title || '').trim()) q = '';
      var body = '<div class="nb-reader">' +
        (q ? '<div class="nb-reader-q"><b>问</b><span>' + esc(q) + '</span></div>' : '') +
        '<div class="nb-read">' + noteBodyHtml(r) + '</div>' +
        '</div>' +
        '<div class="dt-actions" style="margin-top:14px;">' +
        '<button type="button" class="btn btn-sm" onclick="DTWorkspace.openNotebook(\'' + esc(id) + '\')">BACK 返回</button>' +
        '<button type="button" class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE 关闭</button>' +
        '<button type="button" class="btn btn-sm btn-danger" onclick="DTWorkspace.deleteNotebookRecord(\'' + esc(id) + '\',\'' + esc(rid) + '\')">DELETE 删除</button>' +
        '</div>';
      modal(title, noteTypeLabel(r.type || r.record_type) + ' · ' + fmtDate(r.created_at) + ' · ' + (n.name || '笔记'), body, { wide: true });
    } catch (e) { toast('读取记录失败：' + e.message, 'error'); }
  }
  function newNotebookRecord(id) {
    modal('NEW RECORD 新建记录', '把一段内容收进这个笔记本；以后可用于生成书、阅读或伙伴上下文。',
      '<div class="dt-form"><input class="dt-input" id="dt-nbr-title" placeholder="标题，例如：TCP 拥塞控制总结">' +
      '<select class="dt-select" id="dt-nbr-type"><option value="co_writer">NOTE 笔记 / 写作</option><option value="chat">CHAT 对话摘录</option><option value="question">QUESTION 题目</option><option value="research">RESEARCH 研究</option></select>' +
      '<textarea class="dt-textarea" id="dt-nbr-content" rows="8" placeholder="内容、结论、题目解析……"></textarea>' +
      '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createNotebookRecord(\'' + esc(id) + '\')">SAVE 保存</button></div></div>');
  }
  async function createNotebookRecord(id) {
    var title = (document.getElementById('dt-nbr-title') || {}).value || '';
    var type = (document.getElementById('dt-nbr-type') || {}).value || 'co_writer';
    var content = (document.getElementById('dt-nbr-content') || {}).value || '';
    if (!title.trim() || !content.trim()) { toast('标题和内容不能为空', 'error'); return; }
    try {
      await dtApi('/api/notebooks/actions/add-record', { method: 'POST', body: JSON.stringify({
        notebook_ids: [id], record_type: type, title: title.trim(),
        summary: content.trim().slice(0, 300), user_query: title.trim(), output: content.trim(),
        metadata: { source: 'memorylab' }, kb_name: null
      }) });
      closeModal(); toast('记录已加入笔记本', 'success'); openNotebook(id);
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  }
  async function deleteNotebookRecord(id, rid) {
    if (!confirm('删除这条记录？')) return;
    try { await dtApi('/api/notebooks/' + encodeURIComponent(id) + '/records/' + encodeURIComponent(rid), { method: 'DELETE' }); toast('记录已删除', 'success'); openNotebook(id); }
    catch (e) { toast('删除失败：' + e.message, 'error'); }
  }
  async function exportNotebook(id, name) {
    try {
      var resp = await fetch('/dt-api/api/notebooks/' + encodeURIComponent(id) + '/export');
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      var text = await resp.text();
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
      a.download = (name || 'notebook') + '.md'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    } catch (e) { toast('导出失败：' + e.message, 'error'); }
  }

  async function memory(content) {
    var data = await dtApi('/api/memory/overview');
    var docs = data.docs || [];
    content.innerHTML = card('MEMORY 记忆',
      '<div style="padding:12px 14px;" class="dt-list">' + (docs.length ? docs.map(function (d) {
        return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(d.layer + ' / ' + d.key) + '</b><small>' + (d.entry_count || 0) + ' entries · ' + (d.exists ? 'ready' : 'empty') + ' · ' + fmtDate(d.updated_at) + '</small></div><span class="dt-pill">' + esc(d.layer) + '</span></div>';
      }).join('') : empty('记忆还是空的。和导师多聊几轮后自动沉淀。')) + '</div>') +
      '<div class="dt-note">L1 事实 / L2 学习状态 / L3 画像与偏好 · 由 DeepTutor 自动维护。</div>';
  }

  var AGENT_PLAN_MARKER = '[AGENT-PLAN]';
  var AGENT_PROJECT_KEY = 'memorylabAgentProject';

  function agentProjectName(value) {
    return String(value || '').replace(/[\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  }

  function agentProjectMarker(project) {
    return '[AGENT-PLAN:' + agentProjectName(project) + ']';
  }

  function agentEventProject(event) {
    var notes = String((event && event.notes) || '');
    var m = notes.match(/\[AGENT-PLAN:([^\]]+)\]/);
    if (m) return agentProjectName(m[1]);
    if (notes.indexOf(AGENT_PLAN_MARKER) >= 0) return '默认项目';
    return '';
  }

  function agentSavedProject() {
    try { return agentProjectName(localStorage.getItem(AGENT_PROJECT_KEY) || ''); }
    catch (e) { return ''; }
  }

  function agentProjectOptionsHtml() {
    var names = {};
    (agentPlanState.calendarEvents || []).forEach(function (e) {
      var p = agentEventProject(e);
      if (p && p !== '默认项目') names[p] = true;
    });
    return Object.keys(names).sort().map(function (p) {
      return '<option value="' + agentEscape(p) + '"></option>';
    }).join('');
  }

  function agentInitialProject() {
    return (agentPlanState.generated && agentPlanState.generated.project) || agentSavedProject();
  }


  var agentPlanState = {
    partners: [],
    tasks: [],
    generated: null,
    busy: false
  };
  var AGENT_PLAN_STYLES = [
    { id: 'strategy', name: '战略导师 · 先保底再推进', instruction: '你是稳重的学习规划导师。先保证核心目标每天有推进，再安排拓展内容；给每块任务留出明确输出。' },
    { id: 'sprint', name: '冲刺教练 · 紧贴截止日期', instruction: '你是冲刺型学习教练。围绕最近的截止日期压缩范围，优先安排高价值任务，减少低产出的重复阅读。' },
    { id: 'recovery', name: '恢复导师 · 低压力节奏', instruction: '你是恢复型学习导师。优先安排短时高频、低认知负荷的任务，避免同一天堆太多难点，让计划能持续。' }
  ];

  function agentDefaultDate(days) {
    var d = new Date();
    d.setDate(d.getDate() + (days || 0));
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function agentIso(date, time) {
    return new Date(date + 'T' + (time || '09:00') + ':00+08:00').toISOString();
  }

  function agentEscape(value) {
    return esc(String(value == null ? '' : value));
  }

  function agentPanelHtml() {
    return '<div style="padding:14px;" class="agent-plan-panel">' +
      '<div class="agent-plan-head"><div><b>AGENT MENTOR 智能排程</b><p>选导师，写目标，导入任务，生成一周时间块。</p></div><span class="dt-pill">AUTO PLAN</span></div>' +
      '<div class="agent-plan-mentor-bar">' +
        '<label class="agent-plan-label">导师选择</label>' +
        '<select class="dt-input" id="agent-mentor-select" onchange="DTWorkspace.agentMentorChanged()">' +
          AGENT_PLAN_STYLES.map(function (m) { return '<option value="style:' + m.id + '">' + agentEscape(m.name) + '</option>'; }).join('') +
        '</select>' +
        '<span id="agent-mentor-status" class="agent-plan-status">正在读取可用导师…</span>' +
      '</div>' +
      '<div class="agent-plan-project-bar">' +
        '<label class="agent-plan-label">项目 / 课程</label>' +
        '<input class="dt-input" id="agent-plan-project" list="agent-project-list" value="' + agentEscape(agentInitialProject()) + '" placeholder="例如：计算机网络 / 深度学习">' +
        '<datalist id="agent-project-list">' + agentProjectOptionsHtml() + '</datalist>' +
        '<span class="agent-plan-status">不同项目互不覆盖</span>' +
      '</div>' +
      '<div class="agent-plan-grid">' +
        '<div>' +
          '<label class="agent-plan-label">目标 / 计划</label>' +
          '<textarea class="dt-textarea agent-plan-goal" id="agent-plan-goal" rows="4" placeholder="本周完成什么；每天大约多久。"></textarea>' +
          '<div class="agent-plan-dates">' +
            '<label>开始 <input class="dt-input" id="agent-plan-start" type="date" value="' + agentDefaultDate(0) + '"></label>' +
            '<label>结束 <input class="dt-input" id="agent-plan-end" type="date" value="' + agentDefaultDate(6) + '"></label>' +
            '<label>每天分钟 <input class="dt-input" id="agent-plan-minutes" type="number" min="20" max="480" step="10" value="120"></label>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<label class="agent-plan-label">导入任务 · 一行一个</label>' +
          '<textarea class="dt-textarea agent-plan-tasks" id="agent-plan-tasks" rows="4" placeholder="一行一个任务；可导入 txt / md / csv / docx / pdf"></textarea>' +
          '<div class="dt-actions" style="margin-top:7px;">' +
            '<button class="btn btn-sm" onclick="DTWorkspace.chooseAgentTaskFile()">IMPORT 导入文件</button>' +
            '<input type="file" id="agent-plan-file" accept=".txt,.md,.csv,.docx,.pdf" hidden onchange="DTWorkspace.importAgentTaskFile(this)">' +
            '<button class="btn btn-sm" onclick="DTWorkspace.previewAgentTasks()">PREVIEW 预览任务</button>' +
            '<button class="btn btn-sm" onclick="DTWorkspace.clearAgentTasks()">CLEAR TASKS 清空</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="agent-plan-preview" class="agent-plan-preview"></div>' +
      '<div class="dt-actions" style="margin-top:9px;">' +
        '<button class="btn btn-sm btn-primary" id="agent-plan-generate" onclick="DTWorkspace.generateAgentSchedule()">GENERATE 生成日程</button>' +
        '<button class="btn btn-sm" id="agent-plan-apply" onclick="DTWorkspace.applyAgentSchedule()" disabled>APPLY 自动更新日历</button>' +
        '<button class="btn btn-sm" id="agent-plan-rollover" onclick="DTWorkspace.updateExistingPlan()">ROLLOVER 顺延现有计划</button>' +
        '<button class="btn btn-sm" onclick="DTWorkspace.clearAgentSchedule()">CLEAR 清除当前项目</button>' +
      '</div>' +
      '<div id="agent-plan-status" class="agent-plan-status" style="margin-top:7px;"></div>' +
    '</div>';
  }

  async function loadAgentMentors() {
    var select = document.getElementById('agent-mentor-select');
    var status = document.getElementById('agent-mentor-status');
    if (!select) return;
    var partners = [];
    try {
      var data = await dtApi('/api/partners');
      partners = Array.isArray(data) ? data : (data.partners || []);
    } catch (e) {}
    // The default partner may point at a legacy workspace whose Windows ACL
    // is no longer writable. Prefer a dedicated, auto-provisioned partner.
    if (!partners.some(function (p) { return p.partner_id === 'memorylab'; })) {
      try {
        var created = await dtApi('/api/partners', {
          method: 'POST',
          body: JSON.stringify({
            name: 'MemoryLab 规划导师',
            description: 'MemoryLab 智能排程专用伙伴',
            language: 'Chinese',
            emoji: '🧭',
            color: '#2f6fde'
          })
        });
        if (created && created.partner_id) partners.push(created);
      } catch (e) {}
    }
    partners.sort(function (a, b) {
      var am = a.partner_id === 'memorylab' ? 0 : 1;
      var bm = b.partner_id === 'memorylab' ? 0 : 1;
      return am - bm;
    });
    agentPlanState.partners = partners;
    var options = AGENT_PLAN_STYLES.map(function (m) {
      return '<option value="style:' + m.id + '">' + agentEscape(m.name) + '</option>';
    });
    if (partners.length) {
      options = options.concat(partners.map(function (p) {
        return '<option value="partner:' + agentEscape(p.partner_id) + '">伙伴 · ' + agentEscape(p.name || p.partner_id) + '</option>';
      }));
    }
    select.innerHTML = '<optgroup label="规划风格">' + options.slice(0, AGENT_PLAN_STYLES.length).join('') + '</optgroup>' +
      (partners.length ? '<optgroup label="DeepTutor 伙伴">' + options.slice(AGENT_PLAN_STYLES.length).join('') + '</optgroup>' : '');
    if (status) status.textContent = partners.length ? ('可用导师 ' + (AGENT_PLAN_STYLES.length + partners.length) + ' 个') : '使用内置规划风格';
  }

  function agentMentorChanged() {
    var status = document.getElementById('agent-mentor-status');
    if (!status) return;
    var value = (document.getElementById('agent-mentor-select') || {}).value || '';
    if (value.indexOf('partner:') === 0) status.textContent = '已选择 DeepTutor 伙伴导师';
    else status.textContent = '已选择内置规划风格';
  }

  function chooseAgentTaskFile() {
    var el = document.getElementById('agent-plan-file');
    if (el) el.click();
  }

  function agentDecodeName(bytes, start, len) {
    try { return new TextDecoder('utf-8').decode(bytes.slice(start, start + len)); }
    catch (e) { return ''; }
  }

  function agentReadU16(bytes, off) {
    return bytes[off] | (bytes[off + 1] << 8);
  }

  function agentReadU32(bytes, off) {
    return (bytes[off] | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (bytes[off + 3] << 24)) >>> 0;
  }

  function agentFindZipEntry(bytes, wanted) {
    for (var i = 0; i + 46 < bytes.length; i++) {
      if (bytes[i] !== 0x50 || bytes[i + 1] !== 0x4b || bytes[i + 2] !== 0x01 || bytes[i + 3] !== 0x02) continue;
      var method = agentReadU16(bytes, i + 10);
      var compressedSize = agentReadU32(bytes, i + 20);
      var nameLen = agentReadU16(bytes, i + 28);
      var extraLen = agentReadU16(bytes, i + 30);
      var commentLen = agentReadU16(bytes, i + 32);
      var localOffset = agentReadU32(bytes, i + 42);
      var name = agentDecodeName(bytes, i + 46, nameLen);
      if (name !== wanted) { i += 45 + nameLen + extraLen + commentLen; continue; }
      if (localOffset + 30 > bytes.length) return null;
      var localNameLen = agentReadU16(bytes, localOffset + 26);
      var localExtraLen = agentReadU16(bytes, localOffset + 28);
      var dataStart = localOffset + 30 + localNameLen + localExtraLen;
      var data = bytes.slice(dataStart, dataStart + compressedSize);
      return { method: method, data: data };
    }
    return null;
  }

  async function agentInflateRaw(data) {
    if (typeof DecompressionStream === 'undefined') throw new Error('当前环境不支持 DOCX 解压');
    var stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(stream).text();
  }

  async function agentExtractDocxText(file) {
    var bytes = new Uint8Array(await file.arrayBuffer());
    var entry = agentFindZipEntry(bytes, 'word/document.xml');
    if (!entry) throw new Error('DOCX 中找不到正文 document.xml');
    var xml = entry.method === 8 ? await agentInflateRaw(entry.data) : new TextDecoder('utf-8').decode(entry.data);
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('DOCX 正文 XML 解析失败');
    var paragraphs = doc.getElementsByTagNameNS('*', 'p');
    var lines = [];
    for (var i = 0; i < paragraphs.length; i++) {
      var text = String(paragraphs[i].textContent || '').replace(/\s+/g, ' ').trim();
      if (text) lines.push(text);
    }
    if (!lines.length) {
      var plain = xml.replace(/<w:tab[^>]*\/>/gi, ' ').replace(/<w:br[^>]*\/>/gi, '\n').replace(/<\/w:p>/gi, '\n').replace(/<[^>]+>/g, ' ');
      lines = plain.split(/\r?\n/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    }
    return lines.join('\n');
  }

  var _pdfjsPromise = null;
  function ensurePdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (_pdfjsPromise) return _pdfjsPromise;
    _pdfjsPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'vendor/pdfjs/pdf.min.js';
      script.async = true;
      script.onload = function () {
        if (window.pdfjsLib) resolve(window.pdfjsLib);
        else reject(new Error('PDF.js 初始化失败'));
      };
      script.onerror = function () {
        _pdfjsPromise = null;
        reject(new Error('PDF.js 加载失败'));
      };
      document.head.appendChild(script);
    });
    return _pdfjsPromise;
  }

  async function agentExtractPdfText(file) {
    if (!window.pdfjsLib) {
      try { await ensurePdfJs(); } catch (e) { throw new Error('PDF.js 加载失败，无法解析 PDF'); }
    }
    if (!window.pdfjsLib) throw new Error('PDF.js 未加载，无法解析 PDF');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
    var data = new Uint8Array(await file.arrayBuffer());
    var pdf = await window.pdfjsLib.getDocument({ data: data, isEvalSupported: false }).promise;
    var maxPages = Math.min(pdf.numPages, 30);
    var lines = [];
    for (var p = 1; p <= maxPages && lines.length < 80; p++) {
      var page = await pdf.getPage(p);
      var content = await page.getTextContent({ includeMarkedContent: false });
      var current = '';
      var lastY = null;
      for (var i = 0; i < content.items.length; i++) {
        var item = content.items[i];
        var str = String(item.str || '');
        if (!str.trim()) continue;
        var y = item.transform && item.transform[5];
        if (lastY !== null && y != null && Math.abs(y - lastY) > 2) {
          if (current.trim()) lines.push(current.replace(/\s+/g, ' ').trim());
          current = '';
        }
        current += (current && !/\s$/.test(current) ? ' ' : '') + str;
        lastY = y == null ? lastY : y;
        if (item.hasEOL && current.trim()) {
          lines.push(current.replace(/\s+/g, ' ').trim());
          current = '';
        }
        if (lines.length >= 80) break;
      }
      if (current.trim() && lines.length < 80) lines.push(current.replace(/\s+/g, ' ').trim());
    }
    var pages = pdf.numPages;
    await pdf.destroy();
    lines = lines.map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) throw new Error('PDF 没有可提取的文字，可能是扫描版');
    if (pages > maxPages) toast('PDF 共 ' + pages + ' 页，只解析前 ' + maxPages + ' 页', 'info');
    return lines.join('\n');
  }

  async function importAgentTaskFile(input) {
    var file = input && input.files && input.files[0];
    if (!file) return;
    var name = String(file.name || '').toLowerCase();
    var area = document.getElementById('agent-plan-tasks');
    if (!area) return;
    try {
      var text = '';
      if (/\.docx$/.test(name)) {
        text = await agentExtractDocxText(file);
      } else if (/\.pdf$/.test(name)) {
        text = await agentExtractPdfText(file);
      } else if (/\.(txt|md|csv)$/.test(name)) {
        var bytes = new Uint8Array(await file.arrayBuffer());
        for (var i = 0; i < bytes.length; i++) {
          if (bytes[i] === 0) throw new Error('这个文件像二进制文件，不是文本任务清单。');
        }
        text = new TextDecoder('utf-8').decode(bytes);
      } else {
        throw new Error('只支持 .txt、.md、.csv、.docx 任务清单。');
      }
      var lines = text.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (lines.length > 80) {
        lines = lines.slice(0, 80);
        toast('文件内容较多，只导入前 80 行', 'info');
      }
      if (!lines.length) throw new Error('文件里没有可导入的文字。');
      var existing = String(area.value || '').trim();
      area.value = existing ? existing + '\n' + lines.join('\n') : lines.join('\n');
      previewAgentTasks();
      agentSetStatus('已从 ' + file.name + ' 导入 ' + lines.length + ' 行任务。');
    } catch (e) {
      agentSetStatus('导入失败：' + e.message, true);
    } finally {
      input.value = '';
    }
  }

  function clearAgentTasks() {
    var area = document.getElementById('agent-plan-tasks');
    if (area) area.value = '';
    previewAgentTasks();
    agentSetStatus('已清空任务输入。');
  }

  function agentTaskLines() {
    var area = document.getElementById('agent-plan-tasks');
    return String((area && area.value) || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function previewAgentTasks() {
    var lines = agentTaskLines();
    var out = document.getElementById('agent-plan-preview');
    if (!out) return;
    out.innerHTML = lines.length
      ? '<div class="agent-plan-task-preview"><b>待排任务 ' + lines.length + '</b><div class="agent-plan-task-tags">' + lines.map(function (t) { return '<span class="agent-plan-tag">' + agentEscape(t) + '</span>'; }).join('') + '</div></div>'
      : '';
  }

  function agentSetStatus(text, isError) {
    var el = document.getElementById('agent-plan-status');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'agent-plan-status' + (isError ? ' is-error' : '');
  }

  function agentParseJson(raw) {
    var text = String(raw || '').trim();
    var a = text.indexOf('{');
    if (a < 0) throw new Error('导师没有返回结构化日程');
    var b = text.lastIndexOf('}');
    if (b > a) {
      try { return JSON.parse(text.slice(a, b + 1)); } catch (e) {}
    }
    // The model can hit its output limit mid-array. Keep every complete
    // schedule object instead of discarding the whole useful answer.
    var scheduleKey = text.indexOf('"schedule"');
    if (scheduleKey < 0) throw new Error('导师没有返回结构化日程');
    var arrayStart = text.indexOf('[', scheduleKey);
    if (arrayStart < 0) throw new Error('导师没有返回结构化日程');
    var items = [];
    var depth = 0;
    var inString = false;
    var escaped = false;
    var objectStart = -1;
    for (var i = arrayStart + 1; i < text.length; i++) {
      var ch = text.charAt(i);
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === String.fromCharCode(92)) escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === '{') {
        if (depth === 0) objectStart = i;
        depth++;
      } else if (ch === '}') {
        if (depth > 0) {
          depth--;
          if (depth === 0 && objectStart >= 0) {
            try {
              var item = JSON.parse(text.slice(objectStart, i + 1));
              if (item && item.date && item.start && item.end) items.push(item);
            } catch (e) {}
            objectStart = -1;
          }
        }
      } else if (ch === ']' && depth === 0) {
        break;
      }
    }
    if (!items.length) throw new Error('导师没有返回完整的日程块');
    var summary = '';
    var match = text.match(/"summary"\s*:\s*"((?:\\.|[^"\\])*)"/);
    if (match) {
      try { summary = JSON.parse('"' + match[1] + '"'); } catch (e) { summary = match[1]; }
    }
    return { summary: summary, schedule: items, tasks: [] };
  }

  function agentMentorInstruction(value) {
    if (value && value.indexOf('partner:') === 0) {
      return '你是 DeepTutor 学习伙伴，请以严谨、可执行的方式帮助用户制定日程。';
    }
    var style = AGENT_PLAN_STYLES.filter(function (m) { return value === ('style:' + m.id); })[0];
    return style ? style.instruction : AGENT_PLAN_STYLES[0].instruction;
  }

  function agentLocalFallback(goal, tasks, start, end, minutes) {
    var dates = [];
    var d = new Date(start + 'T00:00:00+08:00');
    var last = new Date(end + 'T00:00:00+08:00');
    while (d <= last && dates.length < 14) {
      dates.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
      d.setDate(d.getDate() + 1);
    }
    var works = (tasks && tasks.length) ? tasks.slice() : [];
    if (!works.length && goal) works.push(goal);
    if (!works.length) works.push('学习任务');
    var perDay = works.length > dates.length ? 2 : 1;
    var total = 0;
    var schedule = [];
    for (var i = 0; i < dates.length && total < 12; i++) {
      for (var j = 0; j < perDay && total < 12; j++) {
        var index = (i * perDay + j) % works.length;
        var title = String(works[index]).replace(/\s+/g, ' ').slice(0, 36);
        var slot = 19 * 60 + j * 70;
        var dur = Math.max(25, Math.min(60, Math.round(Math.max(20, minutes) / 2 / 5) * 5));
        var endSlot = Math.min(23 * 60 + 30, slot + dur);
        function clock(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
        schedule.push({
          date: dates[i],
          start: clock(slot),
          end: clock(endSlot),
          title: title,
          notes: '本地排程：' + String(works[index]).slice(0, 70)
        });
        total++;
        if (works.length === 1) break;
      }
    }
    return { summary: '本地生成的可执行时间块（导师接口暂不可用）', schedule: schedule, tasks: [] };
  }

  async function generateAgentSchedule() {
    if (agentPlanState.busy) return;
    var goal = String((document.getElementById('agent-plan-goal') || {}).value || '').trim();
    var start = (document.getElementById('agent-plan-start') || {}).value || '';
    var end = (document.getElementById('agent-plan-end') || {}).value || '';
    var minutes = Number((document.getElementById('agent-plan-minutes') || {}).value || 120);
    var tasks = agentTaskLines();
    var project = agentProjectName((document.getElementById('agent-plan-project') || {}).value);
    if (!project) { agentSetStatus('先填写项目名，例如：计算机网络', true); return; }
    if (!goal && !tasks.length) { agentSetStatus('请先写目标或导入任务。', true); return; }
    if (!start || !end || end < start) { agentSetStatus('日期范围不合法。', true); return; }
    var mentorValue = (document.getElementById('agent-mentor-select') || {}).value || 'style:strategy';
    var partner = null;
    if (mentorValue.indexOf('partner:') === 0) {
      partner = agentPlanState.partners.filter(function (p) { return p.partner_id === mentorValue.slice(8); })[0];
    }
    if (!partner && agentPlanState.partners.length) partner = agentPlanState.partners[0];
    var prompt = [
      '你负责把学习目标和任务整理成每天可执行的日程。请只返回一个 JSON 对象，不要 Markdown 代码块，不要解释。',
      agentMentorInstruction(mentorValue),
      'JSON 结构必须是：',
      '{"summary":"一句话总结","schedule":[{"date":"YYYY-MM-DD","start":"HH:MM","end":"HH:MM","title":"时间块标题","notes":"具体做什么"}],"tasks":[{"title":"任务标题","due_date":"YYYY-MM-DD","note":"说明"}]}',
      '要求：',
      '1. 日期范围是 ' + start + ' 到 ' + end + '，每天最多安排 ' + Math.max(20, minutes) + ' 分钟，每天 1–2 个时间块，总计不超过 12 个。',
      '2. 时间块要具体、可执行，包含复习、练习、整理等不同认知负荷。',
      '3. 不要安排不存在于目标或任务中的内容。',
      '4. 项目/课程：' + project,
      '5. 目标：' + (goal || '未填写'),
      '6. 用户任务：' + (tasks.length ? tasks.join('；') : '未填写') + '。',
      '7. 每个 notes 不超过 40 个汉字，保持紧凑；JSON 必须完整闭合，不要输出 Markdown。'
    ].join('\n');
    agentPlanState.busy = true;
    var btn = document.getElementById('agent-plan-generate');
    if (btn) btn.disabled = true;
    agentSetStatus('导师正在排程…');
    try {
      var responseText = '';
      var parsed = null;
      var usedFallback = false;
      var mentorName = partner ? (partner.name || partner.partner_id) : 'MemoryLab 导师';
      if (partner) {
        try {
          var data = await dtApi('/api/partners/' + encodeURIComponent(partner.partner_id) + '/chat', {
            method: 'POST',
            body: JSON.stringify({ content: prompt, session_id: null })
          });
          responseText = data && (data.content || data.answer || data.message);
          parsed = agentParseJson(responseText);
        } catch (partnerError) {
          usedFallback = true;
        }
      } else {
        usedFallback = true;
      }
      if (usedFallback) {
        agentSetStatus('DeepTutor 伙伴不可用，改用 MemoryLab 导师生成…');
        var tutor = await mlPostJson('/api/tutor/chat', { question: prompt, user_id: 1 });
        responseText = tutor && (tutor.answer || tutor.content || tutor.message);
        parsed = agentParseJson(responseText);
        mentorName = 'MemoryLab 导师';
      }
      var schedule = (parsed.schedule || []).filter(function (s) { return s && s.date && s.start && s.end; });
      if (!schedule.length) throw new Error('导师没有生成可用的时间块');

      // 未完成块自动顺延：只收集当前项目、过去 14 天、未标记 DONE 的块。
      var rollover = [];
      try { rollover = await agentCollectRollover(project, start); } catch (e) { rollover = []; }
      schedule = agentMergeRollover(schedule, rollover, start, end);
      var placedRollover = schedule.filter(function (x) { return x.rollover && x.rolloverId; });

      agentPlanState.generated = {
        project: project,
        mentor: mentorName,
        summary: parsed.summary || '',
        schedule: schedule,
        tasks: parsed.tasks || [],
        importedTasks: tasks,
        range: { start: start, end: end },
        rolloverFrom: agentAddDays(start, -14),
        rolloverEventIds: placedRollover.map(function (x) { return x.rolloverId; }),
        rolloverCount: placedRollover.length,
        createdFromFallback: usedFallback,
        createdAt: new Date().toISOString()
      };
      try { localStorage.setItem(AGENT_PROJECT_KEY, project); } catch (e) {}
      renderAgentPreview();
      var applyBtn = document.getElementById('agent-plan-apply');
      if (applyBtn) applyBtn.disabled = false;
      agentSetStatus('项目「' + project + '」已生成 ' + schedule.length + ' 个时间块' + (placedRollover.length ? '，顺延 ' + placedRollover.length + ' 项未完成' : '') + (usedFallback ? '（MemoryLab 导师）' : '') + '。');
    } catch (e) {
      try {
        var localPlan = agentLocalFallback(goal, tasks, start, end, minutes);
        var localRollover = [];
        try { localRollover = await agentCollectRollover(project, start); } catch (e2) { localRollover = []; }
        localPlan.schedule = agentMergeRollover(localPlan.schedule, localRollover, start, end);
        var localPlaced = localPlan.schedule.filter(function (x) { return x.rollover && x.rolloverId; });
        agentPlanState.generated = {
          project: project,
          mentor: '本地排程',
          summary: localPlan.summary,
          schedule: localPlan.schedule,
          tasks: [],
          importedTasks: tasks,
          range: { start: start, end: end },
          rolloverFrom: agentAddDays(start, -14),
          rolloverEventIds: localPlaced.map(function (x) { return x.rolloverId; }),
          rolloverCount: localPlaced.length,
          createdFromFallback: true,
          localFallback: true,
          createdAt: new Date().toISOString()
        };
        try { localStorage.setItem(AGENT_PROJECT_KEY, project); } catch (e2) {}
        renderAgentPreview();
        var localApply = document.getElementById('agent-plan-apply');
        if (localApply) localApply.disabled = false;
        agentSetStatus('导师接口异常，已用本地排程生成 ' + localPlan.schedule.length + ' 个时间块' + (localPlaced.length ? '，顺延 ' + localPlaced.length + ' 项未完成' : '') + '。');
      } catch (localError) {
        agentSetStatus('排程失败：' + e.message, true);
      }
    } finally {
      agentPlanState.busy = false;
      if (btn) btn.disabled = false;
    }
  }

  function renderAgentPreview() {
    var out = document.getElementById('agent-plan-preview');
    var plan = agentPlanState.generated;
    if (!out || !plan) return;
    var rows = plan.schedule.slice().sort(function (a, b) { return String(a.date + a.start).localeCompare(String(b.date + b.start)); });
    var byDay = {};
    var totalMinutes = 0;
    rows.forEach(function (s) {
      var sm = s.start.split(':'), em = s.end.split(':');
      var mins = Math.max(0, (Number(em[0]) * 60 + Number(em[1])) - (Number(sm[0]) * 60 + Number(sm[1])));
      totalMinutes += mins;
      if (!byDay[s.date]) byDay[s.date] = [];
      byDay[s.date].push(s);
    });
    var days = Object.keys(byDay).sort();
    var planMin = 9 * 60, planMax = 18 * 60;
    rows.forEach(function (s) {
      var a = s.start.split(':'), b = s.end.split(':');
      planMin = Math.min(planMin, Number(a[0]) * 60 + Number(a[1]));
      planMax = Math.max(planMax, Number(b[0]) * 60 + Number(b[1]));
    });
    var axisStart = Math.max(0, Math.floor(planMin / 60) * 60 - 60);
    var axisEnd = Math.min(1440, Math.ceil(planMax / 60) * 60 + 60);
    if (axisEnd - axisStart < 120) axisEnd = Math.min(1440, axisStart + 120);
    var axisSpan = axisEnd - axisStart;
    var dayCols = days.map(function (date) {
      var dayRows = byDay[date];
      var bars = dayRows.map(function (s, idx) {
        var sm = Number(s.start.split(':')[0]) * 60 + Number(s.start.split(':')[1]);
        var em = Number(s.end.split(':')[0]) * 60 + Number(s.end.split(':')[1]);
        var top = Math.max(0, Math.min(100, (sm - axisStart) / axisSpan * 100));
        var height = Math.max(6, Math.min(100 - top, (em - sm) / axisSpan * 100));
        return '<span class="plan-week-bar c' + (idx % 4) + '" style="top:' + top + '%;height:' + height + '%;" title="' + agentEscape(s.start + '–' + s.end + ' ' + (s.title || '')) + '"></span>';
      }).join('');
      return '<div class="plan-week-day"><b>' + agentEscape(date.slice(5).replace('-', '/')) + '</b><div class="plan-week-track">' + bars + '</div><small>' + dayRows.length + ' 块</small></div>';
    }).join('');
    out.innerHTML = '<div class="agent-plan-result">' +
      '<div class="agent-plan-result-head"><b>' + (plan.project ? agentEscape(plan.project) + ' · ' : '') + agentEscape(plan.mentor) + '</b><span class="agent-plan-kicker">AGENT PLAN</span></div>' +
      '<div class="plan-week-meta"><b>' + days.length + ' 天</b><span>' + rows.length + ' 个时间块</span><span>' + agentDurationText(totalMinutes) + '</span></div>' +
      '<div class="plan-week">' + dayCols + '</div>' +
      '<div class="agent-plan-task-line">导入任务 <b>' + plan.importedTasks.length + '</b>' + (plan.tasks.length ? ' · 导师建议 <b>' + plan.tasks.length + '</b>' : '') + (plan.rolloverCount ? ' · 顺延未完成 <b>' + plan.rolloverCount + '</b>' : '') + '</div>' +
    '</div>';
  }

  async function applyAgentSchedule() {
    var plan = agentPlanState.generated;
    if (!plan) { agentSetStatus('先点“生成日程”。', true); return; }
    if (agentPlanState.busy) return;
    agentPlanState.busy = true;
    var btn = document.getElementById('agent-plan-apply');
    if (btn) btn.disabled = true;
    var project = agentProjectName(plan.project);
    if (!project) { agentSetStatus('计划缺少项目名，请重新生成。', true); return; }
    var marker = agentProjectMarker(project);
    agentSetStatus('正在更新项目「' + project + '」…');
    try {
      var deleteFrom = plan.rolloverFrom || plan.range.start;
      var list = await dtApi('/api/calendar/events?start=' + encodeURIComponent(agentIso(deleteFrom, '00:00')) + '&end=' + encodeURIComponent(agentIso(plan.range.end, '23:59')) + '&tz=Asia%2FShanghai');
      var old = (list && list.occurrences) || [];
      var rolloverIds = {};
      (plan.rolloverEventIds || []).forEach(function (id) { rolloverIds[String(id)] = true; });
      for (var i = 0; i < old.length; i++) {
        var oldId = String(old[i].event_id || old[i].id || '');
        var oldDate = old[i].start ? agentLocalDateKey(old[i].start) : '';
        var inRange = oldDate >= plan.range.start && oldDate <= plan.range.end;
        if (agentEventProject(old[i]) === project && oldId && (inRange || rolloverIds[oldId])) {
          await dtApi('/api/calendar/events/' + encodeURIComponent(oldId), { method: 'DELETE' });
        }
      }
      var created = 0;
      for (var j = 0; j < plan.schedule.length; j++) {
        var s = plan.schedule[j];
        await dtApi('/api/calendar/events', {
          method: 'POST',
          body: JSON.stringify({
            calendar_id: 'default',
            title: s.title || '学习时间块',
            notes: marker + ' ' + (s.notes || ''),
            start: agentIso(s.date, s.start),
            end: agentIso(s.date, s.end),
            tzid: 'Asia/Shanghai'
          })
        });
        created++;
      }
      // Write only tasks the user explicitly imported; generated tasks remain in the preview.
      // The task-board store is optional for calendar updates: it may be
      // inaccessible while the calendar DB is healthy.
      var taskTitles = (plan.importedTasks || []);
      var existingTitles = {};
      var taskWarning = '';
      var createdTasks = 0;
      try {
        var board = await dtApi('/api/task-board');
        (board.cards || []).forEach(function (c) { if (!c.archived) existingTitles[String(c.title || '').trim()] = true; });
        for (var k = 0; k < taskTitles.length; k++) {
          var taskTitle = String(taskTitles[k]).trim().slice(0, 160);
          if (!taskTitle || existingTitles[taskTitle]) continue;
          await dtApi('/api/task-board/cards', {
            method: 'POST',
            body: JSON.stringify({ title: taskTitle, note: 'AGENT PLAN · ' + project + ' · ' + plan.summary, due_date: null })
          });
          existingTitles[taskTitle] = true;
          createdTasks++;
        }
      } catch (taskErr) {
        taskWarning = String(taskErr.message || taskErr).slice(0, 100);
      }
      var doneMessage = '项目「' + project + '」已更新 ' + created + ' 个时间块';
      if (createdTasks) doneMessage += '，' + createdTasks + ' 个新任务';
      if (taskWarning) doneMessage += '；任务看板暂不可写，已跳过（' + taskWarning + '）';
      agentSetStatus(doneMessage + '。');
      toast('项目「' + project + '」日历已更新' + (taskWarning ? '（任务看板跳过）' : ''), 'success');
      go('calendar');
    } catch (e) {
      agentSetStatus('更新失败：' + e.message, true);
    } finally {
      agentPlanState.busy = false;
      if (btn) btn.disabled = false;
    }
  }

  async function updateExistingPlan() {
    if (agentPlanState.busy) return;
    var project = agentSelectedProject();
    if (!project) { agentSetStatus('先填写要顺延的项目名。', true); return; }
    var start = (document.getElementById('agent-plan-start') || {}).value || agentDefaultDate(0);
    var end = (document.getElementById('agent-plan-end') || {}).value || agentDefaultDate(6);
    if (start > end) { agentSetStatus('结束日期不能早于开始日期。', true); return; }
    agentPlanState.busy = true;
    var btn = document.getElementById('agent-plan-rollover');
    if (btn) btn.disabled = true;
    agentSetStatus('正在读取「' + project + '」的旧计划…');
    try {
      var from = agentAddDays(start, -14);
      var res = await dtApi('/api/calendar/events?start=' + encodeURIComponent(agentIso(from, '00:00')) +
        '&end=' + encodeURIComponent(agentIso(end, '23:59')) + '&tz=Asia%2FShanghai');
      var events = (res && res.occurrences) || [];
      var now = new Date();
      var todayKey = agentLocalDateKey(now);
      var nowMinute = now.getHours() * 60 + now.getMinutes();
      var oldIncomplete = [];
      var baseSchedule = [];
      events.forEach(function (e) {
        if (!e || !e.start || !e.end) return;
        if (agentEventProject(e) !== project) return;
        var id = String(e.event_id || e.id || '');
        if (!id) return;
        var day = agentLocalDateKey(e.start);
        var endMin = agentClockMinute(agentClock(e.end));
        var isPast = day < start || (day === todayKey && day === start && endMin < nowMinute);
        if (!agentEventDone(e) && isPast) {
          oldIncomplete.push({
            event_id: id,
            date: day,
            start: agentClock(e.start),
            end: agentClock(e.end),
            title: agentCleanNotes(e.title || '') || String(e.title || '未完成任务'),
            notes: agentCleanNotes(e.notes)
          });
          return;
        }
        if (day >= start && day <= end && !agentEventDone(e)) {
          baseSchedule.push({
            date: day,
            start: agentClock(e.start),
            end: agentClock(e.end),
            title: agentCleanNotes(e.title || '') || '学习时间块',
            notes: agentCleanNotes(e.notes)
          });
        }
      });
      if (!oldIncomplete.length) {
        agentSetStatus('没有需要顺延的旧未完成块。', true);
        return;
      }
      var merged = agentMergeRollover(baseSchedule, oldIncomplete, start, end);
      var placed = merged.filter(function (x) { return x.rollover && x.rolloverId; });
      if (!placed.length) {
        agentSetStatus('旧未完成块没有可用空档，请缩短已有日程或减少任务。', true);
        return;
      }
      // Create first, then remove old blocks: if creation fails the old plan is not lost.
      for (var i = 0; i < placed.length; i++) {
        var s = placed[i];
        await dtApi('/api/calendar/events', {
          method: 'POST',
          body: JSON.stringify({
            calendar_id: 'default',
            title: s.title || '学习时间块',
            notes: agentProjectMarker(project) + ' ' + (s.notes || ''),
            start: agentIso(s.date, s.start),
            end: agentIso(s.date, s.end),
            tzid: 'Asia/Shanghai'
          })
        });
      }
      var seenIds = {};
      for (var j = 0; j < oldIncomplete.length; j++) {
        if (seenIds[oldIncomplete[j].event_id]) continue;
        seenIds[oldIncomplete[j].event_id] = true;
        await dtApi('/api/calendar/events/' + encodeURIComponent(oldIncomplete[j].event_id), { method: 'DELETE' });
      }
      agentPlanState.generated = null;
      agentSetStatus('已顺延 ' + placed.length + ' 个旧未完成块。');
      toast('「' + project + '」已顺延 ' + placed.length + ' 个未完成块', 'success');
      go('calendar');
    } catch (err) {
      agentSetStatus('顺延失败：' + err.message, true);
    } finally {
      agentPlanState.busy = false;
      if (btn) btn.disabled = false;
    }
  }

  async function clearAgentSchedule() {
    var start = (document.getElementById('agent-plan-start') || {}).value || agentDefaultDate(0);
    var end = (document.getElementById('agent-plan-end') || {}).value || agentDefaultDate(6);
    var project = agentProjectName((document.getElementById('agent-plan-project') || {}).value) || (agentPlanState.generated && agentPlanState.generated.project);
    if (!project) { agentSetStatus('先填写要清除的项目名。', true); return; }
    if (!confirm('清除项目「' + project + '」的自动日程？其他项目会保留。任务看板不会删除。')) return;
    try {
      var list = await dtApi('/api/calendar/events?start=' + encodeURIComponent(agentIso(start, '00:00')) + '&end=' + encodeURIComponent(agentIso(end, '23:59')) + '&tz=Asia%2FShanghai');
      var old = (list && list.occurrences) || [];
      var n = 0;
      for (var i = 0; i < old.length; i++) {
        if (agentEventProject(old[i]) === project && (old[i].event_id || old[i].id)) {
          await dtApi('/api/calendar/events/' + encodeURIComponent(old[i].event_id || old[i].id), { method: 'DELETE' });
          n++;
        }
      }
      agentPlanState.generated = null;
      toast('项目「' + project + '」已清除 ' + n + ' 个自动日程', 'success');
      go('calendar');
    } catch (e) { agentSetStatus('清除失败：' + e.message, true); }
  }

  var AGENT_DONE_MARKER = '[AGENT-DONE]';

  function agentLocalDateKey(value) {
    var d = value instanceof Date ? value : new Date(value);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function agentClock(value) {
    var d = new Date(value);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function agentCleanNotes(notes) {
    return String(notes || '').replace(/\[AGENT-PLAN(?::[^\]]+)?\]/g, '').replace(/\[AGENT-DONE\]/g, '').replace(/\s+/g, ' ').trim();
  }

  function agentEventDone(e) {
    return String(e.notes || '').indexOf(AGENT_DONE_MARKER) >= 0;
  }

  function agentMinuteOfDay(value) {
    var d = new Date(value);
    return d.getHours() * 60 + d.getMinutes();
  }

  function agentDurationText(minutes) {
    var m = Math.max(0, Math.round(minutes || 0));
    if (m < 60) return m + 'm';
    return Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '');
  }

  function agentAgendaHtml(events) {
    var todayKey = agentLocalDateKey(new Date());
    var today = (events || []).filter(function (e) { return e && e.start && agentLocalDateKey(e.start) === todayKey; });
    today.sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); });
    if (!today.length) {
      return '<div class="dt-empty agenda-empty">今天没有排程。生成日程并点“自动更新日历”后，这里会画出一条今日时间轴。</div>';
    }
    var doneCount = today.filter(agentEventDone).length;
    var totalMinutes = 0;
    var starts = [];
    var ends = [];
    today.forEach(function (e) {
      var sm = agentMinuteOfDay(e.start), em = agentMinuteOfDay(e.end);
      totalMinutes += Math.max(0, em - sm);
      starts.push(sm); ends.push(em);
    });
    var axisStart = Math.max(0, Math.floor(Math.min.apply(null, starts) / 60) * 60 - 15);
    var axisEnd = Math.min(1440, Math.ceil(Math.max.apply(null, ends) / 60) * 60 + 15);
    if (axisEnd - axisStart < 90) axisEnd = Math.min(1440, axisStart + 90);
    var span = axisEnd - axisStart;
    var ringPct = today.length ? Math.round(doneCount / today.length * 100) : 0;
    var circumference = 2 * Math.PI * 20;
    var dash = circumference * ringPct / 100;
    var hourLines = '';
    for (var hour = Math.ceil(axisStart / 60); hour * 60 <= axisEnd; hour++) {
      var top = (hour * 60 - axisStart) / span * 100;
      hourLines += '<div class="agenda-hour" style="top:' + top + '%;"><span>' + String(hour).padStart(2, '0') + ':00</span></div>';
    }
    var now = new Date();
    var nowMinutes = now.getHours() * 60 + now.getMinutes();
    var nowMark = nowMinutes >= axisStart && nowMinutes <= axisEnd
      ? '<div class="agenda-now" style="top:' + ((nowMinutes - axisStart) / span * 100) + '%;"><i></i><span>NOW</span></div>' : '';
    // 时间重叠的块分栏并排，避免互相盖住（原来全部 left:6px/right:0）
    var laneEnds = [];
    today.forEach(function (e) {
      var s0 = agentMinuteOfDay(e.start);
      var e0 = Math.max(s0 + 20, agentMinuteOfDay(e.end));
      var placed = -1;
      for (var li = 0; li < laneEnds.length; li++) {
        if (laneEnds[li] <= s0) { laneEnds[li] = e0; placed = li; break; }
      }
      if (placed < 0) { laneEnds.push(e0); placed = laneEnds.length - 1; }
      e.__lane = placed;
    });
    var laneCount = Math.max(1, laneEnds.length);
    var blocks = today.map(function (e) {
      var done = agentEventDone(e);
      var sm = agentMinuteOfDay(e.start), em = agentMinuteOfDay(e.end);
      var top = (Math.max(axisStart, sm) - axisStart) / span * 100;
      var height = Math.max(8, (Math.max(sm + 20, em) - Math.max(axisStart, sm)) / span * 100);
      var id = e.event_id || e.id;
      var title = String(e.title || '(untitled)');
      var geo = 'left:6px;right:0;';
      if (laneCount > 1) {
        var lw = 100 / laneCount;
        var lx = Math.min(e.__lane || 0, laneCount - 1);
        geo = 'left:calc(6px + ' + (lx * lw).toFixed(2) + '%);right:' + (100 - (lx + 1) * lw).toFixed(2) + '%;';
      }
      return '<button type="button" class="agenda-block' + (done ? ' is-done' : '') + '" style="' + geo + 'top:' + top + '%;height:' + height + '%;" ' +
        'title="' + agentEscape(agentCleanNotes(e.notes)) + '" onclick="DTWorkspace.openAgendaEvent(\'' + agentEscape(id) + '\')">' +
        '<span class="agenda-block-time">' + agentClock(e.start) + '–' + agentClock(e.end) + '</span>' +
        '<span class="agenda-block-title">' + agentEscape(title.length > (laneCount > 1 ? 24 : 46) ? title.slice(0, laneCount > 1 ? 24 : 46) + '…' : title) + '</span>' +
        '<span class="agenda-block-dot">' + (done ? 'DONE' : '') + '</span>' +
      '</button>';
    }).join('');
    // 时间轴高度按真实时长展开：短日程也有足够高度，长日程放进滚动窗口，不再压缩折叠
    var ppm = span <= 300 ? 1.8 : 1.2;
    var timelineH = Math.max(220, Math.round(span * ppm));
    return '<div class="agenda-hero">' +
      '<div class="agenda-ring" style="--offset:' + (circumference - dash).toFixed(1) + '">' +
        '<svg viewBox="0 0 48 48"><circle class="agenda-ring-track" cx="24" cy="24" r="20"></circle><circle class="agenda-ring-value" cx="24" cy="24" r="20" style="stroke-dasharray:' + circumference.toFixed(1) + ';stroke-dashoffset:' + (circumference - dash).toFixed(1) + ';"></circle></svg>' +
        '<b>' + doneCount + '/' + today.length + '</b>' +
      '</div>' +
      '<div class="agenda-overview"><b>' + agentDurationText(totalMinutes) + '</b><span>今日投入 · ' + doneCount + ' 项完成</span></div>' +
      '<div class="agenda-legend"><i class="is-undone"></i>待完成 <i class="is-done"></i>已完成</div>' +
      '<div class="agenda-actions">' +
        '<button type="button" class="btn btn-sm" onclick="DTWorkspace.resetTodayDone()">RESET 重置完成</button>' +
        '<button type="button" class="btn btn-sm" onclick="DTWorkspace.clearTodaySchedule()">CLEAR 清空今日</button>' +
        '<button type="button" class="btn btn-sm" onclick="DTWorkspace.clearAllAgenda()">CLEAR ALL 清空全部</button>' +
      '</div>' +
    '</div>' +
    '<div class="agenda-timeline-scroll"><div class="agenda-timeline" style="height:' + timelineH + 'px;">' +
      hourLines + nowMark + blocks +
    '</div></div>' +
    '<div class="agenda-hint">点击时间块查看详情 / 标记完成</div>';
  }

  function agentTodoStripClock(value) {
    var s = String(value || '');
    s = s.replace(/[（(]\s*\d{1,2}:\d{2}\s*[–—\-~～至到]\s*\d{1,2}:\d{2}\s*[）)]/g, '');
    s = s.replace(/\d{1,2}:\d{2}(?:\s*[–—\-~～至到]\s*\d{1,2}:\d{2})?/g, '');
    return s.replace(/\s+/g, ' ').trim();
  }

  function agentTodoTitle(raw) {
    var s = String(raw || '').replace(/^\s*\d{1,2}\/\d{1,2}\s*/, '');
    return agentTodoStripClock(s) || '待办';
  }

  function agentTodoDetail(note) {
    var s = String(note || '').replace(/\s+/g, ' ').trim();
    s = s.replace(/^AGENT PLAN\s*[·|]\s*[^；;]*[；;]\s*/i, '');
    s = s.replace(/AGENT PLAN\s*[·|]\s*[^；;]*[；;]\s*/gi, '');
    s = s.replace(/约\s*\d+\s*分钟[；;，,]?\s*/g, '');
    s = s.replace(/^[；;，,\s]+/, '');
    return agentTodoStripClock(s);
  }

  function agentTodoAgendaHtml(events, cards) {
    var todayKey = agentLocalDateKey(new Date());
    var todayTasks = (cards || []).filter(function (c) {
      return c && !c.archived && String(c.due_date || '').slice(0, 10) === todayKey;
    });
    var weight = { doing: 0, todo: 0, done: 2 };
    todayTasks.sort(function (a, b) {
      var wa = weight[a.status] != null ? weight[a.status] : 1;
      var wb = weight[b.status] != null ? weight[b.status] : 1;
      return wa - wb;
    });
    var exams = (events || []).filter(function (e) {
      return e && e.start && agentLocalDateKey(e.start) === todayKey && String(e.title || '').indexOf('【考试】') >= 0;
    });
    var doneCount = todayTasks.filter(function (c) { return c.status === 'done'; }).length;
    var openCount = todayTasks.length - doneCount;
    if (!todayTasks.length && !exams.length) {
      return '<div class="dt-empty agenda-empty">今天没有待办。可以到 TASKS 任务看板添加。</div>';
    }
    var rows = exams.map(function (e) {
      return '<div class="agent-agenda-row" style="grid-template-columns:minmax(0,1fr) auto;cursor:default;border-left-color:#bf4520;">' +
        '<div class="agent-agenda-main"><b>' + esc(e.title || '考试') + '</b></div>' +
        '<span class="agent-agenda-status">考试</span>' +
      '</div>';
    }).join('');
    rows += todayTasks.map(function (c) {
      var done = c.status === 'done';
      var label = done ? '已完成' : (c.status === 'doing' ? '进行中' : '待办');
      var titleText = agentTodoTitle(c.title);
      var detail = agentTodoDetail(c.note);
      if (detail) {
        var nTitle = titleText.replace(/[\s：:；;，,。.（）()＋+]/g, '');
        var nBody = titleText.replace(/^[^：:]{1,12}[：:]\s*/, '').replace(/[\s：:；;，,。.（）()＋+]/g, '');
        var nDetail = detail.replace(/[\s：:；;，,。.（）()＋+]/g, '');
        if (nDetail && (nDetail.indexOf(nTitle) >= 0 || nTitle.indexOf(nDetail) >= 0 || nDetail.indexOf(nBody) >= 0 || nBody.indexOf(nDetail) >= 0)) detail = '';
      }
      return '<div class="agent-agenda-row' + (done ? ' is-done' : '') + '" style="grid-template-columns:minmax(0,1fr) auto;cursor:default;">' +
        '<div class="agent-agenda-main"><b>' + esc(titleText) + '</b>' + (detail ? '<small>' + esc(detail) + '</small>' : '') + '</div>' +
        '<span class="agent-agenda-status">' + label + '</span>' +
      '</div>';
    }).join('');
    return '<div class="agenda-hero">' +
      '<div class="agenda-overview"><b>' + openCount + '</b><span>TODAY TODOS · 今日待办 · 已完成 ' + doneCount + ' / 共 ' + todayTasks.length + ' 项</span></div>' +
      '<div class="agenda-legend"><i class="is-undone"></i>待办 <i class="is-done"></i>已完成</div>' +
      '<div class="agenda-actions">' +
        '<button type="button" class="btn btn-sm" onclick="DTWorkspace.go(\'tasks\')">TASKS 任务看板</button>' +
        '<button type="button" class="btn btn-sm" onclick="DTWorkspace.go(\'calendar\')">REFRESH 刷新</button>' +
      '</div>' +
    '</div>' +
    '<div class="agent-agenda-list">' + rows + '</div>' +
    '<div class="agenda-hint">待办来自 TASKS 任务看板；这里不显示时间轴。</div>';
  }

  function agentFindCalendarEvent(id) {
    var events = agentPlanState.calendarEvents || [];
    for (var i = 0; i < events.length; i++) {
      if (String(events[i].event_id || events[i].id) === String(id)) return events[i];
    }
    return null;
  }

  function openAgendaEvent(id) {
    var e = agentFindCalendarEvent(id);
    if (!e) { toast('没有找到这个日程', 'error'); return; }
    var done = agentEventDone(e);
    var notes = agentCleanNotes(e.notes);
    var project = agentEventProject(e);
    modal('TODAY SCHEDULE 今日日程',
      (project ? project + ' · ' : '') + agentClock(e.start) + ' – ' + agentClock(e.end) + ' · ' + (e.title || '(untitled)'),
      '<div class="agent-agenda-detail">' +
        '<p>' + (notes ? esc(notes) : '没有备注') + '</p>' +
        '<div class="agent-agenda-done-state">' + (done ? '当前状态：已完成' : '当前状态：待完成') + '</div>' +
        '<div class="dt-actions" style="margin-top:12px;">' +
          '<button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL 取消</button>' +
          '<button class="btn btn-sm ' + (done ? '' : 'btn-primary') + '" onclick="DTWorkspace.toggleAgendaDone(\'' + agentEscape(id) + '\')">' + (done ? 'UNDO 取消完成' : 'DONE 标记已完成') + '</button>' +
        '</div>' +
      '</div>');
  }

  async function toggleAgendaDone(id) {
    var e = agentFindCalendarEvent(id);
    if (!e) { toast('没有找到这个日程', 'error'); return; }
    var wasDone = agentEventDone(e);
    var base = String(e.notes || '').replace(/\s*\[AGENT-DONE\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
    var notes = wasDone ? base : (base + ' ' + AGENT_DONE_MARKER).trim();
    try {
      await dtApi('/api/calendar/events/' + encodeURIComponent(e.event_id || e.id), {
        method: 'PATCH',
        body: JSON.stringify({ changes: { notes: notes }, scope: 'all' })
      });
      closeModal();
      toast(wasDone ? '已取消完成' : '已标记完成', 'success');
      go('calendar');
    } catch (err) {
      toast('状态更新失败：' + err.message, 'error');
    }
  }

  function agentAddDays(dateKey, days) {
    var d = new Date(dateKey + 'T00:00:00+08:00');
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function agentDateRange(start, end) {
    var out = [];
    var cur = start;
    for (var i = 0; i < 31 && cur <= end; i++) {
      out.push(cur);
      cur = agentAddDays(cur, 1);
    }
    return out;
  }

  function agentClockMinute(value) {
    var m = String(value || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return 0;
    return Math.max(0, Math.min(1439, Number(m[1]) * 60 + Number(m[2])));
  }

  async function agentCollectRollover(project, start) {
    var from = agentAddDays(start, -14);
    var res = await dtApi('/api/calendar/events?start=' + encodeURIComponent(agentIso(from, '00:00')) +
      '&end=' + encodeURIComponent(agentIso(start, '00:00')) + '&tz=Asia%2FShanghai');
    var events = (res && res.occurrences) || [];
    var now = new Date();
    var todayKey = agentLocalDateKey(now);
    var nowMinute = now.getHours() * 60 + now.getMinutes();
    return events.filter(function (e) {
      if (!e || !e.start || !e.end) return false;
      if (agentEventProject(e) !== project) return false;
      var day = agentLocalDateKey(e.start);
      if (day > start) return false;
      // 今天已经开始但还没结束的块不抢跑；已过结束时间的块才算顺延。
      if (day === todayKey && day === start && agentClockMinute(agentClock(e.end)) >= nowMinute) return false;
      return !agentEventDone(e);
    }).map(function (e) {
      return {
        event_id: String(e.event_id || e.id || ''),
        date: agentLocalDateKey(e.start),
        start: agentClock(e.start),
        end: agentClock(e.end),
        title: String(e.title || '未完成任务').slice(0, 80),
        notes: agentCleanNotes(e.notes)
      };
    });
  }

  function agentMergeRollover(schedule, rollover, start, end) {
    var out = schedule.slice();
    var dates = agentDateRange(start, end);
    if (!dates.length || !rollover.length) return out;

    function overlaps(date, a, b) {
      for (var i = 0; i < out.length; i++) {
        var x = out[i];
        if (String(x.date) !== date) continue;
        var xs = agentClockMinute(x.start), xe = agentClockMinute(x.end);
        if (xs === xe) xe = xs + 30;
        if (a < xe && b > xs) return true;
      }
      return false;
    }
    var todayKey = agentLocalDateKey(new Date());
    var nowMinute = new Date().getHours() * 60 + new Date().getMinutes();
    function isPast(date, minute) {
      return date === todayKey && minute < nowMinute;
    }
    function alreadyThere(item) {
      for (var i = 0; i < out.length; i++) {
        var x = out[i];
        if (String(x.date) === item.date && String(x.start) === item.start &&
            String(x.title || '') === String(item.title || '')) return true;
      }
      return false;
    }

    for (var r = 0; r < rollover.length && out.length < 12; r++) {
      var item = rollover[r];
      if (alreadyThere(item)) continue;
      var sm = agentClockMinute(item.start);
      var em = agentClockMinute(item.end);
      if (em <= sm) em = sm + 30;
      var placed = false;
      function put(date, a, b) {
        out.push({
          date: date,
          start: String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0'),
          end: String(Math.floor(b / 60)).padStart(2, '0') + ':' + String(b % 60).padStart(2, '0'),
          title: item.title,
          notes: ('顺延未完成：' + (item.notes || '')).slice(0, 140),
          rollover: true,
          rolloverId: item.event_id
        });
      }

      // First choice: the next day that has the original clock slot free.
      for (var di = 0; di < dates.length && !placed; di++) {
        if (!isPast(dates[di], sm) && !overlaps(dates[di], sm, em)) {
          put(dates[di], sm, em);
          placed = true;
        }
      }
      // Fallback: keep looking on later days, shifting by 30 minutes.
      if (!placed) {
        for (var dj = 0; dj < dates.length && !placed; dj++) {
          for (var shift = 30; shift <= 180; shift += 30) {
            var a = sm + shift, b = em + shift;
            if (b > 23 * 60 + 30) break;
            if (isPast(dates[dj], a)) continue;
            if (overlaps(dates[dj], a, b)) continue;
            put(dates[dj], a, b);
            placed = true;
            break;
          }
        }
      }
    }
    out.sort(function (a, b) {
      return String(a.date + a.start).localeCompare(String(b.date + b.start));
    });
    return out;
  }

  function agentTodayEvents() {
    var todayKey = agentLocalDateKey(new Date());
    return (agentPlanState.calendarEvents || []).filter(function (e) {
      return e && e.start && agentLocalDateKey(e.start) === todayKey;
    });
  }

  function agentSelectedProject() {
    return agentProjectName((document.getElementById('agent-plan-project') || {}).value) || (agentPlanState.generated && agentPlanState.generated.project) || '';
  }

  async function resetTodayDone() {
    var project = agentSelectedProject();
    if (!project) { toast('先填写要操作的项目名', 'error'); return; }
    var done = agentTodayEvents().filter(function (e) { return agentEventProject(e) === project && agentEventDone(e); });
    if (!done.length) { toast('今天没有已完成项', 'info'); return; }
    if (!confirm('重置今天所有“已完成”标记？')) return;
    try {
      for (var i = 0; i < done.length; i++) {
        var e = done[i];
        var notes = String(e.notes || '').replace(/\s*\[AGENT-DONE\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
        await dtApi('/api/calendar/events/' + encodeURIComponent(e.event_id || e.id), {
          method: 'PATCH',
          body: JSON.stringify({ changes: { notes: notes }, scope: 'all' })
        });
      }
      toast('已重置今天 ' + done.length + ' 项完成状态', 'success');
      go('calendar');
    } catch (err) { toast('重置失败：' + err.message, 'error'); }
  }

  // 一键清空全部日程：按月扫描过去 12 个月到未来 12 个月，逐条删除（任务看板保留）
  async function clearAllAgenda() {
    if (!confirm('清空全部日程？所有日期上的时间块都会被删除，任务看板保留。此操作不可撤销。')) return;
    var now = new Date();
    var total = 0, failed = 0;
    for (var k = -12; k <= 12; k++) {
      var a = new Date(now.getFullYear(), now.getMonth() + k, 1);
      var b = new Date(now.getFullYear(), now.getMonth() + k + 1, 0, 23, 59, 59);
      var list;
      try {
        list = await dtApi('/api/calendar/events?start=' + encodeURIComponent(a.toISOString()) +
          '&end=' + encodeURIComponent(b.toISOString()) + '&tz=Asia%2FShanghai');
      } catch (e) { continue; }
      var evs = (list && list.occurrences) || [];
      for (var i = 0; i < evs.length; i++) {
        var id = evs[i].event_id || evs[i].id;
        if (!id) continue;
        try {
          await dtApi('/api/calendar/events/' + encodeURIComponent(id), { method: 'DELETE' });
          total++;
        } catch (e2) { failed++; }
      }
    }
    toast('已清空 ' + total + ' 条日程' + (failed ? '，' + failed + ' 条删除失败' : ''), total ? 'success' : 'info');
    go('calendar');
  }

  async function clearTodaySchedule() {
    var project = agentSelectedProject();
    if (!project) { toast('先填写要清空的项目名', 'error'); return; }
    var agentEvents = agentTodayEvents().filter(function (e) { return agentEventProject(e) === project; });
    if (!agentEvents.length) { toast('今天没有自动排程', 'info'); return; }
    if (!confirm('删除今天所有自动排程？任务看板和完成状态会一起移除。')) return;
    try {
      for (var i = 0; i < agentEvents.length; i++) {
        var e = agentEvents[i];
        await dtApi('/api/calendar/events/' + encodeURIComponent(e.event_id || e.id), { method: 'DELETE' });
      }
      toast('已清空今天 ' + agentEvents.length + ' 个自动日程', 'success');
      go('calendar');
    } catch (err) { toast('清空失败：' + err.message, 'error'); }
  }

  async function calendar(content) {
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    var end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();
    var res = await Promise.allSettled([dtApi('/api/calendar/calendars'), dtApi('/api/calendar/events?start=' + encodeURIComponent(start) + '&end=' + encodeURIComponent(end) + '&tz=Asia%2FShanghai'), dtApi('/api/task-board')]);
    var data = res[0].status === 'fulfilled' ? res[0].value : { calendars: [] };
    var events = (res[1].status === 'fulfilled' && res[1].value.occurrences) || [];
    var cards = (res[2] && res[2].status === 'fulfilled' && res[2].value && res[2].value.cards) || [];
    var cals = data.calendars || [];
    agentPlanState.calendarEvents = events;
    content.innerHTML =
      card('AGENT MENTOR 智能排程', agentPanelHtml()) +
      card('TODAY TODOS 今日待办', '<div style="padding:12px 14px;">' + agentTodoAgendaHtml(events, cards) + '</div>') +
      card('CALENDAR 日历',
      '<div style="padding:12px 14px;">' +
        '<div class="dt-actions"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newEvent()">NEW EVENT 新建日程</button><button class="btn btn-sm" onclick="DTWorkspace.go(\'calendar\')">REFRESH 刷新</button></div>' +
        '<details class="dt-calendar-details" open><summary>完整日历 · ' + events.length + ' 个事件</summary>' +
          '<div class="dt-list" style="margin-top:10px;">' + (events.length ? events.map(function (e) {
            return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(e.title || '(untitled)') + '</b><small>' + fmtDate(e.start) + ' → ' + fmtDate(e.end) + '</small></div><span class="dt-pill">EVENT</span></div>';
          }).join('') : '<div class="dt-empty">本月还没有日程</div>') + '</div>' +
        '</details>' +
      '</div>');
    loadAgentMentors();
    if (agentPlanState.generated) renderAgentPreview();
    previewAgentTasks();
  }
  function newEvent() {
    var d = new Date(Date.now() + 3600000);
    function local(v) { var x = new Date(v); return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
    modal('NEW EVENT 新建日程', '时间存入 DeepTutor Calendar，和 Mastery review 共用。',
      '<div class="dt-form"><input class="dt-input" id="dt-ev-title" placeholder="标题"><input class="dt-input" id="dt-ev-start" type="datetime-local" value="' + local(d) + '"><input class="dt-input" id="dt-ev-end" type="datetime-local" value="' + local(new Date(d.getTime() + 3600000)) + '"><textarea class="dt-textarea" id="dt-ev-notes" rows="2" placeholder="备注"></textarea>' +
      '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createEvent()">CREATE 创建</button></div></div>');
  }
  async function createEvent() {
    var title = (document.getElementById('dt-ev-title') || {}).value || '';
    var start = (document.getElementById('dt-ev-start') || {}).value;
    var end = (document.getElementById('dt-ev-end') || {}).value;
    var notes = (document.getElementById('dt-ev-notes') || {}).value || '';
    if (!title.trim() || !start || !end) { toast('标题和时间不能为空', 'error'); return; }
    try {
      await dtApi('/api/calendar/events', { method: 'POST', body: JSON.stringify({ calendar_id: 'default', title: title.trim(), notes: notes, start: new Date(start).toISOString(), end: new Date(end).toISOString(), tzid: 'Asia/Shanghai' }) });
      closeModal(); toast('日程已创建', 'success'); go('calendar');
    } catch (e) { toast('创建失败：' + e.message, 'error'); }
  }

  async function tasks(content) {
    var data = await dtApi('/api/task-board');
    var cards = data.cards || [];
    var groups = { todo: [], doing: [], done: [] };
    cards.forEach(function (c) { (groups[c.status] || groups.todo).push(c); });
    content.innerHTML = '<div class="dt-actions" style="justify-content:flex-end;margin-bottom:8px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newTask()">NEW TASK 新建任务</button></div>' +
      '<div class="dt-grid" style="grid-template-columns:repeat(3,1fr);">' +
      ['todo', 'doing', 'done'].map(function (st) {
        return '<div class="p5-card"><div class="p5-card-header">' + st.toUpperCase() + ' · ' + groups[st].length + '</div><div style="padding:8px 12px;min-height:160px;">' +
          (groups[st].length ? groups[st].map(function (c) {
            return '<div class="dt-feature" style="margin-bottom:7px;border-left-color:' + esc((data.colors || {})[st] || '#e60012') + '"><b>' + esc(c.title || c.text || 'Task') + '</b><small>' + esc(c.description || '') + '</small></div>';
          }).join('') : '<div class="dt-empty">EMPTY</div>') + '</div></div>';
      }).join('') + '</div>' +
      '<div class="dt-note">任务看板来自 DeepTutor Task Board；新建卡片与拖拽下一步接入。</div>';
  }

  function newTask() {
    modal('NEW TASK 新建任务', '任务会进入 DeepTutor Task Board。',
      '<div class="dt-form"><input class="dt-input" id="dt-task-title" placeholder="任务标题"><textarea class="dt-textarea" id="dt-task-note" rows="2" placeholder="备注"></textarea><input class="dt-input" id="dt-task-due" type="date">' +
      '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createTask()">CREATE 创建</button></div></div>');
  }
  async function createTask() {
    var title = (document.getElementById('dt-task-title') || {}).value || '';
    var note = (document.getElementById('dt-task-note') || {}).value || '';
    var due = (document.getElementById('dt-task-due') || {}).value || null;
    if (!title.trim()) { toast('请输入任务标题', 'error'); return; }
    try { await dtApi('/api/task-board/cards', { method: 'POST', body: JSON.stringify({ title: title.trim(), note: note, due_date: due || null }) }); closeModal(); toast('任务已创建', 'success'); go('tasks'); }
    catch (e) { toast('创建失败：' + e.message, 'error'); }
  }
  function newMastery() {
    modal('NEW MASTERY PATH', '输入学习目标，DeepTutor 会生成掌握路径。',
      '<div class="dt-form"><input class="dt-input" id="dt-mastery-name" placeholder="路径名称（可选）"><textarea class="dt-textarea" id="dt-mastery-goal" rows="3" placeholder="我想掌握……"></textarea>' +
      '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createMastery()">CREATE 创建</button></div></div>');
  }
  async function createMastery() {
    var name = (document.getElementById('dt-mastery-name') || {}).value || '';
    var goal = (document.getElementById('dt-mastery-goal') || {}).value || '';
    if (!goal.trim()) { toast('请输入学习目标', 'error'); return; }
    try { await dtApi('/api/mastery-paths/topics', { method: 'POST', body: JSON.stringify({ name: name.trim(), goal: goal.trim(), sources: [], must_cover: [], modules: [] }) }); closeModal(); toast('掌握路径已创建', 'success'); go('learning'); }
    catch (e) { toast('创建失败：' + e.message, 'error'); }
  }

  async function partners(content) {
    var res = await Promise.allSettled([dtApi('/api/partners'), dtApi('/api/partner-groups')]);
    var data = res[0].status === 'fulfilled' ? res[0].value : [];
    var list = Array.isArray(data) ? data : (data.partners || []);
    var groups = res[1].status === 'fulfilled' ? (res[1].value.groups || res[1].value || []) : [];
    content.innerHTML = card('PARTNERS 伙伴',
      '<div style="padding:12px 14px;">' +
        '<div class="dt-actions"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.newPartner()">NEW PARTNER 新建伙伴</button><button class="btn btn-sm" onclick="DTWorkspace.go(\'partners\')">REFRESH 刷新</button></div>' +
        '<div class="dt-note" style="margin-top:8px;">伙伴是带独立人格、模型、工具、资源和记忆的常驻智能体；伙伴组可让多个伙伴同桌讨论。账号级配置，不随课程工作区切换。</div>' +
        '<div class="dt-list" style="margin-top:10px;">' + (list.length ? list.map(function (p) {
          var name = p.name || p.display_name || 'Partner';
          var id = p.partner_id || p.id;
          return '<div class="dt-row"><div class="dt-row-main"><b>' + esc((p.emoji ? p.emoji + ' ' : '') + name) + '</b><small>' + esc(p.description || '') + (p.model ? ' · ' + esc(p.model) : '') + (p.running ? ' · running' : '') + '</small></div>' +
            '<div class="dt-actions"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.openPartnerChat(\'' + esc(id) + '\',\'' + esc(name) + '\')">CHAT 聊天</button><button class="btn btn-sm" onclick="DTWorkspace.editPartner(\'' + esc(id) + '\')">EDIT 设置</button><button class="btn btn-sm btn-danger" onclick="DTWorkspace.deletePartner(\'' + esc(id) + '\')">DEL</button></div></div>';
        }).join('') : empty('还没有伙伴。点 NEW PARTNER 创建第一个常驻智能体。')) + '</div>' +
        (groups.length ? '<div class="dt-note" style="margin-top:10px;">PARTNER GROUPS: ' + groups.map(function(g){return esc(g.name || g.id);}).join(' · ') + '</div>' : '') +
      '</div>');
  }
  function openPartnerChat(id, name) {
    window.__partnerChat = { id: id, name: name, sessionId: null, messages: [] };
    modal('PARTNER CHAT · ' + (name || 'Partner'), '与伙伴独立对话；回答可直接保存到 Notebook。',
      '<div class="dt-partner-log" id="dt-partner-log"><div class="dt-empty">发第一条消息开始。</div></div>' +
      '<div class="dt-chat-input" style="margin-top:8px;"><input class="dt-input" id="dt-partner-input" placeholder="和伙伴说点什么…" autocomplete="off"><button class="btn btn-primary" onclick="DTWorkspace.sendPartnerChat()">SEND 发送</button></div>' +
      '<div class="dt-actions" style="margin-top:8px;"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CLOSE</button></div>');
    var input = document.getElementById('dt-partner-input');
    if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendPartnerChat(); } });
  }
  function paintPartnerChat() {
    var box = document.getElementById('dt-partner-log');
    var c = window.__partnerChat;
    if (!box || !c) return;
    box.innerHTML = c.messages.length ? c.messages.map(function (m) {
      var actions = m.role === 'assistant' ? '<div class="dt-msg-actions"><button class="dt-mini-btn" onclick="DTWorkspace.saveTextToNotebook(\'' + esc((m.text || '').slice(0, 60)) + '\',\'' + esc(m.text || '') + '\',\'chat\')">SAVE TO NOTEBOOK</button></div>' : '';
      return '<div class="dt-msg ' + (m.role === 'user' ? 'user' : '') + '">' + esc(m.text) + actions + '</div>';
    }).join('') : '<div class="dt-empty">发第一条消息开始。</div>';
    box.scrollTop = box.scrollHeight;
  }
  async function sendPartnerChat() {
    var c = window.__partnerChat;
    var input = document.getElementById('dt-partner-input');
    var text = input ? input.value.trim() : '';
    if (!c || !text) return;
    if (input) input.value = '';
    c.messages.push({ role: 'user', text: text }); paintPartnerChat();
    c.messages.push({ role: 'assistant', text: '正在思考…' }); paintPartnerChat();
    try {
      var r = await dtApi('/api/partners/' + encodeURIComponent(c.id) + '/chat', { method: 'POST', body: JSON.stringify({ content: text, session_id: c.sessionId }) });
      c.sessionId = r.session_id || c.sessionId;
      c.messages[c.messages.length - 1] = { role: 'assistant', text: r.content || '（没有返回内容）' };
      paintPartnerChat();
    } catch (e) {
      c.messages[c.messages.length - 1] = { role: 'assistant', text: '请求失败：' + e.message };
      paintPartnerChat();
    }
  }

  function newPartner() {
    modal('NEW PARTNER 新建伙伴', '创建常驻智能体；之后可编辑人格、模型、工具和资源。',
      '<div class="dt-form"><input class="dt-input" id="dt-pt-name" placeholder="伙伴名称"><textarea class="dt-textarea" id="dt-pt-desc" rows="2" placeholder="它擅长什么 / 描述"></textarea><div style="display:flex;gap:8px;"><input class="dt-input" id="dt-pt-emoji" placeholder="Emoji（可选）" style="max-width:110px;"><input class="dt-input" id="dt-pt-color" placeholder="#e60012" style="max-width:130px;"><select class="dt-select" id="dt-pt-lang" style="max-width:160px;"><option value="Chinese">中文</option><option value="English">English</option></select></div>' +
      '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.createPartner()">CREATE 创建</button></div></div>');
  }
  async function createPartner() {
    var name = (document.getElementById('dt-pt-name') || {}).value || '';
    var desc = (document.getElementById('dt-pt-desc') || {}).value || '';
    var emoji = (document.getElementById('dt-pt-emoji') || {}).value || '';
    var color = (document.getElementById('dt-pt-color') || {}).value || '#e60012';
    var lang = (document.getElementById('dt-pt-lang') || {}).value || 'Chinese';
    if (!name.trim()) { toast('请输入伙伴名称', 'error'); return; }
    try { await dtApi('/api/partners', { method: 'POST', body: JSON.stringify({ name: name.trim(), description: desc.trim(), emoji: emoji.trim(), color: color, language: lang }) }); closeModal(); toast('伙伴已创建', 'success'); go('partners'); }
    catch (e) { toast('创建失败：' + e.message, 'error'); }
  }
  async function editPartner(id) {
    try {
      var rs = await Promise.allSettled([
        dtApi('/api/partners/' + encodeURIComponent(id)),
        dtApi('/api/partners/' + encodeURIComponent(id) + '/soul'),
        dtApi('/api/partners/tool-options'),
        dtApi('/api/knowledge-bases'),
        dtApi('/api/settings/llm-options'),
        dtApi('/api/partners/channels/schema'),
        dtApi('/api/partners/' + encodeURIComponent(id) + '/assets')
      ]);
      function val(i, fallback) { return rs[i].status === 'fulfilled' && rs[i].value ? rs[i].value : fallback; }
      var p = val(0, {});
      var soul = val(1, { content: '' });
      var tools = val(2, { tools: [], builtin_tools: [] });
      var kbRaw = val(3, {});
      var kbs = kbRaw.knowledge_bases || kbRaw.items || [];
      var llm = val(4, { options: [] });
      var chSchema = val(5, { channels: {} }).channels || {};
      var assets = val(6, { knowledge_bases: [] });
      window.__partnerEdit = { p: p, chSchema: chSchema, assets: assets };
      var enabledTools = p.enabled_tools || [];
      var builtinTools = p.builtin_tools || [];
      var mountedKbs = assets.knowledge_bases || [];
      var commonChannels = ['weixin','feishu','qq','telegram','discord','email','slack','wecom'];
      var channelKeys = commonChannels.filter(function(k){ return chSchema[k] && chSchema[k].available !== false; });
      Object.keys(p.channels || {}).forEach(function(k){ if (channelKeys.indexOf(k) < 0 && chSchema[k]) channelKeys.push(k); });
      var channelHtml = channelKeys.map(function (key) {
        var ch = chSchema[key] || {};
        var def = ch.default_config || {};
        var cfg = (p.channels || {})[key] || {};
        var fields = Object.keys(def).filter(function (f) {
          if (f === 'enabled') return false;
          var t = typeof def[f];
          if (Array.isArray(def[f])) return f === 'allow_from' || f === 'group_allow_from';
          return t === 'string' || t === 'number' || t === 'boolean';
        });
        var isOn = !!cfg.enabled;
        return '<details class="dt-channel" data-channel="' + esc(key) + '">' +
          '<summary><span class="dt-channel-name">' + esc(ch.display_name || key) + '</span><label class="dt-channel-toggle" onclick="event.stopPropagation()"><input type="checkbox" id="dt-ch-' + esc(key) + '-enabled" ' + (isOn ? 'checked' : '') + '> ENABLED</label></summary>' +
          '<div class="dt-channel-body">' + fields.map(function (f) {
            var v = cfg[f] !== undefined ? cfg[f] : def[f];
            var secret = (ch.secret_fields || []).indexOf(f) >= 0;
            var id = 'dt-ch-' + key + '-' + f;
            if (Array.isArray(v)) {
              return '<label class="dt-field"><span>' + esc(f) + '</span><input class="dt-input" data-ch-field="' + esc(f) + '" id="' + esc(id) + '" value="' + esc((v || []).join(', ')) + '" placeholder="逗号分隔"></label>';
            }
            if (typeof v === 'boolean') {
              return '<label class="dt-check"><input type="checkbox" data-ch-field="' + esc(f) + '" id="' + esc(id) + '" ' + (v ? 'checked' : '') + '> ' + esc(f) + '</label>';
            }
            var type = typeof v === 'number' ? 'number' : 'text';
            return '<label class="dt-field"><span>' + esc(f) + '</span><input class="dt-input" type="' + type + '" data-ch-field="' + esc(f) + '" id="' + esc(id) + '" value="' + (secret ? '' : esc(v == null ? '' : v)) + '" placeholder="' + (secret ? '已配置，留空不修改' : '') + '" ' + (secret ? 'data-secret="1"' : '') + '></label>';
          }).join('') + '</div></details>';
      }).join('');
      var modelOptions = (llm.options || []).map(function (o) {
        var v = o.profile_id + '::' + o.model_id;
        var cur = p.llm_selection && p.llm_selection.profile_id === o.profile_id && p.llm_selection.model_id === o.model_id;
        return '<option value="' + esc(v) + '" ' + (cur ? 'selected' : '') + '>' + esc(o.profile_name || o.provider_label || o.provider || 'LLM') + ' / ' + esc(o.model_name || o.model || '') + '</option>';
      }).join('');
      modal('PARTNER SETTINGS 伙伴设置', 'SOUL 人格 · 模型 · 工具白名单 · 知识库 · IM 频道',
        '<div class="dt-form dt-partner-form">' +
          '<div class="dt-pt-sec"><div class="dt-pt-title">BASIC 基础</div>' +
            '<input class="dt-input" id="dt-pt-name" value="' + esc(p.name || '') + '" placeholder="伙伴名称">' +
            '<textarea class="dt-textarea" id="dt-pt-desc" rows="2" placeholder="描述">' + esc(p.description || '') + '</textarea>' +
            '<div class="dt-inline"><input class="dt-input" id="dt-pt-emoji" value="' + esc(p.emoji || '') + '" placeholder="Emoji"><input class="dt-input" id="dt-pt-color" value="' + esc(p.color || '#e60012') + '" placeholder="#e60012"></div>' +
          '</div>' +
          '<div class="dt-pt-sec"><div class="dt-pt-title">SOUL 人格</div><textarea class="dt-textarea" id="dt-pt-soul" rows="8" placeholder="# Soul ...">' + esc(soul.content || '') + '</textarea></div>' +
          '<div class="dt-pt-sec"><div class="dt-pt-title">MODEL 模型</div><select class="dt-select" id="dt-pt-model"><option value="">Use account default</option>' + modelOptions + '</select></div>' +
          '<div class="dt-pt-sec"><div class="dt-pt-title">TOOLS 工具白名单</div><div class="dt-check-grid">' + (tools.tools || []).map(function (t) {
            return '<label class="dt-check" title="' + esc(t.description_i18n && t.description_i18n.zh || t.description || '') + '"><input type="checkbox" data-tool="' + esc(t.name) + '" ' + (enabledTools.indexOf(t.name) >= 0 ? 'checked' : '') + '> ' + esc(t.name) + '</label>';
          }).join('') + '</div><div class="dt-note" style="margin:6px 0 4px;">BUILTIN 内置工具</div><div class="dt-check-grid">' + (tools.builtin_tools || []).map(function (t) {
            return '<label class="dt-check" title="' + esc(t.description_i18n && t.description_i18n.zh || t.description || '') + '"><input type="checkbox" data-builtin="' + esc(t.name) + '" ' + (builtinTools.indexOf(t.name) >= 0 ? 'checked' : '') + '> ' + esc(t.name) + '</label>';
          }).join('') + '</div></div>' +
          '<div class="dt-pt-sec"><div class="dt-pt-title">KNOWLEDGE 知识库</div><div class="dt-check-grid">' + (kbs.length ? kbs.map(function (k) {
            var kid = k.id || k.kb_id || k.name;
            return '<label class="dt-check"><input type="checkbox" data-kb="' + esc(kid) + '" ' + (mountedKbs.indexOf(kid) >= 0 ? 'checked' : '') + '> ' + esc(k.name || kid) + '</label>';
          }).join('') : '<div class="dt-note">还没有知识库，先在 LIBRARY 里创建。</div>') + '</div></div>' +
          '<div class="dt-pt-sec"><div class="dt-pt-title">CHANNELS IM 频道</div>' + (channelHtml || '<div class="dt-note">没有可用频道。</div>') + '</div>' +
          '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.savePartner(\'' + esc(id) + '\')">SAVE ALL 保存全部</button></div>' +
        '</div>');
    } catch (e) { toast('读取伙伴设置失败：' + e.message, 'error'); }
  }
  async function savePartner(id) {
    var name = (document.getElementById('dt-pt-name') || {}).value || '';
    var desc = (document.getElementById('dt-pt-desc') || {}).value || '';
    var emoji = (document.getElementById('dt-pt-emoji') || {}).value || '';
    var color = (document.getElementById('dt-pt-color') || {}).value || '#e60012';
    var soul = (document.getElementById('dt-pt-soul') || {}).value || '';
    var modelVal = (document.getElementById('dt-pt-model') || {}).value || '';
    var enabledTools = Array.prototype.map.call(document.querySelectorAll('[data-tool]:checked'), function (x) { return x.getAttribute('data-tool'); });
    var builtinTools = Array.prototype.map.call(document.querySelectorAll('[data-builtin]:checked'), function (x) { return x.getAttribute('data-builtin'); });
    var kbs = Array.prototype.map.call(document.querySelectorAll('[data-kb]:checked'), function (x) { return x.getAttribute('data-kb'); });
    var llm = null;
    if (modelVal) { var parts = modelVal.split('::'); llm = { profile_id: parts[0], model_id: parts[1] }; }
    var oldChannels = (window.__partnerEdit && window.__partnerEdit.p.channels) || {};
    var channels = JSON.parse(JSON.stringify(oldChannels));
    document.querySelectorAll('[data-channel]').forEach(function (box) {
      var key = box.getAttribute('data-channel');
      var enabled = document.getElementById('dt-ch-' + key + '-enabled');
      var cfg = channels[key] || {};
      cfg.enabled = !!(enabled && enabled.checked);
      box.querySelectorAll('[data-ch-field]').forEach(function (inp) {
        var f = inp.getAttribute('data-ch-field');
        var secret = inp.getAttribute('data-secret') === '1';
        if (inp.type === 'checkbox') cfg[f] = inp.checked;
        else if (inp.type === 'number') cfg[f] = inp.value === '' ? 0 : Number(inp.value);
        else if (f === 'allow_from' || f === 'group_allow_from') cfg[f] = inp.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        else if (secret && !inp.value) { if (cfg[f] === undefined) cfg[f] = ''; }
        else cfg[f] = inp.value;
      });
      channels[key] = cfg;
    });
    try {
      await dtApi('/api/partners/' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ name: name.trim(), description: desc.trim(), emoji: emoji.trim(), color: color, llm_selection: llm, enabled_tools: enabledTools, builtin_tools: builtinTools, channels: channels }) });
      await dtApi('/api/partners/' + encodeURIComponent(id) + '/soul', { method: 'PUT', body: JSON.stringify({ content: soul }) });
      if (kbs.length) await dtApi('/api/partners/' + encodeURIComponent(id) + '/assets', { method: 'POST', body: JSON.stringify({ knowledge_bases: kbs }) });
      closeModal(); toast('伙伴设置已保存', 'success'); go('partners');
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  }

  async function deletePartner(id) {
    if (!confirm('删除伙伴 ' + id + '？')) return;
    try { await dtApi('/api/partners/' + encodeURIComponent(id), { method: 'DELETE' }); toast('伙伴已删除', 'success'); go('partners'); }
    catch (e) { toast('删除失败：' + e.message, 'error'); }
  }

  async function research(content) {
    var data = await dtApi('/api/dashboard/recent');
    var list = (data || []).filter(function (r) { return /research|solve|explore/i.test(String(r.capability || r.type || '')); });
    content.innerHTML = card('RESEARCH 研究',
      '<div style="padding:12px 14px;">' +
        '<div class="dt-note">从导师发起深搜、论文检索、证据整理。结果会进入最近记录与笔记。</div>' +
        '<div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.go(\'tutor\')">ASK IN TUTOR 在导师中开始</button></div>' +
        (list.length ? '<div class="dt-list" style="margin-top:10px;">' + list.map(function (r) {
          return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(r.title || 'Research') + '</b><small>' + fmtDate((r.timestamp || 0) * 1000) + '</small></div><span class="dt-pill">RESEARCH</span></div>';
        }).join('') + '</div>' : empty('还没有研究记录')) + '</div>');
  }

  async function visualize(content) {
    var data = await dtApi('/api/dashboard/recent');
    var list = (data || []).filter(function (r) { return /visual|chart|diagram/i.test(String(r.capability || r.type || '')); });
    content.innerHTML = card('VISUALIZE 可视化',
      '<div style="padding:12px 14px;">' +
        '<div class="dt-note">用导师生成图表、SVG、关系图和解释；结果可保存进笔记。</div>' +
        '<div class="dt-actions" style="margin-top:10px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.go(\'tutor\')">CREATE IN TUTOR 在导师中生成</button></div>' +
        (list.length ? '<div class="dt-list" style="margin-top:10px;">' + list.map(function (r) {
          return '<div class="dt-row"><div class="dt-row-main"><b>' + esc(r.title || 'Visualization') + '</b><small>' + fmtDate((r.timestamp || 0) * 1000) + '</small></div><span class="dt-pill">VISUAL</span></div>';
        }).join('') + '</div>' : empty('还没有可视化记录')) + '</div>');
  }

  async function modelState() {
    var s = await dtApi('/api/settings');
    var llm = (((s.catalog || {}).services || {}).llm) || {};
    var profiles = llm.profiles || [];
    var p = profiles.filter(function (x) { return x.id === llm.active_profile_id; })[0] || profiles[0] || null;
    var model = p ? (p.models || []).filter(function (m) { return m.id === llm.active_model_id; })[0] || (p.models || [])[0] : null;
    return { settings: s, profile: p, model: model, llm: llm };
  }
  async function mountModelConfig(el) {
    if (!el) return;
    el.innerHTML = '<div class="dt-empty">读取 DeepTutor 模型配置…</div>';
    try {
      var st = await modelState();
      if (!st.profile) {
        el.innerHTML = '<div class="dt-note">还没有配置模型。</div><div class="dt-actions" style="margin-top:8px;"><button class="btn btn-sm btn-primary" onclick="DTWorkspace.editModel()">CONFIGURE 配置模型</button></div>';
        return;
      }
      el.innerHTML = '<div class="dt-list">' +
        '<div class="dt-row"><div class="dt-row-main"><b>' + esc(st.model ? (st.model.name || st.model.model) : 'No model') + '</b><small>' + esc(st.profile.binding || 'custom') + ' · ' + esc(st.profile.base_url || '') + '</small></div><span class="dt-pill">' + esc(st.profile.api_format || 'auto') + '</span></div>' +
        '</div><div class="dt-actions" style="margin-top:8px;"><button class="btn btn-sm" onclick="DTWorkspace.editModel()">EDIT 修改</button></div>';
    } catch (e) {
      el.innerHTML = '<div class="error-state">' + esc(e.message) + '</div>';
    }
  }
  async function editModel() {
    try {
      var st = await modelState();
      var p = st.profile || { binding: 'custom', name: 'Agent Setup', base_url: '', api_format: 'openai_chat', models: [] };
      var m = st.model || { id: 'llm-model', name: 'deepseek-v4.1-flash', model: 'deepseek-v4.1-flash' };
      modal('DEEPTUTOR MODEL 模型配置', '保存后 DeepTutor 使用该模型；当前 Key 只显示掩码，留空表示不修改。',
        '<div class="dt-form">' +
          '<input class="dt-input" id="dtm-name" value="' + esc(p.name || 'Agent Setup') + '" placeholder="Profile name">' +
          '<input class="dt-input" id="dtm-base" value="' + esc(p.base_url || '') + '" placeholder="Base URL，例如 https://api.openai.com/v1">' +
          '<input class="dt-input" id="dtm-model" value="' + esc(m.model || m.name || '') + '" placeholder="Model ID">' +
          '<input class="dt-input" id="dtm-key" value="" placeholder="API Key（留空不修改）">' +
          '<select class="dt-select" id="dtm-format"><option value="openai_chat"' + ((p.api_format || 'openai_chat') === 'openai_chat' ? ' selected' : '') + '>OpenAI Chat</option><option value="openai_responses"' + (p.api_format === 'openai_responses' ? ' selected' : '') + '>OpenAI Responses</option><option value="auto"' + (p.api_format === 'auto' ? ' selected' : '') + '>Auto</option></select>' +
          '<div class="dt-actions"><button class="btn btn-sm" onclick="DTWorkspace.closeModal()">CANCEL</button><button class="btn btn-sm btn-primary" onclick="DTWorkspace.saveModel()">SAVE 保存</button></div>' +
        '</div>');
    } catch (e) { toast('读取模型配置失败：' + e.message, 'error'); }
  }
  async function saveModel() {
    var name = (document.getElementById('dtm-name') || {}).value || 'Agent Setup';
    var base = (document.getElementById('dtm-base') || {}).value || '';
    var model = (document.getElementById('dtm-model') || {}).value || '';
    var key = (document.getElementById('dtm-key') || {}).value || '';
    var fmt = (document.getElementById('dtm-format') || {}).value || 'openai_chat';
    if (!base.trim() || !model.trim()) { toast('Base URL 和 Model 不能为空', 'error'); return; }
    try {
      var st = await modelState();
      var old = st.profile || {};
      var profile = {
        id: old.id || 'llm-profile-custom',
        name: name.trim(),
        binding: old.binding || 'custom',
        base_url: base.trim(),
        api_version: old.api_version || '',
        extra_headers: (function () {
          var h = Object.assign({}, old.extra_headers || {});
          if (base.trim().indexOf('opencode.ai') >= 0 && !h['x-opencode-session']) {
            var sid = localStorage.getItem('memoryLabOpencodeSession');
            if (!sid) {
              var bytes = new Uint8Array(16); crypto.getRandomValues(bytes);
              sid = 'ses_' + Array.prototype.map.call(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
              localStorage.setItem('memoryLabOpencodeSession', sid);
            }
            h['x-opencode-session'] = sid;
          }
          return h;
        })(),
        models: [{ id: (st.model && st.model.id) || 'llm-model-custom', name: model.trim(), model: model.trim() }],
        api_format: fmt,
        wire_api: old.wire_api || 'chat_completions'
      };
      profile.api_key = key.trim() || '***';
      await dtApi('/api/settings/apply/provider', { method: 'POST', body: JSON.stringify({ service: 'llm', profile: profile, active_model_id: profile.models[0].id, activate: true }) });
      closeModal();
      toast('DeepTutor 模型配置已保存', 'success');
      var card = document.getElementById('dt-model-body');
      if (card) mountModelConfig(card);
    } catch (e) { toast('保存失败：' + e.message, 'error'); }
  }

  // ── 划线提问：选中导师回答中的词/句 → 悬浮窗解释 / 检索知识库 ──
  var _mlSelectPop = null;

  function mlCloseSelectPop() {
    if (_mlSelectPop && _mlSelectPop.parentNode) _mlSelectPop.parentNode.removeChild(_mlSelectPop);
    _mlSelectPop = null;
  }

  async function mlPostJson(path, payload) {
    var r = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    });
    var text = await r.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!r.ok) {
      var msg = data && (data.error || data.message || data.detail) || ('HTTP ' + r.status);
      throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }
    return data;
  }

  function mlResultItem(title, meta, snippet) {
    return '<div class="ml-sel-item"><b>' + esc(title) + '</b>' +
      (meta ? '<small>' + esc(meta) + '</small>' : '') +
      '<p>' + esc(snippet || '') + '</p></div>';
  }

  async function mlEnsureDeck(name) {
    var r = await fetch('/api/v1/decks');
    var j = await r.json();
    if (!r.ok || !j || j.code !== 0) throw new Error((j && j.message) || '读取卡组失败');
    var list = (j.data || []);
    var found = list.filter(function (d) { return d.name === name; })[0];
    if (found) return found.id;
    var c = await fetch('/api/v1/decks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name, description: '划线提问保存的概念', parentId: 0 })
    });
    var cj = await c.json();
    if (!c.ok || !cj || cj.code !== 0 || !cj.data) throw new Error((cj && cj.message) || '创建卡组失败');
    return cj.data.id;
  }

  async function mlSaveConcept(action, text, answer, btn) {
    var old = btn.textContent;
    btn.disabled = true;
    btn.textContent = '保存中…';
    try {
      if (action === 'card') {
        var deckId = await mlEnsureDeck('划线提问');
        var front = text.length <= 60 ? '「' + text + '」是什么？' : '请解释：' + text.slice(0, 80);
        var r = await fetch('/api/v1/cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deckId: deckId,
            cardType: 'QA',
            front: front,
            back: answer,
            extra: '划线提问 · ' + text.slice(0, 40)
          })
        });
        var j = await r.json();
        if (!r.ok || !j || j.code !== 0) throw new Error((j && j.message) || '创建卡片失败');
        btn.textContent = '✓ 已加入卡片';
        toast('已加入「划线提问」卡组', 'success');
      } else {
        var kbName = 'Memory Lab 概念库';
        var kbs = await dtApi('/api/knowledge-bases');
        kbs = Array.isArray(kbs) ? kbs : [];
        var exists = kbs.some(function (k) { return (k.name || k.kb_name || k.id) === kbName; });
        if (!exists) {
          var create = new FormData();
          create.append('name', kbName);
          await dtApi('/api/knowledge-bases', { method: 'POST', body: create });
        }
        var md = '# 划线提问：' + text + '\n\n## 选中内容\n\n' + text + '\n\n## 解释\n\n' + answer + '\n';
        var fd = new FormData();
        fd.append('files', new File([md], 'concept-' + Date.now() + '.md', { type: 'text/markdown' }));
        await dtApi('/api/knowledge-bases/' + encodeURIComponent(kbName) + '/upload', { method: 'POST', body: fd });
        try { await dtApi('/api/knowledge-bases/' + encodeURIComponent(kbName) + '/reindex', { method: 'POST', body: '{}' }); } catch (e) {}
        btn.textContent = '✓ 已加入知识库';
        toast('已加入概念知识库；配置 Embedding 后重建索引即可被 AI 检索', 'success');
      }
    } catch (e) {
      btn.textContent = old;
      toast('保存失败：' + e.message, 'error');
    } finally {
      if (btn.textContent.indexOf('✓') !== 0) btn.disabled = false;
    }
  }

  function mlShowSelectPop(text, context, rect) {
    mlCloseSelectPop();
    var pop = document.createElement('div');
    pop.id = 'ml-select-pop';
    pop.className = 'ml-select-pop';
    pop.innerHTML =
      '<div class="ml-sel-head"><b>划线提问</b><button class="ml-sel-close" title="关闭" aria-label="关闭">×</button></div>' +
      '<div class="ml-sel-quote">“' + esc(text) + '”</div>' +
      '<div class="ml-sel-actions">' +
        '<button class="primary" data-ml-act="explain">解释这句话</button>' +
        '<button data-ml-act="search">查知识库</button>' +
        '<button data-ml-act="ask">继续问导师</button>' +
      '</div>' +
      '<div class="ml-sel-result"><div class="ml-sel-status">选中文字后，可解释，也可查教材/卡片/知识点。</div></div>' +
      '<div class="ml-sel-save-row" id="ml-sel-save-row">' +
        '<button type="button" data-ml-save="kb" disabled>＋ 知识库</button>' +
        '<button type="button" data-ml-save="card" disabled>＋ 卡片</button>' +
      '</div>';
    document.body.appendChild(pop);
    _mlSelectPop = pop;

    var result = pop.querySelector('.ml-sel-result');
    var buttons = Array.prototype.slice.call(pop.querySelectorAll('[data-ml-act]'));
    var saveRow = pop.querySelector('#ml-sel-save-row');
    var saveButtons = Array.prototype.slice.call(pop.querySelectorAll('[data-ml-save]'));
    var currentAnswer = '';

    function setBusy(on) {
      buttons.forEach(function (b) { b.disabled = on; });
    }

    async function run(action) {
      if (!text) return;
      setBusy(true);
      result.innerHTML = '<div class="ml-sel-status">' + (action === 'explain' ? '导师解释中…' : '检索中…') + '</div>';
      try {
        if (action === 'explain') {
          var r = await mlPostJson('/api/tutor/inspect', { text: text, context: context, action: 'explain' });
          currentAnswer = r.answer || '';
          result.innerHTML = '<div class="ml-sel-answer">' + esc(currentAnswer || '没有返回内容') + '</div>';
          if (currentAnswer && typeof awardAction === 'function') awardAction('explain');
          if (saveRow) saveRow.classList.add('is-ready');
          saveButtons.forEach(function (b) { b.disabled = !currentAnswer; });
        } else if (action === 'search') {
          var docP = mlPostJson('/api/tutor/inspect', { text: text, context: context, action: 'search' });
          var cardP = fetch('/api/v1/cards?page=1&size=5&keyword=' + encodeURIComponent(text.slice(0, 40)))
            .then(function (res) { return res.json(); })
            .then(function (j) { var d = (j && j.data) || {}; return d.records || d.list || []; })
            .catch(function () { return []; });
          var noteP = fetch('/api/v1/notes?keyword=' + encodeURIComponent(text.slice(0, 40)))
            .then(function (res) { return res.json(); })
            .then(function (j) { return (j && j.data) || []; })
            .catch(function () { return []; });
          var parts = await Promise.allSettled([docP, cardP, noteP]);
          var docs = parts[0].status === 'fulfilled' ? ((parts[0].value && parts[0].value.results) || []) : [];
          var cards = parts[1].status === 'fulfilled' ? (parts[1].value || []) : [];
          var notes = parts[2].status === 'fulfilled' ? (parts[2].value || []) : [];
          var html = '';
          if (docs.length) {
            html += '<div class="ml-sel-group-title">教材 / 文档</div>';
            docs.forEach(function (d) {
              if (d.error) { html += '<div class="ml-sel-err">' + esc(d.error) + '</div>'; return; }
              html += mlResultItem(d.document || '教材', (d.chapter || '') + ' · 命中“' + (d.term || text) + '”', d.snippet);
            });
          }
          if (cards.length) {
            html += '<div class="ml-sel-group-title">记忆卡</div>';
            cards.forEach(function (c) {
              html += mlResultItem(c.front || c.title || '记忆卡', c.deckName || c.deck || '卡片', c.back || c.content || '');
            });
          }
          if (notes.length) {
            html += '<div class="ml-sel-group-title">知识点 / 笔记</div>';
            notes.forEach(function (n) {
              html += mlResultItem(n.title || '知识点', n.deckName || n.source || '', n.contentMd || n.content || '');
            });
          }
          result.innerHTML = html || '<div class="ml-sel-status">没有在教材、卡片或知识点中找到直接匹配。可以点“解释这句话”让导师按通用知识解释。</div>';
        } else if (action === 'ask') {
          var input = document.getElementById('dt-chat-text');
          if (input) {
            input.value = '请解释这句话：' + text;
            input.focus();
            mlCloseSelectPop();
          }
        }
      } catch (e) {
        result.innerHTML = '<div class="ml-sel-err">' + esc(e.message || String(e)) + '</div>';
      } finally {
        setBusy(false);
      }
    }

    pop.querySelector('.ml-sel-close').onclick = mlCloseSelectPop;
    buttons.forEach(function (b) {
      b.onclick = function () { run(b.getAttribute('data-ml-act')); };
    });
    saveButtons.forEach(function (b) {
      b.onclick = function () {
        if (!currentAnswer) { toast('先点“解释这句话”，再保存概念。', 'error'); return; }
        mlSaveConcept(b.getAttribute('data-ml-save'), text, currentAnswer, b);
      };
    });

    // 先测宽高，再夹在视口内
    pop.style.visibility = 'hidden';
    var pw = pop.offsetWidth || 400;
    var ph = pop.offsetHeight || 240;
    var left = Math.max(12, Math.min(rect.left + rect.width / 2 - pw / 2, window.innerWidth - pw - 12));
    var top = rect.bottom + 10;
    if (top + ph > window.innerHeight - 12) top = Math.max(12, rect.top - ph - 10);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    pop.style.visibility = 'visible';
  }

  function mlOnSelection() {
    if (!_mlSelectPop) {
      var sel = window.getSelection();
      if (!sel || sel.isCollapsed) return;
      var text = String(sel.toString() || '').trim();
      if (!text || text.length > 300) return;
      var node = sel.anchorNode;
      var el = node && (node.nodeType === 3 ? node.parentElement : node);
      var msg = el && el.closest ? el.closest('.dt-msg') : null;
      if (!msg || msg.classList.contains('user')) return;
      if (!msg.closest('#dt-chat-log')) return;
      var range;
      try { range = sel.getRangeAt(0); } catch (e) { return; }
      if (!msg.contains(range.commonAncestorContainer)) return;
      var rect = range.getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) return;
      var context = String(msg.innerText || '').replace(/SAVE TO NOTEBOOK 保存/g, '').trim().slice(0, 800);
      mlShowSelectPop(text, context, rect);
    }
  }

  document.addEventListener('mouseup', function (e) {
    if (e.target && e.target.closest && e.target.closest('#ml-select-pop')) return;
    setTimeout(mlOnSelection, 0);
  });
  document.addEventListener('mousedown', function (e) {
    if (_mlSelectPop && !(e.target && e.target.closest && e.target.closest('#ml-select-pop'))) mlCloseSelectPop();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') mlCloseSelectPop();
  });
  window.addEventListener('scroll', function (e) {
    if (_mlSelectPop && e.target && e.target.closest && e.target.closest('#ml-select-pop')) return;
    mlCloseSelectPop();
  }, true);

  window.__agentPlanTest = {
    parseJson: agentParseJson,
    projectMarker: agentProjectMarker,
    eventProject: agentEventProject,
    cleanNotes: agentCleanNotes,
    localFallback: agentLocalFallback,
    mergeRollover: agentMergeRollover,
    clockMinute: agentClockMinute
  };

  window.DTWorkspace = {
    render: render, renderGroup: renderGroup, renderSection: renderSection, navigate: navigate, go: go, renderTutor: tutor, closeModal: closeModal,
    newKb: newKb, createKb: createKb, uploadKb: uploadKb, deleteKb: deleteKb,
    openSessionHistory: openSessionHistory, openRecycleBin: openRecycleBin, openSession: openSession, renameSession: renameSession, saveSessionTitle: saveSessionTitle, deleteSession: deleteSession, restoreSession: restoreSession,
    saveChatToNotebook: saveChatToNotebook, planTutorFigure: planTutorFigure, rewriteTutorAnswer: rewriteTutorAnswer, makeCardsFromMessage: makeCardsFromMessage, confirmSaveChat: confirmSaveChat, confirmTutorCards: confirmTutorCards, saveTextToNotebook: saveTextToNotebook, confirmSaveText: confirmSaveText,
    newNotebook: newNotebook, createNotebook: createNotebook, openNotebook: openNotebook, openNotebookRecord: openNotebookRecord,
    saveFigure: saveFigure, openSavedFigure: openSavedFigure, deleteSavedFigure: deleteSavedFigure,
    newNotebookRecord: newNotebookRecord, createNotebookRecord: createNotebookRecord, deleteNotebookRecord: deleteNotebookRecord, exportNotebook: exportNotebook,
    sendChat: sendChat, newChat: newChat, setChatMode: setChatMode, openChatMode: openChatMode,
    chooseChatAttachments: chooseChatAttachments, chooseChatImages: chooseChatImages, chatFilesSelected: chatFilesSelected, chatImagesSelected: chatImagesSelected, setChatKb: setChatKb, setChatClean: setChatClean,
    removeChatAttachment: removeChatAttachment, indexChatAttachment: indexChatAttachment,
    newEvent: newEvent, createEvent: createEvent, newTask: newTask, createTask: createTask,
    generateAgentSchedule: generateAgentSchedule, applyAgentSchedule: applyAgentSchedule, updateExistingPlan: updateExistingPlan, clearAgentSchedule: clearAgentSchedule, chooseAgentTaskFile: chooseAgentTaskFile, importAgentTaskFile: importAgentTaskFile, previewAgentTasks: previewAgentTasks, clearAgentTasks: clearAgentTasks, agentMentorChanged: agentMentorChanged, openAgendaEvent: openAgendaEvent, toggleAgendaDone: toggleAgendaDone, resetTodayDone: resetTodayDone, clearTodaySchedule: clearTodaySchedule, clearAllAgenda: clearAllAgenda,
    newMastery: newMastery, createMastery: createMastery, openMastery: openMastery, studyMastery: studyMastery,
    newBook: newBook, createBook: createBook, openBook: openBook, openBookProposal: openBookProposal, openProposalById: openProposalById, confirmBookProposal: confirmBookProposal, buildBookSpine: buildBookSpine, openBookPage: openBookPage,
    newReading: newReading, createReading: createReading, openReading: openReading, uploadReading: uploadReading, createReadingSession: createReadingSession, openReadingMaterial: openReadingMaterial,
    newQuestion: newQuestion, createQuestion: createQuestion, openPracticeQuestion: openPracticeQuestion, revealPractice: revealPractice, checkPractice: checkPractice, reviewPractice: reviewPractice,
    newPartner: newPartner, createPartner: createPartner, editPartner: editPartner, savePartner: savePartner, deletePartner: deletePartner,
    openPartnerChat: openPartnerChat, sendPartnerChat: sendPartnerChat,
    pickIngestFolder: pickIngestFolder, pickIngestFiles: pickIngestFiles, ingestInputChanged: ingestInputChanged, classifyIngest: classifyIngest, importIngest: importIngest, clearIngest: clearIngest, setIngestCategory: setIngestCategory, openDocsFromIngest: openDocsFromIngest, openIngestMaterials: openIngestMaterials, renderIngestMaterials: renderIngestMaterials, extractIngestDoc: extractIngestDoc, makeIngestCards: makeIngestCards, makeAllIngestCards: makeAllIngestCards,
    openKb: openKb, openKbFolder: openKbFolder, openKbFile: openKbFile, reindexKb: reindexKb, previewKbFile: previewKbFile, syncCollectionsToAi: syncCollectionsToAi,
    mountEmbeddingConfig: mountEmbeddingConfig, applyEmbeddingPreset: applyEmbeddingPreset, saveEmbeddingConfig: saveEmbeddingConfig, testEmbeddingConnection: testEmbeddingConnection, rebuildAllIndexes: rebuildAllIndexes, embeddingOneClick: embeddingOneClick, openEmbeddingSettings: openEmbeddingSettings,
    mountModelConfig: mountModelConfig, editModel: editModel, saveModel: saveModel
  };
})();
