# MemoryLab 代码优化审计

审计日期：2026-12-14  
审计范围：`backend` Java、`p5` 前端 JS/HTML、`desktop/win` 启动器、`backend/src/main/resources/db/migration`  
审计方式：静态扫描 + 重点路径人工阅读；本轮未改业务代码。

---

## 结论摘要

- 当前代码没有发现 Java/JS 层面的“指针”问题；C# 仅有 Win32 P/Invoke 的 `IntPtr`，属于必要接口，不建议改。
- 多维数组只有 C# 启动器里的 `string[,]` 环境变量参数；Java 没有 `[][]`，前端没有真正的多维数组。POI 的 DOCX 表格遍历是库本身的结构，无法避免，但已经及时压平成字符串，方向正确。
- 数据库共 15 张表，表数量不算失控；没有外键，关系靠代码维护。最大的问题不是“表太多”，而是时间字段单位不统一、N+1 查询和部分索引不足。
- 最值得做的优化集中在四条路径：
  1. 复习队列的按 deck 逐组查询；
  2. 周计划 / 复习统计的逐条查询；
  3. Agent Mentor 排程和资料导入的串行网络请求；
  4. 页面启动时无条件加载 Mermaid / ECharts / 3D 包。
- 建议先做“查询批量化 + 循环不变量外提 + 时间单位统一”，再考虑表结构调整。不要为了优化先拆表或引入复杂 ORM/缓存。

---

## 一、嵌套循环与可外提语句

### H1. `agentLocalFallback` 的日/块双层循环

文件：`p5/deeptutor.js:2999-3033`

现状：

- 外层遍历日期，内层遍历每天的时间块，这是生成 12 个时间块所必需的。
- 但内层每次重复计算：
  - `dur` 只依赖 `minutes`，与 `i/j` 无关；
  - `clock(m)` 函数在内层重复创建；
  - `Math.max(20, minutes)` 重复求值；
  - `works[index]` 被 `String()` 和 `.slice()` 重复转换。

建议：

- 把 `minutes`、`dur`、`clock`、`maxMinutes` 提前到循环外只算一次。
- `index`、`slot`、`endSlot` 保留在循环内。
- 把 19:00、70 分钟间隔、23:30 截止、最多 12 块提取成常量或配置，不要在表达式里散落魔法数字。

预期：逻辑更直观，循环体少一次函数创建和多次 `Math.*` 计算；对 12 个块收益有限，但这段代码是排程核心，可读性和可测试性收益更大。

### H2. Agent 预览的重复时间解析

文件：`p5/deeptutor.js:3143-3185`

现状：

- `rows.forEach` 中先解析一次 `start/end` 计算 `totalMinutes`。
- 第二次 `rows.forEach` 又解析 `start/end` 计算坐标范围。
- `dayRows.map` 内第三次解析同一批时间。
- 每次都做 `split(':')`、`Number(...)`，并在字符串和数字之间切换。

建议：

- 第一遍就把每条 schedule 转成 `{date, startMin, endMin, title}`。
- 后续按 `startMin/endMin` 直接排序、分组、算坐标。
- 统一只在边界处做一次 `HH:MM -> minutes` 转换。

### H3. 周计划的“计划-条目”嵌套查询

文件：`backend/.../service/MethodLabService.java:197-212`

现状：

```java
for (WeeklyPlan p : recent) {
    for (WeeklyPlanItem item : itemMapper.selectList(... p.getId())) {
        ...
    }
}
```

这是数据库调用在循环内，不是普通内存嵌套。最近计划最多 5 个，当前影响可控，但应改成一次查询。

建议：

- 一次查出 `recent` 所有 `planId` 对应的 items；
- 在内存中按 `planId` 分组；
- 同时把 `used/dropped/keep` 的判断从双重遍历改成一次遍历。

### H4. 复习队列的按 deck 查询

文件：`backend/.../service/ReviewService.java:259-280`

现状：

```java
for (Deck d : decks) {
    List<Card> cards = cardMapper.selectList(... d.getId());
    ...
}
```

deck 数量增长时是典型 N+1：D 个 deck 就是 D 次查询。当前 146 张卡、少量书章时还好，教材一多会明显变慢。

建议：

