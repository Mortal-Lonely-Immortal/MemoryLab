# Memory Lab 全功能实现课程表

> 从启动器、前端、Spring Boot、Flask、数据库、Nginx 到 DeepTutor：每个功能怎么构造、怎么优化、中间件怎么选。

版本：2026-12-02 · 对应 Memory Lab 1.0.15

## 怎么用这份课程表

每个功能都按同一条链路学习：`需求/验收 → 表与索引 → Entity/Mapper → Service → Controller/API → 前端状态与渲染 → 中间件/部署 → 性能与故障`。先按 A–G 顺序走一遍，再挑自己要做的那一行深入。

总课时约 230 小时；每课 2–6 小时，建议每课都提交一个可运行的小改动，而不是只看。

## 课程表

| 课次 | 阶段 | 功能 | 代码入口 | 数据/接口 | 实现构造 | 性能优化 | 中间件/选型 | 课时 | 练习 |
|---|---|---|---|---|---|---|---|---|---|
| A1 | A | 运行拓扑与端口 | `desktop/win/PortableLauncher.cs；nginx/conf/nginx.conf` | `127.0.0.1:18080/18081/15000/3782/8001` | 先画进程图：启动器拉起 JRE、Flask、Nginx、DeepTutor；Nginx 静态页 + 反代；浏览器只认 18080。 | 端口冲突先查监听进程；启动器只负责拉起和健康检查，不承载业务。 | Nginx 做入口；Tomcat/Flask 只绑回环；禁公网暴露。 | 3h | 手画拓扑并标出每个端口、进程、数据目录。 |
| A2 | A | 便携目录与数据隔离 | `MemoryLab-1.0.15-win64/；data/` | `程序目录 vs data/db、data/docs、data/deeptutor` | 程序文件可替换，data 不可打包；更新器只迁移 data。 | 备份 data 即可恢复业务；程序目录不写用户数据。 | 文件系统即存储；无需对象存储。 | 2h | 列出哪些目录可删、哪些必须备份。 |
| A3 | A | C# 启动器生命周期 | `PortableLauncher.cs：Main/StartAll/StopAll` | `进程、环境变量、health URL` | 用 WinForms 壳 + ProcessStartInfo 管理四类服务；启动后等待 health，关闭时优雅停服。 | 健康检查用短超时轮询；避免 UI 线程阻塞，启动放 Task.Run。 | Windows 服务/任务计划可替代启动器；便携场景保留 exe。 | 4h | 给启动器加一个“只启动后端”的调试参数。 |
| A4 | A | 停止服务与故障恢复 | `StopAll；SystemController /shutdown` | `java -jar、nginx -s stop、docs、DeepTutor` | 先业务后网关：后端 shutdown → 文档/DeepTutor → Nginx；异常时兜底 kill。 | H2 必须正常关闭，避免 .mv.db 损坏；不要直接杀 Java。 | 进程守护可换 WinSW/NSSM；单机不需要。 | 3h | 模拟端口占用，验证启动器报错和清理。 |
| A5 | A | 更新器与回滚 | `PortableLauncher.cs：UpdateFromPackageAsync/ExtractPackage/CopyTree` | `VERSION.txt、zip、data/updates/backup-*` | 校验 zip 路径 → 解压 staging → 停服 → 备份被覆盖文件 → 复制 → 重启；data 永远跳过。 | 增量包只带 app/backend；完整包备份大；更新前检查磁盘。 | 自更新需独立 updater 进程；当前不替换运行中的 MemoryLab.exe。 | 5h | 构造一个只含 app/index.html 的假更新包并跑通备份/替换。 |
| B1 | B | P5 壳、导航与主题 | `p5/index.html：nav-tab、data-page、theme CSS` | `localStorage 主题；SPA 页面切换` | 用原生 JS 做单页壳：nav 事件 → renderX(main)；主题用 html[data-theme]；不引入构建链。 | 首屏只渲染当前页；组件按需挂载；避免一次生成全部 DOM。 | 无框架是刻意选择：便携、无 npm；复杂后再上 Vite/React。 | 4h | 新增一个页面并接入导航，不刷新整页。 |
| B2 | B | REVIEW 状态机 | `reviewState、drawReviewCard、checkRecall、rateReview` | `queue、phase=recall/result、entered/result` | 状态机：未答→回忆/选择→结果→评分→下一张；所有分支由 phase 驱动。 | 只重绘卡片区域；评分后释放上一张 DOM/定时器。 | 前端状态机比路由更合适；不要用全局 DOM 拼字符串到失控。 | 5h | 画出 recall/choice/result/empty 四态图并补异常态。 |
| B3 | B | 选择题模式 | `drawReviewCard/choiceBlockHtml/chooseReviewOption；ReviewController /choices` | `views.review_choices、card.back、wrong 字段` | 取当前卡+3 个干扰项（同笔记→同卡组→全库），打乱；选对绿、选错红并 POST /wrong。 | 选项接口只取候选上限；不要每次全表扫描；缓存同卡选项。 | 选项生成可放后端；LLM 生成干扰项成本高，先规则。 | 5h | 给选择题加键盘 1–4 选择和无障碍焦点。 |
| B4 | B | CARDS 列表与筛选 | `renderCards、cardFilterParams、loadCards` | `/cards 分页、bookId/deckId/state/favorite/wrong` | 查询参数 → 后端分页 → 卡片分组/表格；筛选状态集中在 cardsState。 | 分页 20；批量全选只选当前筛选结果；避免一次渲染 2000 张。 | 前端表格/虚拟列表；数据量大时服务端分页。 | 5h | 加“按创建时间排序”并保持分页/筛选不丢。 |
| B5 | B | 批量删除与自动分类 | `reclassifyCards/deleteSelected/deleteCategory` | `/cards/reclassify、/batch-delete、/batch-delete-filter` | 先要求书/章或筛选条件，再软删除；自动分类按来源书/章建 deck。 | 批量 SQL/事务，不要循环单条 delete；返回成功/失败数。 | 软删除保留复习日志；需要审计可加 operation_log。 | 4h | 构造 3 本书、10 章、100 张卡，验证分类幂等。 |
| B6 | B | 质量检查与坏卡清理 | `auditCards/cleanBadCards；CardQualityService` | `/cards/quality-audit、/quality-cleanup` | 启发式检测 echo/short/thin；只清未复习卡；先 dryRun 再确认。 | 全表扫描 4k 可接受；10 万卡要离线任务/索引。 | 规则引擎可换 LLM 评审，但成本高；先规则后模型。 | 4h | 给检测规则加单元测试，覆盖标题/命令/回环。 |
| B7 | B | LIBRARY 资料/卡片 | `dt-ingest 页面、uploadDocument/processDocument/simplifyDocument/generateCards` | `/api/documents/*、/api/v1/import/docx` | 上传→提取→简化→教程→生成卡；状态和进度条轮询。 | 大文件不阻塞 UI；轮询 800ms，完成即停；失败保留原文件。 | 文档服务独立进程，避免 Flask 解析拖垮 Java。 | 6h | 实现“上传后自动生成卡”的开关和失败重试。 |
| B8 | B | STATS 与五维 | `renderStats、initPersona、PERSONA_DIMS/PERSONA_ACTIONS` | `/stats/*、localStorage memoryLabPersonaPoints` | 统计用 ECharts；五维用 SVG 星形/雷达；升级由行为事件 awardAction。 | 图表按需初始化；五维只存本地，避免每次请求。 | 统计可加只读副本/缓存；单机直接查 H2。 | 5h | 把五维规则抽成配置表，不写死在 JS。 |
| B9 | B | METHOD LAB 方法实验 | `renderMethodLab、saveMethodEdit、saveMethodReview` | `/method-lab/*、learning_method/weekly_plan*` | 选 3–5 个方法→周计划→每日评分→周复盘；状态 DRAFT/ACTIVE/REVIEWED。 | 周数据小；评分用 upsert；方法列表缓存。 | 不需要 Redis；周计划是低频写。 | 4h | 加“本周方法对比”空态和删除计划。 |
| B10 | B | CONFIG/PLAN/STUDY | `renderSettings、PLAN、STUDY 页面` | `/settings、/auth/me、daily_plan` | 配置模型/学习限制；计划与学习页读取本地/后端状态。 | API Key 只存本机；保存前校验 URL/模型。 | 密钥不进日志/导出包；可接系统凭据库。 | 3h | 构造无 Key 场景，确认核心复习仍可用。 |
| B11 | B | AI 导师与 DeepTutor 前端 | `p5/deeptutor.js、dt-group-ai` | `/api/tutor/*、DeepTutor 3782/8001` | 聊天、划线、改写、图解、生成卡；DeepTutor 独立工作台。 | 图片/图解缓存；长回答分批渲染；失败回退。 | 导师服务与 DeepTutor 分进程；单机不引入消息队列。 | 6h | 给导师消息加取消请求和重试。 |
| C1 | C | 数据库表与 Flyway | `backend/.../db/migration/V1–V4` | `sys_user/deck/note/card/...` | 先表后码：主键、外键、唯一键、逻辑删除、时间戳；Flyway 版本化。 | 迁移只加不删；大表变更用新表/双写。 | H2 便携；MySQL/Postgres 用于多人。 | 4h | 写出 card/review_log/daily_stat 的 ER 图。 |
| C2 | C | 卡组/书/章/笔记 | `DeckService/NoteService、Deck/Note 实体` | `deck.parent_id、note.deck_id` | 书 parent_id=0，章 parent_id=书；卡片挂章；笔记保存原文/来源。 | 按 user_id,parent_id 建索引；树一次加载。 | 树结构可换 closure table，但两层无需。 | 4h | 实现“书删除时章/卡如何处理”的策略。 |
| C3 | C | 卡片 CRUD 与软删除 | `CardController/CardService/CardMapper` | `card 表、@TableLogic deleted` | Controller 校验 → Service 事务 → Mapper；分页/排序/筛选；逻辑删除。 | 列表只查需要的列；避免 N+1；批量 in 查询。 | MyBatis-Plus 足够；复杂报表可 JOOQ。 | 5h | 实现卡片版本号并发保护。 |
| C4 | C | 自动分类与质量闸门 | `CardClassificationService、CardQuality、ImportService` | `card.source/deck_id、quality 规则` | 来源解析书/章；导入前质量检测；重复 biz_key 跳过。 | 批量分类一次查询；质量规则纯函数。 | 规则可外置 JSON；LLM 评审作为异步增强。 | 4h | 为 20 种来源格式写分类测试。 |
| C5 | C | 复习队列与范围 | `ReviewService.queue、ReviewController` | `card.due_date/state/suspended/created_at、deck 子树` | due + new 混排；deckId 递归子树；createdOnly 按创建时间；limit 上限。 | (user_id,state,suspended,due_date) 索引；避免全表排序；缓存 deck 子树。 | 队列可换 Redis ZSET；单机 H2 足够。 | 6h | 压测 10 万卡队列，记录执行计划。 |
| C6 | C | FSRS 调度 | `FsrsService/FsrsScheduler、review_log` | `stability/difficulty/due_date、fsrs_param` | 评分 1–4 → 新 stability/difficulty/interval → 更新 card + 追加 log。 | 参数加载缓存；事务保证 card/log 一致。 | FSRS 库可替换；保留算法版本字段。 | 6h | 用固定评分序列验证 100 次调度可复现。 |
| C7 | C | 统计聚合 | `StatsService/StatsController` | `daily_stat、review_log、card` | overview/heatmap/forecast/leeches/state；按日聚合。 | review_log 按 (user_id, reviewed_at) 索引；预聚合 daily_stat。 | 报表库可选 DuckDB；单机 H2 足够。 | 5h | 给统计加 1 年数据基准。 |
| C8 | C | 方法实验室 | `MethodLabService/Controller` | `learning_method/weekly_plan/weekly_plan_item/method_log` | 内置方法→周计划→评分 upsert→复盘 decision。 | 计划/日志小表；按 user_id,week_start 索引。 | 不需要消息队列。 | 4h | 实现周计划复制到下周。 |
| C9 | C | 设置、收藏、错题 | `SettingsService、CollectionController` | `sys_user/settings、card.favorite/wrong` | 设置读写；收藏/错题筛选；wrongCount/lastWrongAt。 | favorite/wrong 建索引；汇总用 count。 | 收藏/错题可做物化视图；单机不必。 | 3h | 实现错题连续答对后自动移出。 |
| C10 | C | DOCX 导入卡片 | `ImportController/ImportService/DocxImporter` | `import_job/note/card` | DOCX 解析 → ParsedNote → 质量闸门 → note/card → 返回统计。 | 流式解析；批量插入；失败回滚任务状态。 | DOCX 解析用 POI/python-docx；大文件异步任务。 | 5h | 构造 1000 条知识点的导入基准。 |
| D1 | D | 文档上传与校验 | `api_documents.upload` | `documents 表、uploads/` | 扩展名+MIME+大小+路径校验；生成 doc_id；原文件保存。 | 分块上传/大文件；病毒扫描可选。 | 本地文件系统；多机换 S3/MinIO。 | 4h | 测试路径穿越、同名文件、磁盘满。 |
| D2 | D | PDF/Word/PPT/TXT 提取 | `DocumentProcessor / api_documents.process` | `documents、document_blocks` | 按类型选 PyMuPDF/python-docx/python-pptx；保持文字/图片顺序和页码。 | 流式逐页；图片懒加载；大文件后台线程。 | PyMuPDF 快；OCR 另走 RapidOCR。 | 6h | 构造 100 页混合文档，核对块顺序。 |
| D3 | D | 扫描版 OCR | `ocr_service、RapidOCR-json、170 DPI` | `document_blocks、images/` | PDF 无文本层→渲染页→OCR→块；保留页码/坐标。 | 只 OCR 无文本页；并发限 2；缓存页图。 | RapidOCR 本地；云端 OCR 作为备选。 | 5h | 对比 OCR 前后块数/耗时。 |
| D4 | D | 块、章节与图片 | `api_documents.chapters、tutorial` | `document_blocks.block_order/block_type` | 块类型 text/heading/slide_title/image；章节从标题/页码推断；图片路径。 | 按 document_id,block_order 索引；章节缓存。 | 块存储适合文档流水线；不要拆成微服务。 | 4h | 实现“按章节筛选简化”。 |
| D5 | D | 简化教程批处理 | `api_documents._do_simplify；llm_service.simplify_batch` | `simplified_text、_simplify_sessions` | 8 块/批，`<<<SEG>>>` 拼接；质量自检/重试；状态/进度。 | 质量自检是主要成本；改为批级抽检；缓存结果。 | LLM 网关可加队列/限流；单机用线程。 | 6h | 测 100 块简化的调用次数与耗时。 |
| D6 | D | 教程重组与导出 | `get_tutorial、tutorial_export` | `simplified_text/original_text、images` | 章节/页码分组；有简化用简化，否则原文；DOCX/HTML 导出。 | 导出异步；图片压缩；模板缓存。 | 本地导出；多用户可对象存储。 | 4h | 导出 100 页教程并检查图片顺序。 |
| D7 | D | 卡片生成与质量 | `card_export.build_cards_docx；ImportService` | `card/note、CardQuality` | 句子→单元→问题；当前仍有关键词标题被切成卡的风险；后端质量闸门兜底。 | 批量生成/导入；质量规则前移；不要每句一次 LLM。 | 规则优先，LLM 只补答案；避免成本失控。 | 6h | 重写切分规则：跳过标题/命令，问题取后文答案。 |
| D8 | D | 导师聊天与上下文 | `api_tutor.chat；ContextBuilder/HistoryBudgetExceeded` | `chat_history、上下文预算` | 消息→检索→拼上下文→LLM→保存；历史预算 35%，上限 131072。 | 裁剪旧历史/摘要；流式输出；超时重试。 | LLM 网关；单机不需要消息队列。 | 5h | 构造 50 轮对话，验证不超预算。 |
| D9 | D | 划线提问/检索 | `api_tutor.inspect；deeptutor.js selection` | `document_blocks/cards、chat_history` | 选区→search/explain；来源必须标注；解释不写聊天历史。 | 关键词/向量检索；限制返回条数。 | 可接 SQLite FTS5/pgvector；先关键词。 | 4h | 给检索加来源高亮和空结果。 |
| D10 | D | 回答改写/图解/导师卡 | `api_tutor.rewrite/visualize/cards；deeptutor.js` | `figures、notebook、card` | 改写两段式；图解 diagram-design HTML/SVG；导师卡需确认。 | 图解缓存；reasoning_effort=none；限制 1 图。 | 图解服务可独立；Mermaid 仅显式。 | 6h | 给图解加失败回退和手动重试。 |
| D11 | D | DeepTutor 工作台 | `deep-tutor/、3782/8001` | `独立 data/deeptutor、SQLite` | 独立进程/数据；不共享卡片库；启动器可选启动。 | 按需启动；健康检查；不阻塞主应用。 | FastAPI/Next 独立；单机不必容器化。 | 4h | 断开 DeepTutor，确认主功能不受影响。 |
| E1 | E | H2/SQLite/MySQL/Postgres | `application-portable.yml、database.py` | `memory.mv.db、tutor.db` | H2 便携零安装；SQLite 文档/聊天；MySQL/Postgres 多人。 | H2 连接池、WAL；SQLite WAL/ busy_timeout。 | 单机 H2；多用户 Postgres；不要为单机上分布式。 | 5h | 把 H2 换成 Postgres，列出改动点。 |
| E2 | E | Nginx 入口 | `nginx/conf/nginx.conf` | `18080 静态、/api 反代` | 静态 root ../app；/api→18081；docs→15000；DeepTutor→8001/ws。 | gzip、缓存头、keepalive、超时。 | Nginx 稳；Caddy 自动 HTTPS 更简单；本地 HTTP 足够。 | 4h | 加 gzip 和静态缓存并测 TTFB。 |
| E3 | E | Spring Boot/Tomcat | `pom.xml、application-portable.yml` | `内嵌 Tomcat 18081` | Controller→Service→Mapper；Flyway 启动迁移；全局异常。 | 连接池、懒加载、线程池、超时。 | Tomcat 足够；Undertow 高并发可替换；不引入网关。 | 5h | 给慢 SQL 加日志和阈值。 |
| E4 | E | Flask/文档服务 | `portable_entry.py、api_documents/api_tutor` | `15000、SQLite` | Blueprint 路由；后台线程；文件/LLM 服务分层。 | 生产用 Waitress/gunicorn；限制并发；请求超时。 | Flask 简单；FastAPI 类型/异步更好；重写成本中。 | 5h | 用 Waitress 启动并压测上传。 |
| E5 | E | 缓存/消息/向量库 | `无 Redis/MQ；DeepTutor 检索` | `可选` | 单机不需要 Redis/MQ；先优化 SQL/缓存页面；语义检索再上向量。 | 缓存热点统计/选项/图解；TTL；失效策略。 | Redis 用于多实例/队列；RabbitMQ 用于异步任务；pgvector 用于 RAG。 | 4h | 列出引入 Redis/MQ 的触发条件。 |
| F1 | F | 前端性能 | `P5 DOM/图表/列表` | `分页、缓存、按需渲染` | 首屏只画当前页；列表虚拟化；防抖筛选；图片懒加载。 | 减少 DOM 数；requestAnimationFrame；避免整页 innerHTML。 | 无框架时更要约束渲染边界。 | 4h | 用 Performance 面板找一次长任务。 |
| F2 | F | SQL/索引/事务 | `ReviewService/StatsService/ImportService` | `card/review_log/daily_stat` | 看执行计划；组合索引；批量写；短事务。 | 建议索引：queue、created_at、note_id、review_log 日期、deck 父子。 | H2 可换 Postgres；不要盲目加索引。 | 6h | 给队列/统计各写 3 个查询计划。 |
| F3 | F | LLM 性能与成本 | `simplify_batch、visualize、chat` | `token/上下文/缓存` | 批处理；关闭 reasoning；限制输出；缓存图解/摘要；失败降级。 | 按批计费；监控首字/完成/失败率。 | 网关可做限流/重试/多模型路由。 | 5h | 统计一次简化/图解的真实 token 成本。 |
| F4 | F | 并发与后台任务 | `_do_simplify 线程、StartAllAsync` | `线程/进程/队列` | 上传/提取/简化放后台；进度轮询；任务幂等。 | 线程池上限；取消；超时；服务重启恢复。 | 单机线程够；多实例用 Celery/RQ。 | 5h | 给简化任务加取消和重启恢复。 |
| F5 | F | 备份、更新、回滚 | `data/、更新器、VERSION` | `zip/backup` | 只迁移 data；更新前备份；失败保留旧包；版本/回滚策略。 | 增量包；校验 SHA；磁盘空间。 | 签名/对象存储发布；单机 zip 足够。 | 4h | 演练一次失败更新并回滚。 |
| F6 | F | 安全与隐私 | `API Key、127.0.0.1、路径校验` | `settings、uploads` | 密钥掩码；服务只绑回环；路径 realpath；上传 MIME；日志脱敏。 | 限流/大小限制；依赖扫描。 | 本地单用户；多用户需认证/租户隔离。 | 4h | 做一次上传路径穿越和密钥泄漏检查。 |
| G1 | G | 端到端验收 | `全部模块` | `API + UI` | 按功能矩阵：启动→导入→提取→简化→生成卡→复习→选择→统计→更新。 | 记录 P50/P95、错误率、数据一致性。 | 验收环境用干净包 + 迁移 data。 | 6h | 写 30 条验收用例并执行。 |
| G2 | G | 观测与日志 | `portable.log、Spring 日志、Flask 日志` | `日志/健康接口` | 统一 request id/文档 id/卡片 id；错误分级；健康检查。 | 结构化日志；慢请求；LLM 调用耗时。 | 本地文件日志；多机接 Loki/ELK。 | 4h | 给一次复习请求串起前后端日志。 |
| G3 | G | 重构与模块边界 | `controller/service/mapper、docs routes` | `包结构` | 把卡片生成、质量、选项、统计从大文件拆出；接口稳定。 | 先测后拆；保持 API 兼容。 | 模块化单体优先；不要过早微服务。 | 5h | 把 CardQuality/Choice 抽成独立模块并补测试。 |
| G4 | G | 演进路线 | `全部` | `—` | 先修数据质量，再做题库/选择题，再做多用户/云同步。 | 每阶段设性能/质量门槛。 | 按规模选 Postgres/Redis/对象存储/向量库。 | 3h | 写 3 个月/6 个月路线图。 |

