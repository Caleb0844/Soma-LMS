package com.emC.repository;

import com.emC.enums.BorrowStatus;
import com.emC.enums.BorrowType;
import com.emC.model.BorrowRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface BorrowRecordRepository
        extends JpaRepository<BorrowRecord, Long> {

    // find all borrows by member
    List<BorrowRecord> findByMemberId(Long memberId);

    // find active borrows by member
    List<BorrowRecord> findByMemberIdAndStatus(
            Long memberId, BorrowStatus status);

    // find all borrows by book title
    List<BorrowRecord> findByBookTitleId(Long titleId);

    // find active borrows by book title
    List<BorrowRecord> findByBookTitleIdAndStatus(
            Long titleId, BorrowStatus status);

    // find all overdue borrows
    List<BorrowRecord> findByStatus(BorrowStatus status);

    // count active borrows by member — for borrow limit check
    long countByMemberIdAndStatus(Long memberId, BorrowStatus status);

    // count active borrows of same title by member — max 3 rule
    long countByMemberIdAndBookTitleIdAndStatus(
            Long memberId, Long titleId, BorrowStatus status);

    // find all walkin borrows
    List<BorrowRecord> findByIsWalkin(Boolean isWalkin);

    // find borrows by type
    List<BorrowRecord> findByBorrowType(BorrowType borrowType);

    // get all active borrows with member details
    @Query("SELECT br FROM BorrowRecord br " +
            "JOIN FETCH br.member " +
            "JOIN FETCH br.bookTitle " +
            "WHERE br.status = :status")
    List<BorrowRecord> findAllWithDetailsByStatus(
            @Param("status") BorrowStatus status);
}