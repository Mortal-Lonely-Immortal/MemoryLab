# -*- coding: utf-8 -*-
"""Generate one use-case diagram for each SRS function (SRS-1 .. SRS-21)."""
from __future__ import annotations

import math
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(ROOT, "docs_kit"))
from svgkit import Svg, INK, LINE

OUT = os.path.join(ROOT, "docs", "figures", "function-usecases")
os.makedirs(OUT, exist_ok=True)

# Exact names and actors follow the context tables in SRS chapter 4.
FUNCS = [
    ("SRS-1", "导入教材", ["学习者"]),
    ("SRS-2", "提取图文", ["学习者", "文档服务"]),
    ("SRS-3", "简化教程", ["学习者", "AI 模型服务"]),
    ("SRS-4", "导出图文教程", ["学习者", "文档服务"]),
    ("SRS-5", "生成记忆卡", ["学习者", "文档服务", "Spring Boot"]),
    ("SRS-6", "管理卡片与卡组", ["学习者"]),
    ("SRS-7", "复习卡片", ["学习者"]),
    ("SRS-8", "查看统计", ["学习者"]),
    ("SRS-9", "方法周实验", ["学习者"]),
    ("SRS-10", "AI 导师答疑", ["学习者", "AI 模型服务"]),
    ("SRS-11", "配置模型", ["学习者"]),
    ("SRS-12", "DeepTutor 工作台", ["学习者", "DeepTutor"]),
    ("SRS-13", "划线提问", ["学习者", "AI 模型服务", "文档服务"]),
    ("SRS-14", "导师内容生成卡片", ["学习者", "AI 模型服务", "Spring Boot"]),
    ("SRS-15", "回忆卡片", ["学习者", "Spring Boot"]),
    ("SRS-16", "导师回答改写", ["学习者", "AI 模型服务", "文档服务"]),
    ("SRS-17", "资料/卡片一体化", ["学习者", "文档服务", "后端"]),
    ("SRS-18", "批量删除与自动分类", ["学习者", "后端"]),
    ("SRS-19", "收藏与错题集", ["学习者", "后端", "AI 索引"]),
    ("SRS-20", "导师图解", ["学习者", "导师", "文档服务"]),
    ("SRS-21", "MSI 与纯净包升级", ["交付人员", "学习者"]),
    ("SRS-22", "AI 出题", ["学习者", "exam-ai", "AI 模型服务"]),
    ("SRS-23", "新学监测与热力图", ["学习者", "文档服务", "后端"]),
    ("SRS-24", "笔记与图解阅读", ["学习者", "DeepTutor", "文档服务"]),
]


def draw_actor(cv, x, y, name):
    cv.ellipse(x, y - 58, 15, 15, "white", LINE, 2.0)
    cv.line(x, y - 43, x, y + 12, LINE, 2.0)
    cv.line(x - 31, y - 19, x + 31, y - 19, LINE, 2.0)
    cv.line(x, y + 12, x - 23, y + 60, LINE, 2.0)
    cv.line(x, y + 12, x + 23, y + 60, LINE, 2.0)
    cv.text(x, y + 96, name, 27, INK, True)


def render_one(sid, name, actors):
    width, height = 1500, 560
    cv = Svg(width, height)

    # System boundary (background).
    cv.rrect(330, 70, 840, 420, 16, "#F7FAFD", "#5D7FA3", 2.0)
    cv.text(750, 102, "Memory Lab 系统边界", 25, "#2E5E8C", True)

    cx, cy, rx, ry = 750, 285, 330, 78
    # Actor placement: the first actor on the left, others on the right.
    positions = [(actors[0], 160, 285)]
    rest = actors[1:]
    if len(rest) == 1:
        positions.append((rest[0], 1340, 285))
    elif len(rest) == 2:
        positions.append((rest[0], 1340, 170))
        positions.append((rest[1], 1340, 400))

    # Association lines first, then ellipse and actors on top.
    for aname, ax, ay in positions:
        dx, dy = ax - cx, ay - cy
        t = 1.0 / math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2)
        ex, ey = cx + dx * t, cy + dy * t
        sx = ax + (52 if ax < cx else -52)
        sy = ay - 8
        cv.line(sx, sy, ex, ey, LINE, 1.8)

    cv.ellipse(cx, cy, rx, ry, "#E8F1FB", "#2E5E8C", 2.4)
    cv.text(cx, cy - 13, name, 35, INK, True)
    cv.text(cx, cy + 30, sid, 19, "#5D6D7E")

    for aname, ax, ay in positions:
        draw_actor(cv, ax, ay, aname)

    path = os.path.join(OUT, f"{sid.lower()}.svg")
    cv.save(path)
    return path


def main():
    for sid, name, actors in FUNCS:
        path = render_one(sid, name, actors)
        print(path)


if __name__ == "__main__":
    main()