## 核心构造模板

### 模板 1：任何 CRUD 功能

1. 表：主键、user_id、业务唯一键、created_at/updated_at、deleted。
2. Entity：字段与表一一对应，逻辑删除字段加 `@TableLogic`。
3. Mapper：继承 BaseMapper；复杂查询写 SQL/QueryWrapper。
4. Service：校验、事务、幂等、返回 View。
5. Controller：只做参数绑定和 Result 包装。
6. 前端：state → fetch → 渲染 → 错误/空态。
7. 验收：正常、空、重复、越权、并发、失败回滚。

### 模板 2：复习队列

`due + new` 两路查询 → 按 deck 轮转混排 → `limit` 截断 → 每条附 FSRS 预览。范围筛选先解析 deck 子树，再拼 `in` 条件；选择题范围用 `createdOnly` 按创建时间取卡，不受到期日限制。

### 模板 3：选择题

正确项 = `card.back`；干扰项优先同 note、再同 deck、最后全库；过滤命令/标题/过短文本；打乱后返回 options+correctIndex。前端选对绿、选错红，并 `POST /cards/{id}/wrong`，只改错题字段，不动 FSRS。

### 模板 4：文档流水线

上传（校验/存盘）→ 提取（PDF/DOCX/PPTX/TXT/OCR）→ 块（文字/图片/顺序）→ 简化（8 块/批、自检/重试）→ 教程重组 → 卡片生成 → 质量闸门 → 导入。每一步都要有状态、进度、失败原因和重试。

