package com.emC.model;

import com.emC.enums.DiscountStatus;
import com.emC.enums.DiscountTargetType;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "discounts")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Discount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DiscountTargetType targetType;

    // Exactly one of these three is set, decided by targetType.
    // OVERALL leaves all three null.
    @ManyToOne
    @JoinColumn(name = "target_book_id")
    private BookTitle targetBook;

    @ManyToOne
    @JoinColumn(name = "target_genre_id")
    private Genre targetGenre;

    @ManyToOne
    @JoinColumn(name = "target_member_id")
    private User targetMember;

    @Column(nullable = false)
    private Double percentage;

    // How many borrows this discount funds. Once copiesUsed reaches
    // this, the discount goes EXHAUSTED even if time remains.
    @Column(nullable = false)
    private Integer copiesAllocated;

    @Column(nullable = false)
    private Integer copiesUsed;

    @Column(nullable = false)
    private LocalDateTime startDate;

    @Column(nullable = false)
    private LocalDateTime endDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DiscountStatus status;

    @ManyToOne
    @JoinColumn(name = "created_by")
    private User createdBy;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (status == null) status = DiscountStatus.ACTIVE;
        if (copiesUsed == null) copiesUsed = 0;
        if (startDate == null) startDate = createdAt;
    }

    /** Live check — time left and copies left. */
    public boolean isCurrentlyActive() {
        LocalDateTime now = LocalDateTime.now();
        return status == DiscountStatus.ACTIVE
                && now.isAfter(startDate)
                && now.isBefore(endDate)
                && copiesUsed < copiesAllocated;
    }

    public int getCopiesRemaining() {
        return Math.max(0, copiesAllocated - copiesUsed);
    }
}