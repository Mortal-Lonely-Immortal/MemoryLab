# Memory Lab MSI 1.0.26（2026-12-28）

## 1. 产物

| 文件 | 版本 | 大小 | SHA256 |
|---|---|---|---|
| `MemoryLab-1.0.26-win64-core.msi` | 1.0.26.0 | 476.4 MB（499,571,384 字节） | `D81FBF5E39253CC4629D68A29CC318EE86A1EC71B39282485F8466501DD3631A` |
| `MemoryLab-1.0.26-win64.msi` | 1.0.26.0 | 858.6 MB（900,332,548 字节） | `0A03E13C5535394744AA452902FE97E2AFA9024F3E7C2CBF18F09A313FFED4BB` |

- 核心版：P5/P3 工作台、Spring Boot 后端、文档/OCR（docs-next + umi-ocr）、Nginx、运行时、**exam-ai**；不含 DeepTutor。
- 完整版：核心版 + DeepTutor v1.7.3（`.venv`、python、node、certs、truststore_bootstrap、启动脚本）。
- 产物保留在 `desktop\dist\`（不入库）；正式发布见 [docs/开源发布与SHA256-1.0.26.md](开源发布与SHA256-1.0.26.md)。

## 2. 相对 1.0.25 MSI 的改动

本版为**修复版 MSI**：1.0.25 的两个安装包发布于 2026-12-27 15:33，早于随后的三个修复，故 1.0.26 把下列改动全部带入安装包。

- **启动器（Edge 独立窗口）**：`desktop/win/PortableLauncher.cs` 的 `OpenApp()` 改为优先 `msedge.exe --app=http://127.0.0.1:18082/ --window-size=1440,1000`（隐藏 PowerShell → `Start-Process`），找不到 Edge 或失败才回退默认浏览器；不再一律用 `Shell.Application.ShellExecute(url)` 打开普通 Edge 窗口。
- **中文乱码**：SQLite 种子 `db/sqlite/schema.sql` 的读取显式 `spring.sql.init.encoding: UTF-8`，Flyway 配置显式 `encoding: UTF-8`；启动器 Java 参数加 `-Dfile.encoding=UTF-8`；新增 `SeedEncodingRepair` 启动修复（9 条内置方法、默认牌组、默认昵称，保留用户数据）。
- **DeepTutor 图解空白**：`p5/deeptutor.js` 单 SVG 图解改为 data-URL `<img>`（iframe 只作为多 SVG/HTML 布局的 eager 回退）；`ZOOM`/已保存图解读图片查看器；恢复历史会话不再留下永久 `FIGURE generating` 占位；规划结束后清理未填槽。`p5/tutor-image-viewer.js`、`p5/deeptutor.css`、`p5/index.html` 同步更新并提升缓存版本（`deeptutor.js?v=20261227b` 等）。
- **版本与打包**：
  - `installer/MemoryLab.wxs`：Product `Version="1.0.26.0"`；HKCU `Version="1.0.26"`；UpgradeCode 仍为 `8C946BB9-32DA-4F01-BD22-7F06F53B06B1`，保留 `MajorUpgrade AllowSameVersionUpgrades="yes"`。
  - `installer/build-msi.ps1`：默认输出名改为 `MemoryLab-1.0.26-win64-core.msi` / `MemoryLab-1.0.26-win64.msi`；根文件清单 `说明-1.0.26.txt`；保持 UTF-8 BOM。
  - `installer/test-msi.ps1`：校验 `说明-1.0.26.txt`、`HKCU Version=1.0.26`；保留 DeepTutor 可选检查；保持 UTF-8 BOM。
  - 便携树根文件 `VERSION.txt=Memory Lab 1.0.26`，新增 `说明-1.0.26.txt`。
