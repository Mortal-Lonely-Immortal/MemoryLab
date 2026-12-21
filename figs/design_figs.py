# -*- coding: utf-8 -*-
"""Generate high-level design figures for Memory Lab.

Outputs SVG files under docs/design-figures; the build script later converts
them to PNG with Edge and embeds them in the design specification DOCX.
"""
from __future__ import annotations

import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(ROOT, "docs_kit"))

from svgkit import Svg, BLUE, GREEN, PURPLE, ORANGE, RED, GREY, INK, LINE
from seqkit import render as render_seq

OUT = os.path.join(ROOT, "docs", "design-figures")
os.makedirs(OUT, exist_ok=True)


def class_box(cv, x, y, w, name, fields, methods, color=BLUE, stereo=""):
    fill, edge, ink = color
    head = 46
    row = 25
    h = head + 10 + len(fields) * row + 8 + max(1, len(methods)) * row + 8
    cv.rect(x, y, w, h, fill, edge, 1.5)
    cv.line(x, y + head, x + w, y + head, edge, 1.1)
    cv.text(x + w / 2, y + 18, name, 20, ink, True)
    if stereo:
        cv.text(x + w / 2, y + 37, stereo, 12, edge)
    yy = y + head + 8
    for f in fields:
        cv.text(x + 10, yy, f, 15, "#26384A", anchor="lm")
        yy += row
    if fields:
        cv.line(x, yy - 4, x + w, yy - 4, edge, 0.9)
        yy += 5
    for m in methods:
        cv.text(x + 10, yy, m, 15, "#26384A", anchor="lm")
        yy += row
    return (x, y, w, h)


def rel(cv, x1, y1, x2, y2, text="", color=LINE, dash=None):
    cv.arrow(x1, y1, x2, y2, color, 1.4, 9, dash)
    if text:
        cv.label((x1 + x2) / 2, (y1 + y2) / 2 - 10, text, 13, "#5D6D7E")


def card_class():
    cv = Svg(1800, 1200)
    cv.text(900, 40, "卡片与卡组领域类图", 26, "#1B2B3A", True)
    u = class_box(cv, 60, 120, 340, "SysUser", [
        "- id : Long", "- username : String", "- timezone : String",
        "- dailyNewLimit : Integer", "- desiredRetention : Double",
    ], ["+ settings() : User", "+ updateSettings() : void"], BLUE, "<<entity>>")
    d = class_box(cv, 520, 100, 350, "Deck", [
        "- id : Long", "- userId : Long", "- parentId : Long",
        "- name : String", "- cardCount : Integer", "- deleted : Integer",
    ], ["+ create() : Deck", "+ rename() : void", "+ tree() : List<Deck>"], GREEN, "<<entity>>")
    n = class_box(cv, 1000, 100, 350, "Note", [
        "- id : Long", "- deckId : Long", "- title : String",
        "- contentMd : String", "- source : String", "- bizKey : String",
    ], ["+ create() : Note", "+ update() : void", "+ delete() : void"], ORANGE, "<<entity>>")
    c = class_box(cv, 980, 540, 390, "Card", [
        "- id : Long", "- noteId : Long", "- deckId : Long",
        "- front : String", "- back : String", "- state : Integer",
        "- dueDate : LocalDateTime", "- stability : Double",
    ], ["+ save() : Card", "+ suspend() : void", "+ markFavorite() : void"], PURPLE, "<<entity>>")
    t = class_box(cv, 500, 540, 300, "Tag", [
        "- id : Long", "- name : String", "- color : String",
    ], ["+ attach(card) : void", "+ list() : List<Tag>"], GREY, "<<entity>>")
    rel(cv, 400, 240, 520, 240, "1 : n")
    rel(cv, 870, 240, 1000, 240, "1 : n")
    rel(cv, 1175, 440, 1175, 540, "1 : n")
    rel(cv, 980, 700, 800, 700, "n : m")
    cv.label(890, 675, "card_tag：多对多", 13, "#5D6D7E")
    cv.save(os.path.join(OUT, "class-card.svg"))