- 一条查询拿到当前用户所有候选新卡，按 `deck_id, id` 排序；
- 用一条 SQL 的窗口函数取每 deck 前 N 张，或分页后在内存分组；
- 复用 `mixed` 的交错抽取逻辑，避免 `newCards` 和 `due` 各写一套相同循环。

### H5. DOCX 表格遍历

文件：`backend/.../importer/DocxImporter.java:177-187`

现状：

- 行/单元格双层循环是 POI 的 API 结构，无法消失；
- 当前立即拼成 `String`，没有把 `List<List<String>>` 继续在系统里传播，这一点符合“避免多维数组”的目标。

建议：保留；只做 `StringBuilder` 预分配和 `clean()` 的小优化即可，不要为了“消掉嵌套”改成自定义二维对象。

---

## 二、算数与逻辑表达式

### A1. 冗余的最小值计算

文件：`backend/.../service/ReviewService.java:249-253`

现状：

```java
long quota = Math.max(0, user.getDailyNewLimit() - learnedToday);
int n = (int) Math.min(Math.min(quota, want), user.getDailyNewLimit());
```

`quota` 已经不超过 `dailyNewLimit`，外层 `Math.min` 是重复约束。

建议：

```java
int n = (int) Math.min(quota, want);
```

### A2. 重复的“收集直到 3 个”逻辑

文件：`backend/.../service/MethodLabService.java:214-243`

现状：

- 先把 `keep` 放进 `out`；
- 再遍历 `active` 一次，排除 `used/dropped`；
- 再遍历 `active` 一次，只排除已选；
- 三次都使用 `out.stream().noneMatch(...)` 判重。

建议：

- 用一个 `Set<Long> selected` 维护已选 methodId；
- 合并成一次顺序遍历；
- 保留“优先 KEEP，其次未使用，最后补足”的优先级即可。

这样逻辑表达式更短，判重从 O(n²) 变成 O(n)。

### A3. 正则重复编译

文件：

- `backend/.../service/CardQuality.java:51-55` 的 `normalize()`；
- `backend/.../service/ReviewService.java:224-232` 的 `usableChoiceText()`；
- `backend/.../importer/DocxImporter.java:252-254` 的 `isNavigation()`。

现状：

- `String.replaceAll`、`String.matches` 在循环里逐条编译正则；
- `CardQuality.reason` 里已经创建了 `GENERIC_FRONT/COMMANDISH/NUMBERED` 常量，但 `normalize` 又用字符串正则。

建议：

- 全部改成 `static final Pattern`；
- `CardQuality.reason` 直接复用 `normalize` 后的 `f/b`，避免再对 `front/back` 做空值三元和重复 trim；
- `b.equals(f)` 后面的 `f.contains(b) || b.contains(f)` 已经覆盖相等情况，`equals` 可去掉，或保留但作为提前返回更清晰。

### A4. FSRS 排期公式的循环不变量

文件：`backend/.../fsrs/FsrsScheduler.java:147-157`

现状：

```java
double days = stability * (81.0 / 19.0) * (Math.pow(retention, -2) - 1);
```

`retention` 在 scheduler 生命周期内不变，`(81/19) * (retention^-2 - 1)` 每次复习都重新计算，还做 `Math.pow`。

建议：

- 构造函数里预计算 `intervalFactor`；
- `intervalDays` 只做一次乘法和 `Math.round`。

`elapsedDays()` 的 `minutes / 1440.0` 可以保留，语义清楚；但建议把 `1440` 定义成 `MINUTES_PER_DAY` 常量。

### A5. 多个时间单位混用

数据库：

- `review_log.review_duration_ms`：毫秒，`INT`
- `daily_stat.study_ms`：毫秒，`BIGINT`
- `study_session.duration_ms`：毫秒，`BIGINT`
- `method_log.duration_min`：分钟，`INT`

文件：

- `V1__init.sql:113`、`V1__init.sql:146`、`V1__init.sql:176`
- `V3__method_lab.sql:51`

问题：

- 同一条业务链路上，有的地方传分钟，有的地方传毫秒；
- `INT` 毫秒最大约 24 天，学习总时长一旦累计可能溢出；
- 前端 `agentDurationText` 用分钟，`study_session` 用毫秒，容易出现 `*1000`/`/60000` 散落。

