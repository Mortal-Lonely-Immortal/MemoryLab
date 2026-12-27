# Memory Lab MSI 1.0.25（2026-12-27）

## 1. 产物

| 文件 | 版本 | 大小 | SHA256 |
|---|---|---|---|
| `MemoryLab-1.0.25-win64-core.msi` | 1.0.25.0 | 477.8 MB（500,960,190 字节） | `7A3BB5E3DC8D4247332AE3BE6FBF62A2C2B251E2FCA53FEBB51FE3FFEDD3297F` |
| `MemoryLab-1.0.25-win64.msi` | 1.0.25.0 | 859.9 MB（901,704,970 字节） | `C46706F9C8673955F485B30678329E334B8515B3D072297ED9429463FC5FE099` |

- 核心版：P5/P3 工作台、Spring Boot 后端、文档/OCR（docs-next + umi-ocr）、Nginx、运行时、**exam-ai**；不含 DeepTutor。
- 完整版：核心版 + DeepTutor v1.7.3（`.venv`、python、node、certs、truststore_bootstrap、启动脚本）。
- 产物保留在 `desktop\dist\`（不入库）；正式发布见 [docs/开源发布与SHA256-1.0.25.md](开源发布与SHA256-1.0.25.md)。

## 2. 相对 1.0.23 MSI 的改动

- `installer/MemoryLab.wxs`：Product `Version="1.0.25.0"`；HKCU `Software\MemoryLab\Version="1.0.25"`；UpgradeCode 仍为 `8C946BB9-32DA-4F01-BD22-7F06F53B06B1`，保留 `MajorUpgrade AllowSameVersionUpgrades="yes"`。
- `installer/build-msi.ps1`：默认输出名改为 `MemoryLab-1.0.25-win64-core.msi` / `MemoryLab-1.0.25-win64.msi`；根文件清单带入 `说明-1.0.25.txt`（不再查找 `说明-1.0.23.txt`）；保持 UTF-8 with BOM。
- `installer/test-msi.ps1`：校验 `说明-1.0.25.txt`、`HKCU Version=1.0.25`；新增 `-IncludeDeepTutor` 检查 `start-deeptutor.cmd`、`.venv\Scripts\python.exe`、`python\python.exe`、`node\node.exe`；保持 UTF-8 with BOM。
- 打包负载直接取自当前 1.0.25 便携树 `desktop\dist\MemoryLab-1.0.15-win64`：
  - `app/` 已含 1.0.25 开场影像（六套 24 fps 成片 + 海报，`?v=20261223b`）及 2026-12-25 的 DeepTutor 前端修复；`deeptutor.js` / `index.html` 时间戳 2026-12-25。
  - `backend/memory-app.jar` 为当前 2026-12-23 构建（已包含 1.0.24 的 AI 出题按课程归档 / 不复习书籍筛选等改动）。
  - 启动器 `MemoryLabNext10.exe` 为当前 1.0.24 构建（2026-12-24，快捷方式直达/等待 API 就绪）。
  - `docs-next` / `exam-ai` / `nginx` / `runtime` 来自当前便携树；不含 `data/`、旧 jar 备份、旧启动器、日志、PyInstaller `tmp*`、nginx logs/temp。
- 其余向导、目录、许可、快捷方式、注册表结构不变。

## 3. 构建记录

```powershell
# WiX 3.14.1 位于 D:\learn\.os_update\wix314\nuget\pkg\tools
powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer\build-msi.ps1 `
  -WixTools 'D:\learn\.os_update\wix314\nuget\pkg\tools' -BuildDir 'D:\learn\.os_update\msi-build-core' -KeepStaging

powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer\build-msi.ps1 `
  -WixTools 'D:\learn\.os_update\wix314\nuget\pkg\tools' -BuildDir 'D:\learn\.os_update\msi-build-full' -IncludeDeepTutor -KeepStaging
```

- 核心版：staging 约 957 MB / 10,698 文件；`15:06:32` 开始 → `15:10:30` 完成（约 4 分钟；candle ~3 s，light 压缩约 3.5 分钟）。构建日志：`D:\learn\.os_update\msi-core-build-1025.log`。
- 完整版：staging 约 1.96 GB / 55,061 文件；`15:07:04` 开始 → `15:33:04` 完成（约 26 分钟；candle 约 3 分钟，light 压缩约 21 分钟）。构建日志：`D:\learn\.os_update\msi-full-build-1025.log`。
- 构建期间便携版 MemoryLab 正常运行；构建只读取便携树、不改动应用数据。full 构建的 DeepTutor 负载为 44,363 文件（staging `payload-deeptutor`）。

## 4. 验证

### 4.1 负载完整性

核对 `msi-build-core\payload` 与 `desktop\dist\MemoryLab-1.0.15-win64` 关键文件 SHA256 完全一致：

| 文件 | payload == 便携树 |
|---|---|
| `app\index.html` | ✅ |
| `app\deeptutor.js` | ✅ |
| `app\intro-film.js` | ✅ |
| `app\assets\film\cinema-black-desktop.mp4` | ✅ |
| `backend\memory-app.jar` | ✅ |
| `docs-next\MemoryLabDocs.exe` | ✅ |
| `VERSION.txt` | ✅ |
| `说明-1.0.25.txt` | ✅ |

### 4.2 核心版静默安装 / 卸载

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer\test-msi.ps1 `
  -Msi desktop\dist\MemoryLab-1.0.25-win64-core.msi `
  -InstallDir 'D:\learn\.os_update\msi-test-core-1025'
```