def review_class():
    cv = Svg(1800, 1150)
    cv.text(900, 40, "复习、调度与统计类图", 26, "#1B2B3A", True)
    c = class_box(cv, 60, 110, 350, "Card", [
        "- id : Long", "- userId : Long", "- state : Integer",
        "- dueDate : LocalDateTime", "- stability : Double",
        "- difficulty : Double", "- reps : Integer",
    ], ["+ isDue(now) : boolean", "+ apply(rating) : void"], PURPLE, "<<entity>>")
    rl = class_box(cv, 520, 100, 360, "ReviewLog", [
        "- id : Long", "- cardId : Long", "- rating : Integer",
        "- stateBefore/After : Integer", "- stabilityBefore/After : Double",
        "- elapsedDays : Integer", "- scheduledDays : Integer",
    ], ["+ append() : void"], ORANGE, "<<entity>>")
    fp = class_box(cv, 1010, 100, 360, "FsrsParam", [
        "- id : Long", "- version : String", "- weights : String",
        "- desiredRetention : Double", "- maxInterval : Integer",
    ], ["+ scheduler() : Fsrs", "+ weights() : double[]"], GREEN, "<<entity>>")
    ds = class_box(cv, 1010, 470, 360, "DailyStat", [
        "- statDate : LocalDate", "- newCount : Integer",
        "- reviewCount : Integer", "- retention : Double", "- studyMs : Long",
    ], ["+ aggregate() : DailyStat"], GREY, "<<entity>>")
    rs = class_box(cv, 60, 520, 380, "ReviewService", [
        "- reviewLogMapper : ReviewLogMapper",
        "- cardService : CardService",
    ], ["+ queue(limit) : List<Card>", "+ submit(cardId,rating) : Result",
        "+ forecast(days) : List<Forecast>"], BLUE, "<<service>>")
    fs = class_box(cv, 520, 520, 380, "FsrsService", [
        "- fsrsParamMapper : FsrsParamMapper",
    ], ["+ scheduler() : Fsrs", "+ next(card,rating) : Schedule"], GREEN, "<<service>>")
    rel(cv, 235, 520, 235, 460, "读取到期卡")
    rel(cv, 410, 620, 520, 620, "记录")
    rel(cv, 900, 620, 1010, 620, "查询参数")
    rel(cv, 1190, 460, 1190, 470, "汇总")
    cv.save(os.path.join(OUT, "class-review.svg"))


def document_class():
    cv = Svg(1800, 1150)
    cv.text(900, 40, "文档处理与教程导出类图", 26, "#1B2B3A", True)
    dc = class_box(cv, 60, 110, 380, "DocumentController", [
        "- documentService : DocumentService",
    ], ["+ upload(file) : Result", "+ process(id) : Result",
        "+ simplify(id) : Result", "+ tutorial(id) : Result"], BLUE, "<<controller>>")
    ds = class_box(cv, 520, 110, 380, "DocumentService", [
        "- extractor : DocumentExtractor",
        "- tutorialExporter : TutorialExporter",
    ], ["+ save(file) : Document", "+ extract(id) : int",
        "+ simplify(id) : int", "+ buildTutorial(id) : Path"], GREEN, "<<service>>")
    doc = class_box(cv, 1000, 100, 340, "Document", [
        "- id : Long", "- originalName : String", "- fileType : String",
        "- status : String", "- totalChapters : Integer",
    ], ["+ mark(status) : void"], ORANGE, "<<entity>>")
    db = class_box(cv, 1000, 480, 360, "DocumentBlock", [
        "- documentId : Long", "- blockOrder : Integer",
        "- blockType : String", "- originalText : String",
        "- simplifiedText : String", "- imagePath : String",
    ], ["+ render() : String", "+ updateSimplified() : void"], PURPLE, "<<entity>>")
    ex = class_box(cv, 520, 500, 380, "DocumentExtractor", [
        "- parser : FileTypeParser",
    ], ["+ extractPdf() : List<Block>", "+ extractDocx() : List<Block>",
        "+ extractPptx() : List<Block>"], ORANGE, "<<component>>")
    tx = class_box(cv, 520, 830, 380, "TutorialExporter", [
        "- renderer : MarkdownRenderer",
    ], ["+ exportDocx(doc) : Path", "+ exportHtml(doc) : Path"], GREY, "<<component>>")
    rel(cv, 440, 300, 520, 300, "调用")
    rel(cv, 900, 300, 1000, 300, "管理")
    rel(cv, 1170, 420, 1170, 480, "1 : n")
    rel(cv, 900, 580, 1000, 580, "写块")
    rel(cv, 710, 500, 710, 440, "解析")
    cv.save(os.path.join(OUT, "class-document.svg"))


