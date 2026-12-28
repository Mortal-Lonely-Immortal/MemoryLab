# Memory Lab MSI 安装包

把当前便携版打包成标准 Windows Installer（`.msi`）：双击进入安装向导，默认按当前用户安装，无需管理员权限；自动创建开始菜单与桌面快捷方式、写入卸载项，并支持在“设置 → 应用”中卸载。

## 安装向导做了什么

| 你的截图步骤 | Memory Lab 的做法 |
|---|---|
| ① 拷贝软件文件到目标位置 | 拷贝 `app/`、`backend/`、`docs-next/`、`docs/umi-ocr/`、`nginx/`、`runtime/` 与启动器/说明/手册；默认目标 `%LocalAppData%\Programs\MemoryLab`，可在向导的 Destination Folder 页修改 |
| ② 往系统目录写 DLL（可选） | **不需要**。Java 运行时、OCR、Nginx、Python 等均随包自带，不向 `System32`/系统目录写 DLL |
| ③ 往注册表写设置项（可选） | 只写当前用户 `HKCU\Software\MemoryLab`（InstallDir、Version、快捷方式标记）；不写 `HKLM`，不改系统级注册表 |
| ④ 开始菜单/桌面快捷方式（可选） | 自动创建：开始菜单 `Memory Lab` 文件夹 + 桌面 `Memory Lab` 快捷方式，目标为安装目录下的 `MemoryLabNext10.exe` |
| ⑤ 其他动作 | 写入标准 MSI 卸载项、开始菜单文件夹/快捷方式回收、许可页、品牌向导页；卸载默认保留 `data/` 用户数据；不自动启动服务、不自动开机启动 |

安装流程：欢迎 → 许可协议 → 目标文件夹 → 准备安装 → 进度 → 完成（中文向导）。  
注意：本安装包**不包含个人 `data/`**（卡片、复习记录、文档、上传、API Key 等）；首次启动会创建空数据目录，已有便携版数据请先备份后复制到安装目录的 `data/`。

## 构建

需要 Windows + PowerShell 5.1/7 + WiX 3.14.1 工具链（`candle.exe`、`light.exe`、`heat.exe`、`WixUIExtension.dll`）。工具不需要安装：下载 NuGet 包 `WiX` 3.14.1，解压后把 `tools/` 路径传给脚本即可。

```powershell
# 1) 获取 WiX 3.14.1（示例：NuGet 包，下载很快）
Invoke-WebRequest -Uri 'https://api.nuget.org/v3-flatcontainer/wix/3.14.1/wix.3.14.1.nupkg' -OutFile "$env:TEMP\wix.3.14.1.nupkg"
Copy-Item "$env:TEMP\wix.3.14.1.nupkg" "$env:TEMP\wix.3.14.1.zip"
Expand-Archive "$env:TEMP\wix.3.14.1.zip" -DestinationPath "$env:TEMP\wix314" -Force

# 2) 生成核心 MSI（含 exam-ai，不含 DeepTutor）
powershell -NoProfile -ExecutionPolicy Bypass -File installer\build-msi.ps1 `
  -WixTools "$env:TEMP\wix314\tools" -KeepStaging

# 3) 可选：把 DeepTutor v1.7.3 全科工作台一起装进去（约 2 GB 内容，耗时明显更长）
powershell -NoProfile -ExecutionPolicy Bypass -File installer\build-msi.ps1 `
  -WixTools "$env:TEMP\wix314\tools" -IncludeDeepTutor -KeepStaging
```

输出：

- 核心版：`desktop\dist\MemoryLab-1.0.26-win64-core.msi`（已构建并验证，476.4 MB；SHA256 `D81FBF5E39253CC4629D68A29CC318EE86A1EC71B39282485F8466501DD3631A`）
- 完整版（含 DeepTutor）：`desktop\dist\MemoryLab-1.0.26-win64.msi`（已构建并验证，858.6 MB；安装后约 1.96 GB / 55k 文件；SHA256 `0A03E13C5535394744AA452902FE97E2AFA9024F3E7C2CBF18F09A313FFED4BB`；见 `docs/开源发布与SHA256-1.0.26.md`）

