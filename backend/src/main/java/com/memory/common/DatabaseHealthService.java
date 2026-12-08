package com.memory.common;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Probes H2 with a real write at startup. A read-only H2 still allows SELECTs,
 * so a read-only query is not enough to detect the failure users hit later.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DatabaseHealthService {

    private final JdbcTemplate jdbc;

    private volatile boolean readOnly = false;
    private volatile String message = "数据库可写";
    private volatile Instant checkedAt;

    @EventListener(ApplicationReadyEvent.class)
    public void probe() {
        try {
            jdbc.execute("CREATE TABLE IF NOT EXISTS __memorylab_write_probe (id INT)");
            jdbc.update("INSERT INTO __memorylab_write_probe (id) VALUES (1)");
            jdbc.update("DELETE FROM __memorylab_write_probe WHERE id = 1");
            jdbc.execute("DROP TABLE __memorylab_write_probe");
            readOnly = false;
            message = "数据库可写";
            log.info("H2 write probe passed");
        } catch (Exception e) {
            readOnly = true;
            message = "数据库只读，请恢复备份";
            log.error("H2 write probe failed; database is read-only or not writable", e);
        } finally {
            checkedAt = Instant.now();
        }
    }

    public Map<String, Object> status() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("readOnly", readOnly);
        out.put("message", message);
        out.put("checkedAt", checkedAt == null ? null : checkedAt.toString());
        return out;
    }

    public boolean isReadOnly() {
        return readOnly;
    }

    public static boolean isReadOnlyError(Throwable error) {
        Throwable cur = error;
        while (cur != null) {
            String text = String.valueOf(cur.getMessage()).toLowerCase();
            if (text.contains("database is read only")
                    || text.contains("database is readonly")
                    || text.contains("90097")) {
                return true;
            }
            cur = cur.getCause();
        }
        return false;
    }
}
