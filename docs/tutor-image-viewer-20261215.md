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
