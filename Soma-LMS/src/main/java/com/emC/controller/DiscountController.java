package com.emC.controller;

import com.emC.enums.DiscountTargetType;
import com.emC.model.Discount;
import com.emC.service.DiscountService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/discounts")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class DiscountController {

    private final DiscountService discountService;

    // CREATE — finance officer
    // POST /api/discounts?targetType=BOOK&targetId=1&percentage=20&copiesAllocated=10&days=7&hours=0&minutes=0&createdBy=2
    @PostMapping
    public ResponseEntity<Discount> createDiscount(
            @RequestParam DiscountTargetType targetType,
            @RequestParam(required = false) Long targetId,
            @RequestParam Double percentage,
            @RequestParam Integer copiesAllocated,
            @RequestParam(required = false, defaultValue = "0") Integer days,
            @RequestParam(required = false, defaultValue = "0") Integer hours,
            @RequestParam(required = false, defaultValue = "0") Integer minutes,
            @RequestParam(required = false) Long createdBy) {
        return ResponseEntity.ok(
                discountService.createDiscount(targetType, targetId, percentage,
                        copiesAllocated, days, hours, minutes, createdBy));
    }

    // EFFECTIVE RATE for a member+book — drives the member catalogue price
    // GET /api/discounts/rate?bookId=1&memberId=1
    @GetMapping("/rate")
    public ResponseEntity<Map<String, Object>> getEffectiveRate(
            @RequestParam Long bookId,
            @RequestParam Long memberId) {
        Discount applicable =
                discountService.getApplicableDiscount(bookId, memberId);
        return ResponseEntity.ok(Map.of(
                "baseRate", discountService.getBaseRate(bookId),
                "effectiveRate", discountService.getEffectiveRate(bookId, memberId),
                "hasDiscount", applicable != null,
                "discountPercentage", applicable != null ? applicable.getPercentage() : 0,
                "discountExpiresAt", applicable != null
                        ? String.valueOf(applicable.getEndDate()) : null
        ));
    }

    // QUOTE a full borrow cost, with the 14-day split applied
    // GET /api/discounts/quote?bookId=1&memberId=1&durationHours=48
    @GetMapping("/quote")
    public ResponseEntity<Map<String, Object>> quote(
            @RequestParam Long bookId,
            @RequestParam Long memberId,
            @RequestParam Integer durationHours) {
        return ResponseEntity.ok(Map.of(
                "bookId", bookId,
                "durationHours", durationHours,
                "baseRate", discountService.getBaseRate(bookId),
                "totalCost", discountService.calculateBorrowCost(
                        bookId, memberId, durationHours)
        ));
    }

    // CONSUME a copy — called when a discounted borrow is paid for
    // PUT /api/discounts/{id}/consume
    @PutMapping("/{id}/consume")
    public ResponseEntity<Discount> consumeCopy(@PathVariable Long id) {
        return ResponseEntity.ok(discountService.consumeCopy(id));
    }

    // ACTIVE LIST — finance officer, view only
    // GET /api/discounts/active
    @GetMapping("/active")
    public ResponseEntity<List<Discount>> getAllActive() {
        return ResponseEntity.ok(discountService.getAllActive());
    }

    // ALL — history included
    // GET /api/discounts
    @GetMapping
    public ResponseEntity<List<Discount>> getAll() {
        return ResponseEntity.ok(discountService.getAll());
    }

    // BY MEMBER
    // GET /api/discounts/member/{memberId}
    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<Discount>> getMemberDiscounts(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(discountService.getMemberDiscounts(memberId));
    }

    // BY BOOK
    // GET /api/discounts/book/{bookId}
    @GetMapping("/book/{bookId}")
    public ResponseEntity<List<Discount>> getBookDiscounts(
            @PathVariable Long bookId) {
        return ResponseEntity.ok(discountService.getBookDiscounts(bookId));
    }

    // GET BY ID
    // GET /api/discounts/{id}
    @GetMapping("/{id}")
    public ResponseEntity<Discount> getById(@PathVariable Long id) {
        return ResponseEntity.ok(discountService.getDiscountById(id));
    }

    // COUNT ACTIVE — dashboard stat card
    // GET /api/discounts/count-active
    @GetMapping("/count-active")
    public ResponseEntity<Long> countActive() {
        return ResponseEntity.ok(discountService.countActive());
    }

    // SWEEP — scheduled, or manual trigger. No delete endpoint exists
    // anywhere by design — discounts only expire or exhaust.
    // POST /api/discounts/sweep
    @PostMapping("/sweep")
    public ResponseEntity<Map<String, Object>> sweep() {
        int count = discountService.sweepInactive();
        return ResponseEntity.ok(Map.of(
                "swept", count,
                "message", count + " discount(s) retired"
        ));
    }
}