建议：

- 不急着改列类型；先在 Java/JS 边界统一命名和类型：
  - 内部排程、计划、方法日志统一用 `minutes`；
  - 统计、会话、复习耗时统一用 `millis`（`long`）；
- 提供 `TimeUnits` 转换工具，禁止在业务表达式里直接写 `60000/1000/1440`；
- 后续若要迁移，再把 `review_duration_ms` 从 `INT` 提升为 `BIGINT`。

### A6. 用户时区/日切没有真正参与计算

相关文件：

- `SysUser.java:20-21` 有 `timezone`、`dayCutoffHour`
- `MethodLabService.java:53/100/180/294`
- `ReviewService.java:244`
- `StatsService.java:66/79/113/164`
- 前端 `deeptutor.js:2659/3199/3217/3285`

现状：

- 后端大量使用 `LocalDate.now()` / `LocalDateTime.now()`，依赖 JVM 默认时区；
- `sys_user.timezone` 和 `day_cutoff_hour` 基本没有参与计算；
- 前端排程固定 `+08:00` / `Asia/Shanghai`，和用户配置可能不一致；
- 日期字符串、`LocalDate`、`LocalDateTime`、epoch 毫秒在前后端之间来回转换。

建议：

- 引入一个 `Clock` + `ZoneId` 的 `UserTimeService`，统一提供：
  - `today(user)`；
  - `dayStart(user, date)`；
  - `weekStart(user, date)`；
- 前端只传日期字符串，时区由后端配置决定；
- 这样“执行时间段的算术”变成明确的“用户本地日/分钟”语义，而不是散落的 `LocalDate.now()`。

---

## 三、N+1 查询与执行时间放大

### Q1. 周计划视图逐条查询

文件：`backend/.../service/MethodLabService.java:290-327`

每个 item 至少一次 `logMapper.selectList`，methodId 非空时再一次 `methodMapper.selectById`。

I 个条目约 1 + 2I 次查询。条目最多 5 个，当前影响有限，但可以一次查完：

- `logs in itemIds` 后按 itemId 分组；
- `methods in methodIds` 后转 Map；
- 顺便去掉 `avgOf()` 的重复查询。

### Q2. 资料导入逐条查重和插入

文件：`backend/.../service/ImportService.java:76-98`

每个知识点执行：

- `sha256`；
- `noteMapper.selectCount` 查重；
- `ensureBookChapter` 可能继续建 deck；
- 单条 `insert`；
- `createCards` 再逐条插入卡片。

建议：

- 先按 `bizKey` 批量查已存在集合；
- note/card 使用批量插入（MyBatis-Plus 或 `insertBatchSomeColumn`/自定义 SQL）；
- `LocalDateTime.now()` 在循环外取一次，卡片统一使用同一批导入时间；
- 这是导入性能最值得做的一处。

### Q3. 分类整理逐条更新

文件：`backend/.../service/CardClassificationService.java:110-131`

每条 note 都走 `ensureBookChapter`（两次 deck 查询）和一次 note 更新 + 一次 card 更新。

建议：

- 按 `(book, chapter)` 缓存 deck id；
- note 按 deckId 批量更新；
- card 按 noteId 批量更新；
- 先在内存中算出变更，再统一写库。

### Q4. 选择题干扰项加载全量卡池

文件：`backend/.../service/ReviewService.java:120-142`

```java
List<Card> pool = cardMapper.selectList(...); // 当前用户全部未暂停卡
for (Card c : pool) { ... }
```

题库大时，每生成一次选择题都加载整库，并逐条 `replaceAll`。

建议：

- 先限制候选池（同 note / 同 deck / 随机 100 条）；
- 不足再回退到更大范围；
- 规范化结果可以缓存到卡片或短 TTL 内存缓存。

### Q5. Agent 排程写入串行等待

文件：`p5/deeptutor.js:3199-3241`

每个旧事件 `await DELETE`，每个新事件 `await POST`，每个任务再 `await POST`。

总耗时 ≈ 所有请求延迟之和。12 个块 + 若干任务时体感会明显。

建议：

