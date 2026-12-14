# -*- coding: utf-8 -*-
"""Build Memory Lab software design specification (Experiment 7)."""
from __future__ import annotations

import os
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(r"D:\learn\memory-app")
FIG = ROOT / "docs" / "design-figures"
OLD = ROOT / "docs" / "figures"
OUT = ROOT / "docs" / "MemoryLab_软件设计说明书_实验七.docx"

DARK = RGBColor(0x10, 0x24, 0x3B)
BLUE = RGBColor(0x17, 0x69, 0xC9)
GREY = RGBColor(0x5D, 0x6D, 0x7E)
GREEN = RGBColor(0x2D, 0x7D, 0x5A)


def set_run(run, size=10.5, bold=False, color=None, cn="宋体"):
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    run.bold = bold
    if color is not None:
        run.font.color.rgb = color
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.rFonts
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    rFonts.set(qn("w:eastAsia"), cn)


def shade(cell, color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), color)
    shd.set(qn("w:val"), "clear")
    tcPr.append(shd)


def h1(doc, text):
    p = doc.add_paragraph(style="Heading 1")
    p.paragraph_format.page_break_before = True
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(12)
    set_run(p.add_run(text), 18, True, DARK, "黑体")


def h2(doc, text):
    p = doc.add_paragraph(style="Heading 2")
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    set_run(p.add_run(text), 14, True, DARK, "黑体")


def h3(doc, text):
    p = doc.add_paragraph(style="Heading 3")
    p.paragraph_format.space_before = Pt(9)
    p.paragraph_format.space_after = Pt(4)
    set_run(p.add_run(text), 12, True, BLUE, "黑体")


def para(doc, text, size=10.5, after=5, indent=True, color=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = 1.5
    if indent:
        p.paragraph_format.first_line_indent = Pt(21)
    set_run(p.add_run(text), size, False, color)
    return p


def bullet(doc, text, size=10.5):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.35
    set_run(p.add_run(text), size)


def caption(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(8)
    set_run(p.add_run(text), 9, False, GREY)


def figure(doc, path, cap, width=6.15):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(5)
    p.paragraph_format.space_after = Pt(0)
    p.add_run().add_picture(str(path), width=Inches(width))
    caption(doc, cap)


def table(doc, headers, rows, widths=None, font=9):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    for i, h in enumerate(headers):
        cell = t.rows[0].cells[i]
        cell.text = ""
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_run(p.add_run(h), font, True, DARK, "黑体")
        shade(cell, "E8F1FB")
    for row in rows:
        cells = t.add_row().cells
        for i, val in enumerate(row):
            cells[i].text = ""
            p = cells[i].paragraphs[0]
            p.paragraph_format.space_after = Pt(1)
            set_run(p.add_run(str(val)), font, False, None)
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Inches(w)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


def add_page_number(section):
    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run(footer.add_run("MemoryLab_SDS_V1.0    第 "), 8, False, GREY)
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), " PAGE ")
    r = OxmlElement("w:r")
    t = OxmlElement("w:t")
    t.text = "1"
    r.append(t)
    fld.append(r)
    footer._p.append(fld)
    set_run(footer.add_run(" 页"), 8, False, GREY)


def add_header(section):
    p = section.header.paragraphs[0]
    p.text = ""
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run(p.add_run("Memory Lab 软件设计说明书（一）"), 9, False, GREY)
    pPr = p._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "4")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "B7C3CF")
    pBdr.append(bottom)
    pPr.append(pBdr)


def add_toc(doc):
    p = doc.add_paragraph()
    r1 = p.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = 'TOC \\o "1-3" \\h \\z \\u'
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    r1._r.append(begin)
    r1._r.append(instr)
    r1._r.append(separate)
    set_run(p.add_run("目录将在打开文档时更新。"), 9, False, GREY)
    r2 = p.add_run()
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    r2._r.append(end)

def cover(doc):
    for _ in range(3):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run(p.add_run("Memory Lab"), 30, True, DARK, "黑体")
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run(p.add_run("软件设计说明书（一）"), 28, True, DARK, "黑体")
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run(p.add_run("高层设计 · High-Level Design"), 15, False, BLUE, "黑体")
    for _ in range(4):
        doc.add_paragraph()
    info = [
        ("项目名称", "Memory Lab 本地学习工作台"),
        ("文档版本", "V1.0"),
        ("课程实验", "实验七  撰写软件设计说明书（一）"),
        ("编制单位", "青岛科技大学  计算机科学与技术"),
        ("编制日期", "2026 年 12 月"),
    ]
    for k, v in info:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(6)
        set_run(p.add_run(f"{k}："), 11, True, GREY)
        set_run(p.add_run(v), 11, False, DARK)
    doc.add_page_break()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run(p.add_run("摘  要"), 16, True, DARK, "黑体")
    para(doc, "本文档从开发人员视角描述 Memory Lab 1.0.15 便携版的总体设计。文档给出系统运行架构、服务边界、领域模型、数据库设计、5 个核心类图、11 个关键时序图、3 个实际运行界面截图和主要接口定义，并说明本地优先、单用户、离线可用、数据可备份等设计约束。", indent=True)
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    set_run(p.add_run("关键字："), 10.5, True, DARK)
    set_run(p.add_run("Memory Lab；高层设计；类图；时序图；Spring Boot；H2；SQLite；FSRS"), 10.5)
    doc.add_page_break()


def revision(doc):
    h1(doc, "修订记录")
    table(doc, ["版本", "日期", "修订内容", "编制/修订"], [
        ("V1.0", "2026-12", "首次编制：总体设计、静态设计、动态设计、界面与接口设计", "项目组"),
    ], [0.8, 1.2, 3.9, 1.1], 9)
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run(p.add_run("目  录"), 16, True, DARK, "黑体")
    add_toc(doc)