def tutor_class():
    cv = Svg(1800, 1150)
    cv.text(900, 40, "AI 导师与知识库类图", 26, "#1B2B3A", True)
    tc = class_box(cv, 60, 110, 380, "TutorController", [
        "- tutorService : TutorService",
    ], ["+ chat(payload) : Result", "+ figure(payload) : Result",
        "+ rewrite(payload) : Result"], BLUE, "<<controller>>")
    ts = class_box(cv, 520, 110, 380, "TutorService", [
        "- llmClient : LlmClient",
        "- knowledgeService : KnowledgeService",
    ], ["+ answer(question) : Answer", "+ planFigure(text) : Figure",
        "+ rewrite(text) : String"], GREEN, "<<service>>")
    llm = class_box(cv, 1000, 100, 340, "LlmClient", [
        "- baseUrl : String", "- apiKey : String", "- model : String",
    ], ["+ chat(messages) : String", "+ embed(text) : Vector"], ORANGE, "<<component>>")
    kb = class_box(cv, 1000, 480, 340, "KnowledgeBase", [
        "- name : String", "- rawDir : Path", "- provider : String",
    ], ["+ listFiles() : List<File>", "+ reindex() : void"], PURPLE, "<<entity>>")
    ch = class_box(cv, 1000, 840, 340, "DocumentChunk", [
        "- chunkId : Long", "- kbName : String", "- text : String",
        "- vector : float[]",
    ], ["+ similarity(q) : double"], GREY, "<<index>>")
    tf = class_box(cv, 520, 500, 380, "TutorFigure", [
        "- id : Long", "- title : String", "- html : String",
        "- sourceText : String",
    ], ["+ save() : void", "+ render() : String"], ORANGE, "<<entity>>")
    rel(cv, 440, 300, 520, 300, "调用")
    rel(cv, 900, 300, 1000, 300, "请求")
    rel(cv, 1170, 440, 1170, 480, "检索")
    rel(cv, 900, 580, 1000, 580, "存图")
    rel(cv, 1170, 820, 1170, 840, "索引")
    cv.save(os.path.join(OUT, "class-tutor.svg"))


def runtime_class():
    cv = Svg(1800, 1050)
    cv.text(900, 40, "启动器与运行时基础设施类图", 26, "#1B2B3A", True)
    pl = class_box(cv, 60, 110, 380, "PortableLauncher", [
        "- baseDir : String", "- processes : Process[]",
    ], ["+ StartAllAsync() : Task", "+ StopAll() : void",
        "+ OpenApp() : void", "+ Log(msg) : void"], BLUE, "<<launcher>>")
    ps = class_box(cv, 520, 110, 360, "ProcessSpec", [
        "- fileName : String", "- arguments : String",
        "- workingDir : String", "- env : Map",
    ], ["+ start() : Process", "+ stop() : void"], GREEN, "<<value>>")
    hc = class_box(cv, 980, 110, 360, "HealthChecker", [
        "- url : String", "- timeoutMs : Integer",
    ], ["+ waitReady() : boolean", "+ isUp() : boolean"], ORANGE, "<<component>>")
    h2 = class_box(cv, 60, 500, 340, "H2Server", [
        "- tcpPort : 19092", "- baseDir : data/db",
    ], ["+ start() : void", "+ stop() : void"], PURPLE, "<<process>>")
    docs = class_box(cv, 500, 500, 340, "DocsService", [
        "- port : 15002", "- uploadDir : data/docs",
    ], ["+ start() : void", "+ health() : boolean"], ORANGE, "<<process>>")
    ng = class_box(cv, 940, 500, 340, "NginxProxy", [
        "- listen : 127.0.0.1:18082",
        "- upstream : localhost",
    ], ["+ reload() : void", "+ stop() : void"], GREY, "<<process>>")
    dt = class_box(cv, 1380, 500, 340, "DeepTutorProcess", [
        "- port : 3782/8001", "- home : data/deeptutor",
    ], ["+ start() : void", "+ stop() : void"], RED if False else BLUE, "<<optional>>")
    rel(cv, 440, 300, 520, 300, "创建")
    rel(cv, 880, 300, 980, 300, "检查")
    rel(cv, 250, 370, 250, 500, "启动")
    rel(cv, 690, 370, 690, 500, "启动")
    rel(cv, 1110, 370, 1110, 500, "启动")
    cv.save(os.path.join(OUT, "class-runtime.svg"))


def seq(name, parts, msgs, width=1800, step=64, font=17):
    render_seq(parts, msgs, os.path.join(OUT, name + ".svg"),
               width=width, step=step, self_step=84, font=font)


