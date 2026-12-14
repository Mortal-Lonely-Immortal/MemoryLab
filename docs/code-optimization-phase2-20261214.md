# 第二阶段优化改动记录

日期：2026-12-14  
范围：后端 Flyway 依赖、复习队列 N+1、周计划 N+1  
验证：`mvn test` 8/8；新 jar 在独立干净 H2 上启动，写探针通过。

---

## 1. 修复 Flyway 循环依赖

原依赖链：

```text
FlywayConfig
  -> DatabaseBackupService
  -> JdbcTemplate
  -> flywayInitializer
  -> FlywayConfig
```

`FlywayConfig` 改为不注入 `DatabaseBackupService` Bean，而是在
`FlywayMigrationStrategy` 执行时，用 Flyway 自己的 `DataSource` 直接创建备份服务：

```java
DataSource dataSource = flyway.getConfiguration().getDataSource();
DatabaseBackupService backupService =
        new DatabaseBackupService(new JdbcTemplate(dataSource), dataSource);
```

这样仍保留“迁移前必须备份”的行为，但不再形成 Spring Bean 循环。

文件：`backend/.../config/FlywayConfig.java`

---

## 2. 复习队列 N+1 改为单查询

原来 `ReviewService.newCards()` 对每个 deck 执行一次 `cardMapper.selectList`，
D 个 deck 就是 D 次 SQL。

新增 `CardMapper.selectNewCardsByDeck(...)`：

```sql
SELECT * FROM (
  SELECT c.*, ROW_NUMBER() OVER (PARTITION BY c.deck_id ORDER BY c.id) AS rn
  FROM card c
  WHERE c.user_id = 1 AND c.state = 0 AND c.suspended = 0
    ...
) t
WHERE t.rn <= #{perDeck}
ORDER BY t.deck_id, t.id
```

`ReviewService.newCards()` 改为：

1. 查一次 deck 列表；
2. 一次窗口查询拿到每个 deck 的前 N 张新卡；
3. 在内存中按原 deck 顺序交错。

查询次数从 `1 + D + 1` 降为固定 2 次左右（不含当日已学计数）。

文件：

- `backend/.../mapper/CardMapper.java`
- `backend/.../service/ReviewService.java`

---

## 3. 周计划 N+1 批量化

### suggest

原来：

```java
for (WeeklyPlan p : recent) {
    itemMapper.selectList(... p.getId());
}
```

改为先收集 planIds，一次 `IN` 查询 items，再在内存按 planId 分组。

### toView

原来每个 item 查一次 logs，每个 methodId 再查一次 method。

改为：

- 一次查全部 itemIds 的 logs；
- 一次查全部 methodIds 的 methods；
- 在内存分组，并复用 `averageScore(logs)`。

文件：

- `backend/.../service/MethodLabService.java`

---

## 4. 验证

```text
mvn test
Tests run: 8, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

新 jar 在独立干净 H2 上：

```text
/api/v1/system/db-status     200 readOnly=false
/api/v1/review/queue?limit=5 200
/api/v1/method-lab/methods   200
```

生产数据目录上也验证了只读查询：

```text
/api/v1/settings             200
/api/v1/review/queue?limit=3 200
/api/v1/stats/overview       200
/api/v1/method-lab/plan/current 200
```

---

## 5. 生产部署状态

已部署：

- `backend/memory-app.jar` 新 jar
- 旧 jar 备份：`backend/memory-app.jar.before-opt2`
- `MemoryLabNext10.exe` 新 launcher
- 旧 launcher 备份：`MemoryLabNext10.exe.before-dict`

需要特别说明：

- 当前生产的 `data/db/memory.mv.db` 被 H2 以 **只读模式**打开。
  干净新建库可写；同一问题在复制该数据库后仍出现，因此不是这次代码回归。
- 原始数据库文件已恢复，未用导入副本替换；数据内容保持原样。
- 普通权限启动的后端因此只能读，不能写。
  需要以管理员身份启动 MemoryLab，或由管理员修复该数据文件的 ACL/完整性标签后，
  写入功能才会恢复。
- 测试用临时后端、临时 H2、临时数据库已清理；当前没有 MemoryLab 服务在运行，
  下次启动会重新拉起。

---

## 6. 后续

- 用管理员权限启动一次，确认 `db-status.readOnly=false`。
- 若仍为 true，再针对 `data/db` 目录做 ACL 修复，而不是继续改代码。
- 然后验证复习提交、方法打分、Agent 排程 APPLY 三条写路径。
