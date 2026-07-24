package com.emC.service;

import com.emC.enums.PaymentMethod;
import com.emC.enums.PenaltyStatus;
import com.emC.enums.PenaltyType;
import com.emC.enums.UserStatus;
import com.emC.model.*;
import com.emC.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PenaltyService {

    private final PenaltyRepository penaltyRepository;
    private final PenaltyPaymentRepository penaltyPaymentRepository;
    private final UserRepository userRepository;
    private final BookTitleRepository bookTitleRepository;
    private final BorrowRecordRepository borrowRecordRepository;

    // A member may only split a payment when they owe more than this.
    public static final double PARTIAL_PAYMENT_THRESHOLD = 300.0;

    // Days allowed without any payment before suspension.
    public static final int SUSPENSION_GRACE_DAYS = 14;

    // ---------- CREATE ----------

    public Penalty createPenalty(Long memberId, Long titleId, Long borrowId,
                                 PenaltyType type, Double dailyRate,
                                 Integer daysOverdue, Double amount) {

        User member = userRepository.findById(memberId)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        BookTitle book = titleId != null
                ? bookTitleRepository.findById(titleId).orElse(null)
                : null;

        BorrowRecord borrow = borrowId != null
                ? borrowRecordRepository.findById(borrowId).orElse(null)
                : null;

        Penalty penalty = Penalty.builder()
                .member(member)
                .bookTitle(book)
                .borrowRecord(borrow)
                .penaltyType(type)
                .dailyRate(dailyRate)
                .daysOverdue(daysOverdue)
                .originalAmount(amount)
                .outstandingAmount(amount)
                .status(PenaltyStatus.UNPAID)
                .build();

        return penaltyRepository.save(penalty);
    }

    // ---------- MEMBER PAYS (partial or full) ----------

    /**
     * Allocates a payment across the member's unpaid penalties, oldest
     * first, writing one ledger row per penalty touched. Partial payment
     * is only permitted when the balance exceeds the threshold.
     */
    @Transactional
    public List<PenaltyPayment> payPenalties(Long memberId, Double amount,
                                             PaymentMethod method,
                                             Payment payment) {

        User member = userRepository.findById(memberId)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        if (amount == null || amount <= 0) {
            throw new RuntimeException("Payment amount must be greater than zero");
        }

        Double totalOutstanding = getTotalOutstandingByMember(memberId);

        if (totalOutstanding <= 0) {
            throw new RuntimeException("No outstanding penalties");
        }

        if (amount > totalOutstanding) {
            throw new RuntimeException(
                    "Amount exceeds outstanding balance of KES " + totalOutstanding);
        }

        // Below the threshold the balance must be cleared in one go.
        boolean isPartial = amount < totalOutstanding;
        if (isPartial && totalOutstanding <= PARTIAL_PAYMENT_THRESHOLD) {
            throw new RuntimeException(
                    "Partial payment allowed only when balance exceeds KES "
                            + PARTIAL_PAYMENT_THRESHOLD);
        }

        List<Penalty> unpaid =
                penaltyRepository.findUnpaidByMemberOldestFirst(memberId);

        double remaining = amount;
        java.util.List<PenaltyPayment> ledger = new java.util.ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (Penalty penalty : unpaid) {
            if (remaining <= 0) break;

            double applied = Math.min(remaining, penalty.getOutstandingAmount());
            double balanceAfter = penalty.getOutstandingAmount() - applied;

            penalty.setOutstandingAmount(balanceAfter);
            penalty.setLastPaymentDate(now);

            if (balanceAfter <= 0) {
                penalty.setStatus(PenaltyStatus.PAID);
                penalty.setPaidAt(now);
            } else {
                penalty.setStatus(PenaltyStatus.PARTIALLY_PAID);
            }
            penaltyRepository.save(penalty);

            PenaltyPayment entry = PenaltyPayment.builder()
                    .penalty(penalty)
                    .member(member)
                    .payment(payment)
                    .amountPaid(applied)
                    .method(method)
                    .balanceAfter(balanceAfter)
                    .recordedBy(null)   // member paid in-app
                    .build();

            ledger.add(penaltyPaymentRepository.save(entry));
            remaining -= applied;
        }

        // Any payment lifts a suspension — the clock restarts.
        refreshSuspensionState(memberId);

        return ledger;
    }

    // ---------- MANAGER SETTLES AT DESK (full only) ----------

    /**
     * Library Manager desk settlement. Always clears the whole penalty —
     * partial is a member-side action only.
     */
    @Transactional
    public PenaltyPayment settleInFull(Long penaltyId, PaymentMethod method,
                                       Long recordedByUserId) {

        Penalty penalty = getPenaltyById(penaltyId);

        if (penalty.getStatus() == PenaltyStatus.PAID) {
            throw new RuntimeException("Penalty already settled");
        }

        User recordedBy = userRepository.findById(recordedByUserId)
                .orElseThrow(() -> new RuntimeException("Staff user not found"));

        double amountDue = penalty.getOutstandingAmount();
        LocalDateTime now = LocalDateTime.now();

        penalty.setOutstandingAmount(0.0);
        penalty.setStatus(PenaltyStatus.PAID);
        penalty.setLastPaymentDate(now);
        penalty.setPaidAt(now);
        penaltyRepository.save(penalty);

        PenaltyPayment entry = PenaltyPayment.builder()
                .penalty(penalty)
                .member(penalty.getMember())
                .payment(null)          // desk settlement, no online Payment row
                .amountPaid(amountDue)
                .method(method)
                .balanceAfter(0.0)
                .recordedBy(recordedBy)
                .build();

        PenaltyPayment saved = penaltyPaymentRepository.save(entry);

        refreshSuspensionState(penalty.getMember().getId());

        return saved;
    }

    // ---------- SUSPENSION ----------

    /**
     * The date the grace window counts from: the member's most recent
     * payment, or the oldest unpaid penalty if they've never paid.
     */
    public LocalDateTime getSuspensionDeadline(Long memberId) {
        List<Penalty> unpaid =
                penaltyRepository.findUnpaidByMemberOldestFirst(memberId);
        if (unpaid.isEmpty()) return null;

        LocalDateTime lastPayment =
                penaltyPaymentRepository.findLastPaymentDateByMember(memberId);

        LocalDateTime reference = lastPayment != null
                ? lastPayment
                : unpaid.get(0).getCreatedAt();

        return reference.plusDays(SUSPENSION_GRACE_DAYS);
    }

    /**
     * Suspended only if something is outstanding AND nothing has been
     * paid within the grace window. Any payment resets it.
     */
    public boolean shouldBeSuspended(Long memberId) {
        LocalDateTime deadline = getSuspensionDeadline(memberId);
        if (deadline == null) return false;
        return LocalDateTime.now().isAfter(deadline);
    }

    /** Applies or lifts suspension to match the current balance. */
    @Transactional
    public void refreshSuspensionState(Long memberId) {
        User member = userRepository.findById(memberId)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        // Never touch an account an admin deactivated or deleted.
        if (member.getStatus() == UserStatus.DEACTIVATED
                || member.getStatus() == UserStatus.DELETED) {
            return;
        }

        boolean suspend = shouldBeSuspended(memberId);

        if (suspend && member.getStatus() != UserStatus.SUSPENDED) {
            member.setStatus(UserStatus.SUSPENDED);
            userRepository.save(member);
        } else if (!suspend && member.getStatus() == UserStatus.SUSPENDED) {
            member.setStatus(UserStatus.ACTIVE);
            userRepository.save(member);
        }
    }

    /** Sweeps every member with a balance. Call on a schedule. */
    @Transactional
    public void refreshAllSuspensions() {
        penaltyRepository.findAllOutstandingWithDetails().stream()
                .map(p -> p.getMember().getId())
                .distinct()
                .forEach(this::refreshSuspensionState);
    }

    // ---------- READS ----------

    public Penalty getPenaltyById(Long id) {
        return penaltyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Penalty not found"));
    }

    public List<Penalty> getMemberPenalties(Long memberId) {
        return penaltyRepository.findByMemberId(memberId);
    }

    public List<Penalty> getMemberUnpaidPenalties(Long memberId) {
        return penaltyRepository.findUnpaidByMemberOldestFirst(memberId);
    }

    /** The Library Manager's desk list. */
    public List<Penalty> getAllOutstanding() {
        return penaltyRepository.findAllOutstandingWithDetails();
    }

    public Double getTotalOutstandingByMember(Long memberId) {
        Double total = penaltyRepository.getTotalOutstandingByMember(memberId);
        return total != null ? total : 0.0;
    }

    public Double getTotalOutstanding() {
        Double total = penaltyRepository.getTotalOutstanding();
        return total != null ? total : 0.0;
    }

    /** Whether this member is allowed to split their balance. */
    public boolean canPayPartially(Long memberId) {
        return getTotalOutstandingByMember(memberId) > PARTIAL_PAYMENT_THRESHOLD;
    }

    /** Instalment history for one penalty. */
    public List<PenaltyPayment> getPenaltyLedger(Long penaltyId) {
        return penaltyPaymentRepository.findByPenaltyIdOrderByCreatedAtDesc(penaltyId);
    }

    /** A member's full penalty payment history. */
    public List<PenaltyPayment> getMemberLedger(Long memberId) {
        return penaltyPaymentRepository.findByMemberIdOrderByCreatedAtDesc(memberId);
    }

    /** Blocks borrowing while anything is owed. */
    public boolean hasOutstandingPenalties(Long memberId) {
        return getTotalOutstandingByMember(memberId) > 0;
    }
}