def sequences():
    seq("seq-upload", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "Flask 文档服务", "kind": "object", "color": ORANGE},
        {"name": "uploads 目录", "kind": "object", "color": GREY},
        {"name": "SQLite 文档库", "kind": "object", "color": PURPLE},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  选择 PDF/Word/PPT"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  POST /api/documents/upload"},
        {"kind": "self", "f": 2, "text": "3  校验扩展名与 MIME"},
        {"kind": "sync", "f": 2, "t": 3, "text": "4  保存原文件"},
        {"kind": "sync", "f": 2, "t": 4, "text": "5  INSERT documents"},
        {"kind": "ret", "f": 4, "t": 2, "text": "6  doc_id"},
        {"kind": "ret", "f": 2, "t": 1, "text": "7  返回 doc_id"},
        {"kind": "ret", "f": 1, "t": 0, "text": "8  显示待提取"},
    ])

    seq("seq-extract", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "Flask 文档服务", "kind": "object", "color": ORANGE},
        {"name": "DocumentProcessor", "kind": "object", "color": GREY},
        {"name": "SQLite 文档库", "kind": "object", "color": PURPLE},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  EXTRACT 提取"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  POST /process"},
        {"kind": "self", "f": 2, "text": "3  读取 uploads 文件"},
        {"kind": "sync", "f": 2, "t": 3, "text": "4  extract_pdf/docx/pptx"},
        {"kind": "ret", "f": 3, "t": 2, "text": "5  文字/图片块"},
        {"kind": "sync", "f": 2, "t": 4, "text": "6  INSERT document_blocks"},
        {"kind": "ret", "f": 4, "t": 2, "text": "7  写入块数"},
        {"kind": "ret", "f": 2, "t": 1, "text": "8  返回块数/章节"},
    ])

    seq("seq-simplify", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "Flask 文档服务", "kind": "object", "color": ORANGE},
        {"name": "LLMService", "kind": "object", "color": RED},
        {"name": "SQLite 文档库", "kind": "object", "color": PURPLE},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  SIMPLIFY 简化"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  POST /simplify"},
        {"kind": "sync", "f": 2, "t": 4, "text": "3  读取待简化 blocks"},
        {"kind": "sync", "f": 2, "t": 3, "text": "4  simplify_batch(blocks)"},
        {"kind": "ret", "f": 3, "t": 2, "text": "5  简化文本"},
        {"kind": "sync", "f": 2, "t": 4, "text": "6  UPDATE simplified_text"},
        {"kind": "ret", "f": 4, "t": 2, "text": "7  更新完成"},
        {"kind": "ret", "f": 2, "t": 1, "text": "8  返回进度"},
    ])

    seq("seq-generate", [
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "Flask 文档服务", "kind": "object", "color": ORANGE},
        {"name": "ImportController", "kind": "object", "color": GREEN},
        {"name": "ImportService", "kind": "object", "color": GREEN},
        {"name": "SQLite 业务库", "kind": "object", "color": PURPLE},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  MAKE CARDS 生成卡片"},
        {"kind": "self", "f": 1, "text": "2  组装结构化 DOCX"},
        {"kind": "sync", "f": 1, "t": 2, "text": "3  POST /api/v1/import/docx"},
        {"kind": "sync", "f": 2, "t": 3, "text": "4  importDocx(file)"},
        {"kind": "sync", "f": 3, "t": 4, "text": "5  INSERT job/note/card"},
        {"kind": "ret", "f": 4, "t": 3, "text": "6  写入结果"},
        {"kind": "ret", "f": 3, "t": 2, "text": "7  ImportResult"},
        {"kind": "ret", "f": 2, "t": 1, "text": "8  200 JSON"},
        {"kind": "ret", "f": 1, "t": 0, "text": "9  created_cards"},
    ])

    seq("seq-review", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "ReviewController", "kind": "object", "color": GREEN},
        {"name": "ReviewService", "kind": "object", "color": GREEN},
        {"name": "FsrsService", "kind": "object", "color": ORANGE},
        {"name": "SQLite 业务库", "kind": "object", "color": PURPLE},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  打开 REVIEW"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  GET /review/queue"},
        {"kind": "sync", "f": 2, "t": 3, "text": "3  queue(limit)"},
        {"kind": "sync", "f": 3, "t": 5, "text": "4  查询到期卡片"},
        {"kind": "ret", "f": 5, "t": 3, "text": "5  due cards"},
        {"kind": "ret", "f": 3, "t": 1, "text": "6  卡片列表"},
        {"kind": "sync", "f": 0, "t": 1, "text": "7  Again/Hard/Good/Easy"},
        {"kind": "sync", "f": 1, "t": 2, "text": "8  POST /review/{id}"},
        {"kind": "sync", "f": 2, "t": 3, "text": "9  review(cardId, req)"},
        {"kind": "sync", "f": 3, "t": 4, "text": "10  apply(card,rating)"},
        {"kind": "sync", "f": 3, "t": 5, "text": "11  INSERT review_log + UPDATE card"},
        {"kind": "ret", "f": 5, "t": 3, "text": "12  OK"},
        {"kind": "ret", "f": 3, "t": 1, "text": "13  下一张/完成"},
    ])

    seq("seq-stats", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "StatsController", "kind": "object", "color": GREEN},
        {"name": "StatsService", "kind": "object", "color": GREEN},
        {"name": "SQLite 业务库", "kind": "object", "color": PURPLE},
        {"name": "Flask 文档服务", "kind": "object", "color": ORANGE},
        {"name": "SQLite 文档库", "kind": "object", "color": PURPLE},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  打开 STATS"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  GET /stats/overview、heatmap、forecast"},
        {"kind": "sync", "f": 2, "t": 3, "text": "3  overview()/heatmap()"},
        {"kind": "sync", "f": 3, "t": 4, "text": "4  GROUP BY 日期/状态"},
        {"kind": "ret", "f": 4, "t": 3, "text": "5  复习聚合结果"},
        {"kind": "ret", "f": 3, "t": 1, "text": "6  JSON（overview/heat/forecast）"},
        {"kind": "sync", "f": 1, "t": 5, "text": "7  GET /api/tutor/new-learning/heatmap?days=365"},
        {"kind": "sync", "f": 5, "t": 6, "text": "8  SUM(seconds)/COUNT(questions) BY event_date"},
        {"kind": "ret", "f": 6, "t": 5, "text": "9  新学事件聚合"},
        {"kind": "ret", "f": 5, "t": 1, "text": "10  新学热力/覆盖率"},
        {"kind": "ret", "f": 1, "t": 0, "text": "11  复习图 + 新学热力图 + 预测"},
    ])

    seq("seq-selection", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "Flask 文档服务", "kind": "object", "color": ORANGE},
        {"name": "LLMService", "kind": "object", "color": RED},
        {"name": "SQLite 文档库", "kind": "object", "color": PURPLE},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  选中一段文字"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  POST /api/tutor/chat"},
        {"kind": "self", "f": 2, "text": "3  组装上下文/提示词"},
        {"kind": "sync", "f": 2, "t": 3, "text": "4  ask_tutor(question)"},
        {"kind": "ret", "f": 3, "t": 2, "text": "5  回答"},
        {"kind": "sync", "f": 2, "t": 4, "text": "6  INSERT chat_history"},
        {"kind": "ret", "f": 2, "t": 1, "text": "7  回答/引用"},
        {"kind": "ret", "f": 1, "t": 0, "text": "8  显示导师面板"},
    ])

    seq("seq-figure", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "Flask 文档服务", "kind": "object", "color": ORANGE},
        {"name": "LLMService", "kind": "object", "color": RED},
        {"name": "SQLite 文档库", "kind": "object", "color": PURPLE},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  点击“导师图解”"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  POST /api/tutor/figures/plan"},
        {"kind": "self", "f": 2, "text": "3  整理知识点与图型"},
        {"kind": "sync", "f": 2, "t": 3, "text": "4  chat(messages) 生成 HTML/SVG"},
        {"kind": "ret", "f": 3, "t": 2, "text": "5  图解内容"},
        {"kind": "sync", "f": 2, "t": 4, "text": "6  INSERT tutor_figures"},
        {"kind": "ret", "f": 2, "t": 1, "text": "7  图解卡片"},
        {"kind": "ret", "f": 1, "t": 0, "text": "8  内嵌预览"},
    ])

    seq("seq-batch-delete", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "CardController", "kind": "object", "color": GREEN},
        {"name": "CardService", "kind": "object", "color": GREEN},
        {"name": "SQLite 业务库", "kind": "object", "color": PURPLE},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  勾选多张卡片"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  POST /cards/batch-delete"},
        {"kind": "sync", "f": 2, "t": 3, "text": "3  deleteBatch(ids)"},
        {"kind": "sync", "f": 3, "t": 4, "text": "4  UPDATE card SET deleted=1"},
        {"kind": "ret", "f": 4, "t": 3, "text": "5  影响行数"},
        {"kind": "ret", "f": 3, "t": 2, "text": "6  deleted"},
        {"kind": "ret", "f": 2, "t": 1, "text": "7  刷新列表"},
        {"kind": "ret", "f": 1, "t": 0, "text": "8  提示完成"},
    ])

    seq("seq-startup-real", [
        {"name": "用户", "kind": "actor"},
        {"name": "Program", "kind": "object", "color": BLUE},
        {"name": "PortableForm", "kind": "object", "color": GREEN},
        {"name": "System.Diagnostics.Process", "kind": "object", "color": ORANGE},
        {"name": "HttpWebRequest", "kind": "object", "color": PURPLE},
        {"name": "Edge 窗口", "kind": "object", "color": GREY},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  双击 MemoryLabNext10.exe（MSI/便携）"},
        {"kind": "self", "f": 1, "text": "2  Main()"},
        {"kind": "sync", "f": 1, "t": 2, "text": "3  new PortableForm()"},
        {"kind": "sync", "f": 2, "t": 3, "text": "4  StartAll/StartProcess：backend/docs/nginx/exam-ai/DeepTutor"},
        {"kind": "ret", "f": 3, "t": 2, "text": "5  Process 句柄"},
        {"kind": "sync", "f": 2, "t": 4, "text": "6  Up()/ExamAIUp()/WaitFor：18081/15002/18082/18083/3782"},
        {"kind": "ret", "f": 4, "t": 2, "text": "7  服务就绪；18083 被占用则 examAiWarning"},
        {"kind": "sync", "f": 2, "t": 5, "text": "8  OpenApp -> 127.0.0.1:18082"},
        {"kind": "sync", "f": 0, "t": 2, "text": "9  关闭窗口"},
        {"kind": "self", "f": 2, "text": "10  StopAll：先优雅停 backend/SQLite，再逆序 Kill 子进程"},
        {"kind": "sync", "f": 2, "t": 3, "text": "11  Kill 子进程并释放 18081/15002/18082/18083"},
    ])

    seq("seq-exam-ai", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 REVIEW", "kind": "object", "color": BLUE},
        {"name": "exam-ai :18083", "kind": "object", "color": GREEN},
        {"name": "DeepTutor KB :8001", "kind": "object", "color": GREY},
        {"name": "Spring Boot :18081", "kind": "object", "color": ORANGE},
        {"name": "SQLite tutor.db", "kind": "object", "color": PURPLE},
        {"name": "LLM API", "kind": "object", "color": RED},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  点击 AI 出题 · 卷式选择题"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  GET /api/sources、/api/kb-files"},
        {"kind": "sync", "f": 2, "t": 5, "text": "3  读 app_settings 的 LLM 配置"},
        {"kind": "ret", "f": 5, "t": 2, "text": "4  Key/Base/Model"},
        {"kind": "sync", "f": 1, "t": 2, "text": "5  POST /api/generate（来源/章节/主题/题量）"},
        {"kind": "sync", "f": 2, "t": 3, "text": "6  取知识库/资料原文"},
        {"kind": "ret", "f": 3, "t": 2, "text": "7  原文与目录"},
        {"kind": "self", "f": 2, "text": "8  选段、提炼考点、组装提示词"},
        {"kind": "sync", "f": 2, "t": 6, "text": "9  chat/completions（40–100 秒）"},
        {"kind": "ret", "f": 6, "t": 2, "text": "10  题目 JSON（失败重试 1 次）"},
        {"kind": "self", "f": 2, "text": "11  解析/校验/规范化"},
        {"kind": "sync", "f": 2, "t": 4, "text": "12  POST /api/v1/decks、/api/v1/cards（经 Nginx）"},
        {"kind": "ret", "f": 4, "t": 2, "text": "13  deck/card ids"},
        {"kind": "ret", "f": 2, "t": 1, "text": "14  考点 + 题目 + 解析；自动存卡"},
        {"kind": "ret", "f": 1, "t": 0, "text": "15  弹窗展示；去刷题（选择题模式）"},
    ])

    seq("seq-kb-open", [
        {"name": "学习者", "kind": "actor"},
        {"name": "P5 前端", "kind": "object", "color": BLUE},
        {"name": "Flask 文档服务", "kind": "object", "color": ORANGE},
        {"name": "知识库 raw/", "kind": "object", "color": GREY},
        {"name": "资源管理器", "kind": "object", "color": GREEN},
    ], [
        {"kind": "sync", "f": 0, "t": 1, "text": "1  点击 FOLDER 文件夹"},
        {"kind": "sync", "f": 1, "t": 2, "text": "2  POST /knowledge-bases/{name}/open-in-explorer"},
        {"kind": "self", "f": 2, "text": "3  校验路径在 raw/ 下"},
        {"kind": "sync", "f": 2, "t": 3, "text": "4  解析目标文件/目录"},
        {"kind": "sync", "f": 2, "t": 4, "text": "5  explorer /select"},
        {"kind": "ret", "f": 4, "t": 2, "text": "6  窗口已打开"},
        {"kind": "ret", "f": 2, "t": 1, "text": "7  status=ok"},
    ])


