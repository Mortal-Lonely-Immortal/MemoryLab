# Memory Lab 1.0.23（2026-12-21）

1.0.23 把 AI 出题服务（exam-ai）接入安装包与启动器，并重做笔记/图解阅读。

## 下载与校验

| 文件 | 大小 | SHA256 |
|---|---|---|
| `MemoryLab-1.0.23-win64-core.msi` | 478.8 MB | `3500E932EE56A0C5F08CFA87DC78E0E801E5A569CF7ECE7C9F9B8D38F658C29C` |
| `MemoryLab-1.0.23-win64.msi` | 860.6 MB | `105A719E5E3BB38F9F0FE62AE0821880B962C6D8A0ED6C3B5D194F31330861B5` |

- 核心版：含 P5 工作台、后端、文档/OCR、Nginx、运行时、**exam-ai**；不含 DeepTutor。
- 完整版：核心版 + DeepTutor v1.7.3 全科工作台（安装后约 1.96 GB / 55,024 文件）。
- 校验：

```powershell
Get-FileHash .\MemoryLab-1.0.23-win64-core.msi -Algorithm SHA256
# 或 certutil -hashfile .\MemoryLab-1.0.23-win64-core.msi SHA256
```

SHA256 用于完整性校验，**不是代码签名**；本版未签名，SmartScreen 可能提示未知发布者，请核对下载来源与 SHA256 后再运行。

## 更新内容

### 1. exam-ai 随安装包/启动器启停

- exam-ai 用 PyInstaller 打包为 `ExamAI.exe`（onedir，约 22 MB），安装到 `exam-ai\`，不再需要手动运行 `start-exam-ai.cmd`。
- 启动器启动后端、文档服务、Nginx 时一并启动 exam-ai；等 `http://127.0.0.1:18083/api/health` 正常后才完成启动/打开页面。
- 健康校验要求返回 exam-ai 载荷（`service: exam-ai`），不会把 18083 上的其他 HTTP 服务误判为就绪。
- 关闭启动器会停止 exam-ai 并释放 18083；端口被占用时弹窗/状态提示“AI 出题不可用”，其他功能正常；日志在 `data\exam-ai\exam-ai.log`。
- 已移除旧的 HKCU 开机自启项 `MemoryLabExamAI`。
- 模型 Key 不随包分发；exam-ai 读取 CONFIG 中已填写的模型配置（`data\docs\tutor.db`）。

### 2. 笔记与图解阅读

- Saved Figures 图解改为完整适配窗口，支持滚轮缩放、拖动平移、双击/FIT 复位、Esc 关闭，不再被固定 520px 窗口裁切；列表去掉重复标题/说明。
- Notebook 记录改为大标题独立卡片（标题 20px、预览 14px）；点标题或 OPEN 打开完整阅读页（标题 26px、正文 15px / 行高 1.9，支持标题、列表、加粗、代码块、引用，带提问上下文）。
- 聊天记录标题取正文第一句完整句子，不再半句截断。

## 验证摘要

- 核心版：干净安装退出码 0；启动器自动启动 exam-ai；AI 出题选择资料生成 5 题（38.9 秒）并入库；`--shutdown` 后 18081/18082/15002/18083 全部释放；卸载清理成功。
- 端口占用：在 18083 启动非 exam-ai HTTP 服务时，启动器记录占用警告、不启动 exam-ai、不误杀外部服务，其他服务正常。
- 完整版：干净安装 55,024 文件 / 1.96 GB；启动后 exam-ai 200、DeepTutor 3782/8001 200、网页 200；`--shutdown` 后全部端口释放；卸载清理成功。
- 完整版首次启动 DeepTutor 约 90–120 秒；启动器 90 秒超时后可能先打开页面并记录 `DeepTutor not ready; tab will retry`，DeepTutor 就绪后刷新/重试即可。
- 便携环境：启动器自动启动 exam-ai，知识库来源生成 5 题（50 秒）并入库；退出释放全部端口；测试数据已清理。

## 已知问题

- 未做代码签名；SmartScreen 可能提示未知发布者。
- 笔记阅读页里的 LaTeX 公式仍按原文显示，尚未接 KaTeX。
- 导入资料类（.docx 等）的 notebook 记录只保存文件摘要，阅读页显示摘要而非全文。
- 干净安装没有知识库/资料，AI 出题需先导入资料或在完整版中配置知识库；模型 Key 由用户填写。
- 完整版首次启动 DeepTutor 较慢（首次约 90–120 秒）。

## 开源与版权提醒

- 代码使用 MIT License；`exam-ai/` 按 MIT 随仓库发布。
- Persona 风格素材/开场影像/音频由项目作者提供，Persona 5 / Persona 3 为 ATLUS / SEGA 版权与商标作品；**MIT 不覆盖这些素材**，当前项目为非商业 fan project。公开、全球分发前请确认权利或移除/替换相关素材；详见 `NOTICE`、`p5/assets/CREDITS.md` 与 `docs/开源发布与SHA256-1.0.23.md`。
- PyMuPDF/MuPDF 为 AGPL-3.0（对应源码在 `docs-service/`）；DeepTutor 为 Apache-2.0；其他组件见 `NOTICE`、`THIRD_PARTY_NOTICES.md`。
- 更多发布检查、SHA256 和 GitHub Releases 步骤：[docs/开源发布与SHA256-1.0.23.md](../docs/开源发布与SHA256-1.0.23.md)（仓库内路径）。