- **负载来源**：因本机正在运行的 `MemoryLabNext10.exe` 被占用，不能直接替换 `desktop\dist\MemoryLab-1.0.15-win64\MemoryLabNext10.exe`；本轮把便携树的可打包目录复制到 `D:\learn\.os_update\portable-1.0.26-src`（58,651 文件 / 2.19 GB，不含 `data/`），覆盖新启动器、新后端 jar、修复后的 app 与 1.0.26 版本文件，再用 `build-msi.ps1 -PortableDir ...` 打包。打包内容与当前便携树一致（除新 exe/版本文件）。
  - `MemoryLabNext10.exe`：新构建 86,528 字节，SHA256 `88DC8E3CC34D604F...`（完整值见 payload 核对）。
  - `backend/memory-app.jar`：Maven 重新构建 71,691,867 字节。
  - `app/`：含 2026-12-27 图解修复（4 个文件）及 1.0.25 开场影像。
  - `docs-next` / `exam-ai` / `nginx` / `runtime` / `deep-tutor` 来自当前便携树；不含 `data/`、旧 jar 备份、旧启动器、日志、PyInstaller `tmp*`、nginx logs/temp。
- 其余向导、目录、许可、快捷方式、注册表结构不变。

## 3. 构建记录

```powershell
# WiX 3.14.1 位于 D:\learn\.os_update\wix314\nuget\pkg\tools
powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer\build-msi.ps1 `
  -PortableDir 'D:\learn\.os_update\portable-1.0.26-src' `
  -WixTools 'D:\learn\.os_update\wix314\nuget\pkg\tools' `
  -BuildDir 'D:\learn\.os_update\msi-build-core-1026' -KeepStaging

powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer\build-msi.ps1 `
  -PortableDir 'D:\learn\.os_update\portable-1.0.26-src' `
  -WixTools 'D:\learn\.os_update\wix314\nuget\pkg\tools' `
  -BuildDir 'D:\learn\.os_update\msi-build-full-1026' -IncludeDeepTutor -KeepStaging
```

- 构建日志：`D:\learn\.os_update\msi-core-build-1026.log`、`D:\learn\.os_update\msi-full-build-1026.log`。
- 核心版：`11:21:02` 开始 → `11:24:30` 完成（约 3.5 分钟）；staging 10,696 文件 / 955.2 MB（payload）；产物 476.4 MB（499,571,384 字节）。
- 完整版：`11:24:30` 开始 → `11:43:21` 完成（约 18.9 分钟）；staging 文件数/大小与产物见下：
  - `payload 10,696 文件 / 955.2 MB + payload-deeptutor 44,363 文件 / 1,006.6 MB（安装后合计约 55,059 文件 / 1,961.8 MB）`
  - 产物 858.6 MB（900,332,548 字节）。
- 构建时运行中的便携版 MemoryLab 未被停止；构建只读源树，不写用户数据。

## 4. 验证

### 4.1 负载完整性

核对 `msi-build-core-1026\payload` 与 `portable-1.0.26-src` 关键文件 SHA256 完全一致：

| 文件 | payload == 源树 | SHA256（前 16 位） |
|---|---|---|
| `MemoryLabNext10.exe` | ✅ | `88DC8E3CC34D604F` |
| `backend\memory-app.jar` | ✅ | `129BE014D8338BE9` |
| `app\index.html` | ✅ | `A61EA2EA3D1A8F3E` |
| `app\deeptutor.js` | ✅ | `AAFCD9FC99BCE661` |
| `app\deeptutor.css` | ✅ | `4259A449CD4FBE19` |
| `app\tutor-image-viewer.js` | ✅ | `C6BB92A8A871FE1D` |
| `VERSION.txt` | ✅ | `1DE3199BBF89602D` |
| `说明-1.0.26.txt` | ✅ | `BDE9FEB01EA33797` |

完整版 payload 另含 `payload-deeptutor`，关键项核对见下：`payload-deeptutor\start-deeptutor.cmd`、`.venv\Scripts\python.exe`、`python\python.exe`、`node\node.exe`、`setup.json` 均与 `portable-1.0.26-src\deep-tutor` 一致（SHA256 相同）。

