package com.donddok.health;

import java.time.OffsetDateTime;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {
    @GetMapping("/api/v1/health")
    public HealthResponse health() {
        return new HealthResponse(true, Map.of("status", "UP"), OffsetDateTime.now());
    }

    public record HealthResponse(boolean success, Map<String, String> data, OffsetDateTime timestamp) {}
}