构建脚本会自动：

1. 在 `installer\build\payload\` 生成干净安装负载（含 `exam-ai\`，排除 `data/`、旧启动器/旧 jar/日志/PyInstaller `tmp*` 临时目录）；完整版再准备 `payload-deeptutor\`；
2. 用 `heat.exe` 生成 `CoreFiles.wxs`（以及可选的 `DeepTutorFiles.wxs`）；
3. 用 `candle.exe` + `light.exe` 编译并嵌入 cabinet；
4. 把 `%TEMP%` 重定向到 `installer\build\wix-temp`，避免系统临时目录被锁/被杀软占用时 `light` 失败（本机曾遇到 `UnauthorizedAccessException`）。

> **PowerShell 5.1 编码注意**：`build-msi.ps1` / `test-msi.ps1` 含中文文件名和中文安装说明，必须保存为 **UTF-8 with BOM**。若保存为无 BOM 的 UTF-8，Windows PowerShell 5.1 会按 ANSI 读取，导致 `新手使用手册.docx`、`说明-1.0.26.txt` 被静默跳过、`INSTALL-README.txt` 乱码。当前脚本已带 BOM；编辑后请保持。

`installer\assets\` 下的 `banner.bmp`、`dialog.bmp`、`License.rtf` 由 `installer\make-assets.py` 生成；修改配色/文案后重新运行即可。

## 静默安装 / 卸载 / 测试

```powershell
# 安装到默认按用户目录（测试用；无需管理员）
msiexec.exe /i "desktop\dist\MemoryLab-1.0.26-win64-core.msi" /qn /l*v "D:\learn\.os_update\msi-install.log"

# 卸载（使用产品码或“设置 → 应用”）
msiexec.exe /x "desktop\dist\MemoryLab-1.0.26-win64-core.msi" /qn /l*v "D:\learn\.os_update\msi-uninstall.log"

