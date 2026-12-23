package com.donddok.stocks.relation.controller;

import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import com.donddok.stocks.relation.service.RelationImpactService;

@RestController
@RequestMapping("/api/v1/stocks")
public class RelationImpactController {
    private final RelationImpactService service;

    public RelationImpactController(RelationImpactService service) {
        this.service = service;
    }

    @PostMapping(value = "/{stockId}/relations/{relationId}/impact",
            headers = "X-Relation-Action=analyze")
    public ResponseEntity<?> analyze(@PathVariable("stockId") long stockId,
            @PathVariable("relationId") long relationId) {
        try {
            var result = service.getOrCreate(stockId, relationId);
            return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                    .body(Map.of("success", true, "data", result));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).build();
        }
    }
}