### 4.2 核心版静默安装 / 卸载

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer\test-msi.ps1 `
  -Msi desktop\dist\MemoryLab-1.0.26-win64-core.msi `
  -InstallDir 'D:\learn\.os_update\msi-test-core-1026'
```

结果（日志 `D:\learn\.os_update\msi-core-test-1026.log`）：

- 安装退出码 0；安装到一次性目录 `D:\learn\.os_update\msi-test-core-1026`，**10,696 文件 / 955.2 MB**。
- 必需文件全部 OK：启动器、图标、`app\index.html`、`backend\memory-app.jar`、`docs-next\MemoryLabDocs.exe`、`docs\umi-ocr\RapidOCR-json.exe`、`nginx\nginx.exe`、`runtime\bin\java.exe`、`VERSION.txt`、`INSTALL-README.txt`、**`说明-1.0.26.txt`**、`LICENSE`、`NOTICE`。
- 开始菜单 `Memory Lab\Memory Lab.lnk` 与桌面 `Memory Lab.lnk` 均创建；目标指向安装目录的 `MemoryLabNext10.exe`。
- `HKCU\Software\MemoryLab`：`InstallDir` 指向安装目录、`Version=1.0.26`、`StartMenuShortcut=1`、`DesktopShortcut=1`。
- `Get-Package` 识别为 **`Memory Lab 记忆实验室 | 1.0.26.0 | provider=msi`**。
- 写入 `data\user-marker.txt` 后卸载：卸载退出码 0；开始菜单文件夹、桌面快捷方式、`HKCU\Software\MemoryLab` 均已移除；仅剩 `data\user-marker.txt`（**用户数据保留**）。`ALL CHECKS PASSED`。
- 测试用一次性安装目录已清理（`D:\learn\.os_update\msi-test-core-1026`）。

### 4.3 完整版静默安装 / 卸载

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer\test-msi.ps1 `
  -Msi desktop\dist\MemoryLab-1.0.26-win64.msi `
  -InstallDir 'D:\learn\.os_update\msi-test-full-1026' -IncludeDeepTutor
```

结果（日志 `D:\learn\.os_update\msi-full-test-1026.log`）：

- 安装退出码 0；安装到一次性目录 `D:\learn\.os_update\msi-test-full-1026`，**55,059 文件 / 1,961.8 MB**（含 `deep-tutor\`）。
- 必需文件全部 OK：核心版全部必需项 + `deep-tutor\start-deeptutor.cmd`、`deep-tutor\.venv\Scripts\python.exe`、`deep-tutor\python\python.exe`、`deep-tutor\node\node.exe`。
- 开始菜单/桌面快捷方式均创建并指向安装目录；`HKCU\Software\MemoryLab`：`Version=1.0.26`、`StartMenuShortcut=1`、`DesktopShortcut=1`；`Get-Package` 识别为 **`Memory Lab 记忆实验室 | 1.0.26.0 | provider=msi`**。
- 写入 `data\user-marker.txt` 后卸载：卸载退出码 0；开始菜单文件夹、桌面快捷方式、`HKCU\Software\MemoryLab` 均已移除；只保留 `data\user-marker.txt`（**用户数据保留**）；`ALL CHECKS PASSED`。
- 测试整体耗时约 11 分钟（安装约 6 分钟、卸载约 5–6 分钟，55k 文件）；日志 `D:\learn\.os_update\msi-full-test-1026.log`。测试后仅剩 `data\user-marker.txt`，测试目录已清理。

### 4.4 1.0.26 修复项的针对性回归

- **Edge 独立窗口**：以隔离的临时 Edge profile 用与启动器相同的 PowerShell 命令启动真实应用，生成 `msedge.exe --app=http://127.0.0.1:18082/ --window-size=1440,1000 ...` 进程，主窗口标题「记忆实验室 · P5」，无标签页/地址栏；验证后仅清理该临时 profile 的进程。新版 `MemoryLabNext10.exe` 已进入两个 MSI（payload 哈希一致）。
- **中文种子**：用打包的 JRE 17 默认 GBK（不传 `-Dfile.encoding`）启动新 jar：
  - 全新空 SQLite 库 → 9 条内置方法、昵称「我」、默认牌组全部为正确中文；
  - 旧版生成的乱码库副本 → 启动日志 `seed encoding repair: methods=9, nickname=true, deck=true`，API 全部恢复正确；
  - 健康旧库 → 正常启动、无修改。