def wireframe(name, title, panels, footer=""):
    cv = Svg(1600, 1000)
    cv.rect(30, 30, 1540, 940, "#F7F9FC", "#B7C3CF", 1.2)
    cv.rect(30, 30, 1540, 64, "#10243B", "#10243B", 0)
    cv.text(60, 62, "Memory Lab", 22, "white", True, anchor="lm")
    cv.text(500, 62, "REVIEW     CARDS     STATS     LAB     LIBRARY", 16, "#D9E6F2", False, anchor="lm")
    cv.text(900, 42, title, 18, "white", True)
    for (x, y, w, h, label, color) in panels:
        cv.rect(x, y, w, h, "white", "#C9D6E3", 1.2)
        cv.text(x + 16, y + 24, label, 16, color, True, anchor="lm")
    if footer:
        cv.text(800, 950, footer, 13, "#6D7F93")
    cv.save(os.path.join(OUT, name + ".svg"))


def _wire_base(title):
    cv = Svg(1600, 1000)
    cv.rect(24, 24, 1552, 952, "#F7F9FC", "#B7C3CF", 1.2)
    cv.rect(24, 24, 1552, 64, "#10243B", "#10243B", 0)
    cv.text(52, 56, "Memory Lab", 22, "white", True, anchor="lm")
    cv.text(360, 56, "REVIEW", 14, "#9FB4C8")
    cv.text(470, 56, "CARDS", 14, "#9FB4C8")
    cv.text(570, 56, "STATS", 14, "#9FB4C8")
    cv.text(670, 56, "LAB", 14, "#9FB4C8")
    cv.text(760, 56, "LIBRARY", 14, "#9FB4C8")
    cv.text(1548, 56, title, 17, "white", True, anchor="rm")
    return cv


