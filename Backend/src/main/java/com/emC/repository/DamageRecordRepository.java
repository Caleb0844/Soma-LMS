package com.emC.repository;

import com.emC.enums.DamageStatus;
import com.emC.model.DamageRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DamageRecordRepository extends JpaRepository<DamageRecord, Long> {

    List<DamageRecord> findByMemberId(Long memberId);

    List<DamageRecord> findByStatus(DamageStatus status);

    List<DamageRecord> findByBorrowRecordId(Long borrowId);

    long countByStatus(DamageStatus status);

    // Unpaid damage total — dashboard stat card.
    @Query("SELECT COALESCE(SUM(d.damageFee), 0) FROM DamageRecord d " +
            "WHERE d.status = 'FLAGGED'")
    Double getTotalOutstandingDamageFees();

    // Manager/Finance review list — flagged damage with everything loaded.
    @Query("SELECT d FROM DamageRecord d " +
            "JOIN FETCH d.member " +
            "JOIN FETCH d.bookTitle " +
            "WHERE d.status = 'FLAGGED' " +
            "ORDER BY d.createdAt DESC")
    List<DamageRecord> findAllFlaggedWithDetails();

    // Guard against double-flagging one loan.
    boolean existsByBorrowRecordId(Long borrowId);
}