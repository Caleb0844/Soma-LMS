package com.emC.service;

import com.emC.enums.AvailabilityStatus;
import com.emC.enums.BorrowStatus;
import com.emC.enums.BorrowType;
import com.emC.model.BookTitle;
import com.emC.model.BorrowRecord;
import com.emC.model.User;
import com.emC.repository.BorrowRecordRepository;
import com.emC.repository.BookTitleRepository;
import com.emC.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class BorrowRecordService {

    private final BorrowRecordRepository borrowRecordRepository;
    private final BookTitleRepository bookTitleRepository;
    private final UserRepository userRepository;

    public BorrowRecordService(BorrowRecordRepository borrowRecordRepository, BookTitleRepository bookTitleRepository, UserRepository userRepository) {
        this.borrowRecordRepository = borrowRecordRepository;
        this.bookTitleRepository = bookTitleRepository;
        this.userRepository = userRepository;
    }

    // BORROW A BOOK
    public BorrowRecord borrowBook(Long memberId, Long titleId,
                                   Integer durationHours,
                                   BorrowType borrowType,
                                   Boolean isWalkin) {

        // get member
        User member = userRepository.findById(memberId)
                .orElseThrow(() ->
                        new RuntimeException("Member not found"));

        // get book
        BookTitle book = bookTitleRepository.findById(titleId)
                .orElseThrow(() ->
                        new RuntimeException("Book not found"));

        // check book is available
        if (book.getAvailableCopies() <= 0) {
            throw new RuntimeException(
                    "No copies available for this book");
        }

        // check total borrow limit — max 10
        long totalActive = borrowRecordRepository
                .countByMemberIdAndStatus(memberId, BorrowStatus.ACTIVE);
        if (totalActive >= 10) {
            throw new RuntimeException(
                    "Borrow limit reached (10)");
        }

        // check same title limit — max 3
        long sameTitleActive = borrowRecordRepository
                .countByMemberIdAndBookTitleIdAndStatus(
                        memberId, titleId, BorrowStatus.ACTIVE);
        if (sameTitleActive >= 3) {
            throw new RuntimeException(
                    "Max 3 copies per title reached");
        }

        // calculate due date
        LocalDateTime dueDate = LocalDateTime.now()
                .plusHours(durationHours);

        // create borrow record
        BorrowRecord record = BorrowRecord.builder()
                .member(member)
                .bookTitle(book)
                .borrowType(borrowType)
                .durationHours(durationHours)
                .borrowDate(LocalDateTime.now())
                .dueDate(dueDate)
                .isWalkin(isWalkin)
                .status(BorrowStatus.ACTIVE)
                .build();

        // reduce available copies
        book.setAvailableCopies(book.getAvailableCopies() - 1);
        if (book.getAvailableCopies() <= 0) {
            book.setAvailabilityStatus(
                    AvailabilityStatus.ALL_COPIES_BORROWED);
        }
        bookTitleRepository.save(book);

        return borrowRecordRepository.save(record);
    }

    // RETURN A BOOK
    public BorrowRecord returnBook(Long borrowId, Boolean isDamaged) {
        BorrowRecord record = getBorrowById(borrowId);

        record.setStatus(isDamaged ?
                BorrowStatus.DAMAGED : BorrowStatus.RETURNED);
        record.setReturnDate(LocalDateTime.now());

        // increase available copies
        BookTitle book = record.getBookTitle();
        book.setAvailableCopies(book.getAvailableCopies() + 1);
        book.setAvailabilityStatus(AvailabilityStatus.AVAILABLE);
        bookTitleRepository.save(book);

        return borrowRecordRepository.save(record);
    }

    // GET BORROW BY ID
    public BorrowRecord getBorrowById(Long id) {
        return borrowRecordRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Borrow record not found"));
    }

    // GET ALL BORROWS BY MEMBER
    public List<BorrowRecord> getMemberBorrows(Long memberId) {
        return borrowRecordRepository.findByMemberId(memberId);
    }

    // GET ACTIVE BORROWS BY MEMBER
    public List<BorrowRecord> getMemberActiveBorrows(Long memberId) {
        return borrowRecordRepository
                .findByMemberIdAndStatus(memberId, BorrowStatus.ACTIVE);
    }

    // GET ALL ACTIVE BORROWS — borrowed panel
    public List<BorrowRecord> getAllActiveBorrows() {
        return borrowRecordRepository
                .findAllWithDetailsByStatus(BorrowStatus.ACTIVE);
    }

    // GET ALL OVERDUE BORROWS
    public List<BorrowRecord> getAllOverdueBorrows() {
        return borrowRecordRepository
                .findByStatus(BorrowStatus.OVERDUE);
    }

    // GET BORROWS BY BOOK TITLE
    public List<BorrowRecord> getBorrowsByTitle(Long titleId) {
        return borrowRecordRepository
                .findByBookTitleId(titleId);
    }

    // MARK OVERDUE — called by scheduled job
    public void markOverdueBorrows() {
        List<BorrowRecord> active = borrowRecordRepository
                .findByStatus(BorrowStatus.ACTIVE);

        for (BorrowRecord record : active) {
            if (record.getDueDate().isBefore(LocalDateTime.now())) {
                record.setStatus(BorrowStatus.OVERDUE);
                borrowRecordRepository.save(record);
            }
        }
    }

    // EXTEND BORROW
    public BorrowRecord extendBorrow(Long borrowId, Integer extraDays) {
        BorrowRecord record = getBorrowById(borrowId);

        if (record.getStatus() == BorrowStatus.OVERDUE) {
            throw new RuntimeException(
                    "Cannot extend an overdue borrow");
        }

        record.setDueDate(
                record.getDueDate().plusDays(extraDays));
        record.setDurationHours(
                record.getDurationHours() + (extraDays * 24));

        return borrowRecordRepository.save(record);
    }

    // COUNT ACTIVE BORROWS — for dashboard stat card
    public long countActiveBorrows() {
        return borrowRecordRepository
                .countByMemberIdAndStatus(0L, BorrowStatus.ACTIVE);
    }
}