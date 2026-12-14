package com.memory.config;

import com.memory.common.DatabaseBackupService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;

/**
 * Back up H2 before Flyway applies pending migrations.
 * A migration that changes the schema must never start without a restorable copy.
 *
 * <p>The backup service is constructed from Flyway's own DataSource instead of
 * being injected as a Spring bean. Injecting it directly created a dependency
 * cycle:
 * FlywayConfig -> DatabaseBackupService -> JdbcTemplate -> flywayInitializer
 * -> FlywayConfig. Constructing it inside the migration strategy keeps the
 * pre-migration guarantee without the cycle.</p>
 */
@Slf4j
@Configuration
public class FlywayConfig {

    @Bean
    public FlywayMigrationStrategy backupBeforeMigrate() {
        return flyway -> {
            int pending = flyway.info().pending().length;
            if (pending > 0) {
                DataSource dataSource = flyway.getConfiguration().getDataSource();
                DatabaseBackupService backupService =
                        new DatabaseBackupService(new JdbcTemplate(dataSource), dataSource);
                try {
                    backupService.backup("flyway");
                    log.info("H2 backup completed before {} pending Flyway migration(s)", pending);
                } catch (Exception e) {
                    log.error("H2 backup failed before Flyway migration", e);
                    throw new IllegalStateException(
                            "数据库升级前自动备份失败，已停止迁移：" + e.getMessage(), e);
                }
            }
            flyway.migrate();
        };
    }
}
