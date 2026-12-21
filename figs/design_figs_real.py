# -*- coding: utf-8 -*-
"""Strict class diagrams derived from the actual Memory Lab source tree."""
from __future__ import annotations

import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(ROOT, "docs_kit"))
from svgkit import Svg, BLUE, GREEN, PURPLE, ORANGE, GREY, INK, LINE

OUT = os.path.join(ROOT, "docs", "design-figures")
os.makedirs(OUT, exist_ok=True)


def cbox(cv, x, y, w, name, fields, methods, color=BLUE, stereo="", title_size=20, body_size=14):
    fill, edge, ink = color
    head = 48
    row = 23
    h = head + 10 + len(fields) * row
    if fields:
        h += 8
    h += 8 + max(1, len(methods)) * row
    cv.rect(x, y, w, h, fill, edge, 1.5)
    cv.line(x, y + head, x + w, y + head, edge, 1.1)
    cv.text(x + w / 2, y + 18, name, title_size, ink, True)
    if stereo:
        cv.text(x + w / 2, y + 38, stereo, 11, edge)
    yy = y + head + 8
    for f in fields:
        cv.text(x + 9, yy, f, body_size, "#26384A", anchor="lm")
        yy += row
    if fields:
        cv.line(x, yy - 3, x + w, yy - 3, edge, 0.9)
        yy += 5
    for m in methods:
        cv.text(x + 9, yy, m, body_size, "#26384A", anchor="lm")
        yy += row
    return (x, y, w, h)


def assoc(cv, x1, y1, x2, y2, text="", color=LINE, dash=None):
    cv.arrow(x1, y1, x2, y2, color, 1.3, 8, dash)
    if text:
        cv.label((x1 + x2) / 2, (y1 + y2) / 2 - 10, text, 12, "#5D6D7E")


def dep(cv, x1, y1, x2, y2, text=""):
    cv.arrow(x1, y1, x2, y2, "#6D7F93", 1.2, 8, "6 4")
    if text:
        cv.label((x1 + x2) / 2, (y1 + y2) / 2 - 9, text, 11, "#5D6D7E")


def comp(cv, x1, y1, x2, y2, text=""):
    """Composition: filled diamond at the owner side."""
    cv.line(x1, y1, x2, y2, LINE, 1.3)
    import math
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy) or 1
    ux, uy = dx / n, dy / n
    px, py = -uy, ux
    a = (x1 + ux * 14, y1 + uy * 14)
    b = (x1 + px * 8, y1 + py * 8)
    c = (x1 - px * 8, y1 - py * 8)
    cv.polygon([(x1, y1), b, a, c], fill=INK, stroke=LINE, sw=1.0)
    if text:
        cv.label((x1 + x2) / 2, (y1 + y2) / 2 - 10, text, 11, "#5D6D7E")


def realize(cv, x1, y1, x2, y2):
    cv.line(x1, y1, x2, y2, "#6D7F93", 1.2, dash="6 4")
    cv.label((x1 + x2) / 2, (y1 + y2) / 2 - 8, "«realize»", 10, "#5D6D7E")