def chapter1(doc):
    h1(doc, "1  导言")
    h2(doc, "1.1  编写目的")
    para(doc, "本文档是 Memory Lab 1.0.15 的软件设计说明书（一），面向概要设计与高层设计阶段。它把《软件需求规格说明书》中的功能需求转化为可实现的系统结构、类模型、动态交互和接口约定，为后续详细设计、编码、测试和验收提供依据。")
    para(doc, "读者包括课程指导教师、项目评审人员、开发人员、测试人员和后续维护人员。阅读本文档前，读者应了解 Memory Lab 的产品范围、FSRS 复习模型和基本的 Web 应用架构。")
    h2(doc, "1.2  设计范围")
    para(doc, "本文档覆盖 Memory Lab 便携版的核心业务：教材上传与解析、图文提取、教程简化、记忆卡生成、卡片与卡组管理、FSRS 复习、统计与方法实验、AI 导师答疑与图解、知识库文件管理。")
    bullet(doc, "范围内：P5 单页前端、Nginx 本地入口、Spring Boot 业务后端、Flask 文档服务、DeepTutor 可选工作台、H2 业务库、SQLite 文档库。")
    bullet(doc, "范围外：多用户权限体系、云端同步、移动端、在线支付、社交协作、版权内容分发。")
    bullet(doc, "本文档不展开每个字段的完整 DDL，物理表结构详见《数据库存储结构设计》；本文档重点说明设计决策、类职责和交互顺序。")
    h2(doc, "1.3  术语与缩略语")
    table(doc, ["术语", "含义"], [
        ("SRS", "软件需求规格说明书"),
        ("HLD", "高层设计，High-Level Design"),
        ("FSRS", "Free Spaced Repetition Scheduler，自由间隔重复调度算法"),
        ("P5", "Memory Lab 的本地单页前端"),
        ("KB", "Knowledge Base，知识库"),
        ("DOCX", "Microsoft Word 文档格式"),
        ("ORM", "对象关系映射"),
    ], [1.3, 4.7], 9)
    h2(doc, "1.4  参考资料")
    bullet(doc, "《Memory Lab 软件需求规格说明书 V1.1》")
    bullet(doc, "《Memory Lab 数据库存储结构设计》")
    bullet(doc, "《Memory Lab 全功能实现课程表》")
    bullet(doc, "项目源代码：backend、docs-service、p5、desktop、figs")
    bullet(doc, "FSRS 算法说明与 MyBatis-Plus、Spring Boot、SQLite 官方文档")
    h2(doc, "1.5  设计原则")
    bullet(doc, "本地优先：所有核心功能在无网络时可用；LLM 只作为可选增强。")
    bullet(doc, "单用户、单机：便携版固定 user_id=1，但保留用户字段以便扩展。")
    bullet(doc, "服务分离：业务、文档解析、AI 导师、静态页面分别由独立进程承载。")
    bullet(doc, "数据分层：H2 保存强事务业务数据，SQLite 保存文档解析结果，文件系统保存原始教材和图片。")
    bullet(doc, "可恢复：数据库、上传目录、教程目录均可整体备份；H2 需要正常关闭，避免文件进入只读状态。")
    bullet(doc, "接口收敛：浏览器只访问 Nginx 的 127.0.0.1 入口，后端服务不直接暴露到公网。")


