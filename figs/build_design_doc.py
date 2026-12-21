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
OUT = ROOT / "docs" / "MemoryLab_软件设计说明书_实验七_V1.1.docx"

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
    set_run(footer.add_run("MemoryLab_SDS_V1.1    第 "), 8, False, GREY)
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
        ("文档版本", "V1.1"),
        ("课程实验", "实验七  撰写软件设计说明书（一）"),
        ("编制单位", "青岛科技大学  计算机科学与技术"),
        ("编制日期", "2026 年 12 月 21 日"),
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
    para(doc, "本文档从开发人员视角描述 Memory Lab 1.0.23（Windows 安装版/便携版）的总体设计。文档给出系统运行架构、服务边界、领域模型、数据库设计、6 个核心类图、12 个关键时序图、5 张实际运行界面截图和主要接口定义，并说明本地优先、单用户、离线可用、数据可备份、exam-ai 本地出题与 MSI 发布等设计约束。", indent=True)
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(10)
    set_run(p.add_run("关键字："), 10.5, True, DARK)
    set_run(p.add_run("Memory Lab；高层设计；类图；时序图；Spring Boot；SQLite；FSRS；exam-ai；MSI"), 10.5)
    doc.add_page_break()


def revision(doc):
    h1(doc, "修订记录")
    table(doc, ["版本", "日期", "修订内容", "编制/修订"], [
        ("V1.0", "2026-12", "首次编制：总体设计、静态设计、动态设计、界面与接口设计", "项目组"),
        ("V1.1", "2026-12-21", "更新至 1.0.23：exam-ai 出题服务、SQLite 业务库、MSI 启动器/发布、新学热力图与阅读体验", "项目组"),
    ], [0.8, 1.2, 3.9, 1.1], 9)
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run(p.add_run("目  录"), 16, True, DARK, "黑体")
    add_toc(doc)



def chapter1(doc):
    h1(doc, "1  导言")
    h2(doc, "1.1  编写目的")
    para(doc, "本文档是 Memory Lab 1.0.23 的软件设计说明书（一），面向概要设计与高层设计阶段。它把《Memory Lab 软件需求规格说明书 V1.2》中的功能需求转化为可实现的系统结构、类模型、动态交互和接口约定，为后续详细设计、编码、测试和验收提供依据。")
    para(doc, "读者包括课程指导教师、项目评审人员、开发人员、测试人员和后续维护人员。阅读本文档前，读者应了解 Memory Lab 的产品范围、FSRS 复习模型、本地多进程架构和基本的 Web 应用架构。")
    h2(doc, "1.2  设计范围")
    para(doc, "本文档覆盖 Memory Lab 1.0.23 的核心业务：教材上传与解析、图文提取、教程简化、记忆卡生成、卡片与卡组管理、FSRS 复习、统计与新学热力图、方法实验、AI 导师答疑与图解、知识库文件管理、Notebook/图解阅读，以及 1.0.23 新增的 exam-ai 卷式选择题出题与 MSI 安装/发布。")
    bullet(doc, "范围内：P5 单页前端、Nginx 本地入口、Spring Boot 业务后端、Flask 文档服务、exam-ai 出题服务、DeepTutor 可选工作台、SQLite 业务库与文档库、C# 启动器、WiX MSI 安装包（core / full）。")
    bullet(doc, "范围外：多用户权限体系、云端同步、移动端、在线支付、社交协作、版权内容分发。")
    bullet(doc, "本文档不展开每个字段的完整 DDL，物理表结构详见《数据库存储结构设计》；本文档重点说明设计决策、类职责和交互顺序。")
    h2(doc, "1.3  术语与缩略语")
    table(doc, ["术语", "含义"], [
        ("SRS", "软件需求规格说明书"),
        ("HLD", "高层设计，High-Level Design"),
        ("FSRS", "Free Spaced Repetition Scheduler，自由间隔重复调度算法"),
        ("P5", "Memory Lab 的本地单页前端（黑红纸片风格）；P3 为白色主题代号"),
        ("KB", "Knowledge Base，知识库"),
        ("DOCX", "Microsoft Word 文档格式"),
        ("ORM", "对象关系映射"),
        ("exam-ai", "本地 AI 出题服务，监听 127.0.0.1:18083，生成卷式选择题并写入卡片库"),
        ("MSI", "Windows Installer 安装包；1.0.23 提供 core 与 full 两种形态"),
        ("MCQ", "Multiple Choice Question，四选一选择题卡型"),
        ("新学", "文档/知识库阅读、AI 出题等首次学习行为；与 FSRS 复习相对"),
    ], [1.3, 4.7], 9)
    h2(doc, "1.4  参考资料")
    bullet(doc, "《Memory Lab 软件需求规格说明书 V1.2》")
    bullet(doc, "《Memory Lab 数据库存储结构设计》")
    bullet(doc, "《Memory Lab 全功能实现课程表》")
    bullet(doc, "项目源代码：backend、docs-service、p5、desktop、exam-ai、installer、figs")
    bullet(doc, "exam-ai/README.md 与 Release v1.0.23（GitHub Releases）")
    bullet(doc, "FSRS 算法说明与 MyBatis-Plus、Spring Boot、SQLite 官方文档")
    h2(doc, "1.5  设计原则")
    bullet(doc, "本地优先：所有核心功能在无网络时可用；LLM 只作为可选增强。")
    bullet(doc, "单用户、单机：安装版/便携版固定 user_id=1，但保留用户字段以便扩展。")
    bullet(doc, "服务分离：业务、文档解析、AI 导师、AI 出题、静态页面分别由独立进程承载；exam-ai 故障时其他功能继续可用。")
    bullet(doc, "数据分层：SQLite 保存业务数据与文档/新学数据，文件系统保存原始教材、图片、教程、日志与生成记录；旧版 H2 仅保留迁移兼容。")
    bullet(doc, "可恢复：SQLite 数据库、上传目录、教程目录、exam-ai 记录均可整体备份；启动器优雅停止后端后再结束子进程，避免写入中断。")
    bullet(doc, "接口收敛：所有本地服务只绑定 127.0.0.1；浏览器经 Nginx 18082 访问主要业务，AI 出题直连 18083 且不暴露到公网。")
    bullet(doc, "合规与素材：代码使用 MIT；视觉保留黑红纸片/蓝白波浪风格但已移除全部 Persona 第三方素材，改用原创靶心、ML 徽章、星纹与波浪。")