def entity_diagram():
    cv = Svg(1900, 1400)
    cv.text(950, 40, "实体类图（SQLite 业务库，严格按 Java Entity 字段，仅 ID 关联）", 25, INK, True)
    user = cbox(cv, 60, 100, 340, "SysUser", [
        "- id : Long", "- username : String", "- timezone : String",
        "- dailyNewLimit : Integer", "- dailyReviewLimit : Integer",
        "- desiredRetention : Double", "- deleted : Integer",
    ], [], BLUE, "<<entity>>")
    deck = cbox(cv, 500, 100, 340, "Deck", [
        "- id : Long", "- userId : Long", "- parentId : Long",
        "- name : String", "- cardCount : Integer", "- deleted : Integer",
    ], [], GREEN, "<<entity>>")
    note = cbox(cv, 940, 100, 340, "Note", [
        "- id : Long", "- userId : Long", "- deckId : Long",
        "- title : String", "- contentMd : String", "- bizKey : String",
        "- deleted : Integer",
    ], [], ORANGE, "<<entity>>")
    card = cbox(cv, 940, 590, 400, "Card", [
        "- id : Long", "- userId : Long", "- noteId : Long", "- deckId : Long",
        "- front : String", "- back : String", "- state : Integer",
        "- dueDate : LocalDateTime", "- stability : Double", "- deleted : Integer",
    ], [], PURPLE, "<<entity>>")
    tag = cbox(cv, 500, 590, 320, "Tag", [
        "- id : Long", "- userId : Long", "- name : String", "- color : String",
    ], [], GREY, "<<entity>>")
    log = cbox(cv, 500, 960, 360, "ReviewLog", [
        "- id : Long", "- userId : Long", "- cardId : Long", "- rating : Integer",
        "- stateBefore : Integer", "- stateAfter : Integer", "- reviewedAt : LocalDateTime",
    ], [], ORANGE, "<<entity>>")
    # ID-based associations, not object composition.
    assoc(cv, 400, 210, 500, 210, "userId  1:n")
    assoc(cv, 840, 210, 940, 210, "deckId  1:n")
    assoc(cv, 1110, 450, 1140, 590, "noteId  1:n")
    assoc(cv, 940, 740, 820, 740, "tag: card_tag  n:m")
    assoc(cv, 940, 900, 860, 960, "cardId  1:n")
    cv.label(700, 500, "实体之间只存 ID，不持有对象引用", 13, "#6D7F93")
    cv.save(os.path.join(OUT, "real-class-domain.svg"))


def card_service_diagram():
    cv = Svg(2300, 1550)
    cv.text(1150, 38, "卡片与导入服务类图（按真实字段/方法）", 25, INK, True)
    cc = cbox(cv, 40, 90, 380, "CardController", [
        "- cardService : CardService", "- cardQualityService : CardQualityService",
    ], ["+ list(...) : Result", "+ create(Card) : Result", "+ batchDelete(...) : Result"], BLUE, "<<controller>>", 18, 13)
    ic = cbox(cv, 40, 430, 380, "ImportController", [
        "- importService : ImportService",
    ], ["+ importDocx(MultipartFile) : Result", "+ job(Long) : Result"], BLUE, "<<controller>>", 18, 13)
    cs = cbox(cv, 500, 90, 400, "CardService", [
        "- cardMapper : CardMapper", "- deckMapper : DeckMapper",
        "- classificationService : CardClassificationService",
    ], ["+ deleteBatch(List<Long>) : int", "+ deleteByFilter(...) : int",
        "+ collection(...) : List<Card>"], GREEN, "<<service>>", 18, 13)
    im = cbox(cv, 500, 470, 400, "ImportService", [
        "- docxImporter : DocxImporter", "- classificationService : CardClassificationService",
        "- noteMapper : NoteMapper", "- cardMapper : CardMapper",
        "- deckMapper : DeckMapper", "- importJobMapper : ImportJobMapper",
    ], ["+ importDocx(MultipartFile) : ImportResult", "+ getJob(Long) : ImportJob"], GREEN, "<<service>>", 18, 13)
    cq = cbox(cv, 980, 90, 350, "CardQualityService", [
        "- cardMapper : CardMapper",
    ], ["+ cleanup(boolean) : ..."], ORANGE, "<<service>>", 18, 13)
    cl = cbox(cv, 980, 390, 380, "CardClassificationService", [
        "- noteMapper : NoteMapper", "- cardMapper : CardMapper", "- deckMapper : DeckMapper",
    ], ["+ classifyAll() : int", "+ ensureBookChapter(...) : Long"], ORANGE, "<<service>>", 18, 13)
    di = cbox(cv, 980, 850, 350, "DocxImporter", [
        "- (解析 DOCX，返回 List<ParsedNote>)",
    ], ["+ parse(InputStream) : List<ParsedNote>"], GREY, "<<component>>", 18, 13)
    mi = cbox(cv, 1450, 80, 390, "CardMapper", [
        "«interface» extends BaseMapper<Card>",
    ], ["+ selectById(Long)", "+ insert(Card)", "+ update(...)"], PURPLE, "<<interface>>", 18, 13)
    base = cbox(cv, 1450, 480, 390, "BaseMapper<T>", [
        "«interface» com.baomidou.mybatisplus",
    ], ["+ selectById(Serializable)", "+ insert(T)", "+ updateById(T)"], GREY, "<<interface>>", 18, 13)
    comp(cv, 420, 180, 500, 180, "字段持有")
    comp(cv, 420, 500, 500, 520, "字段持有")
    comp(cv, 900, 250, 980, 180, "字段持有")
    dep(cv, 900, 300, 980, 430, "调用分类")
    dep(cv, 900, 560, 980, 520, "调用")
    dep(cv, 900, 620, 980, 900, "解析 DOCX")
    dep(cv, 1360, 200, 1450, 200, "cardMapper")
    realize(cv, 1640, 480, 1640, 430)
    cv.label(500, 1450, "说明：Controller/Service 的字段均为 final 注入；Mapper 是 MyBatis-Plus 接口，访问 SQLite 业务库，不是实体对象。", 13, "#5D6D7E")
    cv.save(os.path.join(OUT, "real-class-card-services.svg"))


