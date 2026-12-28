# Memory Lab 1.0.26 发行说明（2026-12-28）

## 下载

| 安装包 | 大小 | 说明 |
|---|---:|---|
| `MemoryLab-1.0.26-win64.msi` | 858.6 | 完整版：含 DeepTutor 全科工作台 + exam-ai |
| `MemoryLab-1.0.26-win64-core.msi` | 476.4 | 核心版：含 exam-ai，不含 DeepTutor |
| `SHA256SUMS.txt` | — | 两个 MSI 的 SHA256 |

```text
D81FBF5E39253CC4629D68A29CC318EE86A1EC71B39282485F8466501DD3631A  MemoryLab-1.0.26-win64-core.msi
0A03E13C5535394744AA452902FE97E2AFA9024F3E7C2CBF18F09A313FFED4BB  MemoryLab-1.0.26-win64.msi
```

本次 MSI 于 2026-12-28 在 1.0.25 基础上重建，**同时包含 1.0.25 发布后补上的全部修复**。建议所有 1.0.25 用户升级。

## 1.0.26 修复

### 1. 安装版从快捷方式启动为独立 Edge 窗口

- 原因：MSI 快捷方式启动 `MemoryLabNext10.exe`，旧版 `OpenApp()` 使用 `ShellExecute(url)` 走默认浏览器，打开的是带标签栏/地址栏的普通 Edge 窗口；本机一直由 `open-memorylab.ps1` 用 `msedge --app` 打开，所以此前未暴露。
- 修复：启动器优先用 `msedge.exe --app=http://127.0.0.1:18082/ --window-size=1440,1000` 打开独立窗口；仅在找不到 Edge 或 app 模式失败时回退默认浏览器。

### 2. 新装电脑 Method Lab 等处中文乱码

- 原因：新库由 Spring SQL init 读取 UTF-8 的 `db/sqlite/schema.sql` 初始化，但未显式指定读取编码；内置 Java 17 在中文 Windows 上默认 GBK，导致 SQL 种子中文（9 条内置学习方法、默认牌组、默认昵称）写入后变成乱码。旧库不受影响，因此只在全新安装的电脑上出现。
- 修复：
  - `spring.sql.init.encoding: UTF-8`、Flyway 显式 `encoding: UTF-8`；
  - 启动器给 Java 加 `-Dfile.encoding=UTF-8`；
  - 启动时自动修复旧版已损坏的内置方法、默认牌组、默认昵称（按 id 规范文案，不触碰卡片、对话等用户数据）。
- 已有乱码库无需删除，升级后首次启动自动恢复内置文案。

### 3. DeepTutor「FIGURE 图解」灰底空白

- 单张内联 SVG 图解不再放进 `sandbox` + CSP + `loading="lazy"` 的 `srcdoc` iframe，改为 `data:image/svg+xml` 的 `<img>`，并按 `viewBox` 固定尺寸比例；复杂 HTML 图仍回退 iframe（eager，不再 lazy）。
- `ZOOM 放大查看` / 已保存图解按图片查看器打开；恢复历史会话不再残留「FIGURE generating」占位，一条回答含多个图标记但只返回一张图时也不再留下空槽。
- 说明：DeepTutor 的临时图解/白话译文不随聊天记录保存；刷新后最新一条带图回答会自动重新生成，其他回答可用 `FIGURE 图解` 重新生成，重要图解请点 `SAVE TO NOTEBOOK`。

## 1.0.26 同时包含的 1.0.25 / 1.0.24 内容

- 1.0.25：开场影像精细化整体建模 + 淡蓝石雕脑（10.6 万顶点脑回、完整盘发发冠与盘发髻、加厚石块与石质颅缘）。
- 1.0.24 起：AI 出题按课程归档；REVIEW「不复习的书籍」筛选；启动器直达；DeepTutor 白话翻译/图解与 SVG/SQLite 修复。
- 1.0.23 起：exam-ai 随启动器自动启停；原创视觉替换 Persona 第三方素材。

## 安装与升级

- 默认按当前用户安装到 `%LocalAppData%\Programs\MemoryLab`，无需管理员权限；可在向导改到其他可写目录。
- 从 1.0.23 / 1.0.25 升级：直接运行 1.0.26 MSI（同一 UpgradeCode；ProductVersion `1.0.26.0`，`HKCU\Software\MemoryLab\Version=1.0.26`）。安装目录的 `data/` 保留；升级前建议自行备份整个 `data/`。
- 不含个人 `data/`；卸载默认保留 `data/`。
- 首次启动约 10–40 秒（完整版含 DeepTutor 首次启动约 90–120 秒）。
- 完整版安装需要数分钟（约 5.5 万个小文件，DeepTutor Python 环境占 4.4 万）；核心版文件数约 1/5，安装更快。
- 未做代码签名，SmartScreen 可能提示未知发布者；请核对 SHA256SUMS。

## 验证

- 构建环境：Windows 11 x64、WiX 3.14.1（mszip 内嵌 cabinet）；核心版构建耗时约 3.5 分钟，完整版约 18.9 分钟。
- 安装/卸载：`installer/test-msi.ps1` 对核心版（10,696 文件 / 955.2 MB）与完整版（55,059 文件 / 1,961.8 MB）分别静默安装 → 校验 → 卸载，均 `ALL CHECKS PASSED`；另实测从 1.0.25 core MSI 原地升级到 1.0.26（exe 更新、HKCU/版本更新、旧说明移除、`data/` 保留）。详见 `docs/安装包MSI-1.0.26-20261228.md`。
- 针对性回归：
  - `node --test tests/tutor-image-viewer.test.js` 11/11 通过；真实应用 headless 验证图解以 `<img>` 显示、ZOOM 弹层 1200×800 正常、无残留占位；
  - 默认 GBK 环境新建 SQLite 库，9 条方法、昵称、默认牌组中文正确；
  - 旧版乱码库由新后端启动时自动修复（`methods=9, nickname=true, deck=true`）；
  - Edge 应用模式启动产生 `msedge --app=...` 独立窗口（无标签栏/地址栏）。
- 说明：本轮完成安装卸载与静态负载校验、上述针对性回归；未重跑 DeepTutor 首次启动 90–120 秒全链路与 AI 出题真实调用（安装逻辑和 1.0.23/1.0.25 一致）。

## 历史版本

- 1.0.25（2026-12-27）：首次提供 1.0.25 MSI；淡蓝石雕脑开场影像。
- 1.0.23（2026-12-21）：exam-ai 随启动器启停、Notebook/Saved Figures 改版、Persona 第三方素材移除。
- 完整记录见仓库 `docs/` 与 GitHub Releases。
