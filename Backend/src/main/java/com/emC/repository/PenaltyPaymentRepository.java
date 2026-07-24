package com.emC.repository;

import com.emC.model.PenaltyPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PenaltyPaymentRepository extends JpaRepository<PenaltyPayment, Long> {

    // Full instalment history for one penalty, newest first.
    List<PenaltyPayment> findByPenaltyIdOrderByCreatedAtDesc(Long penaltyId);

    // A member's entire penalty payment history.
    List<PenaltyPayment> findByMemberIdOrderByCreatedAtDesc(Long memberId);

    // The most recent payment a member made against any penalty.
    // This date is what the 14-day suspension window counts from.
    @Query("SELECT MAX(pp.createdAt) FROM PenaltyPayment pp " +
            "WHERE pp.member.id = :memberId")
    LocalDateTime findLastPaymentDateByMember(@Param("memberId") Long memberId);

    // Sum already paid against one penalty.
    @Query("SELECT COALESCE(SUM(pp.amountPaid), 0) FROM PenaltyPayment pp " +
            "WHERE pp.penalty.id = :penaltyId")
    Double getTotalPaidForPenalty(@Param("penaltyId") Long penaltyId);

    List<PenaltyPayment> findByCreatedAtBetween(LocalDateTime from, LocalDateTime to);
}