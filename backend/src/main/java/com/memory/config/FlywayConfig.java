package com.memory.config;

import com.memory.common.DatabaseBackupService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Back up H2 before Flyway applies pending migrations.
 * A migration that changes the schema must never start without a restorable copy.
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class FlywayConfig {

    private final DatabaseBackupService backupService;

    @Bean
    public FlywayMigrationStrategy backupBeforeMigrate() {
        return flyway -> {
            int pending = flyway.info().pending().length;
            if (pending > 0) {
                try {
                    backupService.backup("flyway");
                    log.info("H2 backup completed before {} pending Flyway migration(s)", pending);
                } catch (Exception e) {
                    log.error("H2 backup failed before Flyway migration", e);
                    throw new IllegalStateException("数据库升级前自动备份失败，已停止迁移：" + e.getMessage(), e);
                }
            }
            flyway.migrate();
        };
    }
}
