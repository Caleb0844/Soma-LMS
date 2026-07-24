package com.emC.model;

import com.emC.enums.PickupStatus;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "pickup_codes")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PickupCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "member_id", nullable = false)
    private User member;

    @ManyToOne
    @JoinColumn(name = "title_id", nullable = false)
    private BookTitle bookTitle;

    @ManyToOne
    @JoinColumn(name = "payment_id")
    private Payment payment;

    @Column(nullable = false, unique = true)
    private String code;

    // What the member paid — the refund is calculated from this.
    @Column(nullable = false)
    private Double amountPaid;

    // Duration the member chose at checkout. Carried onto the
    // BorrowRecord when the Manager confirms.
    @Column(nullable = false)
    private Integer durationHours;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PickupStatus status;

    @ManyToOne
    @JoinColumn(name = "confirmed_by")
    private User confirmedBy;

    private LocalDateTime confirmedAt;

    // Set on expiry or cancellation — 90% of amountPaid.
    private Double refundAmount;

    private LocalDateTime refundedAt;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (status == null) status = PickupStatus.PENDING;
        if (expiresAt == null) expiresAt = createdAt.plusHours(24);
    }
}