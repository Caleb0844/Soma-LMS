package com.emC.repository;

import com.emC.model.ShelfRow;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ShelfRowRepository extends JpaRepository<ShelfRow, Long> {

    List<ShelfRow> findByShelfColumnId(Long columnId);

    long countByShelfColumnId(Long columnId);

    // Empty rows in a column — the book-entry location picker only
    // offers these.
    @Query("SELECT r FROM ShelfRow r " +
            "WHERE r.shelfColumn.id = :columnId AND r.bookTitle IS NULL " +
            "ORDER BY r.name ASC")
    List<ShelfRow> findEmptyByColumn(@Param("columnId") Long columnId);

    // Every row holding a given title — a title can span several.
    @Query("SELECT r FROM ShelfRow r WHERE r.bookTitle.id = :titleId")
    List<ShelfRow> findByBookTitleId(@Param("titleId") Long titleId);

    // Guards deletion — a column with rows can't be removed.
    boolean existsByShelfColumnId(Long columnId);

    // Guards deletion — a row with a book can't be removed.
    @Query("SELECT CASE WHEN COUNT(r) > 0 THEN true ELSE false END " +
            "FROM ShelfRow r WHERE r.id = :rowId AND r.bookTitle IS NOT NULL")
    boolean rowHasBook(@Param("rowId") Long rowId);
}