def chapter2(doc):
    h1(doc, "2  系统总体设计")
    h2(doc, "2.1  系统概述")
    para(doc, "Memory Lab 是面向 Windows 10/11 x64 的本地学习工作台。系统以 Edge 应用窗口呈现 P5 单页应用，启动器 MemoryLabNext10.exe 负责拉起 Nginx、Spring Boot、Flask 文档服务、exam-ai 出题服务和可选 DeepTutor，并在关闭时优雅停止后端、按逆序结束子进程、释放全部端口。")
    para(doc, "系统把“教材—教程—记忆卡—复习—统计”串成闭环：用户导入 PDF/Word/PPT，文档服务拆成文档块并调用 LLM 简化；生成卡片阶段把结构化 DOCX 交给 Spring Boot 写入 SQLite；复习阶段按 FSRS 计算下一次到期时间；AI 出题从资料/知识库提炼考点并按卷式选择题写入 MCQ 卡片；统计与热力图汇总复习和新学数据。")
    h2(doc, "2.2  运行架构")
    figure(doc, OLD / "architecture.png", "图 2-1  Memory Lab 总体运行架构（1.0.23）", 6.2)
    para(doc, "运行架构分为四层：表示层（Edge + P5，AI 出题弹窗直连 18083）、入口层（Nginx 18082）、业务与 AI 服务层（Spring Boot 18081、Flask 15002、exam-ai 18083、可选 DeepTutor 3782/8001）、数据层（SQLite 业务库、SQLite 文档库、uploads/tutorials、data/exam-ai、data/deeptutor）。Nginx 提供静态页面和主要反向代理；exam-ai 由浏览器直接访问，以减少本地代理链路。")
    h2(doc, "2.3  分层设计")
    h3(doc, "2.3.1  表示层")
    para(doc, "P5 使用原生 HTML/CSS/JavaScript，按 REVIEW、CARDS、STATS、LAB、CONFIG、STUDY、LIBRARY、PLAN、AI 助手等页面组织，并提供 AI 出题弹窗、Notebook/图解阅读等 1.0.23 交互。前端通过 Nginx 的 `/api/v1/`、`/api/`、`/dt-api/` 访问主要服务；AI 出题请求直连 `http://127.0.0.1:18083/api/*`。")
    h3(doc, "2.3.2  入口层")
    para(doc, "Nginx 监听 127.0.0.1:18082，负责静态资源、SPA 回退和反向代理。`/api/v1/` 转 Spring Boot 18081，`/api/` 转 Flask 文档服务 15002，`/dt-api/` 与 `/dt-ws` 转 DeepTutor 8001/3782。18083 不经过 Nginx：AI 出题由 P5 直连，exam-ai 再经 Nginx 18082 调用 Memory API、直连 DeepTutor 8001 读知识库。")
    h3(doc, "2.3.3  业务层")
    para(doc, "Spring Boot 按 Controller、Service、Mapper、Entity 分层。Controller 只处理 HTTP 参数和统一响应；Service 承担业务规则、事务边界和跨 Mapper 编排；Mapper 负责 SQL；Entity 对应数据库表。安装版/便携版通过 `sqlite` profile 使用 SQLite 单文件业务库，开发环境可切换 MySQL。")
    h3(doc, "2.3.4  文档与 AI 层")
    para(doc, "Flask 文档服务负责文件落盘、文档解析、文档块入库、教程导出、导师会话、新学事件记录与热力图聚合；exam-ai 是只依赖 Python 标准库的本地出题服务，按资料/知识库章节、页码、主题提炼考点并生成卷式选择题；DeepTutor 提供可选的全科工作台与知识库检索。LLM 通过 OpenAI 兼容接口调用，未配置时核心离线功能仍可用。")
    h3(doc, "2.3.5  数据层")
    para(doc, "SQLite 业务库保存用户、卡组、知识点、卡片、复习流水、统计、方法实验等业务数据（`data/sqlite/memorylab.db`）；SQLite 文档库保存文档、文档块、聊天、导师图解、应用设置和新学事件（`data/docs/tutor.db`）；原始教材、教程图片、exam-ai 日志与生成记录、DeepTutor 数据保存在 `data/` 下的文件目录。旧版 `data/db`（H2）仅用于升级兼容，1.0.23 启动器不再启动 H2 进程。")
    h2(doc, "2.4  进程与端口")
    table(doc, ["进程/服务", "默认端口", "职责", "数据位置"], [
        ("Nginx", "127.0.0.1:18082", "静态页面、主反向代理", "app/、nginx/"),
        ("Spring Boot", "18081", "业务 API、FSRS、统计、卡片", "data/sqlite/memorylab.db"),
        ("Flask 文档服务", "15002", "上传、解析、教程、导师、新学", "data/docs/tutor.db、data/docs/"),
        ("exam-ai", "18083", "AI 出题、考点提炼、卷式选择题", "data/exam-ai/、data/docs/tutor.db（配置）"),
        ("DeepTutor", "3782 / 8001", "可选全科工作台、知识库 API", "data/deeptutor/"),
        ("旧版 H2（兼容）", "19092", "仅旧版本遗留，不再由 1.0.23 启动", "data/db/（如有）"),
    ], [1.25, 1.15, 2.35, 1.75], 8.5)
    para(doc, "设计目标是所有服务只绑定回环地址：浏览器主要访问 127.0.0.1:18082，AI 出题直连 127.0.0.1:18083。启动器在启动时探测 18083 是否已被占用：若占用且不是 exam-ai，则记录警告、不启动 exam-ai、不杀外部进程；其他功能继续可用。若需要局域网访问，必须显式修改监听地址并补充认证，不属于本版本设计范围。")
    h2(doc, "2.5  技术选型")
    table(doc, ["层次", "技术", "选择理由"], [
        ("前端", "HTML/CSS/JavaScript、Edge 应用窗口", "无需 Node 构建，安装版/便携版直接加载静态资源"),
        ("入口", "Nginx", "静态资源、SPA 回退、反向代理一体，配置简单"),
        ("业务后端", "Spring Boot + MyBatis-Plus", "成熟的事务、REST、数据库生态"),
        ("文档服务", "Flask + PyMuPDF/python-docx/python-pptx", "文档解析库成熟，独立进程避免拖垮 Java"),
        ("出题服务", "Python 标准库 HTTP + PyInstaller onedir", "零三方依赖，打包为 ExamAI.exe，随启动器启停"),
        ("业务库", "SQLite（安装版/便携版）/ MySQL（开发）", "SQLite 单文件零安装、易备份；MySQL 便于开发调试"),
        ("文档库", "SQLite", "单文件、零配置、适合文档块、新学事件与教程"),
        ("数据库迁移", "SQLite schema.sql / MySQL Flyway", "SQLite 启动时幂等建表；MySQL 用 Flyway 版本化 DDL"),
        ("启动与发布", "C# WinForms + WiX 3.14 MSI", "统一启停与健康检查；MSI 安装/卸载，core/full 两种形态"),
        ("AI", "OpenAI 兼容 LLM + 可选 DeepTutor / Embedding", "供应商可替换，未配置时不影响离线核心"),
    ], [1.1, 2.5, 3.0], 8.2)



