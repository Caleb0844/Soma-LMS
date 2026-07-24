package com.emC.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "saved_books",
        // A member can't save the same title twice — enforced at the DB level.
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"member_id", "title_id"})
)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SavedBook {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "member_id", nullable = false)
    private User member;

    @ManyToOne
    @JoinColumn(name = "title_id", nullable = false)
    private BookTitle bookTitle;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}