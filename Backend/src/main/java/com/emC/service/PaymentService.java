package com.emC.service;

import com.emC.enums.PaymentMethod;
import com.emC.enums.PaymentType;
import com.emC.model.Payment;
import com.emC.model.User;
import com.emC.repository.PaymentRepository;
import com.emC.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;

    // RECORD ONLINE PAYMENT — member pays via M-Pesa
    public Payment recordOnlinePayment(Long memberId,
                                       Double amount,
                                       PaymentType paymentType,
                                       Long referenceId,
                                       String referenceType,
                                       String mpesaReference) {
        User member = userRepository.findById(memberId)
                .orElseThrow(() ->
                        new RuntimeException("Member not found"));

        Payment payment = Payment.builder()
                .member(member)
                .paymentType(paymentType)
                .referenceId(referenceId)
                .referenceType(referenceType)
                .amount(amount)
                .method(PaymentMethod.MPESA)
                .mpesaReference(mpesaReference)
                .build();

        return paymentRepository.save(payment);
    }

    // RECORD WALK-IN PAYMENT — cash or M-Pesa at desk
    public Payment recordWalkinPayment(Long memberId,
                                       String walkinClientName,
                                       Double amount,
                                       PaymentMethod method,
                                       Long referenceId,
                                       String mpesaReference) {
        User member = userRepository.findById(memberId)
                .orElseThrow(() ->
                        new RuntimeException("Member not found"));

        PaymentType type = method == PaymentMethod.CASH
                ? PaymentType.WALKIN_CASH
                : PaymentType.WALKIN_MPESA;

        Payment payment = Payment.builder()
                .member(member)
                .walkinClientName(walkinClientName)
                .paymentType(type)
                .referenceId(referenceId)
                .referenceType("BORROW")
                .amount(amount)
                .method(method)
                .mpesaReference(mpesaReference)
                .build();

        return paymentRepository.save(payment);
    }


    // GET ALL PAYMENTS — finance officer ledger
    public List<Payment> getAllPayments() {
        return paymentRepository.findAll();
    }

    // GET PAYMENTS BY MEMBER
    public List<Payment> getMemberPayments(Long memberId) {
        return paymentRepository.findByMemberId(memberId);
    }

    // GET PAYMENTS BY TYPE
    public List<Payment> getPaymentsByType(PaymentType type) {
        return paymentRepository.findByPaymentType(type);
    }

    // GET PAYMENTS BY METHOD
    public List<Payment> getPaymentsByMethod(PaymentMethod method) {
        return paymentRepository.findByMethod(method);
    }

    // GET PAYMENTS BY DATE RANGE
    public List<Payment> getPaymentsByDateRange(
            LocalDateTime from, LocalDateTime to) {
        return paymentRepository.findByCreatedAtBetween(from, to);
    }

    // GET TOTAL INCOME
    public Double getTotalIncome() {
        Double total = paymentRepository.getTotalIncome();
        return total != null ? total : 0.0;
    }

    // GET TOTAL INCOME BY METHOD
    public Double getTotalIncomeByMethod(PaymentMethod method) {
        Double total = paymentRepository.getTotalIncomeByMethod(method);
        return total != null ? total : 0.0;
    }

    // GET TOTAL INCOME BY DATE RANGE
    public Double getTotalIncomeByDateRange(
            LocalDateTime from, LocalDateTime to) {
        Double total = paymentRepository
                .getTotalIncomeByDateRange(from, to);
        return total != null ? total : 0.0;
    }

    // GET TOTAL INCOME BY TYPE
    public Double getTotalIncomeByType(PaymentType type) {
        Double total = paymentRepository.getTotalIncomeByType(type);
        return total != null ? total : 0.0;
    }

    // GET PAYMENT BY ID
    public Payment getPaymentById(Long id) {
        return paymentRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Payment not found"));
    }
}