# 安装向导（人工）
start "" "desktop\dist\MemoryLab-1.0.26-win64-core.msi"
```

测试验证安装文件（含 exam-ai / 中文手册 / INSTALL-README / `说明-1.0.26.txt`）、快捷方式、注册表项（Version=1.0.26）、卸载清理与 `data/` 保留。`installer\test-msi.ps1 -Msi <msi> [-IncludeDeepTutor]` 会在一次性目录静默安装 → 校验 → 卸载；1.0.26 的记录见 `docs/安装包MSI-1.0.26-20261228.md`（1.0.25 的记录见 `docs/安装包MSI-1.0.25-20261227.md`）。

## 范围与已知限制

- **按当前用户安装**（`perUser`）：默认 `%LocalAppData%\Programs\MemoryLab`，不走 UAC、不写 `Program Files` / `HKLM` / 系统目录；如果要多用户共用/Program Files 安装，需要另做 per-machine 版本并处理数据目录重定向。
- **向导界面为中文**（`installer\WixUI_zh-cn.wxl`；从 WiX 完整 en-US 字符串生成，主要页面/按钮/错误/维护流程已翻译，少数边缘错误字符串保留英文）；许可协议与安装说明为中文；品牌横幅/侧图是 Memory Lab 风格。
- **已包含 `exam-ai` 出题服务**：`exam-ai\ExamAI.exe`（PyInstaller onedir，约 22 MB）随安装包安装；启动器启动后端、文档服务、Nginx 时一并启动它，等待 `18083/api/health` 正常后打开应用；关闭启动器会一并停止并释放 18083。18083 被占用或启动失败时启动器弹出提示（其他功能可用），日志在 `data\exam-ai\exam-ai.log`。已移除旧的 HKCU 开机自启项 `MemoryLabExamAI`，避免与启动器重复拉起。
- **DeepTutor 为可选组件**：默认核心 MSI 不含（约 1 GB）；加 `-IncludeDeepTutor` 生成完整版；便携包中 DeepTutor 本来也是“检测到 `.venv` 才启动”的可选目录。
- **exam-ai 模型 Key 不随包分发**：读取用户在 CONFIG 中填写的模型配置（`data\docs\tutor.db` 的 `app_settings`）；未配置 Key 时 AI 出题会提示“未配置模型”。
- **自 1.0.23 起移除 Persona 第三方素材**：P5R 呼叫卡底图/边框/Logo、KoreanKRSM 字体、P3RE 波浪、P5 风格星纹/纸张纹理均不再进入安装包；替换为原创靶心/纸框/ML 徽章、星纹、波浪，并更新 `NOTICE`、`p5/assets/CREDITS.md`、安装许可页与文案（`KEEP YOUR MEMORY` 等）。保留 P5/P3 风格语言。1.0.25 另含淡蓝石雕脑开场的 1.0.25 成片/海报（`?v=20261223b`）；1.0.26 另含独立 Edge 启动、UTF-8 种子与旧乱码库修复、DeepTutor 图解空白修复。
- **未做代码签名**：SmartScreen 会提示未知发布者；正式分发前建议用 EV/OV 代码签名证书签名 MSI 和 exe。
- **卸载不删除 `data/`**：默认保留用户数据；彻底清理需手动删除安装目录的 `data/`。
- **升级**：使用固定 `UpgradeCode` 和 `MajorUpgrade`；同版本/更高版本 MSI 可覆盖安装程序文件，`data/` 保留。当前 `heat` 生成的组件 GUID 在每次重新构建时可能变化，正式长期升级建议固定组件 GUID 或改为确定性 GUID 生成。
- **不自动启动应用**：安装完成不自动拉起 Memory Lab，避免安装时占用端口；从快捷方式启动即可。
- **系统要求**：Windows 10/11 x64、Microsoft Edge（系统自带）；与便携版一致。

## 文件

- `installer\MemoryLab.wxs`：Product、目录、快捷方式、注册表、Feature、WixUI。
- `installer\build-msi.ps1`：打包脚本（见上；核心版约 4–8 分钟；完整版约 18–20 分钟，55k 文件压缩较慢，建议空闲机器运行；支持 `-BuildDir` 分目录并发构建）。
- `installer\make-assets.py`：生成横幅/侧图/许可 RTF 与图标。
- `installer\make-wxl.py`：由 `WixUI_en-us-full.wxl` 生成中文 `WixUI_zh-cn.wxl`（156 条）。
- `installer\WixUI_en-us-full.wxl`：WiX 3.14 完整英文 UI 字符串（本地化源）。
- `installer\test-msi.ps1`：静默安装 → 校验文件/快捷方式/HKCU/`Get-Package` → 卸载 → 校验清理与 `data/` 保留。
- `installer\assets\`：生成的安装向导素材。
- `installer\build\`：构建中间产物（已在 `.gitignore` 忽略）。
- 详细构建过程与验证记录：[docs/安装包MSI-1.0.26-20261228.md](../docs/安装包MSI-1.0.26-20261228.md)；历史记录：[docs/安装包MSI-1.0.25-20261227.md](../docs/安装包MSI-1.0.25-20261227.md)、[docs/安装包MSI-1.0.23-20261221.md](../docs/安装包MSI-1.0.23-20261221.md)、[docs/安装包MSI-20261220.md](../docs/安装包MSI-20261220.md)。
- 发布校验与开源合规：[docs/开源发布与SHA256-1.0.26.md](../docs/开源发布与SHA256-1.0.26.md)；上一版：[docs/开源发布与SHA256-1.0.25.md](../docs/开源发布与SHA256-1.0.25.md)、[docs/开源发布与SHA256-1.0.23.md](../docs/开源发布与SHA256-1.0.23.md)。
