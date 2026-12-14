# 第一阶段优化改动记录

日期：2026-12-14  
范围：`backend` Java、`p5` 前端、`desktop/win` launcher  
验证：后端 `mvn test` 8/8；前端 headless 回归无 JS 异常。

---

## 1. 后端已改

### 正则预编译

- `backend/.../service/CardQuality.java`
  - 新增 `NORMALIZE` Pattern，`normalize()` 不再每次 `replaceAll` 编译正则。
  - `reason()` 复用 `rawFront/rawBack`，避免循环内重复 null 判断。
- `backend/.../service/ReviewService.java`
  - 新增 `NON_WORD`、`COMMANDISH`、`NUMBERED`、`NUMBERED_PAREN`。
  - `choices()` 的答案去空白/标点改为 `normalizeChoice()`。
  - `usableChoiceText()` 从 `String.matches` 改为预编译 matcher。
- `backend/.../importer/DocxImporter.java`
  - 新增 `NAVIGATION` Pattern，`isNavigation()` 不再每次编译。
  - `chapterOf()` 的 `A.` / `A．` 判断改成 `startsWith`，避免正则。

### 循环不变量 / 表达式

- `FsrsScheduler.java`
  - 构造函数预计算 `intervalFactor`：
    `(81/19) * (retention^-2 - 1)`。
  - `intervalDays()` 只做一次乘法和 `Math.round`。
- `MethodLabService.suggest()`
  - 删除两段重复的 active 遍历。
  - 用 `Set<Long> selected` 代替 `out.stream().noneMatch(...)`。
  - 用一次稳定排序把“未使用”方法排到“已使用/淘汰”前面。
- `ReviewService.newCards()`
  - 去掉重复的 `Math.min(..., dailyNewLimit)`：
    `int n = (int) Math.min(quota, (long) want);`

### 测试

```text
mvn test
Tests run: 8, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

未部署说明：

- 当前生产 `backend/memory-app.jar` 是旧构建；
- 新源码可编译、测试通过，但完整重建的 jar 启动时仍会遇到既有的
  `databaseBackupService -> flywayInitializer -> flywayConfig` 循环依赖；
- 因此本轮没有替换生产 jar，后端改动保留在源码和 `target` 构建产物中，
  等循环依赖修复后再部署。

---

## 2. Launcher 已改

文件：`desktop/win/PortableLauncher.cs`

- 环境变量参数从 `string[,]` 改为 `IDictionary<string,string>`。
- 三处启动参数改为 `Dictionary<string,string>`：
  - backend `MEMORYLAB_DATA`
  - docs 的 5 个环境变量
  - DeepTutor 的 `DEEPTUTOR_HOME` / `PATH`
- `StartProcess` 从按二维下标取 key/value 改为 `foreach KeyValuePair`。

编译产物已部署到：

```text
desktop/dist/MemoryLab-1.0.15-win64/MemoryLabNext10.exe
```

备份：

```text
MemoryLabNext10.exe.before-dict
MemoryLabNext10.exe.running-old   // 旧进程仍在使用，关闭旧 MemoryLab 后可删除
desktop/win/MemoryLabNext10-dict.exe
```

注意：当前旧 MemoryLab 进程仍在运行，且服务由该旧进程启动。  
下次启动新的 `MemoryLabNext10.exe` 前，请先关闭旧窗口，让它停止服务；
否则旧服务可能仍占用 8001/3782/18082/15002。

---

## 3. 前端懒加载

文件：`p5/index.html`、`p5/deeptutor.js`  
已同步到生产 `app/`。

### 移除启动时无条件加载

- `/vendor/echarts.min.js`（约 1.12 MB）
- `mermaid.min.js`（约 3.34 MB）
- `vendor/pdfjs/pdf.min.js`
- `archive3d.bundle.js` 的 `modulepreload` 和启动 module script

### 改为按需加载

- `ensureECharts()`
  - 第一次进入 STATS 或 METHOD 页时加载；
  - 加载后重绘图表。
- `ensureArchive3D()`
  - 点击 ARCHIVE 3D 时加载 module；
  - 3D 模块初始化完成后打开。
- `ensureMermaid()`
  - 聊天里第一次出现 Mermaid 代码块时加载；
  - 没有 Mermaid 块就不会请求。
- `ensurePdfJs()`
  - 第一次解析 PDF 时加载。

### 回归结果

headless Edge 验证：

```text
首屏 heavy 请求：仅 archive3d.css
进入 STATS：请求 echarts，4 个 canvas 正常
进入 METHOD：1 个 radar canvas 正常
点击 ARCHIVE 3D：才请求 archive3d.bundle.js，window.Archive3D 为 object
JS 异常：0
```

---

## 4. 尚未做

- 后端 N+1 批量查询（`ReviewService.newCards`、`MethodLabService.toView`、
  `ImportService`、`CardClassificationService`）；
- `StatsService` 的 `Map<String,Object>` 强类型投影；
- 时间单位统一和用户时区；
- 数据库组合索引；
- 前端首屏之外的 archive3d.css 样式表按需加载。

这些留到第二阶段，避免一次改太多影响复习和排程。