def chapter3(doc):
    h1(doc, "3  静态设计")
    h2(doc, "3.1  领域模型")
    para(doc, "领域模型围绕“用户—卡组—知识点—卡片—复习记录”组织。用户拥有卡组，卡组包含知识点，知识点生成卡片；卡片可以打标签并产生复习流水；用户还拥有 FSRS 参数、每日统计、导入任务、学习方法、周计划和计划条目。1.0.23 的 AI 出题会创建“AI 出题（卷式选择题）”卡组及章节子卡组，并写入 MCQ 卡片。")
    para(doc, "文档服务是独立的限界上下文：Document 与 DocumentBlock 一对多，文档块按 block_order 保留原始顺序；文档块可以生成知识点和图文教程。新学事件（阅读、AI 出题等）按 user_id/event_date 汇总为热力图。业务库与文档库通过 user_id、document_id 等业务键逻辑关联，不建立跨库外键。")
    h2(doc, "3.2  数据库设计")
    h3(doc, "3.2.1  业务库")
    para(doc, "1.0.23 安装版/便携版业务库使用 SQLite（`data/sqlite/memorylab.db`），由 `schema.sql` 在启动时幂等建表；开发环境仍可用 MySQL + Flyway。核心表包括 sys_user、deck、note、card、tag、card_tag、review_log、fsrs_param、daily_stat、import_job、study_session、learning_method、weekly_plan、weekly_plan_item、method_log。")
    table(doc, ["表", "作用", "关键字段/约束"], [
        ("sys_user", "用户与学习上限", "id、daily_new_limit、daily_review_limit、desired_retention"),
        ("deck", "卡组/章节树", "parent_id、name、deleted；AI 出题使用独立根卡组"),
        ("note", "知识点/原始笔记", "deck_id、title、content_md、biz_key"),
        ("card", "记忆卡与 FSRS 状态", "note_id、deck_id、card_type、state、due_date、stability、difficulty"),
        ("review_log", "每次复习流水", "card_id、rating、state_before/after、elapsed_days"),
        ("fsrs_param", "FSRS 权重", "version、weights、desired_retention"),
        ("daily_stat", "每日统计", "stat_date、new_count、review_count、retention"),
        ("import_job", "导入任务", "status、total_notes、created_cards、error_msg"),
    ], [1.1, 2.5, 2.9], 8.3)
    para(doc, "card 表采用逻辑删除字段 `deleted`，避免物理删除破坏复习历史；review_log 只追加不更新，作为统计和 FSRS 调参的事实表。AI 出题写入的卡片 `card_type=MCQ`，front 保存题干与 A/B/C/D 选项，错题自动进入错题集；每次生成都是新章节，不覆盖已有卡片。")
    h3(doc, "3.2.2  文档库")
    para(doc, "文档库使用 SQLite（`data/docs/tutor.db`），核心表为 documents、document_blocks、chat_history、tutor_figures、app_settings 与 new_learning_events；DeepTutor 全科工作区使用独立 `data/deeptutor/` 数据目录。")
    table(doc, ["表", "字段", "设计说明"], [
        ("documents", "id、user_id、filename、original_name、file_type、status、total_chapters", "一份上传文档一行；文件本体在 uploads，DB 只存服务器文件名与状态"),
        ("document_blocks", "id、document_id、chapter_title、block_order、block_type、original_text、simplified_text、image_path、page_number", "一块一行；block_order 保留原始顺序；图片只存路径"),
        ("new_learning_events", "id、user_id、event_type、source、title、seconds、questions、event_date、created_at", "阅读计时/AI 出题等新学事件；按 user_id+event_date 建索引；前端失败可本地队列补发"),
        ("tutor_figures / app_settings", "id、user_id、title、html/svg、created_at；key、value", "图解收藏与模型配置；exam-ai 从 app_settings 读取 LLM Key/Base/Model"),
    ], [1.2, 3.2, 2.7], 8.0)
    para(doc, "文档块不是整篇文档，也不是向量：标题、正文、图片、幻灯片标题分别是一行。重建教程时按 document_id 过滤、按 block_order 升序读取，再按 block_type 渲染；简化只更新 simplified_text，不改原始文字。新学事件由 P5 记录并 POST 到 Flask，Flask 在新学热力查询时按日期聚合。")
    h3(doc, "3.2.3  文件与迁移")
    para(doc, "原始教材保存在 `data/docs/uploads/`，教程和图片保存在 `data/docs/tutorials/doc_<id>/`，exam-ai 日志与生成记录在 `data/exam-ai/`。SQLite 业务库启动时执行幂等 `schema.sql`；MySQL 开发库由 Flyway 只追加迁移。安装版升级/卸载默认保留 `data/`；旧版 H2 (`data/db/`) 保留作迁移来源，1.0.23 不再启动 H2 进程。")

    h2(doc, "3.3  类图设计")
    para(doc, "本节 6 张类图均按当前源码逐类核对：只画实际存在的 Java Entity/Controller/Service/Mapper、Python 类/C# 类；Python 路由与 exam-ai 模块函数用 <<module>> 标注，不伪装成 Controller 类。")

    h3(doc, "3.3.1  实体类图（Java Entity）")
    figure(doc, FIG / "real-class-domain.png", "图 3-1  实体类图（严格按 Java Entity 字段）", 6.25)
    para(doc, "6 个实体只保存字段，没有 JPA/Hibernate 对象引用：Card 通过 noteId、deckId 指向 Note/Deck；Note 通过 deckId 指向 Deck；ReviewLog 通过 cardId 指向 Card；Tag 与 Card 通过 card_tag 中间表形成多对多。所有关系都是“ID 字段逻辑关联”，不是对象组合。")
    para(doc, "设计上有意不建立对象导航：实体不持有另一个实体，避免懒加载、循环引用和跨库序列化问题；需要联表时由 Mapper/Service 显式查询。")

    h3(doc, "3.3.2  卡片与导入服务类图")
    figure(doc, FIG / "real-class-card-services.png", "图 3-2  卡片与导入服务类图（真实字段/方法）", 6.25)
    para(doc, "CardController 通过构造注入持有 CardService、CardQualityService；ImportController 持有 ImportService。CardService 持有 CardMapper、DeckMapper 和 CardClassificationService；ImportService 持有 DocxImporter、CardClassificationService、NoteMapper、CardMapper、DeckMapper、ImportJobMapper。")
    para(doc, "CardMapper 是 MyBatis-Plus 接口，继承 BaseMapper<Card>，不是实体对象；CardQualityService 只依赖 CardMapper，CardClassificationService 依赖 NoteMapper/CardMapper/DeckMapper。图中实心菱形表示字段注入的强持有，虚线箭头表示调用/依赖。")

    h3(doc, "3.3.3  复习、统计与设置服务类图")
    figure(doc, FIG / "real-class-review-services.png", "图 3-3  复习、统计与设置服务类图（真实依赖）", 6.25)
    para(doc, "ReviewController 只依赖 ReviewService；StatsController 只依赖 StatsService。ReviewService 的字段为 CardMapper、DeckMapper、ReviewLogMapper、DailyStatMapper、FsrsService、SettingsService；FsrsService 使用 SysUserMapper、FsrsParamMapper 和 ObjectMapper；StatsService 只读 CardMapper、ReviewLogMapper、DailyStatMapper；SettingsService 只读 SysUserMapper。")
    para(doc, "复习写操作由 ReviewService 编排：FsrsService 计算调度，ReviewService 更新 Card 并追加 ReviewLog；StatsService 不写业务表，只做聚合查询。Mapper 都是接口，通过 BaseMapper 获得通用 CRUD。")

    h3(doc, "3.3.4  文档与导师服务类图")
    figure(doc, FIG / "real-class-doc-ai.png", "图 3-4  文档与导师服务类图（Python 真实类）", 6.25)
    para(doc, "documents_api 是 Flask 路由模块，不是类；它创建 DocumentProcessor、调用数据库模块。DocumentProcessor 是实际类，负责 extract_pdf/extract_docx/extract_pptx/simplify_blocks/reassemble；LLMService 封装 chat/ask_tutor/simplify_batch；LayeredTutor 持有 LLMService；RapidOCR 独立提供 OCR。")
    para(doc, "Python 没有 Controller/Service 注解，因此不能把路由函数画成 Controller 类；图中用 <<module>> 表示模块边界，用普通类框表示实际类。LLMService 未配置 Key 时抛可读错误，文档解析和数据库写入仍可独立工作。")

    h3(doc, "3.3.5  启动器运行时类图")
    figure(doc, FIG / "real-class-runtime.png", "图 3-5  启动器运行时类图（C# 真实类）", 6.25)
    para(doc, "Program.Main 创建 PortableForm；PortableForm 继承 System.Windows.Forms.Form，并持有 backend/docs/nginx/deepTutor/examAi 五个 System.Diagnostics.Process 字段（h2 仅用于清理旧版遗留进程）。1.0.23 新增 ownExamAi、examAiReady、examAiWarning 以及 ExamAIUp()：健康检查必须返回 exam-ai JSON，端口被其他程序占用时不误判、不杀外部进程，并记录警告。")
    para(doc, "源码中没有 ProcessSpec、HealthChecker 等自定义类，因此类图不画这些不存在的类型；启动器只负责进程生命周期、健康检查、更新与打开本地页面，不承载业务请求。")

    h3(doc, "3.3.6  exam-ai 出题服务类图")
    figure(doc, FIG / "real-class-exam-ai.png", "图 3-6  exam-ai 出题服务类图（Python 真实模块/函数与外部依赖）", 6.25)
    para(doc, "exam-ai 是 Python 标准库实现的 HTTP 服务（server.py，监听 18083），不是 Spring Controller。主要函数包括 _resolve_data_root、http_json/call_llm、build_document、pick_sections、build_prompt、parse_json、normalize_payload、save_cards 与 generate；外部依赖为 Spring Boot Memory API（/decks、/cards）、DeepTutor KB API（/knowledge-bases/*）、LLM API、SQLite tutor.db（app_settings）和 data/exam-ai 文件目录。")
    para(doc, "生成流程为：P5 调用 /api/sources 或 /api/kb-files 获取来源，再 POST /api/generate；exam-ai 读取原文并筛选章节/页码/主题，调用 LLM 生成题目 JSON，校验/重试后经 Nginx 18082 的 /api/v1/decks 与 /api/v1/cards 写入 MCQ 卡片，失败记录写入 data/exam-ai/generations。")

    h3(doc, "3.3.7  类图与源码校验记录")
    table(doc, ["类图", "已核对内容", "源码依据"], [
        ("图 3-1", "6 个 Entity 的字段、ID 关联、card_tag 多对多", "backend/.../entity/*.java；schema.sql"),
        ("图 3-2", "Controller/Service 字段、Mapper 继承 BaseMapper<T>", "controller/CardController.java、ImportController.java；service/*.java；mapper/*.java"),
        ("图 3-3", "ReviewService/FsrsService/StatsService/SettingsService 的字段依赖", "service/ReviewService.java、FsrsService.java、StatsService.java、SettingsService.java"),
        ("图 3-4", "DocumentProcessor/LLMService/LayeredTutor/RapidOCR 实际类；路由模块边界", "docs-service/deeptutor/services/*.py；routes/api_documents.py"),
        ("图 3-5", "Program、PortableForm : Form、examAi 字段、ExamAIUp/Up/WaitFor、ProcessStartInfo/HttpWebRequest", "desktop/win/PortableLauncher.cs"),
        ("图 3-6", "exam-ai server.py 模块函数、外部 API/SQLite/文件系统依赖", "exam-ai/server.py；exam-ai/README.md"),
    ], [0.8, 3.2, 2.8], 8.2)
    para(doc, "校验规则：类名、字段名、方法名、继承/实现关系逐项对照源码；源码中不存在的类不画。Python 路由和 exam-ai 函数不是类，因此只用 <<module>> 表示；Java Entity 没有对象引用，因此实体之间只画 ID 关联。")