def _panel(cv, x, y, w, h, title, color=BLUE):
    cv.rect(x, y, w, h, "white", "#C9D6E3", 1.2)
    cv.text(x + 16, y + 24, title, 16, color, True, anchor="lm")


def _text(cv, x, y, s, size=14, color="#26384A", anchor="lm"):
    cv.text(x, y, s, size, color, False, anchor)


def _button(cv, x, y, w, h, text, fill="#E8F1FB", edge="#2E5E8C"):
    cv.rrect(x, y, w, h, 7, fill, edge, 1.2)
    cv.text(x + w / 2, y + h / 2, text, 13, edge, True)


def wire_review():
    cv = _wire_base("REVIEW · 今日复习")
    _panel(cv, 50, 115, 300, 760, "队列 / 进度", BLUE)
    _text(cv, 66, 165, "今日到期  20", 16, INK)
    _text(cv, 66, 200, "新卡  8    复习  12", 13, "#5D6D7E")
    cv.line(66, 225, 334, 225, "#DCE6F0", 1)
    for i, t in enumerate(["1  操作系统 · 第3章", "2  操作系统 · 第3章", "3  计算机网络 · TCP", "4  数据库 · 索引"]):
        y = 255 + i * 52
        cv.rrect(64, y, 272, 40, 6, "#F7FAFD", "#D6E2EF")
        _text(cv, 76, y + 20, t, 13)

    _panel(cv, 380, 115, 760, 430, "卡片正面", PURPLE)
    _text(cv, 410, 180, "Q", 24, PURPLE)
    _text(cv, 450, 180, "进程和线程的区别是什么？", 22, INK)
    _text(cv, 410, 250, "提示：从资源分配、调度、地址空间三个角度回答。", 14, "#5D6D7E")
    cv.rrect(410, 300, 700, 180, 8, "#F7FAFD", "#D6E2EF")
    _text(cv, 430, 335, "点击“显示答案”后，在这里展示参考答案。", 15, "#5D6D7E")
    _button(cv, 410, 500, 150, 38, "显示答案")
    _text(cv, 590, 519, "空格 = 显示答案", 12, "#6D7F93")

    _panel(cv, 380, 575, 760, 300, "答案与评分", GREEN)
    _text(cv, 410, 630, "参考答案：进程是资源分配单位，线程是 CPU 调度单位……", 14)
    _text(cv, 410, 670, "评分后自动计算下一次复习间隔（FSRS）。", 13, "#5D6D7E")
    for i, (lab, col) in enumerate([("1 Again", "#C0392B"), ("2 Hard", "#D68910"), ("3 Good", "#2E7D32"), ("4 Easy", "#2471A3")]):
        _button(cv, 410 + i * 160, 730, 140, 42, lab, "#FFFFFF", col)
    _text(cv, 410, 810, "1-4 快捷键 · 评分不可撤销", 12, "#6D7F93")

    _panel(cv, 1170, 115, 360, 760, "统计 / 快捷键", ORANGE)
    for i, (k, v) in enumerate([("今日已复习", "12 / 20"), ("正确率", "83%"), ("连续天数", "7 天"), ("预计完成", "18 分钟")]):
        y = 175 + i * 70
        _text(cv, 1190, y, k, 14, "#5D6D7E")
        _text(cv, 1500, y, v, 18, INK, "rm")
    cv.line(1190, 470, 1500, 470, "#DCE6F0", 1)
    _text(cv, 1190, 505, "快捷键", 16, INK)
    for i, (k, v) in enumerate([("空格", "显示答案"), ("1-4", "评分"), ("S", "暂停"), ("Esc", "返回")]):
        _text(cv, 1190, 545 + i * 34, k, 13, "#2E5E8C")
        _text(cv, 1290, 545 + i * 34, v, 13, "#5D6D7E")
    cv.save(os.path.join(OUT, "ui-review.svg"))


