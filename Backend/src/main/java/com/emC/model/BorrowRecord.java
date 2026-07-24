package com.emC.model;

import com.emC.enums.BorrowStatus;
import com.emC.enums.BorrowType;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "borrow_records")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BorrowRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "member_id", nullable = false)
    private User member;

    @ManyToOne
    @JoinColumn(name = "title_id", nullable = false)
    private BookTitle bookTitle;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BorrowType borrowType;

    @Column(nullable = false)
    private Integer durationHours;

    @Column(nullable = false)
    private LocalDateTime borrowDate;

    @Column(nullable = false)
    private LocalDateTime dueDate;

    private LocalDateTime returnDate;

    @Column(nullable = false)
    private Boolean isWalkin = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BorrowStatus status;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (status == null) status = BorrowStatus.ACTIVE;
        if (borrowDate == null) borrowDate = LocalDateTime.now();
    }
}