def chapter2(doc):
    h1(doc, "2  系统总体设计")
    h2(doc, "2.1  系统概述")
    para(doc, "Memory Lab 是面向 Windows 10/11 x64 的本地学习工作台。系统以 Edge 应用窗口呈现 P5 单页应用，启动器负责拉起 Nginx、Spring Boot、Flask 文档服务和可选 DeepTutor，并在关闭时按顺序停止进程。")
    para(doc, "系统把“教材—教程—记忆卡—复习—统计”串成闭环：用户导入 PDF/Word/PPT，文档服务拆成文档块并调用 LLM 简化；生成卡片阶段把结构化 DOCX 交给 Spring Boot 写入 H2；复习阶段按 FSRS 计算下一次到期时间，统计服务汇总每日学习数据。")
    h2(doc, "2.2  运行架构")
    figure(doc, OLD / "architecture.png", "图 2-1  Memory Lab 总体运行架构", 6.2)
    para(doc, "运行架构分为四层：表示层（Edge + P5）、入口层（Nginx）、业务与文档层（Spring Boot、Flask、DeepTutor）、数据层（H2、SQLite、uploads/tutorials、DeepTutor 工作区）。Nginx 同时提供静态页面和反向代理，浏览器不直接访问后端端口。")
    h2(doc, "2.3  分层设计")
    h3(doc, "2.3.1  表示层")
    para(doc, "P5 使用原生 HTML/CSS/JavaScript，按 REVIEW、CARDS、STATS、LAB、LIBRARY 等页面组织。前端只通过 Nginx 暴露的 `/api/v1/`、`/api/`、`/dt-api/` 路径访问服务，不硬编码后端端口。")
    h3(doc, "2.3.2  入口层")
    para(doc, "Nginx 监听 127.0.0.1:18082，负责静态资源、SPA 回退和反向代理。`/api/v1/` 转 Spring Boot，`/api/` 转 Flask 文档服务，`/dt-api/` 与 `/dt-ws` 转 DeepTutor。这样浏览器只需要一个本地入口。")
    h3(doc, "2.3.3  业务层")
    para(doc, "Spring Boot 按 Controller、Service、Mapper、Entity 分层。Controller 只处理 HTTP 参数和统一响应；Service 承担业务规则、事务边界和跨 Mapper 编排；Mapper 负责 SQL；Entity 对应数据库表。")
    h3(doc, "2.3.4  文档与 AI 层")
    para(doc, "Flask 文档服务负责文件落盘、文档解析、文档块入库、教程导出和导师会话；DeepTutor 提供可选的全科工作台与知识库检索。LLM 通过 OpenAI 兼容接口调用，未配置时核心离线功能仍可用。")
    h3(doc, "2.3.5  数据层")
    para(doc, "H2 保存用户、卡组、知识点、卡片、复习流水、统计、方法实验等业务数据；SQLite 保存文档、文档块、聊天、导师图解等文档服务数据；原始教材、教程图片和 DeepTutor 数据保存在 `data/` 下的文件目录。")
    h2(doc, "2.4  进程与端口")
    table(doc, ["进程/服务", "默认端口", "职责", "数据位置"], [
        ("Nginx", "127.0.0.1:18082", "静态页面、反向代理", "app/、nginx/"),
        ("Spring Boot", "18081", "业务 API、FSRS、统计", "data/db/memory.mv.db"),
        ("Flask 文档服务", "15002", "上传、解析、教程、导师", "data/docs/tutor.db"),
        ("H2 TCP", "19092", "业务库单一写入入口", "data/db/"),
        ("DeepTutor", "3782 / 8001", "可选全科工作台", "data/deeptutor/"),
    ], [1.25, 1.15, 2.35, 1.55], 8.5)
    para(doc, "设计目标是所有服务只绑定回环地址，浏览器只访问 127.0.0.1:18082。若需要局域网访问，必须显式修改监听地址并补充认证，不属于本版本设计范围。")
    h2(doc, "2.5  技术选型")
    table(doc, ["层次", "技术", "选择理由"], [
        ("前端", "HTML/CSS/JavaScript、Edge WebView/窗口", "无需 Node 构建，便携版可直接加载静态资源"),
        ("入口", "Nginx", "静态资源、SPA 回退、反向代理一体，配置简单"),
        ("业务后端", "Spring Boot + MyBatis-Plus", "成熟的事务、REST、数据库迁移生态"),
        ("文档服务", "Flask + PyMuPDF/python-docx/python-pptx", "Python 文档解析库成熟，独立进程避免拖垮 Java"),
        ("业务库", "H2（便携）/ MySQL（开发）", "H2 零安装；MySQL 便于开发调试"),
        ("文档库", "SQLite", "单文件、零配置、适合文档块和本地教程"),
        ("迁移", "Flyway", "版本化 DDL，保证旧库可升级"),
        ("AI", "OpenAI 兼容 LLM + 可选 Embedding", "供应商可替换，未配置时不影响离线核心"),
    ], [1.1, 2.3, 2.8], 8.5)


