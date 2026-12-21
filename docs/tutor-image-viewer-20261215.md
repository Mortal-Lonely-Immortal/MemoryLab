# 导师生成图片查看器：拖动 + 滚轮缩放

日期：2026-12-15  
范围：`p5` 中 AI 导师输出里的生成图和 HTML/SVG 图解

## 问题

AI 生成的图片插入导师回答后：

- 只能按固定 `max-height: 520px` 展示
- 点击只能开新标签页
- 不能拖动查看局部
- 不能用滚轮放大缩小

## 实现

### 新增模块

`p5/tutor-image-viewer.js`

提供 `window.TutorImageViewer`：

- 点击 `.dt-msg-figure img` 打开全屏查看器
- 查看器支持：
  - 鼠标按住拖动平移
  - 滚轮向上放大、向下缩小
  - 以鼠标位置为缩放中心
  - `+` / `−` 按钮
  - `FIT 复位`
  - `CLOSE 关闭`
  - 双击复位
  - `Esc` 关闭，`+` / `-` / `0` 快捷键
- HTML/SVG 图解：通过按钮 `ZOOM 放大查看` 打开同一个查看器
- 缩放范围：25% ~ 800%
- 纯状态函数通过 `_test` 导出，便于 Node 单元测试

### 接入

`p5/deeptutor.js`

- `chatImageFigureHtml()` 增加：
  - `data-caption`
  - 鼠标提示：“点击放大 · 拖动平移 · 滚轮缩放”
- `tutorFigureHtml()` 的 HTML 图解增加：
  - `data-caption`
  - `ZOOM 放大查看` 按钮
- 点击事件由 `TutorImageViewer` 在捕获阶段处理，阻止图片链接跳转

`p5/deeptutor.css`

- 新增 `.dt-iv*` 查看器样式
- 生成图 `cursor: zoom-in`
- 查看器工具栏、放大指示、拖动状态、响应式布局
- 提示文字 `dt-media-tip`

`p5/index.html`

- 在 `deeptutor.js` 前加载 `tutor-image-viewer.js`
- 缓存版本更新到 `20261215a`

## 单元测试

文件：`tests/tutor-image-viewer.test.js`

运行：

```text
node --test tests/tutor-image-viewer.test.js
```

结果：

```text
tests 8
pass 8
fail 0
```

覆盖：

- 缩放边界 clamp
- 滚轮方向（向上放大、向下缩小）
- 极大滚轮 delta 限制
- 以鼠标为中心缩放后，鼠标下的内容点保持不动
- 最大/最小缩放边界
- 拖动平移不改变缩放
- 复位状态
- 百分比显示

## 浏览器集成验证

无头 Edge + Puppeteer 验证结果：

```text
点击生成图 → 查看器打开，标题正确，图片加载
滚轮向上 → 缩放 147%
拖动 → transform 从 translate(0,0) 变为 translate(110px,55px)
FIT → 100% + translate(0,0)
关闭 → 查看器关闭
HTML 图解按钮 → 打开 HTML 查看器
JS 错误：0
```

截图：

- `docs/screenshots/tutor-image-viewer.png`

## 使用方式

1. 刷新页面
2. 点击导师输出中的生成图
3. 在查看器里按住鼠标拖动
4. 滚动滚轮缩放
5. 双击或点 FIT 复位
6. Esc 或 CLOSE 关闭

HTML/SVG 图解点击 `ZOOM 放大查看`。

## 2026-12-16 修复：HTML 图解放大后仍不完整

### 现象

点击 `ZOOM 放大查看` 后，看到的仍是被滚动条裁掉一部分的图，只有画布左上区域；与消息里显示的“不完整图片”一致。

### 根因

这次的对象不是 `<img>` 生成图，而是 HTML/SVG 图解（消息下方有 `ZOOM 放大查看`、`SAVE TO NOTEBOOK 保存到笔记` 两个按钮，走 `tutorFigureHtml()` 的 HTML 分支）：

- 图解按固定 `1200 × 800` 画布生成（SVG 固定宽高，或 `.canvas / .wrap { width:1200px; height:800px }`）。
- 消息内的 iframe 原为 `width:100%; height:520px`，画布不缩放，于是出现内部滚动条，只看到左上角。
- 查看器的 HTML iframe 原为 `min(92vw,1240px) × min(78vh,760px)`，在常见窗口高度下仍小于 `1200 × 800`；它只是把同一个固定画布放进另一个视口，所以放大后仍不完整。
- 纯 `<img>` 生成图走的是另一条适配链路，本身能完整显示。

### 修复

- 消息内 HTML 图解：外层改为 `3:2` 画布容器，iframe 固定逻辑尺寸 `1200 × 800`，按容器宽度用 `transform: scale()` 整体缩放；`ResizeObserver` / `resize` 重新计算，内部 `overflow:hidden`，不再出现内部滚动条。
- 查看器 HTML 分支：iframe 固定 `1200 × 800`，由 `fitScale()` 计算初始适配比例；初始 `100%` 即完整图解；滚轮缩放、拖动平移、`FIT 复位` 与双击复位保持可用。
- 查看器 iframe 使用 `box-sizing: content-box`，避免 1px 边框把内部视口压成 `1198 × 798`、裁掉底部 2px。
- 图片 `<img>` 分支的适配逻辑保持不变。

### 验证

单元测试新增 `fitScale` 用例：

```text
tests 11
pass 11
fail 0
```

无头 Edge E2E 覆盖当前 SVG 图解、旧 `.canvas` 图解、图片分支：

```text
消息内画布：iframe 与 738×492 容器完全重合，无滚动条
查看器：iframe 1187×792 完整落在 1366×818 舞台内，初始 100%
iframe 内部视口：1200×800；scrollWidth/Height：1200×800
四角测试：TOP-LEFT / TOP-RIGHT / BOTTOM-LEFT / BOTTOM-RIGHT 全部可见
滚轮放大：100% → 133%；FIT：回到 100% 且完整落在舞台内
旧 .canvas 图解：同样完整
图片 <img>：900×460 在舞台内完整适配
RESULT: PASS
```
