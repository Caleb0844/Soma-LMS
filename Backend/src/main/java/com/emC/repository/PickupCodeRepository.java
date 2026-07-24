package com.emC.repository;

import com.emC.enums.PickupStatus;
import com.emC.model.PickupCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PickupCodeRepository extends JpaRepository<PickupCode, Long> {

    Optional<PickupCode> findByCode(String code);

    boolean existsByCode(String code);

    List<PickupCode> findByMemberId(Long memberId);

    List<PickupCode> findByMemberIdAndStatus(Long memberId, PickupStatus status);

    List<PickupCode> findByStatus(PickupStatus status);

    long countByStatus(PickupStatus status);

    // The Manager's confirmation list — pending pickups from the last
    // 24 hours, member and book eagerly loaded for the desk view.
    @Query("SELECT pc FROM PickupCode pc " +
            "JOIN FETCH pc.member " +
            "JOIN FETCH pc.bookTitle " +
            "WHERE pc.status = 'PENDING' " +
            "ORDER BY pc.createdAt DESC")
    List<PickupCode> findAllPendingWithDetails();

    // Pending pickups grouped under one title — the Manager clicks a
    // book, then sees everyone waiting on it.
    @Query("SELECT pc FROM PickupCode pc " +
            "JOIN FETCH pc.member " +
            "WHERE pc.bookTitle.id = :titleId AND pc.status = 'PENDING' " +
            "ORDER BY pc.createdAt ASC")
    List<PickupCode> findPendingByTitle(@Param("titleId") Long titleId);

    // Codes past their expiry that haven't been swept yet — the
    // scheduled job picks these up and refunds them.
    @Query("SELECT pc FROM PickupCode pc " +
            "WHERE pc.status = 'PENDING' AND pc.expiresAt < :now")
    List<PickupCode> findExpiredPending(@Param("now") LocalDateTime now);

    // Reserved stock: pending codes hold a copy without decrementing it.
    @Query("SELECT COUNT(pc) FROM PickupCode pc " +
            "WHERE pc.bookTitle.id = :titleId AND pc.status = 'PENDING'")
    long countPendingByTitle(@Param("titleId") Long titleId);
}