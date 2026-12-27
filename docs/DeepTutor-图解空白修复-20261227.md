# DeepTutor「FIGURE 图解」空白卡片：原因与修复（2026-12-27）

## 症状

DeepTutor CHAT 里带 `[[FIGURE:1]]` 的导师回答，图解卡片只显示一块 1200×800 左右的浅灰空白，下方 caption、`ZOOM 放大查看`、`SAVE TO NOTEBOOK 保存到笔记` 和正文都正常。卡片位于「白话译文」内时同样发生。

## 排查结论

1. **图解内容本身正常**：直接调用 `/api/tutor/visualize` 拿到了与截图同主题、同 caption 风格的自包含 HTML（内联 SVG）。该 HTML 用 Edge headless 直接打开、或去掉 iframe 后渲染，都能完整显示（1D/2D/3D 交叉相关示意图）。
2. **问题出在前端的显示容器**：`p5/deeptutor.js` 的 `tutorFigureHtml` 把一个 `sandbox=""`、带 CSP `<meta>`、`loading="lazy"` 的 `srcdoc` iframe 按 1200×800 逻辑尺寸塞进 3:2 画布，再用 CSS `transform: scale(width/1200)` 缩放。按该 wrapper 原样重放时，同一份 HTML 也会复现「只有灰底和 caption」的空白；它依赖 iframe 首帧/懒加载与多次 `paintChat()` 重绘的时序，在 Edge 里不可靠。
3. 同时观察到两个放大问题的因素：
   - `/api/tutor/visualize` 的规划模型有时返回空 `figures`（本次实测 8 次中 6 次为空），前端靠最多 3 次重试兜底；
   - 恢复历史会话时，旧回答的 `[[FIGURE:n]]` 占位会一直停在 `FIGURE n generating`；一条回答含 `[[FIGURE:1]]`、`[[FIGURE:2]]` 而规划器只返回 1 张图时，第 2 个槽也永远不消失。图表本身是会话内的临时层，不随聊天记录入库，因此刷新后旧图不会恢复（需重新生成或事先保存到笔记）。

## 修复

- **`p5/deeptutor.js`**
  - 新增 `svgFigureFromHtml`：对单个内联 SVG、无外层 HTML 布局的图解，直接提取 SVG，补上逻辑 `width`/`height`（避免 `<img>` 默认退化成 225×150 内在尺寸），以 `data:image/svg+xml;base64,...` 的 `<img>` 渲染；画布 `aspect-ratio` 按 `viewBox` 设置，不再依赖 iframe 缩放。
  - 多 SVG、SVG 外还有 HTML 布局、SVG 内含脚本/`foreignObject` 或依赖外层 `<style>` 的 class 时，降级为 `sandbox=""` + CSP 的 `srcdoc` iframe，但去掉 `loading="lazy"`，改为立即加载。
  - ZOOM 弹层与「已保存图解」打开时优先走图片查看器（`kind: 'image'`）。
  - 恢复会话时，历史消息标记 `figureState: 'done'`，不再留下旧的 `generating` 占位；最新一条带图回答仍会自动重新规划。
  - 规划结束后清掉没被填充的占位槽（含只返回一张图的双标记回答）。
- **`p5/tutor-image-viewer.js`**：点击图解画布/`ZOOM` 时，若卡片内是 `.dt-figure-img`，以图片方式打开缩放查看器。
- **`p5/deeptutor.css`**：新增 `.dt-figure-html .dt-figure-img`（100% 宽高、`object-fit: contain`）。
- **缓存版本**：`deeptutor.js?v=20261227b`、`deeptutor.css?v=20261227a`、`tutor-image-viewer.js?v=20261227a`。
- 已同步到正在运行的便携树 `desktop/dist/MemoryLab-1.0.15-win64/app/`（仅替换 `p5` 对应文件，不重启服务）。

## 验证

- `node --check p5/deeptutor.js`、`node --check p5/tutor-image-viewer.js` 通过；`node --test tests/tutor-image-viewer.test.js` 11/11 通过。
- 用 CDP 驱动 headless Edge 打开真实应用 `http://127.0.0.1:18082/#dt-tutor`，恢复会话并等待最新回答自动生成图解：
  - 新脚本 `deeptutor.js?v=20261227b`、`tutor-image-viewer.js?v=20261227a` 已加载；
  - 卡片为 `.dt-figure-html.dt-figure-svg`，其中只有 `<img class="dt-figure-img" src="data:image/svg+xml;base64,...">`，无 iframe；`img.complete=true`、`naturalWidth=1200`、`naturalHeight=800`，卡片内显示 1015×677，截图可见激活函数三栏图；
  - 点击画布后 `#dt-image-viewer.is-open` 打开，`.dt-iv-img` 以 1200×800 完整显示，标题为图注；
  - 恢复会话的旧占位数量为 0；无 console error / exception / network failure。
- 说明：旧版「复杂 HTML」图（如 `fig_4.html`：多个小 SVG + HTML 文本布局）走 iframe 降级路径，本次只做了语法检查，未单独截图验证；新规划器输出均为单 SVG 文档，走 `<img>` 主路径。

## 尚未覆盖

- 本轮没有重新构建 MSI；已发布的 `1.0.25` 两个 MSI 内仍是旧前端，需等下一次重建/新版本才携带本修复。运行中的便携树已更新，**刷新页面（F5）**即可加载新前端；刷新前建议先把要保留的图解点 `SAVE TO NOTEBOOK`，因为临时图解/白话译文不会随历史恢复。
- 未在用户当前的 Edge 窗口上直接操作验证（UA 审批超时），以上为同版本 Edge 159 的 headless 真实应用验证。