- 用有并发上限的队列（例如 4 路）；
- 先删后写，保持同一项目内的顺序；
- 失败项汇总返回，不要一个失败中断全部；
- 任务看板写入继续作为非致命降级。

### Q6. 资料上传逐文件串行

文件：`p5/deeptutor.js:1954-1994`

每个文件依次：知识库上传 → DOCS 同步 → 卡片生成 → 笔记归档。  
这些步骤之间可能有依赖，但不同文件之间可以有限并发。

建议：

- 保留“同一文件内串行”，文件之间用 2–4 路并发；
- UI 状态按文件更新，避免整页重渲染；
- 失败隔离到单文件。

---

## 四、多维数组与指针

### M1. C# 启动器的 `string[,]`

文件：

- `desktop/win/PortableLauncher.cs:346`
- `desktop/win/PortableLauncher.cs:357`
- `desktop/win/PortableLauncher.cs:387`
- `desktop/win/PortableLauncher.cs:626-639`

现状：

```csharp
private Process StartProcess(string file, string args, string workDir, string[,] env)
...
for (int i = 0; i < env.GetLength(0); i++)
    info.EnvironmentVariables[env[i, 0]] = env[i, 1];
```

建议：

- 改成 `IReadOnlyDictionary<string,string>` 或 `IEnumerable<KeyValuePair<string,string>>`；
- 调用方用 `new Dictionary<string,string> { ["MEMORYLAB_DATA"] = ... }`；
- 消除按数字下标隐式约定“0 是 key、1 是 value”的二维数组。

这是低风险、可读性收益明确的一处。

### M2. Java / JS 多维数组

- Java 未发现 `[][]` 形式的业务数组；
- JS 排程中的 `dates[]`、`schedule[]`、`byDay{}` 都是一维数组/对象，不是多维数组；
- DOCX 的 `XWPFTable` 是库对象，不能算业务多维数组；当前已压平成字符串。

结论：不需要为了“避免多维数组”重写数据模型。

### M3. 指针

- Java/JS 没有指针；
- C# 只有 `IntPtr` 的 Win32 API 声明（`Launcher.cs:24/27/33/41/144/147`），这是必要的互操作，不应为了“少用指针”改掉；
- 未发现 `unsafe` / `fixed`。

结论：这条要求在当前技术栈下不构成可执行优化项，保持现状。

---

## 五、数据库表与索引

迁移文件：

- `V1__init.sql`：11 张表
- `V3__method_lab.sql`：4 张表
- 合计 15 张表

关系：

- 没有外键；
- `card_tag` 是简单连接表；
- 没有视图、存储过程或复杂表关联；
- `fsrs_param.weights` 是 JSON 列，类型灵活但不利于强类型查询。

优化建议：

1. 不新增表、不拆表、不引入缓存中间表，先解决查询次数。
2. 补索引，而不是加表：
   - `card(user_id, deck_id, state, suspended, created_at)`：支撑新卡按 deck/创建时间查询；
   - `review_log(user_id, state_before, reviewed_at)`：支撑每日新卡计数；
   - 现有 `note(user_id, biz_key)` 唯一索引已够用，不要重复加。
3. `fsrs_param.weights` 保留 JSON；在 Java 侧用强类型 `double[]` 解析，不要让 `Map<String,Object>` 扩散到业务层。
4. 15 张表不算“复杂库表”；真正的问题是缺少组合索引和跨表一致性约束，先不要动表结构。
5. 迁移文件里中文注释出现乱码，是历史编码问题；不要直接改已执行的旧迁移（会破坏 Flyway checksum），如需修注释应新增迁移或只改未执行环境。

---

## 六、混合数据类型

### T1. `StatsService` 的 `Map<String,Object>` + `instanceof`

文件：`backend/.../service/StatsService.java:90-99/141-150/180-203`

现状：

- `selectMaps` 返回 `List<Map<String,Object>>`；
- `value()` 每次遍历 entrySet 查找 key；
- `toDate()` 用 `instanceof LocalDate / java.sql.Date / java.util.Date` 分支；
- `cardStates()` 用 `instanceof Number`。

建议：