### 模板 5：导师图解

回答文本 → 是否需要图（结构/步骤/对比）→ `/api/tutor/visualize`（reasoning_effort=none）→ 1 张 HTML/SVG → iframe sandbox+CSP。显式“Mermaid”才走 Mermaid；失败不插入空 iframe。

### 模板 6：统计/五维

统计从 `review_log`/`daily_stat` 聚合；五维是学习行为分，不是业务数据：汲取=输入，理解=解释/简化，记忆=复习，思维=图解/方法，解决=选择/回忆。用 `awardAction` 统一加分，避免散落在业务代码。


## 数据库地图

| 库 | 表 | 用途 |
|---|---|---|
| H2 memory.mv.db | sys_user/deck/note/card/tag/card_tag/review_log/fsrs_param/daily_stat/import_job/study_session | 卡片、复习、统计 |
| H2 | learning_method/weekly_plan/weekly_plan_item/method_log | 方法实验 |
| SQLite tutor.db | documents/document_blocks/chat_history/daily_plan/app_settings 等 | 文档、导师、计划 |
| 文件系统 | data/docs/uploads、tutorials、data/deeptutor | 原文件、图片、教程、DeepTutor 独立数据 |


## 中间件选型速查

| 场景 | 现在 | 可选 | 什么时候换 |
|---|---|---|---|
| 本地入口 | Nginx | Caddy | 需要自动 HTTPS/更简配置 |
| Java 容器 | 内嵌 Tomcat | Undertow | 高并发/低内存 |
| 文档服务 | Flask | FastAPI/Waitress | 需要异步/类型/更高并发 |
| 业务库 | H2 | SQLite/PostgreSQL/MySQL | 多用户、并发写、远程访问 |
| 缓存 | 无 | Redis | 多实例/热点统计/队列 |
| 异步 | 线程 | Celery/RQ | 多实例/长任务/重试 |
| 向量检索 | 关键词 | pgvector/SQLite FTS5 | 语义 RAG 规模化 |


## 性能检查清单

- 队列：`(user_id,state,suspended,due_date)`、`(user_id,created_at)`、`(user_id,deck_id)`。
- 日志/统计：`review_log(user_id,reviewed_at)`；报表走 daily_stat。
- 导入：批量 insert/update，避免每条一次查询。
- 文档：只 OCR 无文本层；简化按批；质量自检抽检；图解缓存。
- 前端：分页、按需渲染、防抖、图片懒加载；不要一次画 2000 张卡。
- 交付：增量更新、备份 data、校验版本/哈希。


## 验收路线

A 启动 → B 首页/复习 → C 卡片/筛选 → D 上传/提取/简化/教程/生成卡 → E 选择题/错题 → F 统计/五维 → G 更新/回滚。每步记录 P95、失败率、数据一致性。
