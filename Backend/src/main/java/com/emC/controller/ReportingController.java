package com.emC.controller;

import com.emC.service.ReportingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ReportingController {

    private final ReportingService reportingService;

    // ALL DASHBOARD STAT CARDS — one call
    // GET /api/reports/dashboard
    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboardStats() {
        return ResponseEntity.ok(reportingService.getDashboardStats());

    }
    // MEMBER FINANCIAL SUMMARY — finance officer's full view of one member
    // GET /api/reports/member/{memberId}/financial-summary
    @GetMapping("/member/{memberId}/financial-summary")
    public ResponseEntity<Map<String, Object>> getMemberFinancialSummary(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(
                reportingService.getMemberFinancialSummary(memberId));
    }
}