def wire_cards():
    cv = _wire_base("CARDS · 卡片管理")
    _panel(cv, 45, 112, 1510, 90, "筛选与搜索", BLUE)
    for i, t in enumerate(["全部卡组", "全部状态", "全部标签", "搜索卡片…"]):
        _button(cv, 65 + i * 210, 148, 190, 36, t, "#F7FAFD", "#8FA6BC")
    _button(cv, 1370, 148, 150, 36, "批量操作", "#FFF3E3", "#B36B00")

    _panel(cv, 45, 225, 1080, 705, "卡片列表", PURPLE)
    for i, h in enumerate(["", "正面", "卡组", "状态", "到期"]):
        _text(cv, 70 + i * 190, 270, h, 13, "#5D6D7E")
    cv.line(65, 290, 1105, 290, "#DCE6F0", 1)
    rows = [
        ("进程和线程的区别？", "操作系统 · 第3章", "复习中", "今天"),
        ("TCP 三次握手为什么不是两次？", "计算机网络 · TCP", "新卡", "今天"),
        ("B+ 树为什么适合做索引？", "数据库 · 索引", "复习中", "明天"),
        ("死锁的四个必要条件？", "操作系统 · 第5章", "已暂停", "—"),
        ("HTTP 与 HTTPS 的区别？", "计算机网络 · HTTP", "新卡", "今天"),
    ]
    for i, (a, b, c, d) in enumerate(rows):
        y = 320 + i * 92
        cv.rect(65, y - 25, 20, 20, "white", "#8FA6BC", 1)
        _text(cv, 100, y - 14, a, 15, INK)
        _text(cv, 760, y - 14, b, 13, "#5D6D7E")
        _text(cv, 940, y - 14, c, 13, "#2E5E8C")
        _text(cv, 1050, y - 14, d, 13, "#5D6D7E")
        cv.line(65, y + 28, 1105, y + 28, "#EDF2F7", 1)

    _panel(cv, 1150, 225, 405, 705, "详情 / 操作", GREEN)
    _text(cv, 1170, 285, "选中卡片", 14, "#5D6D7E")
    _text(cv, 1170, 320, "进程和线程的区别？", 18, INK)
    _text(cv, 1170, 360, "卡组：操作系统 · 第3章", 13)
    _text(cv, 1170, 392, "状态：复习中 · 下次：今天", 13)
    cv.rrect(1170, 430, 360, 150, 7, "#F7FAFD", "#D6E2EF")
    _text(cv, 1188, 465, "答案预览 / 编辑入口", 14, "#5D6D7E")
    for i, t in enumerate(["编辑", "收藏", "错题", "暂停", "删除"]):
        _button(cv, 1170, 610 + i * 52, 360, 38, t, "#F7FAFD", "#2E5E8C")
    cv.save(os.path.join(OUT, "ui-cards.svg"))