def review_service_diagram():
    cv = Svg(2300, 1500)
    cv.text(1150, 40, "复习、统计与设置服务类图（按真实依赖）", 25, INK, True)
    rc = cbox(cv, 50, 90, 360, "ReviewController", [
        "- reviewService : ReviewService",
    ], ["+ queue(...) : Result", "+ choices(id) : Result", "+ review(id, req) : Result"], BLUE, "<<controller>>", 18, 13)
    sc = cbox(cv, 50, 390, 360, "StatsController", [
        "- statsService : StatsService",
    ], ["+ overview() : Result", "+ heatmap(int) : Result", "+ forecast(int) : Result"], BLUE, "<<controller>>", 18, 13)
    rs = cbox(cv, 500, 90, 440, "ReviewService", [
        "- cardMapper : CardMapper", "- deckMapper : DeckMapper",
        "- reviewLogMapper : ReviewLogMapper", "- dailyStatMapper : DailyStatMapper",
        "- fsrsService : FsrsService", "- settingsService : SettingsService",
    ], ["+ queue(...) : List<QueueItem>", "+ review(id, req) : ReviewResult"], GREEN, "<<service>>", 18, 13)
    ss = cbox(cv, 500, 390, 440, "StatsService", [
        "- cardMapper : CardMapper", "- reviewLogMapper : ReviewLogMapper",
        "- dailyStatMapper : DailyStatMapper",
    ], ["+ overview() : Overview", "+ heatmap(int) : List", "+ forecast(int) : List"], GREEN, "<<service>>", 18, 13)
    fs = cbox(cv, 1050, 90, 400, "FsrsService", [
        "- userMapper : SysUserMapper", "- paramMapper : FsrsParamMapper",
        "- objectMapper : ObjectMapper",
    ], ["+ scheduler() : FsrsScheduler", "+ apply(card, rating) : Outcome", "+ requireCard(Card) : Card"], ORANGE, "<<service>>", 18, 13)
    st = cbox(cv, 1050, 400, 380, "SettingsService", [
        "- userMapper : SysUserMapper",
    ], ["+ user() : SysUser"], GREY, "<<service>>", 18, 13)
    rl = cbox(cv, 1600, 90, 380, "ReviewLogMapper", [
        "«interface» extends BaseMapper<ReviewLog>",
    ], ["+ insert(ReviewLog)"], PURPLE, "<<interface>>", 18, 13)
    dm = cbox(cv, 1600, 400, 380, "DailyStatMapper", [
        "«interface» extends BaseMapper<DailyStat>",
    ], ["+ selectList(...)"], PURPLE, "<<interface>>", 18, 13)
    comp(cv, 410, 180, 500, 180, "字段")
    comp(cv, 410, 470, 500, 470, "字段")
    dep(cv, 940, 300, 1050, 220, "FsrsService")
    dep(cv, 940, 350, 1050, 480, "SettingsService")
    cv.label(1450, 330, "Mapper 字段见服务左侧；箭头从略避免交叉", 12, "#6D7F93")
    cv.label(500, 1380, "说明：ReviewService 通过 Mapper 读写 SQLite 业务库中的 Card/ReviewLog；StatsService 只读聚合。", 13, "#5D6D7E")
    cv.save(os.path.join(OUT, "real-class-review-services.svg"))


