# 第四阶段：SQLite 迁移与独立 H2 服务移除

日期：2026-12-14  
目标：让 MemoryLab 作为用户级软件直接持有数据库文件，不再依赖独立、高完整性的 H2 TCP 服务。

---

## 1. 迁移结果

生产数据已从原 H2 库复制到 SQLite：

```text
D:\learn\memory-app\desktop\dist\MemoryLab-1.0.15-win64\data\sqlite\memorylab.db
```

迁移后校验：

```text
integrity_check = ok
card = 147
note = 1122
learning_method = 9
weekly_plan = 2
weekly_plan_item = 6
```

接口验证：

```text
/api/v1/system/db-status         200 readOnly=false
/api/v1/settings                 200
/api/v1/stats/overview           200
/api/v1/cards                    200
/api/v1/review/queue             200
/api/v1/method-lab/methods       200
/api/v1/method-lab/plan/current  200
```

写路径验证：创建测试卡返回 id=148，随后删除，卡片总数恢复；测试卡已从数据库物理清理。

---

## 2. 代码改动

### 依赖

`backend/pom.xml`

```text
org.xerial:sqlite-jdbc:3.46.1.3
```

### SQLite profile

`backend/src/main/resources/application-sqlite.yml`

- datasource: `jdbc:sqlite:${SQLITE_DB:./data/sqlite/memorylab.db}`
- driver: `org.sqlite.JDBC`
- Hikari 单连接
- Flyway 关闭，使用 Spring SQL init
- `app.db-type: sqlite`

### SQLite 建表

`backend/src/main/resources/db/sqlite/schema.sql`

包含 15 张表、索引、默认用户、默认卡组、FSRS 参数和 9 个内置方法。  
脚本可重复执行；方法种子使用固定 id 1-9，避免和迁移数据重复。

### MyBatis-Plus 分页

`backend/src/main/java/com/memory/config/MybatisPlusConfig.java`

支持 `mysql` / `h2` / `sqlite` 三种分页方言，默认 mysql。

### Launcher

`desktop/win/PortableLauncher.cs`

- 不再启动 `start-h2.ps1`
- 不再等待 19092
- 启动后端时使用 `--spring.profiles.active=sqlite`
- 数据库路径通过 `SQLITE_DB` 传入
- 退出端口列表移除 19092

### Nginx

移除了 `db-status` 的静态假响应，恢复由后端真实返回。

---

## 3. 启动方式

直接启动：

```text
MemoryLab-1.0.15-win64\MemoryLabNext10.exe
```

后端会以 SQLite 模式启动，数据库文件在 `data\sqlite\memorylab.db`。

当前手工验证使用：

```text
java -jar backend\memory-app.jar --spring.profiles.active=sqlite --server.port=18081
```

环境变量：

```text
SQLITE_DB=...\data\sqlite\memorylab.db
```

---

## 4. 回退

保留：

- 原 H2 文件：`data\db\memory.mv.db`
- 原 H2 后端 jar：`backend\memory-app.jar.before-sqlite`
- 迁移前 SQLite：`backups\sqlite-migration-20261214-154747`
- 切换前备份：`backups\sqlite-cutover-20261214-1553`
- 原 launcher：`MemoryLabNext10.exe.before-sqlite`

回退时：

1. 停 MemoryLab；
2. 恢复 `backend\memory-app.jar.before-sqlite`；
3. 恢复 `MemoryLabNext10.exe.before-sqlite`；
4. 使用原来的 H2 启动方式。

---

## 5. 完整启动验证

已通过新 launcher 启动完整应用：

```text
MemoryLabNext10.exe   运行中
backend (Java)         SQLite 模式运行中
MemoryLabDocs          运行中
nginx                  运行中
DeepTutor / 端口 8001   运行中
```

验证：

```text
http://127.0.0.1:18081/api/v1/system/db-status  readOnly=false
http://127.0.0.1:18082/                         200
http://127.0.0.1:18082/api/v1/cards             200
http://127.0.0.1:18082/api/v1/review/queue      200
http://127.0.0.1:18082/api/v1/method-lab/...    200
19092 端口                                      不再监听
```

无 H2 独立服务；原来的 H2 文件只作为回退备份存在。

Chrome/Edge 无头检查：

```text
页面标题：记忆实验室 · ARACHNE
DTWorkspace：存在
__agentPlanTest.mergeRollover：存在
JS 错误：0
```

PLAN 计划页也可加载，AGENT MENTOR 面板、今日日程、任务看板均存在。

截图：

- `docs/screenshots/sqlite-app-home.png`
- `docs/screenshots/sqlite-app-calendar.png`

## 6. 备份

新增 SQLite 备份分支：`DatabaseBackupService`

- H2：`BACKUP TO`
- SQLite：`VACUUM INTO`
- 备份文件：`data/backups/memory-yyyyMMdd-HHmmss-*.db`
- 保留最近 20 份

本次额外手工备份：

- `backups/memory-20261214-162704-runtime.db`
- `backups/sqlite-cutover-20261214-1553/memorylab.db`

## 7. 注意

- 应用当前正在运行，数据库为 `data/sqlite/memorylab.db`。
- 首次启动如果出现系统安全提示，需要允许一次；之后由用户级进程持有 SQLite 文件。
- 自动按日备份尚未接入；`DatabaseBackupService` 会在导入等写操作前备份，后续可加每日定时任务。
- H2 旧文件与旧 jar 保留用于回退，不要删除。
