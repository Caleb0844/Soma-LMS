package com.emC.model;

import com.emC.enums.DamageStatus;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "damage_records")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DamageRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "borrow_id", nullable = false)
    private BorrowRecord borrowRecord;

    @ManyToOne
    @JoinColumn(name = "member_id", nullable = false)
    private User member;

    @ManyToOne
    @JoinColumn(name = "title_id", nullable = false)
    private BookTitle bookTitle;

    // 1–100. 100 means the book is a write-off — full replacement price.
    @Column(nullable = false)
    private Integer damagePercentage;

    // Snapshot — the book's replacement price may change later.
    @Column(nullable = false)
    private Double replacementPriceAtTime;

    // replacementPriceAtTime × damagePercentage / 100
    @Column(nullable = false)
    private Double damageFee;

    // The penalty raised to collect this fee — links damage to the
    // ledger so payment flows through the existing machinery.
    @ManyToOne
    @JoinColumn(name = "penalty_id")
    private Penalty penalty;

    @ManyToOne
    @JoinColumn(name = "flagged_by", nullable = false)
    private User flaggedBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DamageStatus status;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (status == null) status = DamageStatus.FLAGGED;
    }
}