def doc_ai_diagram():
    cv = Svg(1900, 1300)
    cv.text(950, 36, "Flask 文档服务类图（Python 真实类 + 模块边界）", 24, INK, True)
    api = cbox(cv, 50, 90, 380, "documents_api", [
        "«module» docs-service/deeptutor/routes",
    ], ["upload()", "process(id)", "simplify(id)", "tutorial(id)"], BLUE, "<<module>>", 18, 13)
    dp = cbox(cv, 520, 90, 420, "DocumentProcessor", [
        "- llm_service : LLMService | None",
    ], ["+ extract_pdf(path,id)", "+ extract_docx(path,id)",
        "+ extract_pptx(path,id)", "+ simplify_blocks(...)",
        "+ reassemble(blocks,chapters)"], GREEN, "<<service>>", 18, 13)
    llm = cbox(cv, 1020, 90, 380, "LLMService", [
        "- api_key : String", "- api_base : String", "- model : String",
    ], ["+ chat(messages,...)", "+ ask_tutor(question)", "+ simplify_batch(...)"], ORANGE, "<<service>>", 18, 13)
    lt = cbox(cv, 1020, 460, 380, "LayeredTutor", [
        "- llm_service : LLMService",
    ], ["+ teach(...)", "+ get_status()"], GREY, "<<service>>", 18, 13)
    ocr = cbox(cv, 520, 520, 360, "RapidOCR", [
        "- engine : paddleocr",
    ], ["+ available()", "+ recognize(image)"], PURPLE, "<<component>>", 18, 13)
    db = cbox(cv, 520, 860, 420, "SQLite 文档库", [
        "«module» database · sqlite3 + Config.DATABASE",
    ], ["documents / document_blocks", "chat_history / tutor_figures"], GREY, "<<module>>", 18, 13)
    dep(cv, 430, 200, 520, 200, "创建")
    dep(cv, 430, 300, 520, 900, "写 documents")
    dep(cv, 940, 220, 1020, 220, "调用")
    dep(cv, 1200, 300, 1200, 460, "llm_service")
    dep(cv, 880, 550, 940, 550, "OCR")
    dep(cv, 1020, 550, 940, 550, "llm_service")
    cv.label(520, 1220, "说明：Python 路由是模块函数，不伪装成 Controller 类；DocumentProcessor/LLMService/LayeredTutor/RapidOCR 均为源码中实际存在的类。", 13, "#5D6D7E")
    cv.save(os.path.join(OUT, "real-class-doc-ai.svg"))


def runtime_diagram():
    cv = Svg(1800, 1150)
    cv.text(900, 36, "启动器运行时类图（C# 真实类）", 24, INK, True)
    pg = cbox(cv, 70, 100, 340, "Program", [
        "«static class»",
    ], ["+ Main() : void"], BLUE, "<<entry>>", 19, 14)
    pf = cbox(cv, 520, 100, 520, "PortableForm : Form", [
        "- backend : Process", "- docs : Process", "- nginx : Process",
        "- deepTutor : Process", "- examAi : Process", "- h2 : Process（旧版兼容）",
        "- ownBackend/ownExamAi/ownDeepTutor/... : bool",
        "- examAiReady : bool", "- examAiWarning : String", "- baseDir : String",
    ], ["+ StartAllAsync() : Task", "+ StartAll() : void", "+ StopAll() : void",
        "+ StartProcess(...) : Process", "+ Up(url) : bool", "+ ExamAIUp() : bool",
        "+ OpenApp() : void"], GREEN, "<<launcher>>", 19, 13)
    win = cbox(cv, 1120, 100, 300, "System.Windows.Forms.Form", [
        "«external base class»",
    ], [], GREY, "<<framework>>", 16, 12)
    proc = cbox(cv, 1120, 520, 320, "System.Diagnostics.Process", [
        "«external»",
    ], ["+ Start(info) : Process", "+ Kill()", "+ WaitForExit()"], ORANGE, "<<framework>>", 16, 12)
    psi = cbox(cv, 520, 650, 380, "ProcessStartInfo", [
        "«external» FileName/Arguments/WorkingDirectory/EnvironmentVariables",
    ], [], PURPLE, "<<framework>>", 16, 12)
    req = cbox(cv, 1120, 820, 320, "HttpWebRequest", [
        "«external» 健康检查 GET",
    ], [], GREY, "<<framework>>", 16, 12)
    dep(cv, 410, 220, 520, 220, "new PortableForm")
    realize(cv, 1040, 220, 1120, 220)
    assoc(cv, 1040, 350, 1120, 600, "1..6 Process")
    dep(cv, 750, 500, 750, 650, "创建")
    dep(cv, 1040, 500, 1120, 820, "HttpWebRequest")
    cv.label(520, 1080, "说明：1.0.23 新增 examAi : Process / ownExamAi / examAiReady / examAiWarning；ExamAIUp() 校验 18083 返回的 exam-ai JSON，端口被占用时不误判、不杀外部进程；h2 字段仅用于旧版遗留进程清理。", 13, "#5D6D7E")
    cv.save(os.path.join(OUT, "real-class-runtime.svg"))


