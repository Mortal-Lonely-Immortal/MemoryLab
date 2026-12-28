# 记忆实验室 Memory Lab

一个本地单用户的「教材翻译 + 主动回忆」工作台：

- 上传 PDF / Word / PPT，提取图文，调用 LLM 翻译简化成可读教程；
- 教程按章节一键生成记忆卡，进入 FSRS 间隔重复队列；
- 卡片管理、FSRS 统计、五维自评、学习方法周复盘；
- 黑色 P5 / 白色 P3 双主题；
- **便携版不依赖 Docker / Java / Python，解压双击即可运行**；
- **1.0.23 起 AI 出题服务（exam-ai）随安装包/启动器自动启停**。

## 最新发布（1.0.26）

已发布到 GitHub Releases：[v1.0.26](https://github.com/Mortal-Lonely-Immortal/MemoryLab/releases/tag/v1.0.26)。下载：

```text
MemoryLab-1.0.26-win64.msi          完整版：含 DeepTutor 全科工作台 + exam-ai（858.6 MB，安装后约 1.96 GB）
MemoryLab-1.0.26-win64-core.msi     核心版：含 exam-ai，不含 DeepTutor（476.4 MB）
SHA256SUMS.txt                      校验值
```

```text
D81FBF5E39253CC4629D68A29CC318EE86A1EC71B39282485F8466501DD3631A  MemoryLab-1.0.26-win64-core.msi
0A03E13C5535394744AA452902FE97E2AFA9024F3E7C2CBF18F09A313FFED4BB  MemoryLab-1.0.26-win64.msi
```

- **1.0.26 的重点**：修复安装版从快捷方式启动时打开普通 Edge 窗口（现为独立应用窗口）、新装电脑 Method Lab 等内置中文乱码（UTF-8 种子 SQL + 启动自动修复旧乱码库）、DeepTutor 图解灰底空白（含 ZOOM 与已保存图解修复）；同时带入 1.0.25 的淡蓝石雕脑开场影像与 1.0.24 的 AI 出题按课程归档 / REVIEW 不复习书籍筛选、启动器直达、DeepTutor 翻译图解与 SVG/SQLite 修复。详细说明见 [docs/RELEASE_NOTES-1.0.26.md](docs/RELEASE_NOTES-1.0.26.md)、[docs/安装包MSI-1.0.26-20261228.md](docs/安装包MSI-1.0.26-20261228.md)、[docs/开源发布与SHA256-1.0.26.md](docs/开源发布与SHA256-1.0.26.md) 与 [Release v1.0.26](https://github.com/Mortal-Lonely-Immortal/MemoryLab/releases/tag/v1.0.26)。
- 专项修复记录：[Edge 独立窗口与中文乱码 · 2026-12-28](docs/修复-Edge窗口与中文乱码-20261228.md)、[DeepTutor 图解空白 · 2026-12-27](docs/DeepTutor-图解空白修复-20261227.md)。
- 配套文档：[需求规格说明书 V1.2](docs/MemoryLab_软件需求规格说明书_V1.2.docx)（[PDF](docs/MemoryLab_软件需求规格说明书_V1.2.pdf)）、[软件设计说明书 V1.1](docs/MemoryLab_软件设计说明书_实验七_V1.1.docx)（[PDF](docs/MemoryLab_软件设计说明书_实验七_V1.1.pdf)）。
- **1.0.25 便携更新包（2026-12-23）**：开场影像精细化整体建模——脑改淡蓝石材（石雕质感，无蓝釉/蓝光）、脑网格/脑回/小脑更细、完整盘发发冠更细密并加盘发髻、石块加厚细化并恢复石质颅缘；详细内容见 `DESIGN.md` 与 `说明-1.0.25.txt`。1.0.25 MSI 已于 2026-12-27 重建发布；已有便携版仍可用该更新包原地升级。
- 上一版 1.0.25（2026-12-27）：首次提供 1.0.25 MSI，带入 1.0.24 的 AI 出题/DeepTutor 改进与淡蓝石雕脑开场影像。
- 上一版 1.0.23（2026-12-21）重点：exam-ai 用 PyInstaller 打包并随启动器自动启停（18083 端口，健康检查、端口占用/失败提示、退出释放）；Notebook / Saved Figures 阅读体验重做；Persona 第三方素材移除并替换为原创视觉；见 [docs/开源发布与SHA256-1.0.23.md](docs/开源发布与SHA256-1.0.23.md) 与 [Release v1.0.23](https://github.com/Mortal-Lonely-Immortal/MemoryLab/releases/tag/v1.0.23)。
- SHA256 用于校验下载完整性，**不是代码签名**；安装包暂未签名，SmartScreen 可能提示未知发布者。
- **1.0.23 已移除全部 Persona 第三方素材**：P5R 呼叫卡底图/边框/Logo、KoreanKRSM 字体、P3RE 波浪、P5 风格星纹/纸张纹理均已移除，替换为原创靶心/纸框/ML 徽章/星纹/波浪（见 `p5/assets/CREDITS.md`）；保留黑红纸片与蓝白波浪的**风格语言**。P5/P3 仅作黑/白主题的风格代号；Persona 5 / Persona 3 为 ATLUS / SEGA 商标，本项目独立、无关联、未获背书。
  ![原创回忆卡组件（1.0.23）](docs/screenshots/memory-card-original-1.0.23.png)
- **1.0.26 以 MSI 为当前发布形态**；下面的 1.0.15 便携包是上一版基线，尚未重建为 1.0.26 便携 zip。

## 快速开始（便携版 1.0.15 基线）

到 GitHub 的 **Releases** 页面下载：

```text
MemoryLab-Portable-1.0.15-win64.zip
```

1. 解压到有写权限的目录（不要放 `Program Files`）；
2. 双击 `MemoryLabNext10.exe`（新版启动器；目录里的旧 `MemoryLab.exe` 仍可作备用）；
3. 首次启动约 10–30 秒，Edge 应用窗口会自动打开；
4. 关闭启动器窗口即停止所有本地服务。

要求：Windows 10/11 x64 + Microsoft Edge（系统自带）。

便携版自带：

```text
runtime/     OpenJDK 17 精简运行时
backend/     Spring Boot + H2 文件数据库
docs/        PyInstaller 打包的文档/导师服务
nginx/       静态页面 + API 反向代理
app/         P5 前端
data/        db / docs / uploads（用户数据，备份这个目录）
```

> **已有便携版原地升级**：打开启动器后点 `UPDATE 导入更新包（可拖拽）`，选择 `MemoryLab-Update-1.0.25.zip`（或把 zip 直接拖进启动器窗口）。更新会停止本地服务、把将被覆盖的旧程序文件备份到 `data\updates\backup-<时间戳>\`，保留 `data\`（卡片/复习记录/知识库/上传），然后自动重启服务。当前工作区的更新包：`desktop/dist/MemoryLab-Update-1.0.25.zip`（约 86.1 MB，133 项，SHA256 `C10858B0538CBB6D7FA5C9DB59E2E86AFAE6B9294F9DB583AE570738CC5FC626`；基于当前 1.0.23 便携树 + 1.0.25 开场影像：淡蓝石材脑、精细脑回/小脑、精细盘发髻、厚石块与石质颅缘）。也可以直接使用已同步的 `desktop/dist/MemoryLab-1.0.15-win64/app/`，重新打开启动器即可加载新前端；已打开的旧页面请刷新（Ctrl+R）或重开窗口，新片源与海报带 `?v=20261223b` 缓存参数，刷新即取新版。

端口均只监听 `127.0.0.1`：

| 服务 | 端口 |
|---|---|
| 网页 / 反向代理 | `18082` |
| Spring Boot API | `18081` |
| 文档 / 导师服务 | `15002` |
| AI 出题（exam-ai） | `18083` |
| DeepTutor（完整版/便携包含） | `8001` / `3782` |

> 便携版 exe 目前没有代码签名。若 Windows 弹出 “Windows 已保护你的电脑”，
> 右键 exe → 属性 → 勾选“解除锁定”，或点“更多信息” → “仍要运行”。

## MSI 安装版（1.0.26）

不习惯便携版可以下载 MSI（带安装向导）：

```text
desktop\dist\MemoryLab-1.0.26-win64-core.msi   核心版：含 exam-ai；不含 DeepTutor（476.4 MB，已构建并验证）
desktop\dist\MemoryLab-1.0.26-win64.msi        完整版：含 DeepTutor 全科工作台 + exam-ai（858.6 MB，已构建并验证）
```

- 双击进入**中文安装向导**：欢迎 → 许可协议 → 目标文件夹 → 准备安装 → 进度 → 完成。
- 默认按当前用户安装到 `%LocalAppData%\Programs\MemoryLab`，**无需管理员权限**；可在向导里改到其他可写目录（不要选 `Program Files`，数据要写入安装目录）。
- 自动创建开始菜单 `Memory Lab` 文件夹和桌面快捷方式；写入 `HKCU\Software\MemoryLab`；可正常在“设置 → 应用”中卸载。
- **从 1.0.23 / 1.0.25 升级**：直接运行 1.0.26 MSI 即可（同一 UpgradeCode + MajorUpgrade，注册表 Version=1.0.26）；安装目录的 `data/` 保留，升级时旧版乱码的内置方法/默认牌组/昵称会自动修复，建议升级前自行备份。
- **从快捷方式启动为独立 Edge 窗口**：1.0.26 起启动器优先用 Edge `--app` 模式；只有找不到 Edge 时才回退默认浏览器。
- **安装耗时**：完整版首次安装约数分钟（约 5.5 万个小文件，DeepTutor 的 Python 环境占 4.4 万）；核心版约 1 万文件，明显更快。卸载同理。
- **不包含个人 `data/`**；首次启动创建空数据；卸载默认保留 `data/`。已有便携版数据请先备份并复制到安装目录的 `data/`。
- 不向系统目录写 DLL、不写 `HKLM`、不注册服务、不自动开机启动。
- **已包含 exam-ai**：启动器启动后端、文档服务、Nginx 时一并启动 `exam-ai\ExamAI.exe`，等 `18083/api/health` 正常后打开应用；关闭启动器会一并停止并释放 18083。不需要手动运行 `start-exam-ai.cmd`；18083 被占用时启动器会提示“AI 出题不可用”。
- 核心版不含 DeepTutor（便携包中它也是可选目录）；完整版含 DeepTutor（首次启动约 90–120 秒，启动器日志可能先出现 `DeepTutor not ready; tab will retry`，随后可用）。
- 未做代码签名，SmartScreen 可能提示未知发布者；请按 `SHA256SUMS.txt` 核对。

构建脚本在 `installer\`：`installer\build-msi.ps1`（`-IncludeDeepTutor` 生成完整版；PowerShell 5.1 下脚本需 UTF-8 BOM，已保存）。构建、验证与限制见 [installer/README.md](installer/README.md)、[docs/安装包MSI-1.0.26-20261228.md](docs/安装包MSI-1.0.26-20261228.md) 和 [docs/开源发布与SHA256-1.0.26.md](docs/开源发布与SHA256-1.0.26.md)。

## Docker 开发版

前置：Docker Desktop，Java 17 + Maven。

```powershell
cd backend
mvn -DskipTests package

cd ..
docker compose up -d --build
```

打开 <http://127.0.0.1:8080>。

四个容器：

| 服务 | 端口 | 说明 |
|---|---|---|
| `frontend` | `127.0.0.1:8080:8080` | P5 页面 + Nginx 反向代理 |
| `backend` | `127.0.0.1:8081:8080` | Spring Boot API |
| `docs` | 内部 5000 | 文档翻译 / AI 导师 |
| `mysql` | `127.0.0.1:3307:3306` | Docker 开发版数据库 |

数据卷：`mysql-data`、`docs-data`。

## 页面

| 页面 | 作用 |
|---|---|
| `REVIEW 复习` | FSRS 队列：先回想 → 显示答案 → 忘记/困难/记得/轻松 |
| `DOCS 文档` | 上传 PDF/Word/PPT、提取、翻译简化、阅读教程、生成记忆卡 |
| `TUTOR 导师` | AI 答疑；支持应用内可拖动、可调整大小的置顶浮窗 |
| `CARDS 卡片` | 搜索、卡组/状态筛选、新建/编辑/暂停/删除、分页 |
| `STATS 统计` | 到期/保持率/连续天数、全年热力图、30 天复习量与保持率、到期预测、状态环图、易忘卡、五维星/雷达 |
| `LAB 方法` | 每周学习方法、每日评分、周雷达对比、周复盘 |
| `CONFIG 设置` | 每日新卡/复习上限、目标保持率、LLM API Key / Base URL / Model |

进入工作台前会先播放一段约 6.5–7.5 秒的**开场影像**：一尊大理石胸像半浸在黑色镜面水中，暖色日轮与石质圆环在雾后；片头先以**全幅第 0 帧海报**（约 150–300 KB，`<head>` 预加载）停至少 1.4 s 让标题入场（冷启动卡顿自动顺延）；随后换层起播 **24 fps、离线逐帧渲染的影院流**，海报 0.24 s 内溶入——镜头从静止平滑推近。**0–0.95 s 是一尊完整和谐的古典胸像**：扫描头部光洁开裂的穹顶被一层同石材的**精细化程序化盘发发冠**盖住（中分 8.2 频细密波浪发绺、三层发丝沟、后上方盘发髻，与颞侧/颈后卷发和发带衔接，完整头型、无预裂痕）。**0.95 s 裂开**：发冠与头顶在爆点碎成 13 块**外表面为胸像大理石、内表面为新鲜断面的石块**（0.036–0.052 厚）与石屑、石粉飞散，裂纹前低后高（额前 0.876、侧后抬高），露出颅腔。**裂开后是淡蓝石雕脑**：不再是蓝釉/蓝光，也不是暖灰石色，而是**淡蓝大理石**（底色 #acd2f4，蓝灰矿脉/做旧/积灰；同石雕刀痕凿带、细孔、少量崩口与清漆/环境反射；0 自发光、0 金属度）雕出的脑组织——**10.6 万顶点**（detail 72）、更宽圆有主次的解剖式脑回（含中央沟与大叶起伏）、额极/颞叶/纵裂/小脑体块，沟底压暗并积灰、脊面留刀痕；脑体较 1.0.22 缩约 6%、下移并略前移，顶面与残存颅缘协调，**嵌在破碎颅腔里**，不再是顶在额头上的蓝帽；焦点随动。胸像/石脑带刀痕崩口积灰，水线以上有约 0.16 单位高湿膜（更深更冷更亮、竖向水痕与湿润高光唇），镜面水有更亮倒影、贴胸弯月面亮带、毛细波纹与爆点同心环波。画面由独立离线渲染器 `film-src/` 渲染；标题/小字/按钮仍是原生 DOM 文字叠在视频之上；点击任意处、按任意键或 `SKIP`/`ENTER` 可跳过，每次会话只播一次。1.0.20 三轮盲审终审为实拍可信度 5/10（「高预算 CG 概念片头」档）；1.0.21 去血腥纯蓝、1.0.22 参考图钴蓝湿釉、1.0.24 改回石雕脑并整理「完整头部→裂开→石脑大小位置」、1.0.25 精细化整体建模并改淡蓝石脑，均按用户明确方向迭代，未再增加盲审轮、不宣称整片达到实拍电影标准；详见 `DESIGN.md`。旧版 60 fps 影院流与实时 3D 路径保留在 `?film3d=1`；设置页可点 `REPLAY INTRO 重播开场`；偏好「减少动态效果」时不播放。调试参数：`?intro=1`、`?intro=0`、`?introhold=1`、`?filmt=<s>`、`?filmstart=<ms>`、`?film3d=1`、`?filmposter=1`（详见 `DESIGN.md`；离线渲染另有 `?brainview=1`、`?nohair=1` 等审片 flag）。胸像扫描素材来自 Three D Scans（Aphrodite，The Usher Gallery, Lincoln），署名见 `p5/assets/CREDITS.md`。

工作台左下角还有一枚**音乐播放浮窗**：磨砂玻璃正方形，可拖动、可缩放；里面只有 12 顶点晶体与四圈轨道圆——轨道随音乐幅度涨缩，各自以不同的非线性速率旋转。内置三首原创氛围曲（`MEMENTO 记忆之器` / `FOCUS 专注` / `AFTERGLOW 余晖`，无缝循环），也可用 `＋` 或把本地音频文件拖进窗口播放；点击晶体或播放键播放/暂停，支持切歌、拖动进度、音量/静音。收起后音乐继续播放，左下角磨砂浮标可随时收回；位置、尺寸、音量与曲目自动记住（`localStorage`）。`FOCUS` 专注模式下仍可控制；偏好「减少动态效果」时视觉降速、不闪节拍；无 Web Audio 时仍可播放。详见 `DESIGN.md` 的「音乐播放浮窗」与 `p5/assets/CREDITS.md`。

## 架构

便携版：

```text
MemoryLab.exe
  ├─ runtime\bin\java.exe   → backend\memory-app.jar (Spring Boot, H2 file DB, :18081)
  ├─ docs\MemoryLabDocs.exe → Flask 文档/导师服务 (:15002)
  └─ nginx\nginx.exe        → app\ (P5, :18082)
                                ├─ /api/v1/* → :18081
                                └─ /api/*    → :15002
```

Docker 开发版：

```text
浏览器
  └─ P5 前端（Nginx，127.0.0.1:8080）
       ├─ /api/v1/*  → Spring Boot 后端 → MySQL
       └─ /api/*     → Python 文档服务 → SQLite + uploads
```

- **P5 前端**：`p5/index.html`，原生 HTML/CSS/JS + ECharts，单页。
- **记忆后端**：Java 17 + Spring Boot 3.3.5 + MyBatis-Plus + Flyway；FSRS v4.5。
- **便携数据库**：H2 文件库，MySQL 兼容模式；首次启动自动执行 Flyway 迁移。
- **文档服务**：Flask + PyMuPDF + python-docx/python-pptx + LLM。
- **生成卡片的桥**：文档服务把教程章节压成结构化 docx，调用 `/api/v1/import/docx`，归入 `教材翻译` 卡组。

## 黑白双主题

右上角 `WHITE 白 / BLACK 黑` 随时切换，选择保存在本机：

- **BLACK 黑 · P5**：黑底、正红 `#e60012`、米白纸 `#f7f4ee`；预告信卡、Anton/Archivo 剪贴字、斜切纸卡、红色错位阴影与星纹。
- **WHITE 白 · P3**：近白水面 + 蓝 `#1b57ff` / 青 `#35d1e8` / 洋红 `#f0417f`，白色斜切面板、幽灵英文大字、黑色斜体标题。

两套主题共用同一套页面和功能。原 **ARACHNE 工作台**皮肤已移除（不再提供第三套主题）；旧数据里保存的 `arachne` 会自动迁移到黑色 P5。

## 性能与资源（1.0.16 起）

首屏加载已做一轮不改变视觉的优化：

- DeepTutor / KaTeX / Archive 3D 模型改为按需加载；卡片页不再预下载 3D 档案馆模型；
- 回忆卡字体改用开源 Archivo Black（SIL OFL，17 KB WOFF2）；Anton 转为 20 KB WOFF2（1.0.23 移除了 KoreanKRSM/P5R 字体）；
- Docker 与便携版 nginx 开启 gzip，`assets/` 与 `vendor/` 缓存 1 天；
- 移动端导航改为单行横向滑动，内容上移，窄屏多出约 90 px；
- 开场影像的片头体积：1.0.25 二十四帧成片 1.39–3.01 MB/套 + 全幅海报 0.15–0.30 MB/套；桌面黑：流 3.01 MB + 海报 0.30 MB ≈ 3.31 MB，首次片头约 4.8 MB / 24 请求。首屏基础传输 ≈1.28 MB 与「按需加载、不预下载模型/three」策略未变；预滚海报约 0.05 s 就绪，视频 0.3–0.5 s 就绪。
- 开场影像迭代：**1.0.18** 把实时 WebGL 版换成离线渲染 60 fps 影院流 + 原生 DOM 文字；**1.0.19** 修掉镜头顿挫与爆炸 y 跳变；**1.0.20** 按电影实拍光学重写离线渲染器（真实镜面水/景深/动态模糊/体积光/颗粒），薄头盖骨、灰粉脑与血管，三轮严格盲审（2.5 → 4.0 → 5.0）后一次渲染六套；**1.0.21** 按用户新方向改为纯蓝脑（无血管/血水/脑膜，4600 站点细密脑回）、大理石刀痕/崩口/积灰、真实水线湿膜与更亮弯月面倒影；**1.0.22** 按 4 张参考图（深钴蓝湿釉高光脑图 + 正/侧/顶视解剖示意）重做脑：排查出 three.js `PolyhedronGeometry` 的 detail 是每边分段数（旧 detail 6 实际仅约 490 顶点/半球），提升到 detail 56（约 3.25 万顶点/半球、双半球 6.5 万）；脑回从 Voronoi 细胞凸块改为域扭曲等值脊（iso-ridge）连续卷曲脑回（主/中/细三频段 + 深窄脑沟）；加入额极收窄、颞叶外凸、Sylvian 槽、加宽加深纵裂、更大且 46 道叶片的小脑；脑整体上移 0.05/前移 0.02 让更多脑组织与纵裂露出；材质改为深钴蓝湿釉/玻璃（金属度 0.38、clearcoat 1.0/0.085、环境 1.36、蓝色镜面）+ 解析式左上前方蓝白湿润高光（34/8/2.5 次幂三层）+ 细云絮/条纹/折痕；色散降到 0.00035/0.00050、光晕改柔和暖白，去掉蓝脑高光上的红/品红彩边。六套成片/海报重渲重编（`?v=20261217c`）；QA 37/37、qa3d 26/26、qa-theme 42/42、qa-music 44/44、deployed 三主题通过；8080 Docker 本轮正常 build + 重建成功；便携版同步并静态核验 18082 新片/海报 200、起播与自动关闭正常。**1.0.22 未重跑完整 FPS 矩阵**（脑网格增到约 13 万三角后仍为 24 fps 单层视频，渲染耗时约 90 s/套；预滚/自动关闭逻辑未改，`qa.js` 实测起播后约 5.1 s 自动关闭）。`?film3d=1` 保留旧实时 3D 便于对比。 **1.0.24** 按用户新反馈重做：① 脑换成与胸像同一种大理石（共用 `marbleMat`：矿脉/云絮/刀痕/细孔/积灰/少量崩口；顶点色沟槽做旧+沟底积灰；去掉蓝釉、蓝高光、蓝光/自发光与解析高光，补光/冲击光/光晕改回暖石色）；② 先让完整头部和谐：以扫描穹顶为底生成程序化盘发发冠（中分波浪发绺、细发丝沟、顶部隆起，与侧后卷发/发带衔接），盖住原先光滑开裂的「脑壳盖」，0–0.95 s 是完整古典胸像，爆点与碎裂同步消失；③ 再裂开：13 块石块改为外大理石+内新鲜断面（`freshStoneMat`）、加厚至 0.036–0.052 并正立于穹顶，碎屑同石材；破口前低后高（0.876 + 侧 0.032/后 0.100），颅缘托住脑；④ 再调脑大小/位置：几何缩约 6%、群组下移到 y=0.985/z=0.085、最终比例约 0.99、焦点 y=1.12，使石脑嵌入破碎颅腔。六套成片/海报重渲重编（`?v=20261223a`）；QA 37/37、qa3d 26/26、qa-theme 42/42（按 1.0.23 原创文案更新，静态服务器 stub 后端 heatmap）、qa-music 44/44、deployed 三主题起播正常；8080 Docker 正常 build+重建；18082 实机 0 报错、5.10 s 自动关闭。更新包 `MemoryLab-Update-1.0.24.zip`（86.1 MB，133 项，SHA256 `1FC521A958B1887310B6656096E9B741408FF0D48DBC5149A5F60875E6F78A2C`；基于 1.0.23 便携树重建）；MSI 1.0.24 未重建。**1.0.24 未重跑 FPS 矩阵**（石脑+发冠使 warmup 约 96–182 s/套、112 帧×3 子帧约 17–22 s/套，成片仍为 24 fps 单层视频）。 **1.0.25** 按「精细化整体建模，然后大脑颜色改为淡蓝」继续精修：脑 `detail 56→72`（每半球约 5.3 万顶点、双半球 10.6 万）；脑回三频 4.4/7.8/12.6、更圆功率、加入 2.6 频大叶起伏与每半球中央沟，小脑 detail 32/72 点/58 频叶片；古典型盘发发冠发绺 5.9→8.2 频 + 三层发丝沟 + 后上方盘发髻（同大理石）；石块加厚至 0.040–0.062 并细化为 6×28 网格，石屑 3×14；重新启用 7+3 块石质颅缘碎片（外大理石/内新断面，仅侧后）；**脑改淡蓝石材**：`brainMarble` 底色 #acd2f4（白 #afd4f5）、蓝灰矿脉 #6388ab、做旧 #456380、积灰 #d4e7f6，共用雕塑大理石刀痕/积灰/清漆/环境反射，0 自发光/0 金属度，脑内补光改冷白蓝 0.50，冲击光冷白；大小/位置保持 1.0.24（缩 6%、y .985/z .085、最终 ~0.99）。六套重渲重编（`?v=20261223b`）；QA 37/37、qa3d 26/26、qa-theme 42/42、qa-music 44/44、deployed 三主题起播正常（8080 仅 frontend 重建，旧 backend 缺 heatmap → 1 条无关 404）；18082 实机 0 报错、~5.1 s 自动关闭；更新包 `MemoryLab-Update-1.0.25.zip`（86.1 MB，133 项，SHA256 `C10858B0538CBB6D7FA5C9DB59E2E86AFAE6B9294F9DB583AE570738CC5FC626`）；MSI 1.0.25 未重建。**1.0.25 未重跑 FPS 矩阵**（warmup 约 102–110 s/套，112 帧×3 子帧约 14–16 s/套）。

细节与维护命令见 `DESIGN.md` 的「性能与体积」一节。

## DeepTutor 全功能工作台
- 顶栏 `DEEPTUTOR 全科` 内嵌完整 DeepTutor v1.7.3（Chat / Learning / Knowledge / Book / Reading / Notebook / Memory / Calendar / Task Board / Partners / Research / Visualize 等）。
- 本地服务地址 `http://127.0.0.1:3782`，后端 `http://127.0.0.1:8001`；启动器会随 Memory Lab 自动拉起。
- DeepTutor 使用独立工作区 `data/deeptutor`，不会修改 Memory Lab 的 1146 张卡、文档库和教程。
- 模型配置来自 DeepTutor 自己的 Settings；Memory Lab 的卡片/文档数据不会自动导入，避免误覆盖。

## 文档 → 图文教程
- 文档页每份已提取课件都有 `TUTORIAL 图文`：把 `document_blocks` 里的文字和图片按原始顺序重组成 **DOCX + 独立 HTML**。
- 输出到 `data/docs/tutorials/doc_<id>/`，其中 `_图文教程.docx` 内的图片已嵌入，`images/` 保留原图。
- 生成后页面出现 `OPEN FOLDER 打开文件夹`，由本地文档服务调用 Windows 资源管理器直接打开；同时可 `VIEW 在线查看`。
- 旧课件如果只有文字块，会尝试从原 PDF/DOCX/PPTX 补提取页面图或媒体图；确实没有图片时明确提示生成的是纯文字教程。

## 五维与导师浮窗

- **五维成长**：统计页默认是 P5 黄色五角星（暗基底星 + 5 层刻度 + 金色分面数值星 + 黄底标签），也可切雷达。成长规则沿用 Velvet：初始全为 Lv.1 / 0 点，阈值 40 / 200 / 350 / 500；复习 +知识，挑战 +胆量，生成卡 +灵巧，导师提问 +温柔/魅力，点数保存在本机 `localStorage`。白色主题自动改为深蓝星面/标签。
- **ARCHIVE 3D**：卡片页独立三维视图，直接复用 RhineLabUI 的 `ArchiveScene`、`archive-cassette.glb`、SSAO/长焦相机和 9×32 InstancedMesh 阵列，按 5 列 × 32 行渲染 288 个档案盒；每页 40 张记忆卡，5 列 × 8 行映射，支持 642 张全量分页和 COL 01–05 列切换。打开时阵列铺满视野，点击档案盒后镜头推进、盒体抬起，右侧显示对应记忆卡。支持 `PREV/NEXT` 分页、`COL 01–05` 切列、方向键切列、PageUp/PageDown 翻页、拖拽旋转、滚轮缩放、`RESET VIEW`、`LIST 列表`、`Esc` 关闭。档案盒材质跟随主题：黑色 P5 为深青黑玻璃 + 青边，白色 P3 为冷白玻璃 + 淡蓝边；切换主题时即时更新。视觉来源与许可证见 `NOTICE`。
- **档案盒换选动效**：`NEXT`/`PREV` 翻页或切列时，上一张卡片降到第二高（预览高度）并保留在原位，新卡片升到最高，镜头跟随最高的卡片居中。
- **ARCHIVE 3D 性能**：卡片页预取 GLB、`modulepreload` 预加载场景模块；打开时只请求一次 `/cards?size=2000`，先渲染到 loading 遮罩后再生效；默认关闭 Bokeh、限制 DPR，若预热后帧时间仍偏高自动关闭 SSAO。首次打开不再等连续多次 API，后续翻页只换记忆卡映射。
- **复习页删除**：复习卡片右侧 `SESSION 本轮` 增加 `DELETE 删除本卡`。适合删除教材切分产生的错误/重复卡；确认后调用 `/cards/{id}` 删除，并直接跳到下一张，本轮进度同步更新。
- **TEACH 教学**：新导航页。支持文件/文件夹选择与拖拽导入、AI 简化资料、本软件阅读器、可调番茄钟；阅读器与番茄钟在“本应用观看”时展开。
- **资料落点**：原始文件保存在 `data/docs/uploads/`，提取后的文本块存入 `data/docs/tutor.db` 的 `document_blocks`；导师通过 `search_textbook` 检索这些块，简化结果写回 `simplified_text`。
- **learn v7 内置导师**：导师页带 `LEARN 学懂材料` 入口，也支持在输入框输入 `/learn ...`。模型会先定靶子（目标/经验/deadline），再按 skill 砍量、讲解、配图、一页纸复述、5 题检验、记录状态和排复习；参考文件通过 `read_learning_skill_reference` 按需读取。
- **导师输出规则（Vibe Learning × i-have-adhd 适配版）**：TUTOR 页默认 CLEAN 风格合并了 Vibe Learning 的“模型 + 图解 + 分步 + 真术语白话 + 复述迁移”和 i-have-adhd 的“先给下一步、编号、具体下一步、状态复述、分钟级估计、无开场白/客套”。AI TUTOR 浮窗/文字问答使用文字版规则（不渲染图，不输出占位符）。完整说明见 [docs/导师输出规则-20261218.md](docs/导师输出规则-20261218.md)。
- **新学监视器与新学热力图**：程序打开时记录知识库预览/外部打开、阅读材料、书页与教程阅读时长；AI 出题（exam-ai）同时计入新学。STATS 页新增 `NEW LEARNING HEATMAP 新学热力`，与全年复习热力并排对照，显示新学覆盖、新学占学习日与阅读/AI 题量。说明见 [docs/新学监视器与热力图-20261220.md](docs/新学监视器与热力图-20261220.md)。
- **成就系统提案**：三层反馈（即时提示 / 成就徽章 / 长期画像）、MVP 10 个成就、防刷口径与分阶段落地；仅提案，尚未实现。见 [docs/成就系统提案-20261220.md](docs/成就系统提案-20261220.md)。
- **导师浮窗**：导师页右上角 `FLOAT 浮窗` 或右下角常驻 `T 导师` 按钮；支持 Document Picture-in-Picture 的浏览器得到系统置顶小窗，不支持时回退普通窗口或应用内浮层。

## 配置 LLM

打开 `CONFIG 设置`，填写 OpenAI 兼容接口的 API Key / Base URL / Model。

Docker 开发版也可以在同目录 `.env` 中配置：

```env
LLM_API_KEY=sk-...
LLM_API_BASE=https://api.deepseek.com/v1
LLM_MODEL=deepseek-chat
MYSQL_ROOT_PASSWORD=memory_root_pwd
```

没有配置 Key 时，文档仍可提取、阅读、生成卡；只是不会翻译简化或 AI 答疑。

如果你使用 **opencode-go**，配置为：

```text
Base URL: https://opencode.ai/inference/go/openai/v1
Model:    deepseek-v4.1-flash
```

opencode-go 的 Key 以 `oc_sk_` 开头，不是 DeepSeek 官方 Key；不要填 `api.deepseek.com`。

## 教材 → 记忆卡

1. `DOCS 文档` 上传 PDF / Word / PPT；
2. `EXTRACT 提取` 抽文字/图片/公式区域；
3. `SIMPLIFY ALL 全部简化` 或按章节简化（需要 LLM）；
4. `VIEW 查看` 阅读教程；
5. `MAKE CARDS 生成记忆卡` → 自动导入 `教材翻译` 卡组；
6. 去 `REVIEW 复习` 开始 FSRS。

## 从源码构建便携版

前置：Windows、JDK 17、Maven、Python 3.12、PowerShell 7、curl。

```powershell
# 1. 后端
cd backend
mvn -DskipTests package
cd ..

# 2. 文档服务（PyInstaller）
cd docs-service
python -m pip install pyinstaller flask flask-cors PyMuPDF python-docx python-pptx Pillow lxml requests
pyinstaller --noconfirm --onedir --name MemoryLabDocs portable_entry.py
cd ..

# 3. JRE
jlink --add-modules ALL-MODULE-PATH --strip-debug --no-header-files --no-man-pages --compress=2 --output desktop/portable/runtime

# 4. Nginx（下载 Windows 版后解压到 desktop/portable/nginx）
# 5. 复制 p5 到 desktop/portable/app
# 6. 编译启动器
csc /target:winexe /platform:x64 /out:desktop/portable/MemoryLab.exe desktop/win/PortableLauncher.cs
```

完整脚本与目录说明见 `docs/PORTABLE.md`。

## 目录

```text
memory-app/
├── backend/            Spring Boot + MyBatis-Plus + FSRS（H2/MySQL）
├── p5/                 主前端（P5 / P3 双主题）
├── docs-service/       文档 / 导师服务
├── desktop/
│   ├── win/            启动器源码（Docker 版 + 便携版）
│   └── portable/       便携构建产物（不提交）
├── docker-compose.yml
├── docs/               架构说明
└── .github/workflows/  CI
```

## 说明

- 单用户、本机使用，没有登录；所有端口只绑定 `127.0.0.1`。
- 文档服务的 API Key 存在本地 SQLite；这是本地单用户取舍。
- 便携版数据在 `data/`，升级时保留该目录。
- 旧 Vue 前端 `frontend/` 只作历史参考，不再由 compose 使用。

## License

代码 MIT，见 [LICENSE](LICENSE)。第三方组件与视觉素材见 [NOTICE](NOTICE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)；开源项目致谢与原仓库地址见 [致谢与开源项目](#致谢与开源项目)。

Persona 5 / Persona 3 是 ATLUS / SEGA 的商标与版权作品。本项目是独立项目，与 ATLUS/SEGA 无关联、未获其背书；P5/P3 仅作为黑/白主题的风格代号。自 1.0.23 起，项目不再包含 Persona 5 / Persona 5 Royal / Persona 3 / Persona 3 Reload 的任何美术、Logo、字体、音乐或其它第三方素材。
## DeepTutor 原生 P5 工作台
- 顶栏 `DEEPTUTOR 全科` 不嵌入 iframe，使用 Memory Lab 自己的 P5 页面：Overview / Tutor / Learning / Knowledge / Notebook / Memory / Calendar / Tasks / Partners / Research / Visualize。
- Tutor 直接使用 DeepTutor WebSocket（`/dt-ws`），支持 Chat / Explain / Solve / Research / Visualize 模式。
- Knowledge、Notebook 使用 DeepTutor HTTP API，经本地 Nginx `/dt-api/` 转发。
- DeepTutor 使用独立 `data/deeptutor` 工作区；不会改写 Memory Lab 的 1146 张卡与文档。

## 扫描版 PDF / OCR（1.0.15）

- DOCS 上传纯图片 PDF 时，逐页检测文字层；无文字层自动调用内置 RapidOCR（来自 Umi-OCR 的独立引擎）。
- OCR 文本按位置写回 block_order，后面的翻译/图文重组与普通 PDF 一致。
- 章节优先读 PDF 书签；没有书签时按 `第X章 / 第X节 / Chapter N / 大字号短标题` 识别章节。
- OCR 引擎位于 `docs/umi-ocr`，由文档服务按需启动，不弹 Umi-OCR 主界面。
- Umi-OCR 使用 MIT License，许可证随包放在 `docs/umi-ocr/LICENSE`。

## 新手使用手册

- [Word 版](docs/MemoryLab-新手使用手册-1.0.13.docx)
- [PDF 版](docs/MemoryLab-新手使用手册-1.0.13.pdf)
- [Markdown 版](docs/MemoryLab-新手使用手册-1.0.13.md)

适合第一次使用的用户：解压、启动、配置 API Key、复习、上传教材、扫描 PDF OCR、备份和常见问题。

## Frontend runtime: OpenUI

The root frontend is now **OpenUI + React 19** (`openui-app/`), built with Vite. It replaces the primary P5 interaction/state layer while keeping the existing Spring Boot and DeepTutor APIs.

- Root app: `openui-app/`
- Packaged root: `desktop/dist/MemoryLab-1.0.15-win64/app/`
- Full previous P5 app: `desktop/dist/MemoryLab-1.0.15-win64/app/legacy/`
- Pre-migration backup: `backups/p5-before-openui-20261208-2124`
- Rollback tag: `pre-openui-20261208-2124`
- Build/deploy details: `openui-app/README.md`

## 致谢与开源项目

Memory Lab 能走到今天，离不开这些开源项目的作者与维护者。下面按「直接结合 / 参考」「前端与可视化」「后端与运行时」整理了主要项目，共 **28 个 GitHub 仓库**（含 3 个 FSRS 算法参考仓库），并标注原仓库地址与许可证。许可证以各上游仓库为准；完整许可与素材说明见 [NOTICE](NOTICE)、[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

### 直接结合 / 规则与设计参考

- **DeepTutor**（v1.7.3，Apache-2.0）— [HKUDS/DeepTutor](https://github.com/HKUDS/DeepTutor) — 全功能 AI 导师工作台：Chat / Learning / Knowledge / Book / Reading / Notebook / Calendar / Task Board / Research / Visualize 等；Memory Lab 通过独立工作区、`/dt-api` 与 `/dt-ws` 接入，不改写其原始数据。
- **Vibe Learning**（MIT）— [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) — 导师输出规则参考：模型 + 图解 + 分步 + 真术语白话 + 复述迁移；参考副本在 `docs/reference/vibe-learning/`，未直接执行其代码。
- **i-have-adhd**（MIT）— [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd) — 导师输出规则参考：先给下一步、编号、具体下一步、状态复述、分钟级估计、少客套；参考副本在 `docs/reference/i-have-adhd/`，未直接执行其代码。
- **diagram-design**（MIT）— [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) — 导师图解默认渲染规范；内置副本在 `skills/diagram-design/`。
- **OpenUI**（MIT）— [thesysdev/openui](https://github.com/thesysdev/openui) — UI token / 组件结构参考；`openui-app/` 保留 OpenUI + React 运行时。
- **awesome-design-md**（MIT）— [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) — Raycast / Vercel 设计分析，用于黑白双主题的层次、边框与强调色参考。
- **RhineLabUI**（MIT）— [LBEILC/RhineLabUI](https://github.com/LBEILC/RhineLabUI) — ARCHIVE 3D 的 `ArchiveScene`、`archive-cassette.glb`、SSAO / 档案盒构成与卡片表面视觉参考。
- **Umi-OCR**（MIT）— [hiroi-sora/Umi-OCR](https://github.com/hiroi-sora/Umi-OCR) — 内置离线 OCR 引擎与模型，用于扫描版 PDF 的文字层识别；许可证随便携包放在 `docs/umi-ocr/LICENSE`。
- **RapidOCR**（Apache-2.0）— [RapidAI/RapidOCR](https://github.com/RapidAI/RapidOCR) — Umi-OCR 内置的 OCR 运行时；Memory Lab 以独立引擎方式调用。
- **FSRS 算法参考** — [open-spaced-repetition/fsrs4anki](https://github.com/open-spaced-repetition/fsrs4anki)、[open-spaced-repetition/ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)、[SqueakyRobot/fsrs](https://github.com/SqueakyRobot/fsrs) — 间隔重复调度公式与 v4.5 文档参考；Memory Lab 为自写 Java 实现（`FsrsScheduler`），未直接打包这些库的代码。

> 视觉素材说明：1.0.23 起，原先的 P5R-CallingCard 底图/边框/Logo、KoreanKRSM 字体、P3RE 波浪与 P5 风格星纹/纸张纹理已全部移除，替换为原创红黑靶心/纸框/ML 徽章、星纹与波浪（`p5/assets/card/`、`p5/assets/p5/`、`p5/assets/waves/`）；开场影像、音乐、Aphrodite 3D 扫描、字体等署名见 [p5/assets/CREDITS.md](p5/assets/CREDITS.md) 与 [NOTICE](NOTICE)。保留的是黑红纸片与蓝白波浪的风格语言；Persona 5 / Persona 3 为 ATLUS / SEGA 商标，本项目独立、无关联。

### 前端与可视化

- **Three.js**（MIT）— [mrdoob/three.js](https://github.com/mrdoob/three.js) — 应用使用 r183：ARCHIVE 3D（OrbitControls / GLTFLoader）；开场影像片源使用 r160 离线渲染。
- **Apache ECharts**（Apache-2.0）— [apache/echarts](https://github.com/apache/echarts) — STATS 页统计图、全年复习热力图、新学热力图。
- **KaTeX**（MIT）— [KaTeX/KaTeX](https://github.com/KaTeX/KaTeX) — 数学公式渲染。
- **Mermaid**（MIT）— [mermaid-js/mermaid](https://github.com/mermaid-js/mermaid) — 用户明确要求时的 Mermaid 图解渲染（v10.9.5）。
- **PDF.js**（Apache-2.0）— [mozilla/pdf.js](https://github.com/mozilla/pdf.js) — PDF 预览（`p5/vendor/pdfjs`）。
- **React**（MIT）— [facebook/react](https://github.com/facebook/react) — `openui-app/` 运行时。
- **Vite**（MIT）— [vitejs/vite](https://github.com/vitejs/vite) — `openui-app/` 构建工具。

### 后端与运行时

- **Spring Boot / Spring Framework**（Apache-2.0）— [spring-projects/spring-boot](https://github.com/spring-projects/spring-boot) — 记忆后端。
- **MyBatis-Plus**（Apache-2.0）— [baomidou/mybatis-plus](https://github.com/baomidou/mybatis-plus) — 持久层。
- **H2 Database**（MPL-2.0 / EPL-1.0）— [h2database/h2database](https://github.com/h2database/h2database) — 便携版本地文件数据库。
- **Flyway**（Apache-2.0）— [flyway/flyway](https://github.com/flyway/flyway) — 数据库迁移。
- **Flask**（BSD-3-Clause）— [pallets/flask](https://github.com/pallets/flask) — 文档 / 导师服务。
- **PyMuPDF / MuPDF**（AGPL-3.0）— [pymupdf/PyMuPDF](https://github.com/pymupdf/PyMuPDF) — PDF 解析与页面/图片提取；对应源码在本仓库 `docs-service/`。
- **Nginx**（BSD-2-Clause）— [nginx/nginx](https://github.com/nginx/nginx) — 静态页面与 API 反向代理。
- **OpenJDK / Eclipse Temurin**（GPLv2 + Classpath Exception）— [openjdk/jdk](https://github.com/openjdk/jdk) — 便携版 Java 运行时。
- **SQLite**（Public Domain）— [sqlite/sqlite](https://github.com/sqlite/sqlite) — 文档服务、任务板、DeepTutor 工作区的本地存储。

另有 Flask-CORS、python-docx、python-pptx、Pillow、lxml、requests 等传递依赖，许可证与说明见 [NOTICE](NOTICE)。

再次感谢所有作者与维护者。若名单有遗漏，或署名方式 / 链接需要调整，欢迎提 issue 或 PR 指正。
