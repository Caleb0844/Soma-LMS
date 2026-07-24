package com.emC.repository;

import com.emC.enums.DiscountStatus;
import com.emC.enums.DiscountTargetType;
import com.emC.model.Discount;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface DiscountRepository extends JpaRepository<Discount, Long> {

    List<Discount> findByStatus(DiscountStatus status);

    List<Discount> findByTargetType(DiscountTargetType targetType);

    long countByStatus(DiscountStatus status);

    // Everything live right now — Finance Officer's active list.
    @Query("SELECT d FROM Discount d " +
            "LEFT JOIN FETCH d.targetBook " +
            "LEFT JOIN FETCH d.targetGenre " +
            "LEFT JOIN FETCH d.targetMember " +
            "WHERE d.status = 'ACTIVE' " +
            "AND d.startDate <= :now AND d.endDate > :now " +
            "AND d.copiesUsed < d.copiesAllocated " +
            "ORDER BY d.endDate ASC")
    List<Discount> findAllCurrentlyActive(@Param("now") LocalDateTime now);

    // Candidates for one book+member, most specific first.
    // BOOK beats MEMBER beats GENRE beats OVERALL — the service
    // picks the winner from this ordered list.
    @Query("SELECT d FROM Discount d WHERE d.status = 'ACTIVE' " +
            "AND d.startDate <= :now AND d.endDate > :now " +
            "AND d.copiesUsed < d.copiesAllocated " +
            "AND ( " +
            "  (d.targetType = 'BOOK' AND d.targetBook.id = :bookId) " +
            "  OR (d.targetType = 'MEMBER' AND d.targetMember.id = :memberId) " +
            "  OR (d.targetType = 'GENRE' AND d.targetGenre.id = :genreId) " +
            "  OR d.targetType = 'OVERALL' " +
            ") " +
            "ORDER BY CASE d.targetType " +
            "  WHEN 'BOOK' THEN 1 WHEN 'MEMBER' THEN 2 " +
            "  WHEN 'GENRE' THEN 3 ELSE 4 END, d.percentage DESC")
    List<Discount> findApplicable(@Param("bookId") Long bookId,
                                  @Param("genreId") Long genreId,
                                  @Param("memberId") Long memberId,
                                  @Param("now") LocalDateTime now);

    // Locked read — consuming a copy is check-then-write, same race
    // as pickup stock. Two members claiming the last discounted copy
    // would otherwise both succeed.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Discount d WHERE d.id = :id")
    Optional<Discount> findByIdForUpdate(@Param("id") Long id);

    // Past their end date but not yet swept.
    @Query("SELECT d FROM Discount d " +
            "WHERE d.status = 'ACTIVE' AND d.endDate <= :now")
    List<Discount> findExpiredNotSwept(@Param("now") LocalDateTime now);

    // Copies exhausted but still marked ACTIVE.
    @Query("SELECT d FROM Discount d " +
            "WHERE d.status = 'ACTIVE' AND d.copiesUsed >= d.copiesAllocated")
    List<Discount> findExhaustedNotSwept();

    List<Discount> findByTargetMemberId(Long memberId);

    List<Discount> findByTargetBookId(Long bookId);
}