def exam_ai_diagram():
    cv = Svg(1800, 1080)
    cv.text(900, 36, "exam-ai 出题服务类图（Python 真实模块/函数与外部依赖）", 23, INK, True)
    p5 = cbox(cv, 70, 110, 340, "P5 REVIEW 前端", [
        "«browser module»", "- examAiState / result", "- source_type / topic / count",
    ], ["+ openExamAI()", "+ examAiCall(path, body)", "+ runExamAI()", "+ examAiGoReview()"], BLUE, "<<module>>", 18, 13)
    svc = cbox(cv, 560, 90, 560, "exam-ai : server.py", [
        "«Python stdlib HTTP» 127.0.0.1:18083", "- MEMORY_API : http://127.0.0.1:18082/api/v1",
        "- KB_API : http://127.0.0.1:8001/api", "- DATA_DIR : data/exam-ai",
        "- ROOT_DECK_NAME : AI 出题（卷式选择题）",
    ], ["+ _resolve_data_root()", "+ http_json() / call_llm()", "+ build_document() / build_prompt()",
        "+ pick_sections() / parse_json()", "+ normalize_payload()", "+ save_cards()", "+ generate(req)"], GREEN, "<<module>>", 19, 13)
    spring = cbox(cv, 1240, 90, 400, "Spring Boot :18081", [
        "«external» Memory API", "/api/v1/decks、/api/v1/cards",
    ], ["+ POST /decks", "+ POST /cards（MCQ）"], ORANGE, "<<external>>", 17, 13)
    kb = cbox(cv, 1240, 330, 400, "DeepTutor :8001", [
        "«external» 知识库 API",
    ], ["+ GET /knowledge-bases", "+ GET /files / raw text"], GREY, "<<external>>", 17, 13)
    llm = cbox(cv, 1240, 570, 400, "LLM API", [
        "«external» OpenAI 兼容", "Key/Base/Model 来自 tutor.db",
    ], ["+ POST /chat/completions"], PURPLE, "<<external>>", 17, 13)
    db = cbox(cv, 70, 540, 360, "SQLite tutor.db", [
        "«external» data/docs/tutor.db", "app_settings：llm_api_key / llm_api_base / llm_model",
    ], [], PURPLE, "<<database>>", 17, 12)
    gen = cbox(cv, 560, 600, 480, "data/exam-ai/", [
        "«file system»", "exam-ai.log", "generations/failed-*.json、生成记录",
    ], [], GREY, "<<filesystem>>", 17, 12)

    dep(cv, 410, 210, 560, 210, "GET /api/sources、POST /api/generate")
    dep(cv, 1120, 200, 1240, 200, "写卡")
    dep(cv, 1120, 300, 1240, 380, "取知识库原文")
    dep(cv, 1120, 390, 1240, 610, "生成题目")
    dep(cv, 560, 380, 430, 560, "读模型配置")
    dep(cv, 900, 520, 900, 600, "写日志 / 失败记录")
    cv.label(500, 870, "说明：server.py 只依赖 Python 标准库；题目生成后经 /api/v1/decks 与 /api/v1/cards 写入业务库（经 Nginx 18082 转发）；", 13, "#5D6D7E")
    cv.label(500, 898, "生成记录留在 data/exam-ai；每张题卡 cardType=MCQ，默认存入「AI 出题（卷式选择题）」卡组。", 13, "#5D6D7E")
    cv.save(os.path.join(OUT, "real-class-exam-ai.svg"))


def main():
    entity_diagram()
    card_service_diagram()
    review_service_diagram()
    doc_ai_diagram()
    runtime_diagram()
    exam_ai_diagram()
    print("real class figures written")


if __name__ == "__main__":
    main()