def chapter3(doc):
    h1(doc, "3  静态设计")
    h2(doc, "3.1  领域模型")
    para(doc, "领域模型围绕“用户—卡组—知识点—卡片—复习记录”组织。用户拥有卡组，卡组包含知识点，知识点生成卡片；卡片可以打标签并产生复习流水；用户还拥有 FSRS 参数、每日统计、导入任务、学习方法、周计划和计划条目。")
    figure(doc, OLD / "concept-er.png", "图 3-1  Memory Lab 概念模型（ER）", 6.2)
    para(doc, "文档服务是独立的限界上下文：Document 与 DocumentBlock 一对多，文档块按 block_order 保留原始顺序；文档块可以生成知识点和图文教程。业务库与文档库通过 user_id、document_id 等业务键逻辑关联，不建立跨库外键。")
    h2(doc, "3.2  数据库设计")
    h3(doc, "3.2.1  业务库")
    para(doc, "业务库使用 H2（便携）或 MySQL（开发），由 Flyway 管理表结构。核心表包括 sys_user、deck、note、card、review_log、fsrs_param、daily_stat、import_job、learning_method、weekly_plan、weekly_plan_item、method_log。")
    table(doc, ["表", "作用", "关键字段/约束"], [
        ("sys_user", "用户与学习上限", "id、daily_new_limit、daily_review_limit、desired_retention"),
        ("deck", "卡组/章节树", "parent_id、name、deleted"),
        ("note", "知识点/原始笔记", "deck_id、title、content_md、biz_key"),
        ("card", "记忆卡与 FSRS 状态", "note_id、deck_id、state、due_date、stability、difficulty"),
        ("review_log", "每次复习流水", "card_id、rating、state_before/after、elapsed_days"),
        ("fsrs_param", "FSRS 权重", "version、weights、desired_retention"),
        ("daily_stat", "每日统计", "stat_date、new_count、review_count、retention"),
        ("import_job", "导入任务", "status、total_notes、created_cards、error_msg"),
    ], [1.1, 2.5, 2.9], 8.3)
    para(doc, "card 表采用逻辑删除字段 `deleted`，避免物理删除破坏复习历史；review_log 只追加不更新，作为统计和 FSRS 调参的事实表。")
    h3(doc, "3.2.2  文档库")
    para(doc, "文档库使用 SQLite，核心表为 documents 和 document_blocks。documents 保存文档元信息，document_blocks 保存解析后的内容块。")
    table(doc, ["表", "字段", "设计说明"], [
        ("documents", "id、user_id、filename、original_name、file_type、status、total_chapters", "一份上传文档一行；文件本体在 uploads，DB 只存服务器文件名与状态"),
        ("document_blocks", "id、document_id、chapter_title、block_order、block_type、original_text、simplified_text、image_path、page_number", "一块一行；block_order 保留原始顺序；图片只存路径"),
    ], [1.2, 3.2, 2.0], 8.2)
    para(doc, "文档块不是整篇文档，也不是向量：标题、正文、图片、幻灯片标题分别是一行。重建教程时按 document_id 过滤、按 block_order 升序读取，再按 block_type 渲染；简化只更新 simplified_text，不改原始文字。")
    h3(doc, "3.2.3  文件与迁移")
    para(doc, "原始教材保存在 `data/docs/uploads/`，教程和图片保存在 `data/docs/tutorials/doc_<id>/`。Flyway 在 Spring Boot 启动时检查 `flyway_schema_history`，只执行未执行的版本；已执行的迁移脚本不可修改，只能新增版本。")

    h2(doc, "3.3  类图设计")
    para(doc, "本节 5 张类图均按当前源码逐类核对：只画实际存在的 Java Entity/Controller/Service/Mapper、Python 类/C# 类；Python 路由是模块函数，用 <<module>> 标注，不伪装成 Controller 类。")

    h3(doc, "3.3.1  实体类图（Java Entity）")
    figure(doc, FIG / "real-class-domain.png", "图 3-2  实体类图（严格按 Java Entity 字段）", 6.25)
    para(doc, "6 个实体只保存字段，没有 JPA/Hibernate 对象引用：Card 通过 noteId、deckId 指向 Note/Deck；Note 通过 deckId 指向 Deck；ReviewLog 通过 cardId 指向 Card；Tag 与 Card 通过 card_tag 中间表形成多对多。所有关系都是“ID 字段逻辑关联”，不是对象组合。")
    para(doc, "设计上有意不建立对象导航：实体不持有另一个实体，避免懒加载、循环引用和跨库序列化问题；需要联表时由 Mapper/Service 显式查询。")

    h3(doc, "3.3.2  卡片与导入服务类图")
    figure(doc, FIG / "real-class-card-services.png", "图 3-3  卡片与导入服务类图（真实字段/方法）", 6.25)
    para(doc, "CardController 通过构造注入持有 CardService、CardQualityService；ImportController 持有 ImportService。CardService 持有 CardMapper、DeckMapper 和 CardClassificationService；ImportService 持有 DocxImporter、CardClassificationService、NoteMapper、CardMapper、DeckMapper、ImportJobMapper。")
    para(doc, "CardMapper 是 MyBatis-Plus 接口，继承 BaseMapper<Card>，不是实体对象；CardQualityService 只依赖 CardMapper，CardClassificationService 依赖 NoteMapper/CardMapper/DeckMapper。图中实心菱形表示字段注入的强持有，虚线箭头表示调用/依赖。")

    h3(doc, "3.3.3  复习、统计与设置服务类图")
    figure(doc, FIG / "real-class-review-services.png", "图 3-4  复习、统计与设置服务类图（真实依赖）", 6.25)
    para(doc, "ReviewController 只依赖 ReviewService；StatsController 只依赖 StatsService。ReviewService 的字段为 CardMapper、DeckMapper、ReviewLogMapper、DailyStatMapper、FsrsService、SettingsService；FsrsService 使用 SysUserMapper、FsrsParamMapper 和 ObjectMapper；StatsService 只读 CardMapper、ReviewLogMapper、DailyStatMapper；SettingsService 只读 SysUserMapper。")
    para(doc, "复习写操作由 ReviewService 编排：FsrsService 计算调度，ReviewService 更新 Card 并追加 ReviewLog；StatsService 不写业务表，只做聚合查询。Mapper 都是接口，通过 BaseMapper 获得通用 CRUD。")

    h3(doc, "3.3.4  文档与导师服务类图")
    figure(doc, FIG / "real-class-doc-ai.png", "图 3-5  文档与导师服务类图（Python 真实类）", 6.25)
    para(doc, "documents_api 是 Flask 路由模块，不是类；它创建 DocumentProcessor、调用数据库模块。DocumentProcessor 是实际类，负责 extract_pdf/extract_docx/extract_pptx/simplify_blocks/reassemble；LLMService 封装 chat/ask_tutor/simplify_batch；LayeredTutor 持有 LLMService；RapidOCR 独立提供 OCR。")
    para(doc, "Python 没有 Controller/Service 注解，因此不能把路由函数画成 Controller 类；图中用 <<module>> 表示模块边界，用普通类框表示实际类。LLMService 未配置 Key 时抛可读错误，文档解析和数据库写入仍可独立工作。")

    h3(doc, "3.3.5  启动器运行时类图")
    figure(doc, FIG / "real-class-runtime.png", "图 3-6  启动器运行时类图（C# 真实类）", 6.25)
    para(doc, "Program.Main 创建 PortableForm；PortableForm 继承 System.Windows.Forms.Form，并持有 backend/h2/docs/nginx/deepTutor 五个 System.Diagnostics.Process 字段。启动参数通过 ProcessStartInfo 设置，健康检查使用 HttpWebRequest；关闭时 StopAll 逆序 Kill 这些进程。")
    para(doc, "源码中没有 ProcessSpec、HealthChecker 等自定义类，因此类图不画这些不存在的类型；启动器只负责进程生命周期和打开本地页面，不承载业务请求。")
    h3(doc, "3.3.6  类图与源码校验记录")
    table(doc, ["类图", "已核对内容", "源码依据"], [
        ("图 3-2", "6 个 Entity 的字段、ID 关联、card_tag 多对多", "backend/.../entity/*.java；schema.sql"),
        ("图 3-3", "Controller/Service 字段、Mapper 继承 BaseMapper<T>", "controller/CardController.java、ImportController.java；service/*.java；mapper/*.java"),
        ("图 3-4", "ReviewService/FsrsService/StatsService/SettingsService 的字段依赖", "service/ReviewService.java、FsrsService.java、StatsService.java、SettingsService.java"),
        ("图 3-5", "DocumentProcessor/LLMService/LayeredTutor/RapidOCR 实际类；路由模块边界", "docs-service/deeptutor/services/*.py；routes/api_documents.py"),
        ("图 3-6", "Program、PortableForm : Form、5 个 Process 字段、ProcessStartInfo/HttpWebRequest", "desktop/win/PortableLauncher.cs"),
    ], [0.8, 3.0, 2.8], 8.2)
    para(doc, "校验规则：类名、字段名、方法名、继承/实现关系逐项对照源码；源码中不存在的类不画。Python 路由不是类，因此只用 <<module>> 表示；Java Entity 没有对象引用，因此实体之间只画 ID 关联。")

