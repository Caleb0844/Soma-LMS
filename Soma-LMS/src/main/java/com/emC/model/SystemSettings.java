package com.emC.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "system_settings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SystemSettings {

    // Always row 1 — this table holds exactly one record.
    @Id
    private Long id;

    // The base daily rate used when a book has no custom price and its
    // genre has no rate. Bottom of the pricing cascade.
    @Column(nullable = false)
    private Double standardBorrowingRate;

    @ManyToOne
    @JoinColumn(name = "updated_by")
    private User updatedBy;

    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void onSave() {
        updatedAt = LocalDateTime.now();
    }
}