def wire_library():
    cv = _wire_base("LIBRARY · 知识库与资料")
    _panel(cv, 45, 112, 900, 760, "知识库列表", ORANGE)
    _button(cv, 65, 150, 150, 36, "+ 新建知识库")
    _button(cv, 230, 150, 130, 36, "刷新", "#F7FAFD", "#8FA6BC")
    names = [("Memory Lab 概念库", "4 files · llamaindex"), ("操作系统", "12 files · llamaindex"), ("计算机网络", "8 files · llamaindex"), ("深度学习", "6 files · llamaindex")]
    for i, (a, b) in enumerate(names):
        y = 215 + i * 90
        cv.rect(65, y, 860, 74, "#F7FAFD", "#D6E2EF", 1)
        _text(cv, 85, y + 25, a, 16, INK)
        _text(cv, 85, y + 50, b, 12, "#5D6D7E")
        _button(cv, 600, y + 18, 140, 36, "FOLDER 文件夹", "#EAF4FF", "#2E5E8C")
        _button(cv, 750, y + 18, 150, 36, "OPEN 详情", "#F7FAFD", "#8FA6BC")

    _panel(cv, 970, 112, 585, 760, "详情 / 上传", GREEN)
    _text(cv, 990, 170, "Memory Lab 概念库", 20, INK)
    _text(cv, 990, 205, "4 个文档 · 索引 ready", 13, "#5D6D7E")
    _button(cv, 990, 235, 150, 36, "OPEN FOLDER", "#EAF4FF", "#2E5E8C")
    _button(cv, 1155, 235, 120, 36, "UPLOAD", "#EAF9F1", "#2E7D32")
    cv.line(990, 290, 1535, 290, "#DCE6F0", 1)
    for i, f in enumerate(["concept-1795.md", "concept-1796.md", "concept-1797.md", "concept-1798.md"]):
        y = 320 + i * 62
        _text(cv, 990, y, f, 14)
        _button(cv, 1280, y - 18, 80, 30, "OPEN", "#FFFFFF", "#2E5E8C")
        _button(cv, 1370, y - 18, 90, 30, "FOLDER", "#FFFFFF", "#5D6D7E")
    cv.rrect(990, 620, 545, 180, 8, "#F7FAFD", "#D6E2EF")
    _text(cv, 1010, 655, "上传区：PDF / Word / PPT / Markdown", 15, "#5D6D7E")
    _text(cv, 1010, 690, "拖拽文件到这里，或点击 UPLOAD 选择文件。", 13, "#5D6D7E")
    _button(cv, 1010, 735, 180, 40, "选择文件", "#EAF4FF", "#2E5E8C")
    cv.save(os.path.join(OUT, "ui-library.svg"))


def wireframes():
    wire_review()
    wire_cards()
    wire_library()

def main():
    card_class()
    review_class()
    document_class()
    tutor_class()
    runtime_class()
    sequences()
    wireframes()
    print("design figures written to", OUT)


if __name__ == "__main__":
    main()