def chapter4(doc):
    h1(doc, "4  动态设计")
    para(doc, "本章用 11 个时序图描述关键流程。每个时序图给出参与者、前置条件、主流程和异常/设计说明。图中实线为调用，虚线为返回；数据库写入明确画到 H2 或 SQLite 生命线，不把持久化藏在 Service 自调用里。")

    sequences = [
        ("4.1  上传教材", "seq-upload.png", "图 4-1  上传教材时序图",
         "学习者、P5 前端、Flask 文档服务、uploads 目录、SQLite 文档库",
         "用户已进入 LIBRARY 资料/卡片页，文件类型在允许范围内。",
         ["P5 接收文件选择，构造 multipart 请求。",
          "Flask 校验扩展名和 MIME，生成安全文件名。",
          "原文件写入 uploads，documents 表插入 uploaded 记录。",
          "返回 doc_id，前端显示“待提取”。"],
         "扩展名或 MIME 不匹配时返回 4xx，不写文件、不写数据库；磁盘写入失败时清理临时文件。",
         "上传与提取分离：上传只做“入库”，不自动解析大文件，避免阻塞界面。"),

        ("4.2  提取图文", "seq-extract.png", "图 4-2  提取图文时序图",
         "学习者、P5 前端、Flask 文档服务、PyMuPDF/python-docx/python-pptx、SQLite 文档库",
         "documents 中存在 uploaded 记录，原文件可读。",
         ["用户点击 EXTRACT，前端调用 /process。",
          "Flask 按 file_type 选择解析器，提取文字、标题、图片和页码。",
          "document_blocks 按 block_order 批量插入。",
          "documents.total_chapters/status 更新，返回块数与章节。"],
         "解析失败时 documents.status=error，保留原文件并返回错误位置；重复提取应先清理旧块或使用幂等版本。",
         "解析器可替换；文档块保留原始顺序，后续简化、翻译、教程重组都依赖 block_order。"),

        ("4.3  简化教程", "seq-simplify.png", "图 4-3  简化教程时序图",
         "学习者、P5 前端、Flask 文档服务、LLM 服务、SQLite 文档库",
         "文档已提取，存在 original_text 非空的文字块。",
         ["用户点击 SIMPLIFY，前端调用 /simplify。",
          "Flask 读取待简化块，按批次组装提示词。",
          "调用 LLM chat/completions，获得简化文本。",
          "逐块 UPDATE simplified_text，返回进度。"],
         "LLM 超时或限流时保留原块并记录失败；重试只处理未简化块，避免重复计费。",
         "简化文本与原文字分列保存，不覆盖原文；未配置 LLM 时该步骤可跳过，教程仍可用原文导出。"),

        ("4.4  生成记忆卡", "seq-generate.png", "图 4-4  生成记忆卡时序图",
         "P5 前端、Flask 文档服务、ImportController、ImportService、H2 业务库",
         "教程已生成，用户点击 MAKE CARDS。",
         ["Flask 把教程重组为结构化 DOCX。",
          "POST /api/v1/import/docx，Controller 接收 multipart。",
          "ImportService 插入 import_job(PARSING)，解析 DOCX 为知识点。",
          "按 biz_key 去重，插入 note；为每个知识点创建 card。",
          "更新 import_job(DONE)，返回 created_cards。"],
         "解析失败时 import_job=FAILED 并记录 error_msg；重复导入按 biz_key 跳过，返回 skipped_cards。",
         "Controller 只做参数与响应，Service 承担编排；当前实现逐条 insert，若要求强原子性应补充事务边界。"),

        ("4.5  复习评分", "seq-review.png", "图 4-5  复习评分时序图",
         "学习者、P5 前端、ReviewController、ReviewService、FsrsService、H2 业务库",
         "用户进入 REVIEW，存在到期卡片。",
         ["GET /review/queue 取到期队列。",
          "用户选择 Again/Hard/Good/Easy。",
          "POST /review/{cardId}，Service 读取 Card 当前状态。",
          "FsrsService 计算新的 stability/difficulty/due_date。",
          "更新 Card，插入 ReviewLog，返回下一张。"],
         "重复提交应有幂等保护；card 状态与 review_log 写入应在一个事务内，避免只更新一半。",
         "评分只追加流水，不覆盖历史；统计和参数调优都从 review_log 重放。"),

        ("4.6  查看统计", "seq-stats.png", "图 4-6  查看统计时序图",
         "学习者、P5 前端、StatsController、StatsService、H2 业务库",
         "用户进入 STATS。",
         ["前端并行请求 overview、heatmap、forecast。",
          "StatsService 按日期、状态、卡组聚合 daily_stat/review_log/card。",
          "返回 JSON，前端用 ECharts 渲染。"],
         "无数据时返回空数组而非 500；大范围查询应限制天数并加索引。",
         "统计是只读聚合，不修改业务数据；可加缓存，但复习提交后应失效。"),

        ("4.7  划线提问", "seq-selection.png", "图 4-7  划线提问时序图",
         "学习者、P5 前端、Flask 文档服务、LLM 服务、SQLite 文档库",
         "用户在教程/阅读区选中一段文字。",
         ["前端弹出导师面板，提交选中文字和上下文。",
          "Flask 组装提示词，调用 LLM。",
          "回答写入 chat_history，返回答案与引用。"],
         "未配置 LLM 时提示配置方法；超时保留问题，允许重试。",
         "只发送选中片段和必要上下文，避免把整篇教材传给外部模型。"),

        ("4.8  导师图解", "seq-figure.png", "图 4-8  导师图解时序图",
         "学习者、P5 前端、Flask 文档服务、LLM 服务、SQLite 文档库",
         "用户选中知识点并点击“导师图解”。",
         ["前端提交主题和上下文。",
          "Flask 让 LLM 生成 HTML/SVG 图解。",
          "保存 tutor_figures，返回可内嵌预览。"],
         "生成内容必须经过白名单/转义；失败时不写入半成品。",
         "图解与聊天分离，便于收藏、复用和离线查看。"),

        ("4.9  批量删除与自动分类", "seq-batch-delete.png", "图 4-9  批量删除与自动分类时序图",
         "学习者、P5 前端、CardController、CardService、H2 业务库",
         "用户在 CARDS 页勾选多张卡片。",
         ["提交 batch-delete 或 batch-delete-filter。",
          "CardService 执行逻辑删除（deleted=1），或按来源重新分类。",
          "返回影响行数，前端刷新列表。"],
         "批量操作应限制单次数量；删除前二次确认；自动分类失败不回滚已删除项。",
         "逻辑删除保留复习历史；分类按 source/chapter 规则生成 book/chapter 卡组。"),

        ("4.10  启动器启动与停止", "seq-startup-real.png", "图 4-10  启动器启动/停止时序图（真实 C# 类）",
         "用户、Program.Main、PortableForm、System.Diagnostics.Process、HttpWebRequest、Edge 窗口",
         "用户双击 MemoryLab.exe。",
         ["Program.Main 创建 PortableForm。",
          "PortableForm.StartAll 调用 StartProcess，启动 H2、Spring Boot、Flask、Nginx、DeepTutor。",
          "PortableForm.Up 使用 HttpWebRequest 轮询健康地址，全部就绪后 OpenApp 打开 127.0.0.1:18082。",
          "关闭时 StopAll 逆序 Kill 五个 Process。"],
         "端口占用返回失败并写日志；HttpWebRequest 超时则提示服务未就绪；强制结束进程可能导致 H2 文件只读。",
         "源码没有 PortableLauncher/HealthChecker 自定义类：Program 是入口，PortableForm 继承 Form 并持有 Process；健康检查是 PortableForm 的 Up/WaitFor 方法。"),

        ("4.11  知识库文件打开", "seq-kb-open.png", "图 4-11  知识库文件打开时序图",
         "学习者、P5 前端、Flask 文档服务、知识库 raw/、资源管理器",
         "知识库为本地类型，raw/ 目录存在。",
         ["用户点击 FOLDER 文件夹或文件行的 OPEN。",
          "前端 POST open-in-explorer。",
          "Flask 校验路径必须在 raw/ 下，解析文件/目录。",
          "调用 explorer.exe 打开目录或 /select 文件。"],
         "路径穿越返回 400；外部连接型知识库没有本地 raw 目录，返回 409。",
         "只允许打开知识库 raw/ 内部路径，不暴露任意磁盘路径；默认应用打开文件，/select 定位文件。"),
    ]
    for title, img, cap, parts, pre, flow, exc, note in sequences:
        h2(doc, title)
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(3)
        set_run(p.add_run("参与者："), 10, True, DARK)
        set_run(p.add_run(parts), 10)
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(3)
        set_run(p.add_run("前置条件："), 10, True, DARK)
        set_run(p.add_run(pre), 10)
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(3)
        set_run(p.add_run("主流程："), 10, True, DARK)
        for i, s in enumerate(flow, 1):
            bullet(doc, f"{i}. {s}", 10)
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(3)
        p.paragraph_format.space_after = Pt(3)
        set_run(p.add_run("异常/分支："), 10, True, DARK)
        set_run(p.add_run(exc), 10)
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(5)
        set_run(p.add_run("设计说明："), 10, True, DARK)
        set_run(p.add_run(note), 10)
        figure(doc, FIG / img, cap, 6.15)


