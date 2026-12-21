#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate WiX installer artwork and license RTF for Memory Lab."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

ICON = ASSETS / "MemoryLab.ico"
if not ICON.exists():
    src = ROOT.parent / "desktop" / "dist" / "MemoryLab-1.0.15-win64" / "MemoryLab.ico"
    ICON.write_bytes(src.read_bytes())

FONT_LATIN = r"C:\Windows\Fonts\bahnschrift.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
FONT_CJK = r"C:\Windows\Fonts\msyhbd.ttc"
FONT_CJK_REG = r"C:\Windows\Fonts\msyh.ttc"


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


def gradient(w, h, top=(6, 12, 28), bottom=(12, 34, 63)):
    img = Image.new("RGB", (w, h), top)
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        for x in range(w):
            px[x, y] = c
    return img


def draw_banner():
    w, h = 493, 58
    img = gradient(w, h, (5, 10, 24), (11, 33, 62))
    d = ImageDraw.Draw(img)
    # accents
    d.rectangle([0, h - 5, w, h], fill=(27, 87, 255))
    d.polygon([(0, 0), (168, 0), (140, h), (0, h)], fill=(7, 27, 66))
    d.polygon([(0, 0), (14, 0), (0, h)], fill=(240, 65, 127))
    d.text((24, 8), "MEMORY LAB", font=font(FONT_LATIN, 25), fill=(244, 250, 255))
    d.text((25, 35), "记忆实验室", font=font(FONT_CJK, 15), fill=(161, 219, 255))
    d.text((346, 19), "SETUP", font=font(FONT_BOLD, 20), fill=(53, 209, 232))
    d.line([(336, 12), (336, 46)], fill=(47, 113, 180), width=1)
    img.save(ASSETS / "banner.bmp", "BMP")


def draw_dialog():
    w, h = 493, 312
    img = gradient(w, h, (4, 9, 22), (10, 34, 66))
    d = ImageDraw.Draw(img)
    # geometric arcs / slashes
    d.ellipse([290, -90, 620, 260], outline=(22, 64, 124), width=2)
    d.ellipse([330, -50, 580, 220], outline=(18, 52, 100), width=1)
    for i in range(7):
        x = 352 + i * 22
        d.line([(x, 0), (x - 55, 250)], fill=(15 + i * 3, 43 + i * 5, 82 + i * 8), width=1)
    d.rectangle([0, 0, 9, h], fill=(240, 65, 127))
    d.rectangle([0, h - 8, w, h], fill=(27, 87, 255))
    # icon
    try:
        ico = Image.open(ICON).convert("RGBA")
        ico = ico.resize((64, 64), Image.LANCZOS)
        img.paste(ico, (32, 34), ico)
    except Exception:
        pass
    d.text((34, 112), "MEMORY LAB", font=font(FONT_LATIN, 43), fill=(246, 251, 255))
    d.text((37, 164), "记忆实验室", font=font(FONT_CJK, 26), fill=(109, 211, 255))
    d.text((37, 208), "FOCUS  ·  RECALL  ·  MASTERY", font=font(FONT_LATIN, 13), fill=(178, 205, 229))
    d.text((37, 252), "本地优先的学习工作台", font=font(FONT_CJK_REG, 14), fill=(132, 160, 190))
    d.text((37, 277), "focused reading · spaced repetition · AI tutor", font=font(FONT_LATIN, 11), fill=(86, 117, 151))
    img.save(ASSETS / "dialog.bmp", "BMP")


def rtf_escape(text):
    out = []
    for ch in text:
        if ch == "\\":
            out.append("\\\\")
        elif ch == "{":
            out.append("\\{")
        elif ch == "}":
            out.append("\\}")
        elif ch == "\n":
            out.append("\\par\n")
        elif ord(ch) < 128:
            out.append(ch)
        else:
            n = ord(ch)
            if n > 32767:
                n -= 65536
            out.append("\\u%d?" % n)
    return "".join(out)


def make_license():
    blocks = [
        ("b", "Memory Lab 记忆实验室 — 软件许可与使用说明", 26),
        ("", "版本 1.0.23  ·  2026-12-21", 18),
        ("b", "一、MIT 许可证", 21),
        ("", "Memory Lab 源代码采用 MIT License。", 19),
        ("", "Copyright (c) 2026 Mortal-Lonely-Immortal", 18),
        ("", "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \"Software\"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:", 17),
        ("", "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.", 17),
        ("", "THE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.", 17),
        ("b", "二、第三方组件与素材", 21),
        ("", "本软件包含或参考了多个开源项目，原仓库地址与许可证见安装目录中的 NOTICE、THIRD_PARTY_NOTICES.md 与 README 的「致谢与开源项目」。", 18),
        ("", "重要提示：PyMuPDF / MuPDF 采用 AGPL-3.0；Umi-OCR（MIT）、RapidOCR（Apache-2.0）、DeepTutor（Apache-2.0）、OpenUI（MIT）、RhineLabUI（MIT）、Three.js（MIT）、KaTeX（MIT）、Mermaid（MIT）、ECharts（Apache-2.0）等分别遵循各自许可证。", 18),
        ("b", "三、独立项目与视觉风格声明", 21),
        ("", "Memory Lab 是独立项目，与 ATLUS / SEGA 无关联、未获其背书。界面采用黑/红/米白纸片与蓝白波浪等原创视觉语言，风格灵感来自 P5/P3 风格；P5/P3 仅为黑/白主题的风格代号。自 1.0.23 起，安装包不再包含 Persona 5 / Persona 5 Royal / Persona 3 / Persona 3 Reload 的任何美术、Logo、字体、音乐或其它第三方素材；此前使用的 P5R-CallingCard 素材、KoreanKRSM 字体、P3RE 波浪与 P5 风格星纹/纸张纹理已移除并替换为原创素材。详见安装目录的 NOTICE、p5/assets/CREDITS.md；如你是权利人并认为仍有素材需要移除，请通过 GitHub issue 联系。", 18),
        ("b", "四、本地数据与网络", 21),
        ("", "Memory Lab 是本地单用户应用：卡片、复习记录、文档、知识库与设置保存在安装目录下的 data 目录（或便携版 data 目录）。安装包不包含个人 data 目录；卸载默认保留用户数据，请按需备份或手动删除。软件仅在本地启动服务，除你配置的 AI 接口外不主动上传学习数据。", 18),
        ("b", "五、安装与卸载", 21),
        ("", "本 MSI 默认按当前用户安装（无需管理员权限），默认目录为 %LocalAppData%\\Programs\\MemoryLab。安装完成后，通过开始菜单或桌面快捷方式启动；可在 Windows「设置 → 应用」中卸载。", 18),
        ("", "完整文档与更新：https://github.com/Mortal-Lonely-Immortal/MemoryLab", 18),
    ]
    parts = [
        r"{\rtf1\ansi\ansicpg936\deff0",
        r"{\fonttbl{\f0\fnil\fcharset134 Microsoft YaHei;}{\f1\fmodern\fcharset0 Consolas;}}",
        r"\viewkind4\uc1\pard\f0\fs20 ",
    ]
    for style, text, size in blocks:
        bold = r"\b " if style == "b" else r"\b0 "
        parts.append(r"\pard\sa120\sl280\slmult1\f0\fs%d %s%s\par " % (size, bold, rtf_escape(text)))
    parts.append("}")
    (ASSETS / "License.rtf").write_text("".join(parts), encoding="ascii", errors="ignore")


if __name__ == "__main__":
    draw_banner()
    draw_dialog()
    make_license()
    print("assets written:", [p.name for p in sorted(ASSETS.iterdir())])
