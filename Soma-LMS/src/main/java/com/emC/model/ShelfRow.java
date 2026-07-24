package com.emC.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "shelf_rows")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ShelfRow {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "column_id", nullable = false)
    private ShelfColumn shelfColumn;

    @NotBlank(message = "Row name is required")
    @Column(nullable = false)
    private String name;

    // The single title shelved here, or null when the row is empty.
    // A title may occupy several rows, but a row holds at most one title.
    @ManyToOne
    @JoinColumn(name = "book_title_id")
    private BookTitle bookTitle;

    // How many physical copies of that title sit in this row.
    private Integer copiesInRow;

    @ManyToOne
    @JoinColumn(name = "created_by")
    private User createdBy;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (copiesInRow == null) copiesInRow = 0;
    }
}