def chapter4(doc):
    h1(doc, "4  动态设计")
    para(doc, "本章用 12 个时序图描述关键流程。每个时序图给出参与者、前置条件、主流程和异常/设计说明；数据库写入明确画到 SQLite 业务库或文档库生命线，不把持久化藏在 Service 自调用里。1.0.23 新增 AI 出题（4.12）与 exam-ai 启动/健康检查流程（4.10）。")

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
         "学习者、P5 前端、Flask 文档服务、DocumentProcessor、SQLite 文档库",
         "documents 中存在 uploaded 记录，原文件可读。",
         ["用户点击 EXTRACT，前端调用 /process。",
          "Flask 调用 DocumentProcessor，按 file_type 选择解析器，提取文字、标题、图片和页码。",
          "document_blocks 按 block_order 批量插入。",
          "documents.total_chapters/status 更新，返回块数与章节。"],
         "解析失败时 documents.status=error，保留原文件并返回错误位置；重复提取应先清理旧块或使用幂等版本。",
         "解析器可替换；文档块保留原始顺序，后续简化、翻译、教程重组都依赖 block_order。"),

        ("4.3  简化教程", "seq-simplify.png", "图 4-3  简化教程时序图",
         "学习者、P5 前端、Flask 文档服务、LLMService、SQLite 文档库",
         "文档已提取，存在 original_text 非空的文字块。",
         ["用户点击 SIMPLIFY，前端调用 /simplify。",
          "Flask 读取待简化块，按批次组装提示词。",
          "调用 LLMService 的 simplify_batch，获得简化文本。",
          "逐块 UPDATE simplified_text，返回进度。"],
         "LLM 超时或限流时保留原块并记录失败；重试只处理未简化块，避免重复计费。",
         "简化文本与原文字分列保存，不覆盖原文；未配置 LLM 时该步骤可跳过，教程仍可用原文导出。"),

        ("4.4  生成记忆卡", "seq-generate.png", "图 4-4  生成记忆卡时序图",
         "P5 前端、Flask 文档服务、ImportController、ImportService、SQLite 业务库",
         "教程已生成，用户点击 MAKE CARDS。",
         ["Flask 把教程重组为结构化 DOCX。",
          "POST /api/v1/import/docx，Controller 接收 multipart。",
          "ImportService 插入 import_job(PARSING)，解析 DOCX 为知识点。",
          "按 biz_key 去重，插入 note；为每个知识点创建 card。",
          "更新 import_job(DONE)，返回 created_cards。"],
         "解析失败时 import_job=FAILED 并记录 error_msg；重复导入按 biz_key 跳过，返回 skipped_cards。",
         "Controller 只做参数与响应，Service 承担编排；当前实现逐条 insert，若要求强原子性应补充事务边界。"),

        ("4.5  复习评分", "seq-review.png", "图 4-5  复习评分时序图",
         "学习者、P5 前端、ReviewController、ReviewService、FsrsService、SQLite 业务库",
         "用户进入 REVIEW，存在到期卡片。",
         ["GET /review/queue 取到期队列。",
          "用户选择 Again/Hard/Good/Easy。",
          "POST /review/{cardId}，Service 读取 Card 当前状态。",
          "FsrsService 计算新的 stability/difficulty/due_date。",
          "更新 Card，插入 ReviewLog，返回下一张。"],
         "重复提交由 client_req_id 幂等键保护；card 状态与 review_log 写入在同一事务内，避免只更新一半。",
         "评分只追加流水，不覆盖历史；统计和参数调优都从 review_log 重放。"),

        ("4.6  查看统计与新学热力", "seq-stats.png", "图 4-6  查看统计与新学热力时序图",
         "学习者、P5 前端、StatsController、StatsService、Flask 文档服务、SQLite 业务库、SQLite 文档库",
         "用户进入 STATS。",
         ["前端并行请求 /api/v1/stats 的 overview、heatmap、forecast。",
          "StatsService 按日期、状态、卡组聚合 daily_stat/review_log/card。",
          "前端另请求 /api/tutor/new-learning/heatmap?days=365。",
          "Flask 聚合 new_learning_events 的阅读秒数、AI 出题题量与用时。",
          "返回 JSON，前端用 ECharts 绘制复习热力、新学热力、30 天对比与预测。"],
         "无数据时返回空数组与空状态而非 500；大范围查询限制天数并利用 user_id+event_date 索引。",
         "统计是只读聚合，不修改业务数据；新学与复习分口径统计，同时展示覆盖率与重合天数。"),

        ("4.7  划线提问", "seq-selection.png", "图 4-7  划线提问时序图",
         "学习者、P5 前端、Flask 文档服务、LLMService、SQLite 文档库",
         "用户在教程/阅读区选中一段文字。",
         ["前端弹出导师面板，提交选中文字和上下文。",
          "Flask 组装提示词，调用 LLMService 的 ask_tutor。",
          "回答写入 chat_history，返回答案与引用。"],
         "未配置 LLM 时提示配置方法；超时保留问题，允许重试。",
         "只发送选中片段和必要上下文，避免把整篇教材传给外部模型。"),

        ("4.8  导师图解", "seq-figure.png", "图 4-8  导师图解时序图",
         "学习者、P5 前端、Flask 文档服务、LLMService、SQLite 文档库",
         "用户选中知识点并点击“导师图解”。",
         ["前端提交主题和上下文。",
          "Flask 通过 LLMService.chat 生成 HTML/SVG 图解。",
          "保存 tutor_figures，返回可内嵌预览。"],
         "生成内容必须经过白名单/转义；失败时不写入半成品。",
         "图解与聊天分离，便于收藏、复用和离线查看；Saved Figures 使用全窗口缩放/平移阅读器。"),

        ("4.9  批量删除与自动分类", "seq-batch-delete.png", "图 4-9  批量删除与自动分类时序图",
         "学习者、P5 前端、CardController、CardService、SQLite 业务库",
         "用户在 CARDS 页勾选多张卡片。",
         ["提交 batch-delete 或 batch-delete-filter。",
          "CardService 执行逻辑删除（deleted=1），或按来源重新分类。",
          "返回影响行数，前端刷新列表。"],
         "批量操作应限制单次数量；删除前二次确认；自动分类失败不回滚已删除项。",
         "逻辑删除保留复习历史；分类按 source/chapter 规则生成 book/chapter 卡组。"),

        ("4.10  启动器启动与停止", "seq-startup-real.png", "图 4-10  启动器启动/停止时序图（真实 C# 对象）",
         "用户、Program、PortableForm、System.Diagnostics.Process、HttpWebRequest、Edge 窗口",
         "用户双击 MemoryLabNext10.exe（MSI 安装版或便携包）。",
         ["Program 的 Main() 创建 PortableForm。",
          "PortableForm.StartAll 调用 StartProcess，启动 Nginx、Spring Boot（SQLite profile）、Flask、exam-ai 与可选 DeepTutor。",
          "启动器依次等待后端 120s、文档服务 90s、Nginx 30s；exam-ai 单独用 ExamAIUp() 校验 18083 返回的 exam-ai JSON，DeepTutor 超时只记录警告。",
          "全部就绪后 OpenApp 打开 127.0.0.1:18082；exam-ai 不可用时状态提示“AI 出题不可用”，其他功能继续。",
          "关闭时先优雅停止 Spring Boot/SQLite，再逆序结束 Nginx、文档、exam-ai、DeepTutor 等子进程并释放端口。"],
         "18083 被其他程序占用时：记录占用警告、不启动 exam-ai、不误杀外部进程；exam-ai 启动失败时写 data/exam-ai/exam-ai.log 并提示；DeepTutor 首次启动 90–120 秒，日志先出现 DeepTutor not ready; tab will retry。",
         "源码没有 PortableLauncher/HealthChecker 自定义类：Program 是入口，PortableForm 继承 Form 并持有 Process；健康检查是 Up/WaitFor/ExamAIUp 方法。h2 进程字段仅用于旧版遗留清理，1.0.23 运行时不启动 H2。"),

        ("4.11  知识库文件打开", "seq-kb-open.png", "图 4-11  知识库文件打开时序图",
         "学习者、P5 前端、Flask 文档服务、知识库 raw/、资源管理器",
         "知识库为本地类型，raw/ 目录存在。",
         ["用户点击 FOLDER 文件夹或文件行的 OPEN。",
          "前端 POST open-in-explorer。",
          "Flask 校验路径必须在 raw/ 下，解析文件/目录。",
          "调用 explorer.exe 打开目录或 /select 文件。"],
         "路径穿越返回 400；外部连接型知识库没有本地 raw 目录，返回 409。",
         "只允许打开知识库 raw/ 内部路径，不暴露任意磁盘路径；默认应用打开文件，/select 定位文件。"),

        ("4.12  AI 出题（exam-ai）", "seq-exam-ai.png", "图 4-12  AI 出题时序图（exam-ai）",
         "学习者、P5 REVIEW、exam-ai :18083、DeepTutor KB :8001、Spring Boot :18081、SQLite 业务库、LLM API",
         "启动器已启动 exam-ai 且 18083 健康检查通过；已在 CONFIG 配置 LLM；存在可用资料或知识库。",
         ["学习者在 REVIEW 点击“AI 出题 · 卷式选择题”，弹窗加载 /api/sources 与 /api/kb-files。",
          "选择来源（知识库/资料）、章节、页码范围、主题与题量（5/10/15），POST /api/generate。",
          "exam-ai 从 data/docs/tutor.db 的 app_settings 读取 LLM 配置，按范围抽取原文并提炼考点。",
          "exam-ai 调用 LLM（10 题约 40–100 秒）；解析 JSON，校验选项/答案并自动重试一次。",
          "exam-ai 经 Nginx 18082 调用 /api/v1/decks 与 /api/v1/cards，写入“AI 出题（卷式选择题）”新章节和 MCQ 卡片。",
          "返回考点、题目、解析与 deck/card id；P5 展示结果并可“去刷题（选择题模式）”，同时记录新学事件。"],
         "18083 不可用或端口被占用：弹窗提示 AI 出题不可用、其他功能正常；未配置模型：提示先配置；JSON 不合法/截断：重试一次后仍失败则保留错误与失败记录；生成失败不写入半截卡片。",
         "exam-ai 是独立 Python 标准库服务，不依赖数据库驱动；模型配置实时读 tutor.db；生成记录与失败 JSON 写在 data/exam-ai/；不覆盖已有卡片，每次生成新建章节；题目默认不来自资料外内容。"),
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
    para(doc, "界面截图全部来自 1.0.23 实际运行的 P5 软件，不是线框示意。界面采用黑底、正红强调、纸卡式内容区；已移除 Persona 第三方素材，改用原创靶心、纸框、ML 徽章、星纹与蓝白波浪。顶部导航固定，当前页用红色标签高亮，右下角保留全局导师入口；音乐播放器收起后保留左下角音乐按钮。")
    h2(doc, "5.1  复习界面")
    figure(doc, FIG / "ui-review-real.png", "图 5-1  实际运行界面：REVIEW 复习（1.0.23）", 6.2)
    para(doc, "复习页左侧是主动回忆输入区，右侧是 SESSION 本轮的筛选、进度、状态和卡片操作。问题区只显示正面，用户先在输入框写出记忆内容，再显示答案并选择评分；右侧提供 FILL 填空模式、选择题模式与 AI 出题入口；底部保留 FOCUS 专注与音乐入口。")
    para(doc, "实际界面把“回忆—对照—评分”放在同一屏：输入区在上，评分/对照在下方；右侧始终显示进度、状态、REPS、LAPSES、收藏和删除。这样避免翻页丢失上下文，也便于键盘操作。")
    h2(doc, "5.2  卡片管理界面")
    figure(doc, FIG / "ui-cards-real.png", "图 5-2  实际运行界面：CARDS 卡片管理（1.0.23）", 6.2)
    para(doc, "卡片管理页顶部是搜索、书籍/章节/状态筛选和 LIST/ARCHIVE 3D/NEW 入口；中部是批量选择、删除选中、删除当前分类、自动分类、质量检查、清理坏卡；下方按卡组分组列出卡片，每行提供 EDIT、暂停、删除和展开。AI 出题生成的 MCQ 卡片位于“AI 出题（卷式选择题）”独立根卡组下。")
    para(doc, "实际界面把批量操作放在列表上方，避免逐张进入详情；删除按钮用红色边框强调，当前选中数量在右侧显示。列表行保留“正面、状态、到期”信息，展开后查看答案与来源。")
    h2(doc, "5.3  统计与新学热力图")
    figure(doc, FIG / "ui-stats-real.png", "图 5-3  实际运行界面：STATS 统计（1.0.23）", 6.2)
    para(doc, "统计页顶部是 OVERVIEW 概览卡：今日到期、今日已复习、近 7 天保持率、卡片总数、连续天数、成熟卡；下方是 PERSONA 五维 STAR/RADAR 视图，用汲取、理解、记忆、思维、解决五个维度展示等级和进度。")
    figure(doc, FIG / "ui-stats-newlearning-real.png", "图 5-4  实际运行界面：新学热力与 30 天对比（1.0.23）", 6.2)
    para(doc, "新学热力图按 365 天展示阅读计时与 AI 出题记录，顶部给出新学覆盖率、复习覆盖率、新学占学习日与新学量；下方 30 天 NEW/REVIEW/RETENTION 对比图同时呈现新学与复习。口径在页面底部明确说明：新学量 = 文档/知识库阅读计时 + AI 出题用时 + AI 题数×1 分钟。")
    h2(doc, "5.4  AI 出题界面")
    figure(doc, FIG / "ui-exam-real.png", "图 5-5  实际运行界面：AI 出题（exam-ai，1.0.23）", 6.2)
    para(doc, "AI 出题入口位于 REVIEW 右侧 SESSION 区。弹窗提供来源类型（知识库最新讲义/资料）、知识库、文件、章节、页码范围、主题与题量（5/10/15）；下方提示“只依据所选资料；10 题约 40–100 秒；生成后自动存入 AI 出题（卷式选择题）”。")
    para(doc, "点击开始出题后，弹窗依次显示考点、题目、正确项与解析；生成完成后可一键“去刷题”切到选择题模式。失败时在弹窗内显示可读原因并允许重试；18083 不可用时提示 AI 出题不可用，其他功能不受影响。")
    h2(doc, "5.5  导航与反馈")
    bullet(doc, "顶部导航固定为 REVIEW、CARDS、STATS、LAB、CONFIG、STUDY、LIBRARY、PLAN、AI 助手，当前页红色高亮；AI 出题从 REVIEW 的 SESSION 区打开。")
    bullet(doc, "所有长任务显示进度或按钮禁用态，失败显示可读原因和重试入口；DeepTutor 首次启动较慢时页面会先打开并自动重试。")
    bullet(doc, "日期统一 yyyy-MM-dd；统计数字千分位；API Key 等敏感字段掩码。")
    bullet(doc, "最小分辨率 1366×768；窄屏时内容区单列，表格允许横向滚动；Saved Figures 支持滚轮缩放、拖动平移、双击/FIT 复位与 Esc 关闭。")



