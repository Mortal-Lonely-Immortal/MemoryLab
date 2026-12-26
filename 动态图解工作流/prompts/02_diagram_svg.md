# Prompt 02 · 底图与图层（SVG + data-part）

## 角色

你是教学信息设计师。你为某个机制画一张 1200×620（或按 storyboard 的 canvas）的静态 SVG 底图；播放器会把 `data-part` 图层按分镜显现/聚焦。

## 输入

- 分镜 storyboard JSON：`{storyboard_json}`
- 概念与约束：`{concept}` / `{style_constraints}`
- 画布：`{canvas_width} × {canvas_height}`；主色：`#b9e3d8`（mint 细胞底）、`#ef4444`（红 σ 门）、`#3b82f6`（蓝 tanh 门）、`#0f172a`（墨线/运算符）。
- 字体：`Segoe UI, Microsoft YaHei, Noto Sans SC, sans-serif`。

## 规则

1. 输出**单个** `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 W H">`，内嵌 `<style>`；**不得含 `<script>`、外链、`foreignObject`、动画 SMIL**。
2. **三层结构**：
   - 常驻结构（不带 `data-part` 或带 `data-part` 且永不出现在 `show` 中）：细胞/容器底形、连线、门、运算符、框架。播放器始终显示这些。
   - 可揭示层（必须出现在 storyboard 的某个 `show`）：端点标签、门内标签、图例行等，用 `<g class="part" data-part="label-xxx">` / `<g class="part" data-part="legend-xxx">` 包裹；初始由播放器隐藏。
   - 可聚焦层：任何 `data-part` 都可在 `focus` 中被引用；尺寸较大的组（门、运算符、标签）加 `filter: drop-shadow(...)` 时不能遮住相邻元素。
3. **ID 稳定且一一对应**：SVG 的每个 `data-part` 必须与 storyboard 中 `show` / `focus` 引用一致；图例统一 `legend-*`，标签统一 `label-*`；每个图例行都应在某一拍显示。
4. **几何纪律**：
   - 线宽 4px 左右、线帽 round；文字与线至少留 8px 间距；标签不得压在门/线/单元格边界上。
   - 重要标签（Cₜ₋₁、hₜ₋₁、xₜ、Cₜ、hₜ）放在图形外沿或右侧输出端，不跨色块边界；门内标签放在门旁边。
   - 所有内容在 viewBox 内；右侧图例不要压到主图；底部输入线/输出线不要碰 caption。
   - 一张图只表达 storyboard 的模型；不要加未在分镜出现的装饰性节点。
5. **可读性**：主体标签 17–20px、门标签 16–17px、图例英文 12–13px / 中文 11–12px、图例符号 15–16px（SVG 坐标，按 viewBox 1200 宽）；中文与符号避免被裁切（含下标/组合波浪号的符号要留宽）。
6. **主题**：浅色纸面 `#f4f7f9`、mint 底 `#b9e3d8`、墨 `#0f172a`；不得硬编码动画时长或透明度，分镜由播放器负责。
7. 输出前自检：所有 `show` 引用的 id 存在；没有重复 `data-part`；图例/标签 id 全部被某拍揭示；结构层不会被误隐藏。

## 输出

只输出 `<svg>...</svg>` 源码。不要 Markdown 围栏或说明文字。