def chapter5(doc):
    h1(doc, "5  界面设计")
    para(doc, "界面截图全部来自当前实际运行的 P5 软件，不是线框示意。界面采用黑底、正红强调、纸卡式内容区；顶部导航固定，当前页用红色标签高亮，右下角保留全局导师入口。")
    h2(doc, "5.1  复习界面")
    figure(doc, FIG / "ui-review-real.png", "图 5-1  实际运行界面：REVIEW 复习", 6.2)
    para(doc, "复习页左侧是主动回忆输入区，右侧是 SESSION 本轮的筛选、进度、状态和卡片操作。问题区只显示正面，用户先在输入框写出记忆内容，再显示答案并选择评分；底部保留 FOCUS 专注与导师入口。")
    para(doc, "实际界面把“回忆—对照—评分”放在同一屏：输入区在上，评分/对照在下方；右侧始终显示进度 1/30、状态、REPS、LAPSES、收藏和删除。这样避免翻页丢失上下文，也便于键盘操作。")
    h2(doc, "5.2  卡片管理界面")
    figure(doc, FIG / "ui-cards-real.png", "图 5-2  实际运行界面：CARDS 卡片管理", 6.2)
    para(doc, "卡片管理页顶部是搜索、书籍/章节/状态筛选和 LIST/ARCHIVE 3D/NEW 入口；中部是批量选择、删除选中、删除当前分类、自动分类、质量检查、清理坏卡；下方按 AI 导师/卡组分组列出卡片，每行提供 EDIT、暂停、删除和展开。")
    para(doc, "实际界面把批量操作放在列表上方，避免逐张进入详情；删除按钮用红色边框强调，当前选中数量在右侧显示。列表行保留“正面、状态、到期”信息，展开后查看答案与来源。")
    h2(doc, "5.3  统计界面")
    figure(doc, FIG / "ui-stats-real.png", "图 5-3  实际运行界面：STATS 统计", 6.2)
    para(doc, "统计页顶部是 OVERVIEW 概览卡：今日到期、今日已复习、近 7 天保持率、卡片总数、连续天数、成熟卡；下方是 PERSONA 五维 STAR/RADAR 视图，用获取、理解、记忆、思维、解决五个维度展示等级和进度。")
    para(doc, "实际界面把关键数字放在第一屏，五维图与各维度进度放在第二屏；数字使用大号红色，单位与说明用英文小字，保证在 1366×768 下仍能快速扫读。")
    h2(doc, "5.4  导航与反馈")
    bullet(doc, "顶部导航固定为 REVIEW、CARDS、STATS、LAB、CONFIG、STUDY、LIBRARY、PLAN、AI 助手，当前页红色高亮。")
    bullet(doc, "所有长任务显示进度或按钮禁用态，失败显示可读原因和重试入口。")
    bullet(doc, "日期统一 yyyy-MM-dd；统计数字千分位；API Key 等敏感字段掩码。")
    bullet(doc, "最小分辨率 1366×768；窄屏时内容区单列，表格允许横向滚动。")