def chapter6(doc):
    h1(doc, "6  接口设计")
    h2(doc, "6.1  外部 REST 接口")
    para(doc, "浏览器主要访问 Nginx 的 127.0.0.1:18082。Nginx 按前缀转发：`/api/v1/` → Spring Boot 18081，`/api/` → Flask 15002，`/dt-api/`、`/dt-ws` → DeepTutor 8001/3782。AI 出题由 P5 直连 `http://127.0.0.1:18083/api/*`，不经过 Nginx。")
    table(doc, ["方法", "路径", "用途"], [
        ("POST", "/api/v1/import/docx", "导入结构化 DOCX，生成 note/card"),
        ("GET", "/api/v1/review/queue", "取到期复习队列"),
        ("POST", "/api/v1/review/{cardId}", "提交评分并计算下次复习（client_req_id 幂等）"),
        ("GET", "/api/v1/cards", "分页查询卡片"),
        ("POST", "/api/v1/cards/batch-delete", "批量逻辑删除"),
        ("POST", "/api/v1/decks", "创建卡组/章节（exam-ai 写卡使用）"),
        ("POST", "/api/v1/cards", "创建卡片（含 MCQ 题型）"),
        ("GET", "/api/v1/stats/overview", "学习总览统计"),
        ("POST", "/api/documents/upload", "Flask 上传教材"),
        ("POST", "/api/documents/{id}/process", "提取文档块"),
        ("POST", "/api/documents/{id}/simplify", "调用 LLM 简化"),
        ("POST", "/api/knowledge-bases/{name}/open-in-explorer", "打开知识库 raw 目录/文件"),
        ("POST", "/api/tutor/chat", "导师答疑"),
        ("POST", "/api/tutor/figures", "保存导师图解"),
        ("POST", "/api/tutor/new-learning/event", "记录阅读/出题等新学事件"),
        ("GET", "/api/tutor/new-learning/heatmap", "按天聚合新学热力（默认 365 天）"),
        ("GET", "exam-ai :18083/api/health", "服务状态；启动器用其 JSON 判定就绪"),
        ("GET", "exam-ai :18083/api/sources", "资料与知识库来源列表"),
        ("GET", "exam-ai :18083/api/kb-files?kb=...", "某知识库的文件列表"),
        ("POST", "exam-ai :18083/api/generate", "生成卷式选择题并保存为 MCQ 卡片"),
    ], [0.75, 3.0, 2.6], 8.2)
    h2(doc, "6.2  统一响应与错误")
    para(doc, "Spring Boot 使用 `Result<T>`：`code=0` 表示成功，`message` 为提示，`data` 为载荷；业务异常由 GlobalExceptionHandler 转为统一结构。Flask 使用 `{status, message, data}` 或直接返回 JSON；exam-ai 返回 JSON 或 `{error: ...}`，前端根据 HTTP 状态和 `error/detail` 显示错误。")
    table(doc, ["HTTP 状态", "含义", "前端处理"], [
        ("200", "成功", "更新界面/提示成功"),
        ("400", "参数或路径非法", "定位字段，保留用户输入"),
        ("404", "资源不存在", "提示刷新列表或返回"),
        ("409", "状态冲突/外部知识库无本地文件", "提示原因，不重试"),
        ("422", "校验失败（如资料范围无内容）", "显示可读原因，允许调整范围"),
        ("500", "服务端异常", "显示可读错误，提供日志/重试"),
    ], [1.0, 2.6, 2.4], 8.5)
    h2(doc, "6.3  内部接口")
    bullet(doc, "Flask → Spring Boot：`POST /api/v1/import/docx`，multipart，返回 ImportResult。")
    bullet(doc, "Flask → LLM：OpenAI 兼容 `POST /v1/chat/completions`，超时和限流由 LlmClient 统一处理。")
    bullet(doc, "exam-ai → Spring Boot：经 Nginx 18082 调用 `/api/v1/decks`、`/api/v1/cards`，写入 MCQ 卡片。")
    bullet(doc, "exam-ai → DeepTutor：`GET /api/knowledge-bases`、`/files` 与原文读取，端口 8001。")
    bullet(doc, "exam-ai → LLM：OpenAI 兼容 `/chat/completions`；配置实时读取 `data/docs/tutor.db` 的 app_settings。")
    bullet(doc, "启动器 → 服务：HTTP 健康检查——后端 `/api/v1/settings`、文档服务 15002、Nginx `/`、exam-ai `/api/health`（要求 service=exam-ai 且 ok）、DeepTutor 3782；结合进程退出码判断。")
    bullet(doc, "P5 → 文件系统：不直接访问磁盘，统一走 Flask 的 open-in-explorer 接口；P5 → exam-ai 直连 18083。")
    h2(doc, "6.4  安全与幂等")
    para(doc, "知识库打开接口必须把路径解析到 `<kb>/raw/` 内，拒绝 `..` 和绝对路径；上传文件名必须经过清洗，禁止目录穿越。导入以 `biz_key` 去重；复习评分使用 `client_req_id` 幂等键，前端同时防重复提交。LLM Key 只在本地配置中保存，日志不输出明文；exam-ai 仅在 127.0.0.1 监听，启动器不把 18083 上的其他服务误判为 exam-ai，也不主动结束外部进程。发布产物附 SHA256SUMS，安装包未签名，需向用户明示。")



