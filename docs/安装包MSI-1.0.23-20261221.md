# Memory Lab MSI 1.0.23（2026-12-21）

## 1. 本次交付

| 产物 | 内容 | 状态 |
|---|---|---|
| `MemoryLab-1.0.23-win64-core.msi` | 核心版：P5 工作台、后端、文档/OCR、Nginx、运行时、**exam-ai**；不含 DeepTutor | 478.6 MB；已构建并在干净环境安装验证 |
| `MemoryLab-1.0.23-win64.msi` | 完整版：核心版 + DeepTutor v1.7.3 | 860.4 MB；已构建并在干净环境安装验证 |
| `SHA256SUMS.txt` | 校验值 | 已生成（核心版 + 完整版） |
| `说明-1.0.23.txt` / `RELEASE_NOTES-1.0.23.md` | 更新说明 | 已生成 |

核心版 SHA256：`DA309E1659A5FF87735251699F8118B9582FC52C87A63B8AB6FED0A479E6ABAA`
（最终版，含启动器 `ExamAIUp()` 健康校验修复；此前一次构建为 `2503A85B...`，已废弃）。

完整版 SHA256：`E17A28B7802AEB1BB563958EDC34D8EECE160CF06240382CE735C9EA7CB442F7`
（860.4 MB；安装后约 1.96 GB / 55,024 文件；低于 GitHub Releases 2 GB 上限）。

## 2. 相较 1.0.22 的安装包变化

1. **exam-ai 进包**
   - `exam-ai/server.py` 改为支持安装态：优先读取 `MEMORYLAB_DATA_DIR`；PyInstaller frozen 下用 `sys.executable` 目录；日志/生成记录写到 `<安装目录>\data\exam-ai\`；LLM 配置读 `<数据目录>\docs\tutor.db`。
   - 新增 PyInstaller onedir 构建：`ExamAI.exe` + `_internal/`，约 21.8 MB / 62 文件；MSI 内放在 `exam-ai\`。
   - `ExamAI.exe` 独立运行，不依赖系统 Python；核心版也能用。
2. **启动器**（`desktop/win/PortableLauncher.cs` → `MemoryLabNext10.exe`）
   - 启动后端/文档/Nginx 的同时启动 exam-ai；等待 `http://127.0.0.1:18083/api/health` 后才完成启动并打开页面（超时 25 秒）。
   - 关闭启动器/`--shutdown` 时停止 exam-ai，并验证 18083 释放。
   - 18083 被占用或启动失败：启动器弹窗/状态提示“AI 出题不可用”，日志记录原因；其他功能不受影响。
   - 启动器同时清理 `examai` 进程与 18083 端口；支持 `--no-ui` 自动化测试。
   - 移除旧 HKCU 开机自启项 `MemoryLabExamAI`，避免重复拉起。
3. **前端提示**
   - AI 出题连不上时的提示由“双击 D:\learn\...\start-exam-ai.cmd”改为面向安装版的“确认启动器已运行/重启/查看 data\exam-ai\exam-ai.log”。
4. **安装包内容**
   - 增加 `exam-ai\`、`说明-1.0.23.txt`；更新 VERSION/安装说明/使用说明。
   - 修复 PowerShell 5.1 读取无 BOM UTF-8 脚本导致中文文件名缺失/乱码的问题：`build-msi.ps1` 已保存为 UTF-8 with BOM。
   - **不含用户 `data/` 和 API Key**：干净安装后 `data/` 为空，模型配置由用户填写；MSI 只带 `docs-next\_internal\data\tutor.db` 的空 schema 模板（0 行设置/文档，78 KB）。

## 3. 构建记录

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File installer\build-msi.ps1 `
  -OutputMsi 'D:\learn\memory-app\desktop\dist\MemoryLab-1.0.23-win64-core.msi'