def chapter6(doc):
    h1(doc, "6  接口设计")
    h2(doc, "6.1  外部 REST 接口")
    para(doc, "浏览器只访问 Nginx 的 127.0.0.1:18082。Nginx 按前缀转发：`/api/v1/` → Spring Boot 18081，`/api/` → Flask 15002，`/dt-api/`、`/dt-ws` → DeepTutor 8001。")
    table(doc, ["方法", "路径", "用途"], [
        ("POST", "/api/v1/import/docx", "导入结构化 DOCX，生成 note/card"),
        ("GET", "/api/v1/review/queue", "取到期复习队列"),
        ("POST", "/api/v1/review/{cardId}", "提交评分并计算下次复习"),
        ("GET", "/api/v1/cards", "分页查询卡片"),
        ("POST", "/api/v1/cards/batch-delete", "批量逻辑删除"),
        ("GET", "/api/v1/stats/overview", "学习总览统计"),
        ("POST", "/api/documents/upload", "Flask 上传教材"),
        ("POST", "/api/documents/{id}/process", "提取文档块"),
        ("POST", "/api/documents/{id}/simplify", "调用 LLM 简化"),
        ("POST", "/api/knowledge-bases/{name}/open-in-explorer", "打开知识库 raw 目录/文件"),
        ("POST", "/api/tutor/chat", "导师答疑"),
        ("POST", "/api/tutor/figures", "保存导师图解"),
    ], [0.75, 2.9, 2.3], 8.2)
    h2(doc, "6.2  统一响应与错误")
    para(doc, "Spring Boot 使用 `Result<T>`：`code=0` 表示成功，`message` 为提示，`data` 为载荷；业务异常由 GlobalExceptionHandler 转为统一结构。Flask 使用 `{status, message, data}` 或直接返回 JSON；前端根据 HTTP 状态和 `error/detail` 显示错误。")
    table(doc, ["HTTP 状态", "含义", "前端处理"], [
        ("200", "成功", "更新界面/提示成功"),
        ("400", "参数或路径非法", "定位字段，保留用户输入"),
        ("404", "资源不存在", "提示刷新列表或返回"),
        ("409", "状态冲突/外部知识库无本地文件", "提示原因，不重试"),
        ("500", "服务端异常", "显示可读错误，提供日志/重试"),
    ], [1.0, 2.6, 2.4], 8.5)
    h2(doc, "6.3  内部接口")
    bullet(doc, "Flask → Spring Boot：`POST /api/v1/import/docx`，multipart，返回 ImportResult。")
    bullet(doc, "Flask → LLM：OpenAI 兼容 `POST /v1/chat/completions`，超时和限流由 LlmClient 统一处理。")
    bullet(doc, "启动器 → 服务：HTTP 健康检查（`/api/v1/settings`、`/` 等）与进程退出码。")
    bullet(doc, "P5 → 文件系统：不直接访问磁盘，统一走 Flask 的 open-in-explorer 接口。")
    h2(doc, "6.4  安全与幂等")
    para(doc, "知识库打开接口必须把路径解析到 `<kb>/raw/` 内，拒绝 `..` 和绝对路径；上传文件名必须经过清洗，禁止目录穿越。导入以 `biz_key` 去重；复习评分应带请求幂等键或前端防重复提交。LLM Key 只在本地配置中保存，日志不输出明文。")