def chapter7(doc):
    h1(doc, "7  非功能设计")
    h2(doc, "7.1  性能")
    bullet(doc, "首屏加载：静态资源本地读取，目标 2 秒内可交互（不含 LLM）；启动器全服务就绪约 10–45 秒，完整版首次启动 DeepTutor 约 90–120 秒。")
    bullet(doc, "复习队列：按 user_id + due_date + state 建索引，单次取 20–50 张。")
    bullet(doc, "文档解析：大文件放后台任务，前端轮询进度；单文件建议不超过 50 MB。")
    bullet(doc, "统计查询：按日期范围限制，避免全表扫描；新学按 user_id + event_date 索引聚合。")
    bullet(doc, "AI 出题：10 题约 40–100 秒，约 40–100 秒；前端显示计时/状态，失败可重试；受 LLM 响应速度影响。")
    h2(doc, "7.2  安全")
    bullet(doc, "所有服务默认绑定 127.0.0.1；Nginx 18082 为主入口，exam-ai 直连 18083。")
    bullet(doc, "启动器健康检查校验 exam-ai JSON 载荷；端口被其他程序占用时不误判、不杀外部进程。")
    bullet(doc, "上传文件校验扩展名和 MIME，使用安全文件名；禁止路径穿越。")
    bullet(doc, "LLM Key 掩码显示，不写入日志；外部请求只发送必要上下文；安装包与纯净包不包含 data/ 和开发者 Key。")
    bullet(doc, "知识库 FOLDER/OPEN 仅允许 raw/ 内部路径；exam-ai 失败记录写本地 data/exam-ai/，不包含 Key。")
    bullet(doc, "发布包附 SHA256SUMS 与 GitHub Release digest；安装包未做代码签名，SmartScreen 可能提示未知发布者。")
    h2(doc, "7.3  可靠性与数据备份")
    para(doc, "业务数据是 `data/sqlite/memorylab.db`，文档/新学数据是 `data/docs/tutor.db`；原始教材、教程和图片在 `data/docs/` 下；exam-ai 日志与生成记录在 `data/exam-ai/`；DeepTutor 在 `data/deeptutor/`。备份时应整体复制 `data/`，不要只复制其中一个数据库；旧版 H2 `data/db/` 如需保留迁移来源也应一并备份。")
    para(doc, "启动器关闭时先优雅停止 Spring Boot，让 SQLite 正常关闭，再逆序结束 Nginx、文档、exam-ai、DeepTutor 等子进程并释放端口；强制结束进程可能导致 SQLite 写入未完成。安装版升级/卸载默认保留 data/；MSI 卸载会移除程序文件与快捷方式。")
    h2(doc, "7.4  可维护性与可扩展性")
    bullet(doc, "后端按 Controller/Service/Mapper/Entity 分层，新增业务优先新增 Service，不把 SQL 写进 Controller。")
    bullet(doc, "SQLite 使用幂等 schema.sql；MySQL 开发库使用 Flyway 只追加迁移，数据库变更可追溯。")
    bullet(doc, "文档解析器、LLM 供应商、Embedding 供应商均通过接口/配置替换，避免绑定单一厂商。")
    bullet(doc, "exam-ai 仅依赖 Python 标准库，便于单独打包（PyInstaller onedir）与排查；新增数据源可通过 /api/sources 与 build_document 扩展。")
    bullet(doc, "前端按页面模块拆分，公共请求、弹窗、提示统一封装；新增新学事件通过事件类型扩展，不修改既有表结构。")
    h2(doc, "7.5  兼容性与可移植性")
    para(doc, "目标平台为 Windows 10/11 x64；提供 core/full 两种 MSI，安装到用户目录并创建快捷方式；便携包仍保持解压即用。使用 `data/` 相对目录与 `MEMORYLAB_DATA_DIR` 覆盖数据位置，避免依赖安装路径。Edge 应用窗口作为前端容器，不要求用户安装 Node、系统 Java 或系统 Python；完整版额外包含 DeepTutor 运行时。旧版 H2 数据保留兼容但不再由 1.0.23 启动。")



