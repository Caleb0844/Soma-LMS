package com.emC.service;

import com.emC.enums.*;
import com.emC.model.*;
import com.emC.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PickupCodeService {

    private final PickupCodeRepository pickupCodeRepository;
    private final BookTitleRepository bookTitleRepository;
    private final UserRepository userRepository;
    private final BorrowRecordRepository borrowRecordRepository;
    private final PaymentRepository paymentRepository;
    private final PenaltyService penaltyService;

    // Retained when a pickup expires or the member cancels.
    public static final double CANCELLATION_PENALTY_RATE = 0.10;

    public static final int CODE_VALIDITY_HOURS = 24;

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    // ---------- ISSUE ----------

    /**
     * Issued once the member has paid online. Stock is NOT decremented
     * here — only when the Manager confirms collection. The pending code
     * reserves the copy in the meantime.
     */
    @Transactional
    public PickupCode issueCode(Long memberId, Long titleId,
                                Integer durationHours, Double amountPaid,
                                Long paymentId) {

        User member = userRepository.findById(memberId)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        // Locks the row — concurrent issues for this title serialise here.
        BookTitle book = bookTitleRepository.findByIdForUpdate(titleId)
                .orElseThrow(() -> new RuntimeException("Book not found"));

        if (member.getStatus() == UserStatus.SUSPENDED) {
            throw new RuntimeException("Account suspended. Settle outstanding fines.");
        }

        if (penaltyService.hasOutstandingPenalties(memberId)) {
            throw new RuntimeException("Clear outstanding penalties before borrowing");
        }

        if (Boolean.FALSE.equals(book.getIsPhysicalAvailable())) {
            throw new RuntimeException("This title is e-version only");
        }

        // Copies already spoken for by other pending codes are not
        // available, even though stock hasn't decremented yet.
        long reserved = pickupCodeRepository.countPendingByTitle(titleId);
        long trulyAvailable = book.getAvailableCopies() - reserved;
        if (trulyAvailable <= 0) {
            throw new RuntimeException("No copies available for this book");
        }

        // Same limits as a direct borrow — a pending code counts.
        long activeBorrows = borrowRecordRepository
                .countByMemberIdAndStatus(memberId, BorrowStatus.ACTIVE);
        long pendingCodes = pickupCodeRepository
                .findByMemberIdAndStatus(memberId, PickupStatus.PENDING).size();
        if (activeBorrows + pendingCodes >= 10) {
            throw new RuntimeException("Borrow limit reached (10)");
        }

        long sameTitleActive = borrowRecordRepository
                .countByMemberIdAndBookTitleIdAndStatus(
                        memberId, titleId, BorrowStatus.ACTIVE);
        long sameTitlePending = pickupCodeRepository
                .findPendingByTitle(titleId).stream()
                .filter(pc -> pc.getMember().getId().equals(memberId))
                .count();
        if (sameTitleActive + sameTitlePending >= 3) {
            throw new RuntimeException("Max 3 copies per title reached");
        }

        Payment payment = paymentId != null
                ? paymentRepository.findById(paymentId).orElse(null)
                : null;

        PickupCode code = PickupCode.builder()
                .member(member)
                .bookTitle(book)
                .payment(payment)
                .code(generateUniqueCode())
                .amountPaid(amountPaid)
                .durationHours(durationHours)
                .expiresAt(LocalDateTime.now().plusHours(CODE_VALIDITY_HOURS))
                .status(PickupStatus.PENDING)
                .build();

        return pickupCodeRepository.save(code);
    }

    /** Ambiguous characters (0/O, 1/I) excluded — codes get read aloud. */
    private String generateUniqueCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder(6);
            for (int i = 0; i < 6; i++) {
                sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
            }
            code = sb.toString();
        } while (pickupCodeRepository.existsByCode(code));
        return code;
    }

    // ---------- CONFIRM ----------

    /**
     * Manager ticks the member off at the desk. This is the point stock
     * actually moves and the loan begins.
     */
    @Transactional
    public BorrowRecord confirmPickup(Long pickupId, Long confirmedByUserId) {

        PickupCode pickup = getPickupById(pickupId);

        if (pickup.getStatus() != PickupStatus.PENDING) {
            throw new RuntimeException("Pickup is " + pickup.getStatus());
        }

        if (LocalDateTime.now().isAfter(pickup.getExpiresAt())) {
            throw new RuntimeException("Pickup code expired");
        }

        User staff = userRepository.findById(confirmedByUserId)
                .orElseThrow(() -> new RuntimeException("Staff user not found"));

        // Lock the row — two Managers confirming different codes for the
        // last copy at the same moment would otherwise both succeed.
        BookTitle book = bookTitleRepository.findByIdForUpdate(
                        pickup.getBookTitle().getId())
                .orElseThrow(() -> new RuntimeException("Book not found"));

        if (book.getAvailableCopies() <= 0) {
            throw new RuntimeException("No copies available");
        }

        LocalDateTime now = LocalDateTime.now();

        BorrowRecord record = BorrowRecord.builder()
                .member(pickup.getMember())
                .bookTitle(book)
                .borrowType(BorrowType.PHYSICAL)
                .durationHours(pickup.getDurationHours())
                .borrowDate(now)
                .dueDate(now.plusHours(pickup.getDurationHours()))
                .isWalkin(false)
                .status(BorrowStatus.ACTIVE)
                .build();

        BorrowRecord saved = borrowRecordRepository.save(record);

        book.setAvailableCopies(book.getAvailableCopies() - 1);
        if (book.getAvailableCopies() <= 0) {
            book.setAvailabilityStatus(AvailabilityStatus.ALL_COPIES_BORROWED);
        }
        bookTitleRepository.save(book);

        pickup.setStatus(PickupStatus.CONFIRMED);
        pickup.setConfirmedBy(staff);
        pickup.setConfirmedAt(now);
        pickupCodeRepository.save(pickup);

        return saved;
    }

    /** Same as confirmPickup but looked up by the code the member reads out. */
    @Transactional
    public BorrowRecord confirmByCode(String code, Long confirmedByUserId) {
        PickupCode pickup = pickupCodeRepository.findByCode(code)
                .orElseThrow(() -> new RuntimeException("Invalid pickup code"));
        return confirmPickup(pickup.getId(), confirmedByUserId);
    }

    // ---------- CANCEL / EXPIRE ----------

    /** Member cancels before collecting. 10% retained. */
    @Transactional
    public PickupCode cancelPickup(Long pickupId) {
        PickupCode pickup = getPickupById(pickupId);

        if (pickup.getStatus() != PickupStatus.PENDING) {
            throw new RuntimeException("Pickup is " + pickup.getStatus());
        }

        return applyRefund(pickup, PickupStatus.CANCELLED);
    }

    /** Swept by the scheduled job once past 24 hours. Same 10% retained. */
    @Transactional
    public int expirePendingCodes() {
        List<PickupCode> expired =
                pickupCodeRepository.findExpiredPending(LocalDateTime.now());

        for (PickupCode pickup : expired) {
            applyRefund(pickup, PickupStatus.EXPIRED);
        }
        return expired.size();
    }

    /**
     * Refunds 90% and records it as a REFUND payment. The 10% retained
     * is the cancellation penalty — it is not refunded and not raised
     * as a Penalty, it is simply withheld from the refund.
     */
    private PickupCode applyRefund(PickupCode pickup, PickupStatus newStatus) {
        double refund = pickup.getAmountPaid() * (1 - CANCELLATION_PENALTY_RATE);
        LocalDateTime now = LocalDateTime.now();

        pickup.setStatus(newStatus);
        pickup.setRefundAmount(refund);
        pickup.setRefundedAt(now);

        Payment refundRecord = Payment.builder()
                .member(pickup.getMember())
                .paymentType(PaymentType.REFUND)
                .referenceId(pickup.getId())
                .referenceType("PICKUP_CODE")
                .amount(refund)
                .method(PaymentMethod.MPESA)
                .mpesaReference(null)   // set by Daraja B2C when wired
                .build();
        paymentRepository.save(refundRecord);

        return pickupCodeRepository.save(pickup);
    }

    // ---------- READS ----------

    public PickupCode getPickupById(Long id) {
        return pickupCodeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pickup code not found"));
    }

    public PickupCode getPickupByCode(String code) {
        return pickupCodeRepository.findByCode(code)
                .orElseThrow(() -> new RuntimeException("Invalid pickup code"));
    }

    /** Manager's full pending list. */
    public List<PickupCode> getAllPending() {
        return pickupCodeRepository.findAllPendingWithDetails();
    }

    /** Everyone waiting on one title. */
    public List<PickupCode> getPendingByTitle(Long titleId) {
        return pickupCodeRepository.findPendingByTitle(titleId);
    }

    public List<PickupCode> getMemberPickups(Long memberId) {
        return pickupCodeRepository.findByMemberId(memberId);
    }

    public List<PickupCode> getMemberPendingPickups(Long memberId) {
        return pickupCodeRepository
                .findByMemberIdAndStatus(memberId, PickupStatus.PENDING);
    }

    /** Dashboard stat card. */
    public long countPending() {
        return pickupCodeRepository.countByStatus(PickupStatus.PENDING);
    }
}