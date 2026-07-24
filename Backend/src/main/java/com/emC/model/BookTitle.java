package com.emC.model;

import com.emC.enums.AvailabilityStatus;
import com.emC.enums.BookStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "book_titles")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookTitle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "genre_id", nullable = false)
    private Genre genre;

    @NotBlank(message = "Title is required")
    @Column(nullable = false)
    private String title;

    @NotBlank(message = "Author is required")
    @Column(nullable = false)
    private String author;

    private String isbn;
    private String publisher;
    private Integer yearOfPublication;

    @Column(nullable = false)
    private Integer totalCopies = 0;

    @Column(nullable = false)
    private Integer availableCopies = 0;

    @Enumerated(EnumType.STRING)
    private AvailabilityStatus availabilityStatus;

    private Boolean eVersionAvailable = false;
    private String coverPhotoUrl;
    private String eVersionUrl;

    private Double customBorrowingPrice;
    private Double replacementPrice;
    private Double dailyPenaltyRate;
    // Physical copies can be withdrawn while the e-version stays available.
    // When false, the member UI hides the physical borrow option entirely.
    @Column(nullable = false)
    private Boolean isPhysicalAvailable = true;

    // Discount snapshot — the live discount record is the source of truth,
    // these mirror it for fast reads on the member catalogue.
    private Double discountPercentage;
    private Integer discountAllocatedCopies;
    private Integer discountBorrowedCopiesCount;
    private LocalDateTime discountExpiresAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookStatus status;

    private String addedBy;

    @Column(updatable = false)
    private LocalDateTime addedAt;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        addedAt = LocalDateTime.now();
        if (status == null) status = BookStatus.PENDING;
        if (availabilityStatus == null)
            availabilityStatus = AvailabilityStatus.AVAILABLE;
        if (isPhysicalAvailable == null) isPhysicalAvailable = true;
        if (discountBorrowedCopiesCount == null) discountBorrowedCopiesCount = 0;
    }
}