def chapter8(doc):
    h1(doc, "8  设计决策与风险")
    table(doc, ["决策/风险", "说明", "应对"], [
        ("SQLite 单文件业务库", "安装版/便携版以 SQLite 替代旧 H2；单写入者、跨库不能 JOIN", "单连接/Hikari 单池；备份整体 data/；旧 H2 仅作迁移来源"),
        ("SQLite 写入并发", "文档解析与新学事件写入并发高时可能锁库", "解析任务串行/限流；新学事件短事务；前端本地队列补发"),
        ("服务数量与端口", "Nginx/Spring/Flask/exam-ai/DeepTutor 多进程，端口多", "启动器统一启停与健康检查；端口占用提示；所有服务只监听回环"),
        ("exam-ai 独立进程", "PyInstaller 服务额外占 18083；LLM 长耗时", "健康检查校验 JSON；失败降级且不影响其他功能；40–100 秒提示；失败记录本地"),
        ("LLM 可选", "未配置时 AI 出题/答疑/简化不可用", "核心功能离线可用；界面提示配置；出题前校验模型配置"),
        ("导入原子性", "当前逐条 insert，失败可能部分写入", "补充事务边界；job 状态单独事务；biz_key 去重"),
        ("本地安全", "服务若绑定 0.0.0.0 可能被局域网访问", "统一绑定 127.0.0.1；启动器不误杀外部进程；防火墙仅作第二层"),
        ("知识库路径", "open-in-explorer 可能被滥用", "严格校验 raw/ 内路径；拒绝绝对路径/.."),
        ("MSI 发布与校验", "安装包未签名、体积大；需核对完整性", "core/full 分形态；附 SHA256SUMS 与 Release digest；数据目录保留；提示 SmartScreen"),
        ("素材与许可", "Persona 第三方素材有版权风险；Aphrodite 等第三方有署名/非商业限制", "移除全部 Persona 素材并原创替换；保留 NOTICE/CREDITS；开源代码 MIT；第三方素材单独署名"),
    ], [1.35, 2.85, 2.35], 8.0)
    h2(doc, "8.1  关键设计取舍")
    para(doc, "系统选择“本地优先 + 服务分离”，而不是单体应用。代价是进程多、端口多、备份对象多；收益是文档解析、AI 出题和 LLM 故障不会拖垮复习，每类数据可以使用最合适的存储。1.0.23 进一步用 SQLite 单文件替代旧 H2，降低便携版/安装版的启动与运维成本。")
    para(doc, "卡片和知识点分离，是为了保留教材上下文并支持多卡型；复习流水只追加，是为了统计和 FSRS 参数可重放。文档块按 block_order 存储，是为了在简化、翻译和教程重组时保持图文顺序。exam-ai 作为独立本地服务，通过稳定的 REST 接口写卡，不直接操作业务库，避免绕过业务规则和事务边界。")
    h2(doc, "8.2  后续工作")
    bullet(doc, "为安装包增加代码签名，降低 SmartScreen 提示；评估自动更新通道与回滚。")
    bullet(doc, "继续完善导入链路的事务与失败补偿，保证 note/card/job 状态一致。")
    bullet(doc, "完善 AI 出题的题型扩展（多选/计算/案例分析）与题库质量评估；增加更多自动化测试。")
    bullet(doc, "改进 DeepTutor 首次启动速度与就绪探测；补充 Notebook/图解阅读的自动化 UI 测试。")
    bullet(doc, "在后续版本移除旧 H2 兼容代码与历史 data/db 依赖，并修正界面版本角标等遗留问题。")



