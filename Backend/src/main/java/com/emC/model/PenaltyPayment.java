package com.emC.model;

import com.emC.enums.PaymentMethod;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "penalty_payments")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PenaltyPayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // The penalty this instalment was applied against.
    @ManyToOne
    @JoinColumn(name = "penalty_id", nullable = false)
    private Penalty penalty;

    @ManyToOne
    @JoinColumn(name = "member_id", nullable = false)
    private User member;

    // Links back to the money that came in. One Payment can fund
    // several PenaltyPayment rows when a member settles multiple
    // penalties in one transaction.
    @ManyToOne
    @JoinColumn(name = "payment_id")
    private Payment payment;

    @Column(nullable = false)
    private Double amountPaid;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMethod method;

    // Balance on this penalty after this instalment was applied.
    // Stored rather than derived so a statement can be reprinted
    // exactly as it looked at the time.
    @Column(nullable = false)
    private Double balanceAfter;

    // Recorded at the desk by a Library Manager, or null when the
    // member paid in-app themselves.
    @ManyToOne
    @JoinColumn(name = "recorded_by")
    private User recordedBy;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}