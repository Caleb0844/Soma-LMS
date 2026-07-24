package com.emC.repository;

import com.emC.enums.PaymentMethod;
import com.emC.enums.PaymentType;
import com.emC.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PaymentRepository
        extends JpaRepository<Payment, Long> {

    // find all payments by member
    List<Payment> findByMemberId(Long memberId);

    // find payments by type
    List<Payment> findByPaymentType(PaymentType paymentType);

    // find payments by method
    List<Payment> findByMethod(PaymentMethod method);

    // find payments by date range
    List<Payment> findByCreatedAtBetween(
            LocalDateTime from, LocalDateTime to);

    // find payments by member and date range
    List<Payment> findByMemberIdAndCreatedAtBetween(
            Long memberId, LocalDateTime from, LocalDateTime to);

    // total income — sum of all payments excluding refunds
    @Query("SELECT SUM(p.amount) FROM Payment p " +
            "WHERE p.paymentType != 'REFUND'")
    Double getTotalIncome();

    // total income by method
    @Query("SELECT SUM(p.amount) FROM Payment p " +
            "WHERE p.method = :method " +
            "AND p.paymentType != 'REFUND'")
    Double getTotalIncomeByMethod(
            @Param("method") PaymentMethod method);

    // total income by date range
    @Query("SELECT SUM(p.amount) FROM Payment p " +
            "WHERE p.createdAt BETWEEN :from AND :to " +
            "AND p.paymentType != 'REFUND'")
    Double getTotalIncomeByDateRange(
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // total income by type
    @Query("SELECT SUM(p.amount) FROM Payment p " +
            "WHERE p.paymentType = :type")
    Double getTotalIncomeByType(
            @Param("type") PaymentType type);

    // find by mpesa reference
    Payment findByMpesaReference(String mpesaReference);

    // find walkin payments
    List<Payment> findByWalkinClientNameIsNotNull();
}