def chapter7(doc):
    h1(doc, "7  非功能设计")
    h2(doc, "7.1  性能")
    bullet(doc, "首屏加载：静态资源本地读取，目标 2 秒内可交互（不含 LLM）。")
    bullet(doc, "复习队列：按 user_id + due_date + state 建索引，单次取 20-50 张。")
    bullet(doc, "文档解析：大文件放后台任务，前端轮询进度；单文件建议不超过 50 MB。")
    bullet(doc, "统计查询：按日期范围限制，避免全表扫描；热点统计可缓存。")
    h2(doc, "7.2  安全")
    bullet(doc, "所有服务默认绑定 127.0.0.1；Nginx 作为唯一入口。")
    bullet(doc, "上传文件校验扩展名和 MIME，使用安全文件名；禁止路径穿越。")
    bullet(doc, "LLM Key 掩码显示，不写入日志；外部请求只发送必要上下文。")
    bullet(doc, "知识库 FOLDER/OPEN 仅允许 raw/ 内部路径。")
    h2(doc, "7.3  可靠性与数据备份")
    para(doc, "业务数据是 `data/db/memory.mv.db`，文档数据是 `data/docs/tutor.db`；原始教材、教程和图片在 `data/docs/` 下。备份时应整体复制 `data/`，不要只复制其中一个数据库。")
    para(doc, "H2 必须以正常关闭方式停止；强制结束 JVM 可能导致数据库文件进入只读状态。启动器关闭时逆序停止服务，H2 作为最后停止的进程。若出现只读，需恢复备份或按运维手册重建。")
    h2(doc, "7.4  可维护性与可扩展性")
    bullet(doc, "后端按 Controller/Service/Mapper/Entity 分层，新增业务优先新增 Service，不把 SQL 写进 Controller。")
    bullet(doc, "Flyway 只追加迁移，不修改已执行脚本；数据库变更可追溯。")
    bullet(doc, "文档解析器、LLM 供应商、Embedding 供应商均通过接口/配置替换，避免绑定单一厂商。")
    bullet(doc, "前端按页面模块拆分，公共请求、弹窗、提示统一封装。")
    h2(doc, "7.5  兼容性与可移植性")
    para(doc, "目标平台为 Windows 10/11 x64；使用相对路径和 `data/` 目录，避免依赖安装路径。Edge 应用窗口作为前端容器，不要求用户安装 Node。H2/MySQL 通过配置切换，SQLite 随文档服务自带。")


def chapter8(doc):
    h1(doc, "8  设计决策与风险")
    table(doc, ["决策/风险", "说明", "应对"], [
        ("双数据库", "H2 存业务，SQLite 存文档；跨库不能 JOIN", "用 user_id/document_id 逻辑关联；备份整体 data/"),
        ("H2 文件锁", "强杀进程可能导致只读", "启动器正常关闭；H2 TCP 单一写入；备份"),
        ("SQLite 单写入", "文档解析并发高时锁库", "解析任务串行/限流；WAL 模式按需启用"),
        ("LLM 可选", "未配置时答疑/简化不可用", "核心功能离线可用；界面提示配置"),
        ("导入原子性", "当前逐条 insert，失败可能部分写入", "补充事务边界；job 状态单独事务"),
        ("本地安全", "服务若绑定 0.0.0.0 可能被局域网访问", "统一绑定 127.0.0.1；防火墙仅作第二层"),
        ("知识库路径", "open-in-explorer 可能被滥用", "严格校验 raw/ 内路径；拒绝绝对路径/.."),
    ], [1.35, 2.7, 2.0], 8.2)
    h2(doc, "8.1  关键设计取舍")
    para(doc, "系统选择“本地优先 + 服务分离”，而不是单体应用。代价是进程多、端口多、备份对象多；收益是文档解析不会拖垮业务、LLM 故障不影响复习、每类数据可以使用最合适的存储。")
    para(doc, "卡片和知识点分离，是为了保留教材上下文并支持多卡型；复习流水只追加，是为了统计和 FSRS 参数可重放。文档块按 block_order 存储，是为了在简化、翻译和教程重组时保持图文顺序。")
    h2(doc, "8.2  后续工作")
    bullet(doc, "为导入链路补充事务和失败补偿，保证 note/card/job 状态一致。")
    bullet(doc, "把服务监听地址收敛到 127.0.0.1，并增加启动自检。")
    bullet(doc, "为复习提交增加幂等键，防止重复评分。")
    bullet(doc, "补充自动化测试：导入、复习、知识库路径校验、启动器健康检查。")


def appendix(doc):
    h1(doc, "附录 A  设计文件与代码映射")
    table(doc, ["设计内容", "主要文件"], [
        ("总体架构", "docs/figures/architecture.png"),
        ("概念 ER", "docs/figures/concept-er.png"),
        ("类图", "docs/design-figures/real-class-*.png"),
        ("时序图", "docs/design-figures/seq-*.png"),
        ("界面截图", "docs/design-figures/ui-*-real.png"),
        ("业务后端", "backend/src/main/java/com/memory/"),
        ("文档服务", "docs-service/deeptutor/"),
        ("前端", "p5/"),
        ("启动器", "desktop/win/PortableLauncher.cs"),
        ("数据库设计", "docs/数据库存储结构设计.md"),
    ], [2.0, 4.2], 8.5)
    h1(doc, "附录 B  图表清单")
    para(doc, "类图 5 个：Java 实体、卡片与导入服务、复习统计与设置服务、Python 文档与导师服务、C# 启动器运行时。时序图 11 个：上传、提取、简化、生成卡片、复习、统计、划线提问、导师图解、批量删除、启动、知识库打开。界面图 3 个：REVIEW、CARDS、STATS 实际截图。ER 图 1 个：概念模型。")
    para(doc, "以上图表均由 `figs/design_figs.py` 生成 SVG，再由 Edge 无头模式转为 PNG；文档中的图号与正文引用一致。")


def build():
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Inches(8.27)
    sec.page_height = Inches(11.69)
    sec.left_margin = sec.right_margin = Inches(1.0)
    sec.top_margin = Inches(0.85)
    sec.bottom_margin = Inches(0.8)
    add_header(sec)
    add_page_number(sec)

    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(10.5)
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "宋体")

    cover(doc)
    revision(doc)
    chapter1(doc)
    chapter2(doc)
    chapter3(doc)
    chapter4(doc)
    chapter5(doc)
    chapter6(doc)
    chapter7(doc)
    chapter8(doc)
    appendix(doc)

    doc.save(str(OUT))
    print("saved", OUT)


if __name__ == "__main__":
    build()