```

- 核心版负载：约 958 MB / 10,731 文件；完整版额外 DeepTutor 负载约 1,006 MB / 44,291 文件，合计约 1.96 GB / 55k 文件。
- 核心版构建：staging + heat + candle + light 约 4 分钟（light 压缩约 3.5 分钟）。
- 完整版构建：完整版在空闲机器上约 18–20 分钟（staging + candle 约 5 分钟，light 压缩约 14 分钟）；日志在 `D:\learn\.os_update\full-msi-build-1023b.log`。
- 并发构建：脚本新增 `-BuildDir` 参数，核心版与完整版可用不同目录同时构建；默认仍为 `installer\build`。
- 安装包目录：`installer\build\`（不入库）；产物在 `desktop\dist\`（不入库）。

## 4. 干净安装验证（核心版）

在未安装过 Memory Lab 的本机用户环境执行：

```powershell
msiexec.exe /i "desktop\dist\MemoryLab-1.0.23-win64-core.msi" /qn /norestart /l*v "D:\learn\.os_update\msi-install-1023.log"
```

结果：

- 安装退出码 0；安装到 `%LocalAppData%\Programs\MemoryLab`，约 479 MB；文件包含 `exam-ai\ExamAI.exe`、`_internal\`、`start-exam-ai.cmd`、中文手册、`说明-1.0.23.txt`、`INSTALL-README.txt`（中文正常，无乱码）。
- 启动器（直接 CreateProcess `--no-ui`）：约 20 秒内后端、文档、Nginx、exam-ai 全部就绪；`18083/api/health` 返回 200；清理后无外置 exam-ai 手动启动。
- 模型 Key：安装包含空数据，`llm_configured:false`；按设计由用户在 CONFIG 填写。测试时临时复制已有模型配置到安装目录 `data\docs\tutor.db`（不随包分发），health 立即变为 `llm_configured:true`。
- 为测试资料导入类来源，临时复制少量资料到安装目录 `data\docs\`；在应用 REVIEW → AI 出题中选“资料/讲义”，5 题生成用时 38.9 秒，成功写入「AI 出题（卷式选择题）」新章节并计入新学。
- 关闭：`--shutdown` 退出码 0，18081/18082/15002/18083 全部释放；关闭启动器进程后端口仍为空。
- 卸载：`msiexec /x {AF21FC95-D3C7-4D29-83D0-028BDEB68BFA} /qn` 退出码 0；测试用安装目录（含复制进去的测试配置/资料）随后整目录删除，避免残留 API Key。
- 测试生成的 5 题/新学记录已清理；安装测试不改变现有便携版数据。

### 4.1 端口占用提示验证（最终版核心 MSI）

最终版核心 MSI 重新安装后，先在 18083 启动一个**非 exam-ai 的 HTTP 服务**（返回 `{"ok":true,"service":"other-service"}`），再启动启动器：

- 日志记录：`AI 出题服务未启动：18083 端口已被其他程序占用。请关闭占用端口的程序后重启 Memory Lab。`
- 未启动 `ExamAI.exe`；后端/文档/Nginx 仍在约 12 秒内就绪；占用 18083 的外部服务未被误杀。
- `--shutdown` 退出码 0，18081/18082/15002 释放；外部 18083 服务仍在（测试后手动结束）。
- 这说明启动器不再把“18083 上有任意 HTTP 响应”误判为 exam-ai；必须匹配 `service: exam-ai` 的健康载荷。
- 结束外部占用后再次正常启动：约 6 秒内 exam-ai health 返回 200，`model` 为空/`llm_configured:false`（干净数据，符合预期）；`--shutdown` 后 18083 释放；随后卸载并删除测试安装目录。
- **注意**：`--shutdown` 只停止服务，不自动关闭已打开的启动器窗口；正常关闭窗口同样停止服务。

### 4.2 完整版干净安装验证

```powershell
msiexec.exe /i "desktop\dist\MemoryLab-1.0.23-win64.msi" /qn /norestart /l*v "D:\learn\.os_update\msi-install-full-1023.log"
```

结果：

- 安装退出码 0；安装后约 5.5 万个文件 / 1.96 GB；目录包含 `deep-tutor\`（venv/node/python/certs/启动脚本）、`exam-ai\`、中文手册与说明。
- 启动器 `--no-ui` 启动：exam-ai 在数秒内健康；DeepTutor 首次启动约 90–120 秒（日志先出现 `DeepTutor not ready; tab will retry`，随后 8001/3782 就绪，DeepTutor 页面返回 200）；网页 18082 返回 200。
- 最终端口：18081/18082/15002/18083/8001/3782 均监听；`exam-ai` 健康载荷正常。
- `--shutdown` 退出码 0，约 10 秒后所有服务停止、全部端口释放。
- 卸载：`msiexec /x {8ECE6FB3-5CAD-4013-B157-8107C2717D29} /qn` 移除卸载项与安装目录（安装目录与测试数据已清理，无 API Key/资料残留）。
- 说明：完整版首次启动 DeepTutor 可能超过启动器的 90 秒等待；启动器会记录 `DeepTutor not ready; tab will retry` 并继续打开页面，等 DeepTutor 就绪后其页面可重试/刷新；不影响核心功能与 exam-ai。
- 完整版 MSI 压缩后 860.4 MB，远低于 GitHub 2 GB 上限；安装展开约 1.96 GB。
- 测试未在完整版里重复跑 AI 出题（核心版/便携环境已跑完整入库流程，完整版仅验证 exam-ai 与 DeepTutor 服务启动）；完整版自带 DeepTutor KB API，AI 出题可同时选知识库或资料。

### 4.3 Persona 素材移除与最终核心 MSI

按作者决定，1.0.23 保留 P5/P3 风格但移除全部 Persona 第三方素材并替换为原创素材。最终核心 MSI（478.6 MB，SHA256 `DA309E16...`）验证：

- 干净安装后 `app/assets/p5r` 不存在、`KoreanKRSM.ttf` 不存在；新 `app/assets/card/logo.png` 存在；`NOTICE` 已更新为“No Persona 5 / Persona 5 Royal / Persona 3 / Persona 3 Reload art, logos, fonts, music... included”。
- 启动后 HTTP 检查：`/assets/card/logo.png`、`/assets/p5/star-field.svg?v=20261221a`、`/assets/waves/wave-1.svg?v=20261221a`、`/assets/fonts/ArchivoBlack-Regular.woff2` 均 200；旧 `/assets/p5r/logo.png`、`/assets/fonts/KoreanKRSM-P5R.woff2` 返回 404。
- 设置页回忆卡渲染正常：`KEEP YOUR MEMORY / YOUR MEMORY IS YOURS`、`ML Card`（Archivo Black）、新 ML 菱形星徽 logo；无 404 资源、无 JS 错误。截图见 `docs/screenshots/memory-card-original-1.0.23.png`。
- 启动器自动启动 exam-ai 正常；`--shutdown` 退出 0；卸载清理成功。
- 完整版重新构建包含同样的素材移除与更新后的 `NOTICE` / 许可页。最终完整版（860.4 MB，SHA256 `E17A28B7...`）复测：安装退出 0；`app/assets/p5r`、KoreanKRSM 不存在；`NOTICE` 已更新；启动后约 80 秒内 exam-ai 200、网页 200、DeepTutor 3782 200；新 `/assets/card/logo.png` 200、旧 `/assets/p5r/logo.png` 404；`--shutdown` 后 18081/18082/15002/18083/8001/3782 全部释放；卸载退出 0，安装目录与测试数据已清理（无 ARP 残留）。

## 5. 便携环境验证（同一启动器/exam-ai）

- 启动器自动启动 exam-ai 后，在 REVIEW → AI 出题选择知识库「操作系统」/「操作系统原理-精讲（重构版）.docx」+ 主题“进程与线程”生成 5 题，用时 50 秒，自动入库。
- `--shutdown` 后 18081/18082/15002/18083/8001/3782 全部释放；日志记录 `all services stopped`。
- 已从 HKCU Run 删除 `MemoryLabExamAI`。
- 测试产生的 5 张卡/卡组/新学事件已从数据库清理（先备份到 `D:\learn\.os_update\backup-before-test-cleanup-20261221`）。

## 6. 已知限制

- 未做代码签名；SmartScreen 可能提示未知发布者，先核对 `SHA256SUMS.txt`。
- 完整版 MSI 860.4 MB（安装后约 1.96 GB）；低于 GitHub Releases 单附件 2 GB 上限。
- 干净安装没有知识库/资料，AI 出题需要用户先导入资料或配置知识库；模型 Key 也由用户填写。
- 完整版首次启动 DeepTutor 可能需 90–120 秒；启动器等 90 秒后会先打开页面并记录 `DeepTutor not ready; tab will retry`，DeepTutor 稍后可用。
- 未做代码签名；公开分发前建议先按 `docs/开源发布与SHA256-1.0.23.md` 核对许可与 SHA256。
- 1.0.23 已移除 Persona 第三方素材（P5R 底图/边框/Logo、KoreanKRSM 字体、P3RE 波浪、P5 风格星纹/纸张纹理），替换为原创素材；P5/P3 风格语言保留。
- 核心版没有 DeepTutor，AI 出题的“知识库”来源为空；可用“资料/讲义”来源，或安装完整版。
- 启动器 `--shutdown` 只停止服务，不会自动关闭已打开的启动器窗口；正常关闭窗口同样会停止服务。
- 首次点击未签名的新启动器时，Windows SmartScreen 可能拦截；这是缺少代码签名的预期行为（可用“更多信息 → 仍要运行”或解除锁定）。
