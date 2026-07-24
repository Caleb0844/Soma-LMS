package com.emC.controller;

import com.emC.enums.PaymentMethod;
import com.emC.enums.PenaltyType;
import com.emC.model.Penalty;
import com.emC.model.PenaltyPayment;
import com.emC.service.PenaltyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/penalties")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PenaltyController {

    private final PenaltyService penaltyService;

    // CREATE PENALTY — raised by the system or a manager at return
    // POST /api/penalties?memberId=1&titleId=1&penaltyType=OVERDUE&amount=150
    @PostMapping
    public ResponseEntity<Penalty> createPenalty(
            @RequestParam Long memberId,
            @RequestParam(required = false) Long titleId,
            @RequestParam(required = false) Long borrowId,
            @RequestParam PenaltyType penaltyType,
            @RequestParam(required = false) Double dailyRate,
            @RequestParam(required = false) Integer daysOverdue,
            @RequestParam Double amount) {
        return ResponseEntity.ok(
                penaltyService.createPenalty(memberId, titleId, borrowId,
                        penaltyType, dailyRate, daysOverdue, amount));
    }

    // MEMBER PAYS — partial or full, allocated oldest first
    // POST /api/penalties/pay?memberId=1&amount=200&method=MPESA
    @PostMapping("/pay")
    public ResponseEntity<List<PenaltyPayment>> payPenalties(
            @RequestParam Long memberId,
            @RequestParam Double amount,
            @RequestParam PaymentMethod method) {
        return ResponseEntity.ok(
                penaltyService.payPenalties(memberId, amount, method, null));
    }

    // MANAGER SETTLES AT DESK — full amount only
    // PUT /api/penalties/{id}/settle?method=CASH&recordedBy=2
    @PutMapping("/{id}/settle")
    public ResponseEntity<PenaltyPayment> settleInFull(
            @PathVariable Long id,
            @RequestParam PaymentMethod method,
            @RequestParam Long recordedBy) {
        return ResponseEntity.ok(
                penaltyService.settleInFull(id, method, recordedBy));
    }

    // ALL OUTSTANDING — library manager desk list
    // GET /api/penalties/outstanding
    @GetMapping("/outstanding")
    public ResponseEntity<List<Penalty>> getAllOutstanding() {
        return ResponseEntity.ok(penaltyService.getAllOutstanding());
    }

    // MEMBER'S PENALTIES
    // GET /api/penalties/member/{memberId}
    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<Penalty>> getMemberPenalties(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(penaltyService.getMemberPenalties(memberId));
    }

    // MEMBER'S UNPAID PENALTIES — oldest first
    // GET /api/penalties/member/{memberId}/unpaid
    @GetMapping("/member/{memberId}/unpaid")
    public ResponseEntity<List<Penalty>> getMemberUnpaid(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(
                penaltyService.getMemberUnpaidPenalties(memberId));
    }

    // MEMBER PENALTY SUMMARY — drives the member PenaltiesView
    // GET /api/penalties/member/{memberId}/summary
    @GetMapping("/member/{memberId}/summary")
    public ResponseEntity<Map<String, Object>> getMemberSummary(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(Map.of(
                "totalOutstanding", penaltyService.getTotalOutstandingByMember(memberId),
                "canPayPartially", penaltyService.canPayPartially(memberId),
                "partialThreshold", PenaltyService.PARTIAL_PAYMENT_THRESHOLD,
                "graceDays", PenaltyService.SUSPENSION_GRACE_DAYS,
                "suspensionDeadline", String.valueOf(
                        penaltyService.getSuspensionDeadline(memberId)),
                "isSuspended", penaltyService.shouldBeSuspended(memberId)
        ));
    }

    // PENALTY LEDGER — every instalment against one penalty
    // GET /api/penalties/{id}/ledger
    @GetMapping("/{id}/ledger")
    public ResponseEntity<List<PenaltyPayment>> getPenaltyLedger(
            @PathVariable Long id) {
        return ResponseEntity.ok(penaltyService.getPenaltyLedger(id));
    }

    // MEMBER LEDGER — full payment history
    // GET /api/penalties/member/{memberId}/ledger
    @GetMapping("/member/{memberId}/ledger")
    public ResponseEntity<List<PenaltyPayment>> getMemberLedger(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(penaltyService.getMemberLedger(memberId));
    }

    // TOTAL OUTSTANDING — dashboard stat card
    // GET /api/penalties/total-outstanding
    @GetMapping("/total-outstanding")
    public ResponseEntity<Double> getTotalOutstanding() {
        return ResponseEntity.ok(penaltyService.getTotalOutstanding());
    }

    // GET PENALTY BY ID
    // GET /api/penalties/{id}
    @GetMapping("/{id}")
    public ResponseEntity<Penalty> getPenaltyById(@PathVariable Long id) {
        return ResponseEntity.ok(penaltyService.getPenaltyById(id));
    }

    // REFRESH SUSPENSIONS — scheduled sweep, or manual trigger
    // POST /api/penalties/refresh-suspensions
    @PostMapping("/refresh-suspensions")
    public ResponseEntity<String> refreshSuspensions() {
        penaltyService.refreshAllSuspensions();
        return ResponseEntity.ok("Suspension states refreshed");
    }
}
