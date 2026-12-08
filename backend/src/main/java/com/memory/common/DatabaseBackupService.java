package com.memory.common;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;

/**
 * Creates a consistent H2 backup with BACKUP TO before migrations/imports.
 * BACKUP TO is safe while the database is open; copying the .mv.db file is not.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DatabaseBackupService {

    private static final int KEEP = 20;
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");

    private final JdbcTemplate jdbc;
    private final DataSource dataSource;

    public Path backup(String reason) {
        try (var connection = dataSource.getConnection()) {
            String product = connection.getMetaData().getDatabaseProductName();
            if (!"H2".equalsIgnoreCase(product)) {
                log.info("H2 backup skipped for database product {}", product);
                return null;
            }
        } catch (Exception e) {
            throw new IllegalStateException("无法检测数据库类型：" + e.getMessage(), e);
        }
        try {
            Path dir = Paths.get("data", "backups").toAbsolutePath().normalize();
            Files.createDirectories(dir);
            String safeReason = reason == null ? "manual" : reason.replaceAll("[^a-zA-Z0-9_-]", "_");
            Path file = dir.resolve("memory-" + LocalDateTime.now().format(TS) + "-" + safeReason + ".zip");
            String sqlPath = file.toString().replace('\\', '/').replace("'", "''");
            jdbc.execute("BACKUP TO '" + sqlPath + "'");
            log.info("H2 backup created: {}", file);
            prune(dir);
            return file;
        } catch (IOException e) {
            throw new IllegalStateException("无法创建备份目录：" + e.getMessage(), e);
        }
    }

    private void prune(Path dir) {
        try (var stream = Files.list(dir)) {
            List<Path> files = stream
                    .filter(p -> p.getFileName().toString().startsWith("memory-"))
                    .sorted(Comparator.comparingLong(p -> p.toFile().lastModified()))
                    .toList();
            int remove = Math.max(0, files.size() - KEEP);
            for (int i = 0; i < remove; i++) {
                Files.deleteIfExists(files.get(i));
            }
        } catch (IOException e) {
            log.warn("prune old H2 backups failed: {}", e.getMessage());
        }
    }
}
