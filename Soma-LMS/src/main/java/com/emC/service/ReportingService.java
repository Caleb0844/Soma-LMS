package com.emC.service;

import com.emC.enums.*;
import com.emC.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ReportingService {

    private final UserRepository userRepository;
    private final BookTitleRepository bookTitleRepository;
    private final BorrowRecordRepository borrowRecordRepository;
    private final PaymentRepository paymentRepository;
    private final PenaltyService penaltyService;
    private final PickupCodeService pickupCodeService;
    private final DiscountService discountService;
    private final DamageRecordService damageRecordService;

    /**
     * Every dashboard stat card in one call. The frontend reads only
     * the keys a given role is allowed to see — permission gating stays
     * on the client, this just supplies the numbers.
     */
    public Map<String, Object> getDashboardStats() {
        Map<String, Object> stats = new LinkedHashMap<>();

        // Members
        stats.put("activeMembers",
                userRepository.findByRole(Roles.MEMBER).stream()
                        .filter(u -> u.getStatus() == UserStatus.ACTIVE).count());
        stats.put("suspendedMembers",
                userRepository.findByRole(Roles.MEMBER).stream()
                        .filter(u -> u.getStatus() == UserStatus.SUSPENDED).count());

        // Books
        long totalBooks = bookTitleRepository.count();
        long inStock = bookTitleRepository.findAll().stream()
                .filter(b -> b.getAvailableCopies() != null && b.getAvailableCopies() > 0)
                .count();
        stats.put("totalBooks", totalBooks);
        stats.put("booksInStock", inStock);

        // Borrows
        stats.put("activeBorrows",
                borrowRecordRepository.findByStatus(BorrowStatus.ACTIVE).size());
        stats.put("overdueBorrows",
                borrowRecordRepository.findByStatus(BorrowStatus.OVERDUE).size());
        stats.put("returnedBooks",
                borrowRecordRepository.findByStatus(BorrowStatus.RETURNED).size());
        stats.put("eversionBorrows",
                borrowRecordRepository.findByBorrowType(BorrowType.EVERSION).size());

        // Money
        stats.put("totalIncome", nz(paymentRepository.getTotalIncome()));
        stats.put("mpesaIncome",
                nz(paymentRepository.getTotalIncomeByMethod(PaymentMethod.MPESA)));
        stats.put("cashIncome",
                nz(paymentRepository.getTotalIncomeByMethod(PaymentMethod.CASH)));
        stats.put("totalRefunds",
                nz(paymentRepository.getTotalIncomeByType(PaymentType.REFUND)));

        // Penalties & damage
        stats.put("outstandingPenalties", penaltyService.getTotalOutstanding());
        stats.put("outstandingDamageFees", damageRecordService.getTotalOutstanding());

        // Pickups & discounts
        stats.put("pendingPickups", pickupCodeService.countPending());
        stats.put("activeDiscounts", discountService.countActive());

        return stats;
    }

    /**
     * A single member's full financial picture — penalties (with the
     * instalment ledger), payments, and damage records. Built entirely
     * from services you already have; nothing new to persist.
     */
    public Map<String, Object> getMemberFinancialSummary(Long memberId) {
        Map<String, Object> summary = new LinkedHashMap<>();

        summary.put("totalOutstandingPenalties",
                penaltyService.getTotalOutstandingByMember(memberId));
        summary.put("canPayPartially", penaltyService.canPayPartially(memberId));
        summary.put("isSuspended", penaltyService.shouldBeSuspended(memberId));
        summary.put("suspensionDeadline",
                String.valueOf(penaltyService.getSuspensionDeadline(memberId)));

        summary.put("penalties", penaltyService.getMemberPenalties(memberId));
        summary.put("penaltyLedger", penaltyService.getMemberLedger(memberId));

        summary.put("payments", paymentRepository.findByMemberId(memberId));

        summary.put("damageRecords", damageRecordService.getMemberDamages(memberId));

        return summary;
    }

    private double nz(Double v) {
        return v != null ? v : 0.0;
    }
}