结果（日志 `D:\learn\.os_update\msi-core-test-1025.log`）：

- 安装退出码 0；安装到一次性目录 `D:\learn\.os_update\msi-test-core-1025`，**10,698 文件 / 956.6 MB**。
- 必需文件全部 OK：启动器、图标、`app\index.html`、`backend\memory-app.jar`、`docs-next\MemoryLabDocs.exe`、`docs\umi-ocr\RapidOCR-json.exe`、`nginx\nginx.exe`、`runtime\bin\java.exe`、`VERSION.txt`、`INSTALL-README.txt`、**`说明-1.0.25.txt`**、`LICENSE`、`NOTICE`。
- 开始菜单 `Memory Lab\Memory Lab.lnk` 与桌面 `Memory Lab.lnk` 均创建；目标指向安装目录的 `MemoryLabNext10.exe`，图标正确。
- `HKCU\Software\MemoryLab`：`InstallDir` 指向安装目录、`Version=1.0.25`、`StartMenuShortcut=1`、`DesktopShortcut=1`。
- `Get-Package` 识别为 **`Memory Lab 记忆实验室 | 1.0.25.0 | provider=msi`**。
- 写入 `data\user-marker.txt` 后卸载：卸载退出码 0；开始菜单文件夹、桌面快捷方式、`HKCU\Software\MemoryLab` 均已移除；仅剩 `data\user-marker.txt`（**用户数据保留**）。`ALL CHECKS PASSED`。
- 测试用一次性安装目录已清理（`D:\learn\.os_update\msi-test-core-1025`）。

### 4.3 完整版静默安装 / 卸载

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer\test-msi.ps1 `
  -Msi desktop\dist\MemoryLab-1.0.25-win64.msi `
  -InstallDir 'D:\learn\.os_update\msi-test-full-1025' -IncludeDeepTutor
```

结果（日志 `D:\learn\.os_update\msi-full-test-1025.log`）：

- 安装退出码 0；安装到一次性目录 `D:\learn\.os_update\msi-test-full-1025`，**55,061 文件 / 1,963.1 MB**（含 `deep-tutor\`）。
- 必需文件全部 OK：核心版全部必需项 + `deep-tutor\start-deeptutor.cmd`、`deep-tutor\.venv\Scripts\python.exe`、`deep-tutor\python\python.exe`、`deep-tutor\node\node.exe`。
- 开始菜单/桌面快捷方式均创建并指向安装目录；`HKCU\Software\MemoryLab`：`Version=1.0.25`、`StartMenuShortcut=1`、`DesktopShortcut=1`；`Get-Package` 识别为 **`Memory Lab 记忆实验室 | 1.0.25.0 | provider=msi`**。
- 写入 `data\user-marker.txt` 后卸载：卸载退出码 0；开始菜单文件夹、桌面快捷方式、`HKCU\Software\MemoryLab` 均已移除；只保留 `data\user-marker.txt`（**用户数据保留**）；`ALL CHECKS PASSED`。
- 测试用一次性安装目录已清理。完整版安装约 6 分钟、卸载约 5 分钟（55k 文件）；测试日志 `D:\learn\.os_update\msi-full-test-1025.log`。

## 5. 未重复验证项与已知限制

- 本轮针对 1.0.25 只做了**安装/卸载/文件/快捷方式/注册表/数据保留**的自动化验证；未在 1.0.25 上重新跑完整的启动、exam-ai AI 出题入库、DeepTutor 首次启动 90–120 秒等全链路功能验证。1.0.23 的对应功能验证记录见 `docs/安装包MSI-1.0.23-20261221.md`；1.0.25 相对 1.0.23 的安装逻辑未变，负载为更新的前端/后端/启动器/DeepTutor 内容。构建时便携版 MemoryLab 正在运行且各端口健康（18081/18082/18083/15002/3782/8001）。
- 未做代码签名；SmartScreen 可能提示未知发布者。
- `heat` 生成的组件 GUID 每次重建可能变化；`MajorUpgrade AllowSameVersionUpgrades="yes"` 支持同版本/更高版本覆盖升级；跨大版本长期升级建议固定组件 GUID。
- 安装包不包含用户 `data/`；升级/卸载保留安装目录 `data/`；从便携版迁移请手动备份并复制 `data/`。
- 完整版首次启动 DeepTutor 约 90–120 秒，可能超过启动器 90 秒等待；日志先出现 `DeepTutor not ready; tab will retry`，待 8001/3782 就绪后刷新即可。