- **DeepTutor 图解**：`node --test tests/tutor-image-viewer.test.js` 11/11；headless Edge 加载真实应用自动出图：卡片 `.dt-figure-html.dt-figure-svg` 只有 `<img src="data:image/svg+xml;base64,...">`（无 iframe）、`naturalWidth=1200`/`naturalHeight=800`、卡片内 1015×677；点击后 `#dt-image-viewer.is-open` 以 1200×800 显示；会话恢复后旧占位数为 0；无 console error。
- 1.0.25 的 1.0.23→1.0.25 升级验证、1.0.23 全链路启动/AI 出题验证记录仍见对应文档；本版沿用同一安装结构与 UpgradeCode。


### 4.5 从 1.0.25 原地升级（core）

在 full 构建进行期间，用旧 `MemoryLab-1.0.25-win64-core.msi` 与新 `MemoryLab-1.0.26-win64-core.msi` 做了真实升级测试（目录 `D:\learn\.os_update\msi-upgrade-1026`）：

1. 静默安装旧 1.0.25 到该目录：退出码 0；`HKCU Version=1.0.25`；`MemoryLabNext10.exe` SHA256 `56AFA5DF...`（旧启动器）；写入 `data\user-marker.txt`。
2. 直接静默安装 1.0.26（不卸载旧版）：退出码 0；`HKCU Version=1.0.26`；`MemoryLabNext10.exe` SHA256 `88DC8E3C...`（新启动器）；`说明-1.0.26.txt` 出现、`说明-1.0.25.txt` 已移除；`data\user-marker.txt` 保留；`Get-Package` 只显示 `Memory Lab 记忆实验室 | 1.0.26.0 | provider=msi`。
3. 卸载 1.0.26：退出码 0；只保留 `data\user-marker.txt`；测试目录已清理。

日志：`D:\learn\.os_update\upgrade-old-install.log`、`upgrade-new-install.log`、`upgrade-uninstall.log`。升级路径确认 `data/` 保留、旧版说明/启动器被替换。

## 5. 未重复验证项与已知限制

- 本轮针对 1.0.26 做了**安装/卸载/文件/快捷方式/注册表/数据保留**自动化验证与上述针对性回归；未在 1.0.26 安装目录上重跑完整的启动 → exam-ai 真实 AI 出题 → DeepTutor 首次启动 90–120 秒全链路（与 1.0.25 安装逻辑一致）。1.0.23 的对应功能验证记录见 `docs/安装包MSI-1.0.23-20261221.md`。
- 未做代码签名；SmartScreen 可能提示未知发布者。
- `heat` 生成的组件 GUID 每次重建可能变化；`MajorUpgrade AllowSameVersionUpgrades="yes"` 支持同版本/更高版本覆盖升级；跨大版本长期升级建议固定组件 GUID。
- 安装包不包含用户 `data/`；升级/卸载保留安装目录 `data/`；从便携版迁移请手动备份并复制 `data/`。
- 完整版安装约数分钟（55k 文件）；核心版约 1 万文件。完整版首次启动 DeepTutor 约 90–120 秒，可能超过启动器 90 秒等待；日志先出现 `DeepTutor not ready; tab will retry`，待 8001/3782 就绪后刷新即可。
- 便携树中的 `MemoryLabNext10.exe` 仍被本机运行中的旧启动器占用；本轮 MSI 使用 `portable-1.0.26-src` 中的新 exe，不受影响。需要时关闭应用后可将新 exe 覆盖回便携树。
