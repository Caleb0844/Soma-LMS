package com.emC.service;

import com.emC.enums.DiscountStatus;
import com.emC.enums.DiscountTargetType;
import com.emC.model.*;
import com.emC.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DiscountService {

    private final DiscountRepository discountRepository;
    private final BookTitleRepository bookTitleRepository;
    private final GenreRepository genreRepository;
    private final UserRepository userRepository;
    private final SystemSettingsService systemSettingsService;

    // TODO: move to system_settings once that entity exists (step 8).
    public static final double STANDARD_BORROWING_RATE = 30.0;

    // Discounted rate applies to the first 14 days only. From day 15
    // the normal rate resumes — a rate change, not a penalty.
    public static final int DISCOUNT_WINDOW_DAYS = 14;

    // ---------- CREATE ----------

    public Discount createDiscount(DiscountTargetType targetType,
                                   Long targetId,
                                   Double percentage,
                                   Integer copiesAllocated,
                                   Integer days, Integer hours, Integer minutes,
                                   Long createdByUserId) {

        if (percentage == null || percentage <= 0 || percentage > 100) {
            throw new RuntimeException("Percentage must be between 1 and 100");
        }
        if (copiesAllocated == null || copiesAllocated < 1) {
            throw new RuntimeException("Allocated copies must be at least 1");
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime end = now
                .plusDays(days != null ? days : 0)
                .plusHours(hours != null ? hours : 0)
                .plusMinutes(minutes != null ? minutes : 0);

        if (!end.isAfter(now)) {
            throw new RuntimeException("Duration must be greater than zero");
        }

        User createdBy = createdByUserId != null
                ? userRepository.findById(createdByUserId).orElse(null)
                : null;

        Discount.DiscountBuilder builder = Discount.builder()
                .targetType(targetType)
                .percentage(percentage)
                .copiesAllocated(copiesAllocated)
                .copiesUsed(0)
                .startDate(now)
                .endDate(end)
                .status(DiscountStatus.ACTIVE)
                .createdBy(createdBy);

        // Exactly one target, matching the declared type.
        switch (targetType) {
            case BOOK -> builder.targetBook(
                    bookTitleRepository.findById(requireTarget(targetId, "Book"))
                            .orElseThrow(() -> new RuntimeException("Book not found")));
            case GENRE -> builder.targetGenre(
                    genreRepository.findById(requireTarget(targetId, "Genre"))
                            .orElseThrow(() -> new RuntimeException("Genre not found")));
            case MEMBER -> builder.targetMember(
                    userRepository.findById(requireTarget(targetId, "Member"))
                            .orElseThrow(() -> new RuntimeException("Member not found")));
            case OVERALL -> { /* no target */ }
        }

        Discount saved = discountRepository.save(builder.build());

        // Mirror onto the book for fast catalogue reads.
        if (targetType == DiscountTargetType.BOOK) {
            syncBookSnapshot(saved);
        }

        return saved;
    }

    private Long requireTarget(Long targetId, String label) {
        if (targetId == null) {
            throw new RuntimeException(label + " ID is required for this target type");
        }
        return targetId;
    }

    /** Keeps BookTitle's denormalised discount fields in step. */
    private void syncBookSnapshot(Discount discount) {
        BookTitle book = discount.getTargetBook();
        if (book == null) return;

        boolean live = discount.isCurrentlyActive();
        book.setDiscountPercentage(live ? discount.getPercentage() : null);
        book.setDiscountAllocatedCopies(live ? discount.getCopiesAllocated() : null);
        book.setDiscountBorrowedCopiesCount(live ? discount.getCopiesUsed() : null);
        book.setDiscountExpiresAt(live ? discount.getEndDate() : null);
        bookTitleRepository.save(book);
    }

    // ---------- CASCADE ----------

    /**
     * The single discount that applies to this member borrowing this
     * book, or null. Specificity wins: BOOK > MEMBER > GENRE > OVERALL,
     * with the higher percentage breaking ties inside a tier.
     */
    public Discount getApplicableDiscount(Long bookId, Long memberId) {
        BookTitle book = bookTitleRepository.findById(bookId)
                .orElseThrow(() -> new RuntimeException("Book not found"));

        Long genreId = book.getGenre() != null ? book.getGenre().getId() : null;

        List<Discount> candidates = discountRepository.findApplicable(
                bookId, genreId, memberId, LocalDateTime.now());

        return candidates.isEmpty() ? null : candidates.get(0);
    }

    /**
     * Base daily rate before any discount:
     * custom price on the title → genre rate → standard rate.
     */
    public Double getBaseRate(Long bookId) {
        BookTitle book = bookTitleRepository.findById(bookId)
                .orElseThrow(() -> new RuntimeException("Book not found"));

        if (book.getCustomBorrowingPrice() != null && book.getCustomBorrowingPrice() > 0) {
            return book.getCustomBorrowingPrice();
        }
        if (book.getGenre() != null
                && book.getGenre().getGenreBorrowingRate() != null
                && book.getGenre().getGenreBorrowingRate() > 0) {
            return book.getGenre().getGenreBorrowingRate();
        }
        return systemSettingsService.getStandardRate();    }

    /** Discounted daily rate, or the base rate when nothing applies. */
    public Double getEffectiveRate(Long bookId, Long memberId) {
        Double base = getBaseRate(bookId);
        Discount discount = getApplicableDiscount(bookId, memberId);
        if (discount == null) return base;
        return base * (1 - discount.getPercentage() / 100.0);
    }

    /**
     * Total cost of a borrow. The discounted rate covers the first 14
     * days; days beyond that bill at the normal rate.
     */
    public Double calculateBorrowCost(Long bookId, Long memberId, Integer durationHours) {
        Double base = getBaseRate(bookId);
        Discount discount = getApplicableDiscount(bookId, memberId);

        double days = durationHours / 24.0;

        if (discount == null) {
            return round(base * days);
        }

        double discountedRate = base * (1 - discount.getPercentage() / 100.0);
        double discountedDays = Math.min(days, DISCOUNT_WINDOW_DAYS);
        double normalDays = Math.max(0, days - DISCOUNT_WINDOW_DAYS);

        return round(discountedRate * discountedDays + base * normalDays);
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    // ---------- CONSUME ----------

    /**
     * Claims one allocated copy. Locked, because check-then-increment
     * would otherwise let two members take the last discounted copy.
     * Call this once a discounted borrow is actually paid for.
     */
    @Transactional
    public Discount consumeCopy(Long discountId) {
        Discount discount = discountRepository.findByIdForUpdate(discountId)
                .orElseThrow(() -> new RuntimeException("Discount not found"));

        if (!discount.isCurrentlyActive()) {
            throw new RuntimeException("Discount is no longer active");
        }

        discount.setCopiesUsed(discount.getCopiesUsed() + 1);

        // Last copy taken — retire it.
        if (discount.getCopiesUsed() >= discount.getCopiesAllocated()) {
            discount.setStatus(DiscountStatus.EXHAUSTED);
        }

        Discount saved = discountRepository.save(discount);

        if (discount.getTargetType() == DiscountTargetType.BOOK) {
            syncBookSnapshot(saved);
        }

        return saved;
    }

    // ---------- SWEEP ----------

    /** Retires anything out of time or out of copies. Run on a schedule. */
    @Transactional
    public int sweepInactive() {
        LocalDateTime now = LocalDateTime.now();
        int swept = 0;

        for (Discount d : discountRepository.findExpiredNotSwept(now)) {
            d.setStatus(DiscountStatus.EXPIRED);
            discountRepository.save(d);
            if (d.getTargetType() == DiscountTargetType.BOOK) syncBookSnapshot(d);
            swept++;
        }

        for (Discount d : discountRepository.findExhaustedNotSwept()) {
            d.setStatus(DiscountStatus.EXHAUSTED);
            discountRepository.save(d);
            if (d.getTargetType() == DiscountTargetType.BOOK) syncBookSnapshot(d);
            swept++;
        }

        return swept;
    }

    // ---------- READS ----------

    public Discount getDiscountById(Long id) {
        return discountRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Discount not found"));
    }

    /** Finance Officer's active list — view only, no delete anywhere. */
    public List<Discount> getAllActive() {
        return discountRepository.findAllCurrentlyActive(LocalDateTime.now());
    }

    public List<Discount> getAll() {
        return discountRepository.findAll();
    }

    public List<Discount> getMemberDiscounts(Long memberId) {
        return discountRepository.findByTargetMemberId(memberId);
    }

    public List<Discount> getBookDiscounts(Long bookId) {
        return discountRepository.findByTargetBookId(bookId);
    }

    /** Dashboard stat card. */
    public long countActive() {
        return discountRepository.countByStatus(DiscountStatus.ACTIVE);
    }
}