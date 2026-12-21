# 视觉素材署名与来源 · Asset Credits

自 **1.0.23** 起，Memory Lab 移除了 Persona 5 Royal / Persona 3 Reload 相关的第三方素材，并用原创素材替换：

- 移除：`P5R-CallingCard` 的呼叫卡底图/边框/Logo（前 `assets/p5r/base.png`、`canvas.png`、`logo.png`、`bg-pattern.svg`）、`KoreanKRSM` 字体、P3RE wave SVG、P5 风格皮肤包中的星纹/纸张纹理。
- 替换：`assets/card/` 下的红黑靶心、边框、ML 徽章；`assets/p5/star-field.svg`、`star-band.svg`；`assets/waves/wave-1..5.svg` 均为本项目原创生成。
- 保留的是**视觉风格语言**（黑/红/米白纸片、硬阴影、割纸拼贴、星芒、蓝白波浪），不包含 ATLUS / SEGA 的美术、Logo、字体、音乐或其它素材。
- P5 / P3 仅作为本项目黑/白两套主题的风格代号；Persona 5 / Persona 3 是其各自权利人的商标。本项目为独立项目，与 ATLUS / SEGA 无关联、未获其背书。

## 回忆卡组件 · `assets/card/*`

- `base.png`：1770×1300，红/黑同心靶心与散点，Pillow 程序化生成，原创。
- `canvas.png`：2200×1672，黑/红/米白纸框，Pillow 程序化生成，原创。
- `logo.png`：250×291，ML 菱形星徽与 `MEMORY LAB` 字样，Pillow + Anton 字体生成，原创。
- 字体：`Archivo Black`（SIL OFL 1.1）用于 `ML Card`；中文回退到 `CcHeavyBold-SC` / 系统字体。

## 星纹与波浪 · `assets/p5/star-*.svg`、`assets/waves/wave-*.svg`

- 均由本项目用脚本原创生成：`star-field.svg` 为 760×760 四角星/圆点重复纹样；`star-band.svg` 为 160×160 星带；`wave-1..5.svg` 为 1920×200 蓝白波浪（填充 `#469ce5`）。不含第三方路径或素材。

## 开场影像 · `assets/aphrodite.glb`、`assets/film/*`

- **大理石胸像 · `aphrodite.glb`**
  - 作品：Aphrodite（阿佛洛狄忒），Roman copy of a Greek sculpture by Praxiteles，2nd century；Stone, Marble；50 × 34 × 24 cm。
  - 收藏：The Usher Gallery, Lincoln（英国林肯市乌舍美术馆）；扫描：2013 年 Creaform Go!SCAN 3D。
  - 来源：Three D Scans（<https://threedscans.com/lincoln/aphrodite/>），由 Oliver Laric 于 2012 年发起的免费三维扫描档案；本项目仅作非商业性的开场影像与说明用途，并在此标注出处。
  - 加工：原始 STL（约 69 万三角面）经焊接、`meshoptimizer` 精简到约 11 万三角面、重算平滑法线、烘正朝向并居中后导出为 GLB。1.0.20/1.0.21 的成片由独立的离线电影渲染器 `film-src/`（three.js r160 + 自写 HDR 后期）离线渲染：程序化大理石、骨、纯蓝色脑组织（1.0.22 深钴蓝湿釉、6.5 万顶点细密卷曲脑回与小脑/纵裂解剖体块，无血腥细节）、黄铜材质、撕裂颅顶、薄骨片与石屑、镜面水反射与湿膜弯月面、体积光、景深、3 子帧动态模糊、ACES/颗粒/色散；`?film3d=1` 旧实时 3D 路径仍由 `p5/intro-film.js` 渲染。
  - 影院流（默认开场）：`p5/assets/film/cinema-{black,white}-{desktop,tablet,mobile}.mp4` 由 `film-src/` 离线渲染（112 帧 @24 fps、3 子帧动态模糊）后经 `ffmpeg` libx264 编码；全部画面为程序化生成/本项目渲染，除胸像扫描外无外部素材；片源不含 Persona 素材。
  - 全幅第 0 帧海报：`p5/assets/film/film-{black,white}-{desktop,tablet,mobile}-poster.webp` 取自成片第 0 帧；透明胸像海报 `poster-*.webp` 保留给 `?film3d=1` 旧实时 3D 路径预热/回退。
- 运行库：three.js r160 — MIT License，<https://threejs.org>；文件在 `p5/vendor/three/`（`three.module.js`、`GLTFLoader.js`、`BufferGeometryUtils.js`，导入路径改为相对路径）。

## 音乐播放器 · `assets/audio/*.mp3`

- 曲目：`memento.mp3`（MEMENTO 记忆之器，约 53 s）、`focus.mp3`（FOCUS 专注，约 57 s）、`afterglow.mp3`（AFTERGLOW 余晖，约 58 s）。
- 来源：本项目为 Memory Lab 原创合成，无任何第三方采样/素材；由 `numpy`/`scipy` 离线程序化作曲后经 `ffmpeg` 编码为 112 kbps MP3；音频以 **CC0** 随本项目一同使用。
- 三首均为无缝循环氛围曲；播放器默认循环整个列表，也支持导入用户本地音频（仅保留在本次会话，不上传）。

## 字体 · `assets/fonts/*`

- `Anton-Regular`、`ArchivoBlack-Regular`：SIL Open Font License 1.1（拉丁展示 / `ML Card`）。
- `BarlowSemiCondensed-*`：SIL Open Font License 1.1（拉丁正文）。
- `CcHeavyBold-SC`：SIL Open Font License 1.1（中文粗体展示）。
- `CcSans-SC`：Noto Sans SC（SIL Open Font License 1.1；中文正文）。
- 为减小首屏体积，拉丁子集已转为 WOFF2；原始 TTF 保留在 `p5/assets/fonts/` 便于重新生成子集。
- 已移除：`KoreanKRSM` / `KoreanKRSM-P5R.woff2`（P5R 呼叫卡字体）。
- 字体版权归原作者 / 字体许可方所有；对外再分发时遵循各字体的原始许可。

## 3D 档案 · `assets/archive-cassette.glb`

- RhineLabUI（MIT）— <https://github.com/LBEILC/RhineLabUI>；Three.js r183（MIT）— <https://threejs.org/>。
- `archive-cassette.glb` 来自 RhineLabUI（MIT），用于可选 ARCHIVE 3D 卡片视图；Memory Lab 提供自己的卡片数据、标签与详情面板。

## 参考与灵感

- RhineLabUI（MIT）的卡片表面处理（玻璃、扫描线、抬起与解密显现）与 3D 档案场景为视觉参考；Memory Lab 的实现为原创 CSS/JS。
- P5 / P3 的黑红纸片、拼贴、星芒、蓝白波浪为**风格灵感**；自 1.0.23 起不再包含相关第三方素材。P5 / P3 相关名称仅作主题风格代号。
