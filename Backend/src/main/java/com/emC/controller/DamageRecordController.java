package com.emC.controller;

import com.emC.model.DamageRecord;
import com.emC.service.DamageRecordService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/damages")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class DamageRecordController {

    private final DamageRecordService damageRecordService;

    // FLAG DAMAGE — manager at return
    // POST /api/damages?borrowId=1&damagePercentage=30&flaggedBy=2
    @PostMapping
    public ResponseEntity<DamageRecord> flagDamage(
            @RequestParam Long borrowId,
            @RequestParam Integer damagePercentage,
            @RequestParam Long flaggedBy) {
        return ResponseEntity.ok(
                damageRecordService.flagDamage(
                        borrowId, damagePercentage, flaggedBy));
    }

    // MARK PAID — reconciliation
    // PUT /api/damages/{id}/paid
    @PutMapping("/{id}/paid")
    public ResponseEntity<DamageRecord> markPaid(@PathVariable Long id) {
        return ResponseEntity.ok(damageRecordService.markPaid(id));
    }

    // WAIVE
    // PUT /api/damages/{id}/waive
    @PutMapping("/{id}/waive")
    public ResponseEntity<DamageRecord> waive(@PathVariable Long id) {
        return ResponseEntity.ok(damageRecordService.waive(id));
    }

    // ALL FLAGGED — review list
    // GET /api/damages/flagged
    @GetMapping("/flagged")
    public ResponseEntity<List<DamageRecord>> getAllFlagged() {
        return ResponseEntity.ok(damageRecordService.getAllFlagged());
    }

    // BY MEMBER
    // GET /api/damages/member/{memberId}
    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<DamageRecord>> getMemberDamages(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(damageRecordService.getMemberDamages(memberId));
    }

    // ALL
    // GET /api/damages
    @GetMapping
    public ResponseEntity<List<DamageRecord>> getAll() {
        return ResponseEntity.ok(damageRecordService.getAll());
    }

    // TOTAL OUTSTANDING — dashboard stat card
    // GET /api/damages/total-outstanding
    @GetMapping("/total-outstanding")
    public ResponseEntity<Double> getTotalOutstanding() {
        return ResponseEntity.ok(damageRecordService.getTotalOutstanding());
    }

    // COUNT FLAGGED — dashboard stat card
    // GET /api/damages/count-flagged
    @GetMapping("/count-flagged")
    public ResponseEntity<Long> countFlagged() {
        return ResponseEntity.ok(damageRecordService.countFlagged());
    }

    // GET BY ID
    // GET /api/damages/{id}
    @GetMapping("/{id}")
    public ResponseEntity<DamageRecord> getById(@PathVariable Long id) {
        return ResponseEntity.ok(damageRecordService.getDamageById(id));
    }
}