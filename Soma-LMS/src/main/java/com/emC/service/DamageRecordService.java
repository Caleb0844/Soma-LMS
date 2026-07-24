package com.emC.service;

import com.emC.enums.DamageStatus;
import com.emC.enums.PenaltyType;
import com.emC.model.*;
import com.emC.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DamageRecordService {

    private final DamageRecordRepository damageRecordRepository;
    private final BorrowRecordRepository borrowRecordRepository;
    private final BookTitleRepository bookTitleRepository;
    private final PenaltyService penaltyService;

    /**
     * Manager flags damage at return. Fee is a percentage of the
     * replacement price, then a Penalty is raised so the existing
     * payment + suspension flow collects it — no separate money path.
     */
    @Transactional
    public DamageRecord flagDamage(Long borrowId, Integer damagePercentage,
                                   Long flaggedByUserId) {

        if (damagePercentage == null || damagePercentage < 1 || damagePercentage > 100) {
            throw new RuntimeException("Damage percentage must be between 1 and 100");
        }

        if (damageRecordRepository.existsByBorrowRecordId(borrowId)) {
            throw new RuntimeException("Damage already recorded for this loan");
        }

        BorrowRecord borrow = borrowRecordRepository.findById(borrowId)
                .orElseThrow(() -> new RuntimeException("Borrow record not found"));

        BookTitle book = borrow.getBookTitle();
        User member = borrow.getMember();

        Double replacementPrice = book.getReplacementPrice();
        if (replacementPrice == null || replacementPrice <= 0) {
            throw new RuntimeException("Book has no replacement price set");
        }

        double fee = replacementPrice * damagePercentage / 100.0;
        fee = Math.round(fee * 100.0) / 100.0;

        // Raise the penalty first so we can link it.
        Penalty penalty = penaltyService.createPenalty(
                member.getId(),
                book.getId(),
                borrowId,
                PenaltyType.DAMAGE,
                null,        // no daily rate — damage is a one-off
                null,        // no overdue days
                fee);

        DamageRecord record = DamageRecord.builder()
                .borrowRecord(borrow)
                .member(member)
                .bookTitle(book)
                .damagePercentage(damagePercentage)
                .replacementPriceAtTime(replacementPrice)
                .damageFee(fee)
                .penalty(penalty)
                .flaggedBy(userRepositoryLookup(flaggedByUserId))
                .status(DamageStatus.FLAGGED)
                .build();

        return damageRecordRepository.save(record);
    }

    // Small helper to avoid injecting UserRepository just for one lookup.
    private final UserRepository userRepository;
    private User userRepositoryLookup(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Staff user not found"));
    }

    /**
     * Marks the damage paid once its linked penalty is cleared.
     * Usually driven by the penalty payment, but exposed for reconciliation.
     */
    @Transactional
    public DamageRecord markPaid(Long damageId) {
        DamageRecord record = getDamageById(damageId);
        record.setStatus(DamageStatus.PAID);
        return damageRecordRepository.save(record);
    }

    @Transactional
    public DamageRecord waive(Long damageId) {
        DamageRecord record = getDamageById(damageId);
        record.setStatus(DamageStatus.WAIVED);
        return damageRecordRepository.save(record);
    }

    // ---------- READS ----------

    public DamageRecord getDamageById(Long id) {
        return damageRecordRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Damage record not found"));
    }

    public List<DamageRecord> getMemberDamages(Long memberId) {
        return damageRecordRepository.findByMemberId(memberId);
    }

    public List<DamageRecord> getAllFlagged() {
        return damageRecordRepository.findAllFlaggedWithDetails();
    }

    public List<DamageRecord> getAll() {
        return damageRecordRepository.findAll();
    }

    public Double getTotalOutstanding() {
        Double total = damageRecordRepository.getTotalOutstandingDamageFees();
        return total != null ? total : 0.0;
    }

    public long countFlagged() {
        return damageRecordRepository.countByStatus(DamageStatus.FLAGGED);
    }
}