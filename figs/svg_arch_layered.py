# -*- coding: utf-8 -*-
"""Memory Lab 平台架构图（1.0.23：MSI 启动器 + exam-ai + SQLite）。"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "docs_kit"))
from svgkit import Svg, BLUE, GREEN, PURPLE, ORANGE, RED, GREY, INK, LINE

FIG = os.path.join(os.path.dirname(__file__), "..", "docs", "figures")
os.makedirs(FIG, exist_ok=True)


def card(cv, x, y, w, h, title, sub=None, color=BLUE, fs=20, sub_fs=14):
    fill, edge, ink = color
    cv.rrect(x, y, w, h, 8, "white", edge, 1.5)
    if sub:
        cv.text(x + w / 2, y + h / 2 - 12, title, fs, ink, True)
        cv.text(x + w / 2, y + h / 2 + 16, sub, sub_fs, "#5D6D7E")
    else:
        cv.text(x + w / 2, y + h / 2, title, fs, ink, True)


def arrow(cv, pts, color=LINE, sw=1.5, dash=None):
    cv.polyline(pts, color, sw, dash=dash)
    x1, y1 = pts[-2]
    x2, y2 = pts[-1]
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy) or 1
    ux, uy = dx / n, dy / n
    px, py = -uy, ux
    p1 = (x2 - ux * 9 + px * 4.5, y2 - uy * 9 + py * 4.5)
    p2 = (x2 - ux * 9 - px * 4.5, y2 - uy * 9 - py * 4.5)
    cv.polygon([(x2, y2), p1, p2], color, color, 1.0)


def band(cv, x, y, w, h, label, fill, edge):
    cv.rrect(x, y, w, h, 10, fill, edge, 1.3)
    cv.text(x + 18, y + 24, label, 18, edge, True, anchor="lm")


def main():
    cv = Svg(1840, 1060)

    band(cv, 180, 30, 1280, 135, "客户端  Windows 10 / 11 x64", "#F4F8FD", "#6F9BC3")
    band(cv, 180, 190, 1280, 380, "本地服务  127.0.0.1（启动器统一启停 + 健康检查）", "#F4FAF7", "#5E9A7C")
    band(cv, 180, 600, 1280, 300, "本地数据  data/（安装版位于安装目录 data/）", "#F8F5FC", "#8B78A8")

    for y, h, text, color in [
        (30, 135, "客户端", "#2E5E8C"),
        (190, 380, "本地服务", "#3F7A5E"),
        (600, 300, "本地数据", "#6A5691"),
    ]:
        cv.rect(20, y, 140, h, "white", color, 1.3)
        cv.text(90, y + h / 2, text, 22, color, True)

    # client
    card(cv, 230, 72, 380, 74, "Edge 应用窗口", "P5 / P3 单页应用", BLUE, 20)
    card(cv, 760, 72, 620, 74, "MemoryLabNext10.exe  C# 启动器（MSI / 便携）", "启动 / 停止 / 健康检查 / 更新", GREY, 18, 13)

    # local services
    card(cv, 640, 230, 420, 68, "Nginx :18082", "P5/P3 静态页 + 反向代理", ORANGE, 20, 13)
    card(cv, 205, 380, 300, 96, "Spring Boot :18081", "卡片 / 复习 / 统计 / 方法", GREEN, 19, 13)
    card(cv, 540, 380, 300, 96, "Flask :15002", "文档 / 导师 / 新学 / OCR", ORANGE, 19, 13)
    card(cv, 875, 380, 260, 96, "exam-ai :18083", "AI 出题 · 卷式选择题", GREEN, 19, 13)
    card(cv, 1170, 380, 260, 96, "DeepTutor :3782/:8001", "可选全科工作台", GREY, 17, 13)

    # external LLM
    cv.rrect(1500, 355, 290, 100, 8, "#FBEBE8", "#A8564A", 1.5)
    cv.text(1645, 388, "LLM API", 20, "#5E2419", True)
    cv.text(1645, 420, "OpenAI 兼容，可选", 14, "#8A5A50")

    # data
    card(cv, 205, 690, 280, 88, "SQLite 业务库", "data/sqlite/memorylab.db", PURPLE, 18, 12)
    card(cv, 520, 690, 280, 88, "SQLite 文档库", "data/docs/tutor.db", PURPLE, 18, 12)
    card(cv, 835, 690, 255, 88, "uploads / tutorials", "教材 / 教程 / 图片", PURPLE, 17, 12)
    card(cv, 1125, 690, 255, 88, "data/exam-ai", "日志 / 生成记录", PURPLE, 18, 12)
    card(cv, 1235, 845, 290, 70, "data/deeptutor", "独立工作区", PURPLE, 17, 13)
    card(cv, 205, 845, 480, 70, "旧版 data/db（H2）", "仅升级兼容/迁移，1.0.23 运行时不启动 H2", GREY, 16, 12)

    # launcher -> local band
    cv.line(1070, 146, 1070, 190, "#7F8C8D", 1.5, dash="9 7")
    cv.label(1145, 169, "启动 / 停止 / 健康检查", 13, "#7F8C8D")

    # browser -> nginx
    arrow(cv, [(470, 146), (470, 180), (780, 180), (780, 230)], LINE, 1.6)
    cv.label(600, 170, "打开页面 127.0.0.1:18082", 13, "#5D6D7E")

    # browser -> exam-ai directly (P5 calls 18083 directly, not through Nginx)
    arrow(cv, [(520, 146), (520, 165), (1005, 165), (1005, 380)], "#2E7D5A", 1.5, dash="8 6")
    cv.label(1005, 350, "AI 出题直连 :18083", 13, "#2E7D5A")

    # nginx -> services
    for x in (355, 690, 1005, 1300):
        arrow(cv, [(850, 298), (850, 325), (x, 325), (x, 380)], LINE, 1.4)
    cv.label(850, 316, "反向代理", 13, "#5D6D7E")

    # flask / exam-ai -> llm
    arrow(cv, [(840, 420), (900, 420), (900, 320), (1500, 320), (1500, 355)], "#A8564A", 1.4, dash="9 7")
    arrow(cv, [(1135, 430), (1210, 430), (1210, 300), (1500, 300), (1500, 355)], "#A8564A", 1.4, dash="9 7")
    cv.label(1430, 310, "HTTPS", 13, "#A8564A")

    # launcher dashed to exam-ai / deep tutor? (single band dashed line sufficient)

    # services -> stores
    arrow(cv, [(300, 476), (300, 650), (345, 650), (345, 690)], LINE, 1.4)
    arrow(cv, [(640, 476), (640, 650), (660, 650), (660, 690)], LINE, 1.4)
    arrow(cv, [(760, 430), (760, 650), (960, 650), (960, 690)], LINE, 1.4)
    arrow(cv, [(1010, 476), (1010, 610), (1250, 610), (1250, 690)], LINE, 1.4)
    arrow(cv, [(1300, 476), (1300, 610), (1380, 610), (1380, 845)], LINE, 1.4)
    # exam-ai reads tutor.db (LLM config) and reads KB through DeepTutor :8001
    arrow(cv, [(1005, 476), (1005, 650), (660, 650), (660, 690)], "#2E7D5A", 1.3, dash="6 5")
    cv.label(760, 676, "读 tutor.db 模型配置", 12, "#2E7D5A")
    cv.text(1005, 560, "写卡：经 Nginx → Spring Boot :18081", 12, "#2E7D5A", anchor="lm")
    cv.text(1005, 582, "知识库：DeepTutor :8001", 12, "#2E7D5A", anchor="lm")

    # legend
    lx, ly = 1495, 600
    cv.rrect(lx, ly, 295, 240, 8, "#FBFCFF", "#B7C3CF", 1.2)
    cv.text(lx + 18, ly + 26, "图例", 18, "#34495E", True, anchor="lm")
    cv.line(lx + 18, ly + 56, lx + 78, ly + 56, LINE, 1.5)
    cv.text(lx + 88, ly + 56, "本地 HTTP / 调用", 13, "#5D6D7E", anchor="lm")
    cv.line(lx + 18, ly + 92, lx + 78, ly + 92, "#A8564A", 1.5, dash="9 7")
    cv.text(lx + 88, ly + 92, "HTTPS / 可选", 13, "#5D6D7E", anchor="lm")
    cv.line(lx + 18, ly + 128, lx + 78, ly + 128, "#7F8C8D", 1.5, dash="9 7")
    cv.text(lx + 88, ly + 128, "启动器控制", 13, "#5D6D7E", anchor="lm")
    cv.line(lx + 18, ly + 164, lx + 78, ly + 164, "#2E7D5A", 1.5, dash="8 6")
    cv.text(lx + 88, ly + 164, "浏览器直连 exam-ai", 13, "#5D6D7E", anchor="lm")
    cv.text(lx + 18, ly + 205, "所有本地服务只监听 127.0.0.1", 12, "#5D6D7E", anchor="lm")

    cv.save(os.path.join(FIG, "architecture.svg"))
    print(os.path.join(FIG, "architecture.svg"))


if __name__ == "__main__":
    main()
