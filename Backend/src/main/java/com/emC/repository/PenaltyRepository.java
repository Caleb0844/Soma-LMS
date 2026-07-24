package com.emC.repository;

import com.emC.enums.PenaltyStatus;
import com.emC.model.Penalty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PenaltyRepository extends JpaRepository<Penalty, Long> {

    List<Penalty> findByMemberId(Long memberId);

    List<Penalty> findByStatus(PenaltyStatus status);

    List<Penalty> findByMemberIdAndStatus(Long memberId, PenaltyStatus status);

    // A member's unpaid penalties, oldest first — this is the order
    // a partial payment is allocated in.
    @Query("SELECT p FROM Penalty p WHERE p.member.id = :memberId " +
            "AND p.status IN ('UNPAID', 'PARTIALLY_PAID') " +
            "ORDER BY p.createdAt ASC")
    List<Penalty> findUnpaidByMemberOldestFirst(@Param("memberId") Long memberId);

    // Total a member still owes — includes damage, since that is what
    // actually blocks borrowing and drives their suspension countdown.
    @Query("SELECT COALESCE(SUM(p.outstandingAmount), 0) FROM Penalty p " +
            "WHERE p.member.id = :memberId " +
            "AND p.status IN ('UNPAID', 'PARTIALLY_PAID')")
    Double getTotalOutstandingByMember(@Param("memberId") Long memberId);

    // System-wide outstanding — dashboard stat card. Excludes DAMAGE
    // type so it never overlaps with DamageRecordService.getTotalOutstanding();
    // the two dashboard cards can be summed safely.
    @Query("SELECT COALESCE(SUM(p.outstandingAmount), 0) FROM Penalty p " +
            "WHERE p.status IN ('UNPAID', 'PARTIALLY_PAID') " +
            "AND p.penaltyType != 'DAMAGE'")
    Double getTotalOutstanding();

    // Everything still owed, across all members — the Library
    // Manager's desk settlement list.
    @Query("SELECT p FROM Penalty p " +
            "JOIN FETCH p.member " +
            "LEFT JOIN FETCH p.bookTitle " +
            "WHERE p.status IN ('UNPAID', 'PARTIALLY_PAID') " +
            "ORDER BY p.createdAt ASC")
    List<Penalty> findAllOutstandingWithDetails();

    boolean existsByMemberIdAndStatusIn(Long memberId, List<PenaltyStatus> statuses);
}