def appendix(doc):
    h1(doc, "附录 A  设计文件与代码映射")
    table(doc, ["设计内容", "主要文件"], [
        ("总体架构", "docs/figures/architecture.png、docs/figures/architecture.svg"),
        ("类图", "docs/design-figures/real-class-*.png（含 real-class-exam-ai.png）"),
        ("时序图", "docs/design-figures/seq-*.png（含 seq-exam-ai.png）"),
        ("界面截图", "docs/design-figures/ui-*-real.png（REVIEW/CARDS/STATS/新学/AI 出题）"),
        ("业务后端", "backend/src/main/java/com/memory/；backend/src/main/resources/db/sqlite/schema.sql"),
        ("文档服务", "docs-service/deeptutor/（含 new_learning.py）"),
        ("出题服务", "exam-ai/server.py、exam-ai/README.md"),
        ("前端", "p5/（含 new-learning-monitor.js、tutor-image-viewer.js）"),
        ("启动器与安装", "desktop/win/PortableLauncher.cs、installer/build-msi.ps1、installer/MemoryLab.wxs"),
        ("数据库设计", "docs/数据库存储结构设计.md"),
        ("发布与校验", "docs/RELEASE_NOTES-1.0.23.md、docs/开源发布与SHA256-1.0.23.md、SHA256SUMS.txt"),
    ], [1.7, 4.5], 8.5)
    h1(doc, "附录 B  图表清单")
    para(doc, "类图 6 个：Java 实体、卡片与导入服务、复习统计与设置服务、Python 文档与导师服务、C# 启动器运行时、exam-ai 出题服务。时序图 12 个：上传、提取、简化、生成卡片、复习、统计与新学热力、划线提问、导师图解、批量删除、启动、知识库打开、AI 出题。界面图 5 个：REVIEW、CARDS、STATS 概览、新学热力、AI 出题实际截图。")
    para(doc, "以上图表由 `figs/design_figs.py`、`figs/design_figs_real.py`、`figs/svg_arch_layered.py` 生成 SVG，再由 Edge 无头模式转为 PNG；界面截图由 1.0.23 实际运行界面采集；文档中的图号与正文引用一致。")


def enable_field_updates(doc):
    settings = doc.settings.element
    update = settings.find(qn("w:updateFields"))
    if update is None:
        update = OxmlElement("w:updateFields")
        update.set(qn("w:val"), "true")
        anchor = None
        for tag in (
            "w:hdrShapeDefaults", "w:footnotePr", "w:endnotePr", "w:compat",
            "w:docVars", "w:rsids", "w:mathPr", "w:themeFontLang",
            "w:clrSchemeMapping", "w:shapeDefaults", "w:decimalSymbol", "w:listSeparator",
        ):
            anchor = settings.find(qn(tag))
            if anchor is not None:
                break
        if anchor is not None:
            anchor.addprevious(update)
        else:
            settings.append(update)
    else:
        update.set(qn("w:val"), "true")


def build():
    doc = Document()
    enable_field_updates(doc)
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
