# -*- coding: utf-8 -*-
"""Memory Lab 核心类图（含独立 Mapper 层与 Flask 文档服务）。

五层：Controller → Service → Mapper → Entity → Flask 文档服务。
类名与源码一致；五类 Mapper 继承 MyBatis-Plus BaseMapper<T>；
Flask 文档服务展示 documents_api / DocumentProcessor / LLMService / SQLite 文档库，
与教材到卡片时序图中的对象一一对应。
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "docs_kit"))
from svgkit import Svg, BLUE, GREEN, PURPLE, ORANGE, GREY, INK, LINE

FONT = 17
TITLE = 21
ROW = 24


def box(cv, x, y, w, name, attrs, methods, color=BLUE):
    fill, edge, ink = color
    head = 42
    h = head + 8 + len(attrs) * ROW + (8 if attrs else 0) + 8 + len(methods) * ROW + 8
    cv.rect(x, y, w, h, fill, edge, 1.5)
    cv.line(x, y + head, x + w, y + head, edge, 1.1)
    cv.text(x + w / 2, y + head / 2, name, TITLE, ink, True)
    yy = y + head + 7
    for a in attrs:
        cv.text(x + 10, yy, a, FONT, "#2C3E50", anchor="lm")
        yy += ROW
    if attrs:
        yy += 8
    cv.line(x, yy - 4, x + w, yy - 4, edge, 0.9)
    for m in methods:
        cv.text(x + 10, yy + 5, m, FONT, "#2C3E50", anchor="lm")
        yy += ROW
    return (x, y, w, h)


def arrow(cv, pts, color=LINE, sw=1.3, dash=None):
    cv.polyline(pts, color, sw, dash=dash)
    x1, y1 = pts[-2]
    x2, y2 = pts[-1]
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy) or 1
    ux, uy = dx / n, dy / n
    px, py = -uy, ux
    p1 = (x2 - ux * 8 + px * 4, y2 - uy * 8 + py * 4)
    p2 = (x2 - ux * 8 - px * 4, y2 - uy * 8 - py * 4)
    cv.polygon([(x2, y2), p1, p2], color, color, 1.0)


def container(cv, x, y, w, h, label, fill, edge):
    cv.rrect(x, y, w, h, 10, fill, edge, 1.2)
    cv.text(x + 18, y - 8, label, 18, edge, True, anchor="lm")


def main():
    out = os.path.join(os.path.dirname(__file__), "..", "docs", "figures", "class.svg")
    cv = Svg(2200, 2120)

    container(cv, 40, 30, 2120, 240, "表现层（Controller）", "#F7FAFD", "#6F9BC3")
    container(cv, 40, 310, 2120, 320, "业务层（Service）", "#F5FAF7", "#5E9A7C")
    container(cv, 40, 670, 2120, 410, "数据访问层（Mapper） · «interface» 均 extends BaseMapper<T>", "#F8F5FC", "#8B78A8")
    container(cv, 40, 1110, 2120, 550, "实体层（Entity）· H2 业务库", "#FFF9EE", "#C49A53")
    container(cv, 40, 1695, 2120, 385, "Flask 文档服务（Python）· 真实类与模块边界", "#F7FAFD", "#6F9BC3")

    # ---------------- Controller ----------------
    c1 = box(cv, 80, 55, 420, "CardController",
             ["- cardService : CardService"],
             ["+ list(page,size) : Result", "+ create(card) : Result",
              "+ update(id,card) : Result", "+ delete(id) : Result"])
    c2 = box(cv, 590, 55, 420, "ReviewController",
             ["- reviewService : ReviewService"],
             ["+ queue(limit) : Result", "+ choices(cardId) : Result",
              "+ review(cardId,req) : Result"])
    c3 = box(cv, 1100, 55, 420, "ImportController",
             ["- importService : ImportService"],
             ["+ importDocx(file) : Result", "+ job(id) : Result"])

    # ---------------- Service ----------------
    s1 = box(cv, 80, 345, 420, "CardService",
             ["- cardMapper : CardMapper", "- deckMapper : DeckMapper",
              "- classificationService : CardClassificationService"],
             ["+ page(userId,query) : PageResult", "+ deleteBatch(ids) : int",
              "+ deleteByFilter(filter) : int", "+ collection(...) : List<Card>"])
    s2 = box(cv, 590, 345, 420, "ReviewService",
             ["- cardMapper : CardMapper", "- deckMapper : DeckMapper",
              "- reviewLogMapper : ReviewLogMapper", "- dailyStatMapper : DailyStatMapper",
              "- fsrsService : FsrsService", "- settingsService : SettingsService"],
             ["+ queue(...) : List<QueueItem>", "+ review(id,req) : ReviewResult"])
    s3 = box(cv, 1100, 345, 420, "ImportService",
             ["- docxImporter : DocxImporter", "- classificationService : CardClassificationService",
              "- noteMapper : NoteMapper", "- cardMapper : CardMapper",
              "- deckMapper : DeckMapper", "- importJobMapper : ImportJobMapper"],
             ["+ importDocx(file) : ImportResult", "+ getJob(id) : ImportJob"])
    s4 = box(cv, 1610, 345, 420, "FsrsService",
             ["- userMapper : SysUserMapper", "- paramMapper : FsrsParamMapper",
              "- objectMapper : ObjectMapper"],
             ["+ scheduler() : FsrsScheduler", "+ apply(card,rating) : Outcome",
              "+ requireCard(card) : Card"])

    # ---------------- Mapper ----------------
    m1 = box(cv, 80, 720, 420, "«interface» CardMapper", [],
             ["+ selectById(id) : Card", "+ insert(card) : int",
              "+ updateById(card) : int", "+ deleteById(id) : int"], GREEN)
    m2 = box(cv, 590, 720, 420, "«interface» ReviewLogMapper", [],
             ["+ selectById(id) : ReviewLog", "+ insert(log) : int",
              "+ selectList(...) : List", "+ deleteById(id) : int"], GREEN)
    m3 = box(cv, 1100, 720, 420, "«interface» NoteMapper", [],
             ["+ selectById(id) : Note", "+ insert(note) : int",
              "+ selectList(...) : List", "+ deleteById(id) : int"], GREEN)
    m4 = box(cv, 1610, 720, 420, "«interface» FsrsParamMapper", [],
             ["+ selectById(id) : FsrsParam", "+ insert(p) : int",
              "+ updateById(p) : int"], GREEN)
    m5 = box(cv, 80, 910, 420, "«interface» DeckMapper", [],
             ["+ selectIncludingDeleted(...) : Deck", "+ restore(id) : int",
              "+ selectById(id) : Deck"], GREEN)

    # ---------------- Entity ----------------
    e1 = box(cv, 80, 1170, 420, "Card",
             ["- id : Long", "- deckId : Long", "- front : String", "- back : String",
              "- state : int", "- stability : double", "- difficulty : double",
              "- dueDate : Date"], [], ORANGE)
    e2 = box(cv, 590, 1170, 420, "ReviewLog",
             ["- id : Long", "- cardId : Long", "- rating : int",
              "- stateBefore : int", "- stateAfter : int", "- reviewedAt : Date"], [], ORANGE)
    e3 = box(cv, 1100, 1170, 420, "Note",
             ["- id : Long", "- deckId : Long", "- title : String",
              "- contentMd : String"], [], ORANGE)
    e4 = box(cv, 1610, 1170, 420, "FsrsParam",
             ["- id : Long", "- userId : Long", "- version : String",
              "- weights : String"], [], ORANGE)
    e5 = box(cv, 80, 1460, 420, "Deck",
             ["- id : Long", "- parentId : Long", "- name : String",
              "- cardCount : int"], [], ORANGE)

    # ---------------- Flask 文档服务 ----------------
    p1 = box(cv, 80, 1740, 420, "documents_api",
             ["«module» Flask 路由模块"],
             ["+ upload()", "+ process(id)", "+ simplify(id)", "+ export_cards(id)"])
    p2 = box(cv, 590, 1740, 420, "DocumentProcessor",
             ["- llm_service : LLMService"],
             ["+ extract_pdf/docx/pptx()", "+ simplify_blocks()", "+ reassemble()"], GREEN)
    p3 = box(cv, 1100, 1740, 420, "LLMService",
             ["- api_base / model : String"],
             ["+ chat(messages)", "+ ask_tutor(question)", "+ simplify_batch(...)"], ORANGE)
    p4 = box(cv, 1610, 1740, 420, "SQLite 文档库",
             ["«module» database · sqlite3"],
             ["documents / document_blocks", "chat_history / tutor_figures"], GREY)

    # ---------------- controller -> service ----------------
    arrow(cv, [(290, 249), (290, 345)], dash="8 6")
    arrow(cv, [(800, 225), (800, 345)], dash="8 6")
    arrow(cv, [(1310, 201), (1310, 345)], dash="8 6")
    for x in (290, 800, 1310):
        cv.label(x + 18, 285, "uses", 13, "#5D6D7E")

    # ---------------- service -> mapper ----------------
    arrow(cv, [(290, 587), (290, 720)], dash="8 6")
    arrow(cv, [(800, 611), (800, 720)], dash="8 6")
    arrow(cv, [(1310, 611), (1310, 720)], dash="8 6")
    arrow(cv, [(1820, 563), (1820, 720)], dash="8 6")
    for x in (290, 800, 1310, 1820):
        cv.label(x + 18, 655, "uses", 13, "#5D6D7E")

    # CardService -> DeckMapper (second mapper row)
    arrow(cv, [(500, 510), (545, 510), (545, 995), (500, 995)])
    cv.label(557, 760, "uses", 13, "#5D6D7E")

    # ReviewService -> FsrsService
    arrow(cv, [(800, 345), (800, 292), (2070, 292), (2070, 420), (2030, 420)])
    cv.label(1435, 281, "schedules", 13, "#5D6D7E")

    # ---------------- mapper -> entity ----------------
    arrow(cv, [(290, 882), (290, 1170)])
    arrow(cv, [(800, 882), (800, 1170)])
    arrow(cv, [(1310, 882), (1310, 1170)])
    arrow(cv, [(1820, 858), (1820, 1170)])
    arrow(cv, [(500, 990), (545, 990), (545, 1445), (370, 1445), (370, 1460)])
    for x, y in ((308, 1050), (818, 1050), (1328, 1050), (1838, 1050), (557, 1200)):
        cv.label(x, y, "maps", 13, "#5D6D7E")

    # ---------------- Flask service internal calls ----------------
    arrow(cv, [(500, 1800), (590, 1800)], dash="8 6")
    arrow(cv, [(1010, 1800), (1100, 1800)], dash="8 6")
    arrow(cv, [(800, 1905), (800, 1960), (1820, 1960), (1820, 1905)], dash="8 6")
    cv.label(545, 1778, "调用", 13, "#5D6D7E")
    cv.label(1055, 1778, "调用", 13, "#5D6D7E")
    cv.label(1310, 1950, "读写", 13, "#5D6D7E")

    cv.save(out)
    print(out)


if __name__ == "__main__":
    main()
