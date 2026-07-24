package com.emC.model;

import com.emC.enums.PenaltyStatus;
import com.emC.enums.PenaltyType;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "penalties")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Penalty {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "member_id", nullable = false)
    private User member;

    @ManyToOne
    @JoinColumn(name = "title_id")
    private BookTitle bookTitle;

    // Null for penalties not tied to a loan (e.g. expired pickup).
    @ManyToOne
    @JoinColumn(name = "borrow_id")
    private BorrowRecord borrowRecord;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PenaltyType penaltyType;

    // Rate snapshot — the book's rate may change later, this must not.
    private Double dailyRate;

    private Integer daysOverdue;

    // What was originally charged. Never mutated.
    @Column(nullable = false)
    private Double originalAmount;

    // originalAmount minus the sum of its PenaltyPayments.
    // Recalculated on every payment — never edited directly.
    @Column(nullable = false)
    private Double outstandingAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PenaltyStatus status;

    // Stamped by any payment of any size. This is what resets the
    // 14-day suspension window.
    private LocalDateTime lastPaymentDate;

    private LocalDateTime paidAt;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (status == null) status = PenaltyStatus.UNPAID;
        if (outstandingAmount == null) outstandingAmount = originalAmount;
    }
}