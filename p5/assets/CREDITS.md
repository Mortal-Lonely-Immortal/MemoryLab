# 开场影像素材署名 · Opening Film Credits

## 大理石胸像 · `aphrodite.glb`

- **作品**：Aphrodite（阿佛洛狄忒）
- **年代 / 材质**：Roman copy of a Greek sculpture by Praxiteles，2nd century；Stone, Marble；50 × 34 × 24 cm
- **收藏**：The Usher Gallery, Lincoln（英国林肯市乌舍美术馆）
- **扫描**：2013 年，Creaform Go!SCAN 3D
- **来源**：Three D Scans（<https://threedscans.com/lincoln/aphrodite/>），由 Oliver Laric 于 2012 年发起的免费三维扫描档案
- **用途**：仅用于本项目非商业性的开场影像与说明文档，并在此标注出处。
- **加工**：原始 STL（约 69 万三角面）经焊接、`meshoptimizer` 精简到约 11 万三角面、重算平滑法线、烘正朝向并居中后导出为 GLB。1.0.20/1.0.21 的成片由独立的离线电影渲染器 `film-src/`（three.js r160 + 自写 HDR 后期）离线渲染：程序化大理石（刀痕/崩口/积灰）/骨/**纯蓝色脑组织（1.0.21 无血管/血水/脑膜；1.0.22 按参考图重做为深钴蓝湿釉、6.5 万顶点细密卷曲脑回与小脑/纵裂解剖体块，仍无解剖血腥细节）**/黄铜材质、撕裂颅顶、薄骨片与石屑、镜面水反射与湿膜弯月面、体积光、景深、3 子帧动态模糊、ACES/颗粒/色散；`?film3d=1` 旧实时 3D 路径仍由 `p5/intro-film.js` 渲染。无外部素材。
- **影院流（默认开场）**：`p5/assets/film/cinema-{black,white}-{desktop,tablet,mobile}.mp4` 由 `film-src/` 离线电影渲染器在本地用 Playwright 无头（Edge）逐帧渲染 112 帧 @24 fps（t=0–4.667 s，3 子帧累积动态模糊）后经 `ffmpeg` libx264（High@4.1、yuv420p、CRF 24 `-tune film`、`-g 48 -bf 2 -x264-params scenecut=0`、faststart、无音轨）编码；URL 带 `?v=20261217c` 缓存参数（1.0.21 为 `20261217b`、1.0.20 为 `20261217a`）。全部画面为程序化生成/本项目渲染，不含外部素材；采集脚本为 `.tmp/pw/film-render.js` 等（不随应用发布）。
- **全幅第 0 帧海报（默认预滚 / 回退）**：`p5/assets/film/film-{black,white}-{desktop,tablet,mobile}-poster.webp` 取自成片第 0 帧（1920×1080 / 1424×1080 / 1018×1200，约 150–300 KB，含烘焙遮罩/颗粒/暗角），`<head>` 预加载；默认开场的 1.4 s 预滚与视频失败回退使用它，起播时 0.24 s 溶入视频。**透明胸像海报** `poster-{black,white}-{desktop,tablet,mobile}.webp`（13–25 KB）保留给 `?film3d=1` 旧实时 3D 路径预热/回退。全部为本项目渲染，无外部素材。

## 运行库

- **three.js r160** — MIT License，<https://threejs.org>；文件位于 `p5/vendor/three/`（`three.module.js` 及 `addons/loaders/GLTFLoader.js`、`addons/utils/BufferGeometryUtils.js`，后两者的 `three` 导入路径已改为相对路径以配合本项目的动态加载）。

## 音乐播放器 · `assets/audio/*.mp3`

- **曲目**：`memento.mp3`（MEMENTO 记忆之器，约 53 s）、`focus.mp3`（FOCUS 专注，约 57 s）、`afterglow.mp3`（AFTERGLOW 余晖，约 58 s）。
- **来源**：本项目为 MemoryLab 原创合成，无任何第三方采样/素材；由 `numpy`/`scipy` 离线程序化作曲（pad、拨弦/钟琴、贝斯、轻鼓/沙锤、卷积混响与乒乓延迟、等功率循环折叠）后经 `ffmpeg` 编码为 112 kbps MP3。生成脚本为构建期工具，不随应用发布；音频以 CC0 随本项目一同使用。
- **说明**：三首均为无缝循环的氛围曲，约 −15 LUFS / 真峰值 −4 dBFS；播放器默认循环播放整个列表，也支持导入用户本地音频（仅保留在本次会话，不上传）。

## 字体 · `assets/fonts/*`

- P5 主题自带字体：`Anton-Regular`、`ArchivoBlack-Regular`（拉丁展示）、`CcHeavyBold-SC` / `CcSans-SC`（中文显示 / 正文）、`BarlowSemiCondensed-*`（拉丁正文）、`KoreanKRSM`（P5R 呼叫卡）。
- 为减小首屏体积，`P5R Card`、`P5 Anton`、`P5 Archivo` 已做字符子集化并转成 WOFF2（只保留界面所需的拉丁 / 数字 / 标点；中文自动回退到 P5 Heavy / 系统字体）。原始 TTF 保留在 `p5/assets/fonts/` 以便重新生成子集，不参与运行时传输。
- 字体版权归原作者 / 字体许可方所有，仅随本项目在本地使用；对外再分发时请遵循各字体的原始许可。
