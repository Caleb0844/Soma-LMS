package com.emC.controller;

import com.emC.model.BorrowRecord;
import com.emC.model.PickupCode;
import com.emC.service.PickupCodeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/pickups")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PickupCodeController {

    private final PickupCodeService pickupCodeService;

    // ISSUE CODE — after the member has paid online
    // POST /api/pickups?memberId=1&titleId=1&durationHours=24&amountPaid=50
    @PostMapping
    public ResponseEntity<PickupCode> issueCode(
            @RequestParam Long memberId,
            @RequestParam Long titleId,
            @RequestParam Integer durationHours,
            @RequestParam Double amountPaid,
            @RequestParam(required = false) Long paymentId) {
        return ResponseEntity.ok(
                pickupCodeService.issueCode(
                        memberId, titleId, durationHours, amountPaid, paymentId));
    }

    // CONFIRM BY ID — manager ticks the checkbox at the desk
    // PUT /api/pickups/{id}/confirm?confirmedBy=2
    @PutMapping("/{id}/confirm")
    public ResponseEntity<BorrowRecord> confirmPickup(
            @PathVariable Long id,
            @RequestParam Long confirmedBy) {
        return ResponseEntity.ok(
                pickupCodeService.confirmPickup(id, confirmedBy));
    }

    // CONFIRM BY CODE — member reads the code out at the desk
    // PUT /api/pickups/code/{code}/confirm?confirmedBy=2
    @PutMapping("/code/{code}/confirm")
    public ResponseEntity<BorrowRecord> confirmByCode(
            @PathVariable String code,
            @RequestParam Long confirmedBy) {
        return ResponseEntity.ok(
                pickupCodeService.confirmByCode(code, confirmedBy));
    }

    // CANCEL — member cancels, 90% refunded
    // PUT /api/pickups/{id}/cancel
    @PutMapping("/{id}/cancel")
    public ResponseEntity<PickupCode> cancelPickup(@PathVariable Long id) {
        return ResponseEntity.ok(pickupCodeService.cancelPickup(id));
    }

    // ALL PENDING — manager's confirmation list
    // GET /api/pickups/pending
    @GetMapping("/pending")
    public ResponseEntity<List<PickupCode>> getAllPending() {
        return ResponseEntity.ok(pickupCodeService.getAllPending());
    }

    // PENDING BY TITLE — everyone waiting on one book
    // GET /api/pickups/title/{titleId}
    @GetMapping("/title/{titleId}")
    public ResponseEntity<List<PickupCode>> getPendingByTitle(
            @PathVariable Long titleId) {
        return ResponseEntity.ok(pickupCodeService.getPendingByTitle(titleId));
    }

    // MEMBER'S PICKUPS
    // GET /api/pickups/member/{memberId}
    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<PickupCode>> getMemberPickups(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(pickupCodeService.getMemberPickups(memberId));
    }

    // MEMBER'S PENDING PICKUPS — the My Books pickups tab
    // GET /api/pickups/member/{memberId}/pending
    @GetMapping("/member/{memberId}/pending")
    public ResponseEntity<List<PickupCode>> getMemberPending(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(
                pickupCodeService.getMemberPendingPickups(memberId));
    }

    // LOOK UP A CODE
    // GET /api/pickups/code/{code}
    @GetMapping("/code/{code}")
    public ResponseEntity<PickupCode> getByCode(@PathVariable String code) {
        return ResponseEntity.ok(pickupCodeService.getPickupByCode(code));
    }

    // GET BY ID
    // GET /api/pickups/{id}
    @GetMapping("/{id}")
    public ResponseEntity<PickupCode> getById(@PathVariable Long id) {
        return ResponseEntity.ok(pickupCodeService.getPickupById(id));
    }

    // COUNT PENDING — dashboard stat card
    // GET /api/pickups/count-pending
    @GetMapping("/count-pending")
    public ResponseEntity<Long> countPending() {
        return ResponseEntity.ok(pickupCodeService.countPending());
    }

    // EXPIRE SWEEP — scheduled job, or manual trigger
    // POST /api/pickups/expire-sweep
    @PostMapping("/expire-sweep")
    public ResponseEntity<Map<String, Object>> expireSweep() {
        int count = pickupCodeService.expirePendingCodes();
        return ResponseEntity.ok(Map.of(
                "expired", count,
                "message", count + " pickup code(s) expired and refunded"
        ));
    }
}