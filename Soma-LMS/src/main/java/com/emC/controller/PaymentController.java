package com.emC.controller;

import com.emC.enums.PaymentMethod;
import com.emC.enums.PaymentType;
import com.emC.model.Payment;
import com.emC.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PaymentController {

    private final PaymentService paymentService;

    // RECORD ONLINE PAYMENT
    // POST /api/payments/online
    @PostMapping("/online")
    public ResponseEntity<Payment> recordOnlinePayment(
            @RequestParam Long memberId,
            @RequestParam Double amount,
            @RequestParam PaymentType paymentType,
            @RequestParam Long referenceId,
            @RequestParam String referenceType,
            @RequestParam String mpesaReference) {
        return ResponseEntity.ok(
                paymentService.recordOnlinePayment(
                        memberId, amount, paymentType,
                        referenceId, referenceType, mpesaReference));
    }

    // RECORD WALK-IN PAYMENT
    // POST /api/payments/walkin
    @PostMapping("/walkin")
    public ResponseEntity<Payment> recordWalkinPayment(
            @RequestParam Long memberId,
            @RequestParam String walkinClientName,
            @RequestParam Double amount,
            @RequestParam PaymentMethod method,
            @RequestParam Long referenceId,
            @RequestParam(required = false) String mpesaReference) {
        return ResponseEntity.ok(
                paymentService.recordWalkinPayment(
                        memberId, walkinClientName, amount,
                        method, referenceId, mpesaReference));
    }

    // GET ALL PAYMENTS
    // GET /api/payments
    @GetMapping
    public ResponseEntity<List<Payment>> getAllPayments() {
        return ResponseEntity.ok(paymentService.getAllPayments());
    }

    // GET PAYMENTS BY MEMBER
    // GET /api/payments/member/{memberId}
    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<Payment>> getMemberPayments(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(
                paymentService.getMemberPayments(memberId));
    }

    // GET PAYMENTS BY TYPE
    // GET /api/payments/type?type=BORROW
    @GetMapping("/type")
    public ResponseEntity<List<Payment>> getPaymentsByType(
            @RequestParam PaymentType type) {
        return ResponseEntity.ok(
                paymentService.getPaymentsByType(type));
    }

    // GET PAYMENTS BY METHOD
    // GET /api/payments/method?method=MPESA
    @GetMapping("/method")
    public ResponseEntity<List<Payment>> getPaymentsByMethod(
            @RequestParam PaymentMethod method) {
        return ResponseEntity.ok(
                paymentService.getPaymentsByMethod(method));
    }

    // GET TOTAL INCOME
    // GET /api/payments/total-income
    @GetMapping("/total-income")
    public ResponseEntity<Double> getTotalIncome() {
        return ResponseEntity.ok(paymentService.getTotalIncome());
    }

    // GET TOTAL INCOME BY METHOD
    // GET /api/payments/total-income/method?method=MPESA
    @GetMapping("/total-income/method")
    public ResponseEntity<Double> getTotalIncomeByMethod(
            @RequestParam PaymentMethod method) {
        return ResponseEntity.ok(
                paymentService.getTotalIncomeByMethod(method));
    }

    // GET TOTAL INCOME BY TYPE
    // GET /api/payments/total-income/type?type=BORROW
    @GetMapping("/total-income/type")
    public ResponseEntity<Double> getTotalIncomeByType(
            @RequestParam PaymentType type) {
        return ResponseEntity.ok(
                paymentService.getTotalIncomeByType(type));
    }

    // GET PAYMENT BY ID
    // GET /api/payments/{id}
    @GetMapping("/{id}")
    public ResponseEntity<Payment> getPaymentById(
            @PathVariable Long id) {
        return ResponseEntity.ok(
                paymentService.getPaymentById(id));
    }
}