- 用 MyBatis `@Select` + 专用 DTO/record 投影（`ForecastRow(LocalDate d, long c)`、`StateCountRow(int state, long c)`）；
- 这样 SQL 类型由 JDBC 直接映射，业务层不再做类型判断；
- 如果暂时不改 mapper，至少把 `value()` 换成大小写不敏感的 `TreeMap` 或一次规范化 key，避免每行每 key 扫 Map。

### T2. 时间类型的多层转换

- 数据库用 `DATETIME(3)` / `DATE`；
- Java 用 `LocalDateTime` / `LocalDate`；
- JSON 用 ISO 字符串；
- 前端又用 `Date` + epoch 毫秒 + 手写 `+08:00` 字符串。

建议：定义 DTO 边界：

```text
DB DATE/TIMESTAMP
  -> Java LocalDate/LocalDateTime
  -> API ISO-8601 字符串
  -> JS 只在展示层格式化
```

不要在同一函数里同时出现 `LocalDate`、`Date`、`long epoch`、`"YYYY-MM-DD"` 四种表示。

### T3. 数字/字符串混用

前端 `Number(...)`、字符串截取和数字计算混在排程预览里；建议 parse 一次成数字对象，渲染时再格式化。  
Java 侧 `Double` 和 `double` 的 null 语义要统一：统计平均值要么 `OptionalDouble`，要么明确 null 表示“无数据”，不要用 `0.0` 兼作“无数据”。

---

## 七、重库/启动成本

文件：`app/index.html:2552`、`2831-2837`

启动时无条件加载：

- `mermaid.min.js` 约 3.34 MB
- `echarts.min.js` 约 1.12 MB
- `archive3d.bundle.js` 约 1.14 MB（modulepreload）
- PDF.js、KaTeX 等

建议：

- Mermaid 只在第一次需要渲染图表时懒加载；
- ECharts 只在进入 STATS 页时加载；
- archive3d 只在进入 ARCHIVE 3D 时加载；
- PDF.js 只在导入 PDF 时加载；
- 保留 `/vendor` 本地文件，不引入 CDN。

预期：首屏时间和内存明显下降，改动集中在加载器，不影响业务逻辑。

---

## 八、建议执行顺序

### 第一阶段：低风险、立刻可做

1. `CardQuality` / `ReviewService` / `DocxImporter` 正则预编译。
2. `agentLocalFallback` 循环不变量外提，时间解析一次化。
3. `ReviewService.newCards` 冗余 `Math.min` 简化。
4. `MethodLabService.suggest` 合并重复遍历。
5. C# `string[,]` 改 `Dictionary<string,string>`。
6. 前端重库懒加载。

### 第二阶段：需要测试覆盖

1. `ReviewService.newCards` 单查询/窗口函数。
2. `MethodLabService.suggest` + `toView` 批量查询。
3. `ImportService` 批量查重 + 批量插入。
4. `CardClassificationService` deck 缓存 + 批量更新。
5. `StatsService` 强类型投影。
6. 统一时间单位与用户时区。

### 第三阶段：只做性能基准后再决定

- 是否把 `review_duration_ms` 从 `INT` 扩为 `BIGINT`；
- 是否为 `card` 增加组合索引；
- 是否引入查询缓存；
- 是否把 `fsrs_param.weights` 从 JSON 改为列。
- 不建议现在拆表或增加中间表。

---

## 九、验收方式

每项改动前后至少验证：

- 单元测试：`mvn test`（当前后端已有测试目录，先确认覆盖）；
- 查询次数：H2/MySQL general log 或 MyBatis 日志；
- 导入 100 个 note 的耗时与 SQL 条数；
- 复习队列 20/200/1000 张卡的生成耗时；
- Agent 排程 12 个块的应用耗时；
- 前端首屏：Network 面板中 Mermaid/ECharts/3D 包是否只在需要时出现；
- 回归：复习、卡片列表、统计、周计划、PLAN 日历、AI 导师。

---

## 十、本轮不做的事

- 不改数据库迁移文件；
- 不改 API 请求/响应格式；
- 不改业务算法结果；
- 不改 Arachne 参考项目代码（它只是设计参考，且是 GPL-3.0）；
- 不引入新框架、缓存或消息队列。

等确认优先级后，再从第一阶段开始逐项改，每项单独验证。
