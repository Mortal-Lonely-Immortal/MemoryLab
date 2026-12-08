package com.memory.controller;

import com.memory.common.DatabaseHealthService;
import com.memory.common.Result;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ApplicationContext;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/system")
public class SystemController {

    private final ApplicationContext context;
    private final DatabaseHealthService databaseHealthService;

    public SystemController(ApplicationContext context, DatabaseHealthService databaseHealthService) {
        this.context = context;
        this.databaseHealthService = databaseHealthService;
    }

    @GetMapping("/db-status")
    public Result<Map<String, Object>> dbStatus() {
        return Result.ok(databaseHealthService.status());
    }

    @PostMapping("/shutdown")
    public Result<Void> shutdown() {
        new Thread(() -> {
            try {
                Thread.sleep(250);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            int code = SpringApplication.exit(context, () -> 0);
            System.exit(code);
        }, "memorylab-shutdown").start();
        return Result.ok();
    }
}
