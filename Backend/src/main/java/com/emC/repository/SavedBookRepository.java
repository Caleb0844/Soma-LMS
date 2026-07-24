package com.emC.repository;

import com.emC.model.SavedBook;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface SavedBookRepository extends JpaRepository<SavedBook, Long> {

    // A member's saved list, newest first, book eagerly loaded so the
    // Saved Books tab renders in one query.
    @Query("SELECT s FROM SavedBook s " +
            "JOIN FETCH s.bookTitle " +
            "WHERE s.member.id = :memberId " +
            "ORDER BY s.createdAt DESC")
    List<SavedBook> findByMemberIdWithBooks(@Param("memberId") Long memberId);

    Optional<SavedBook> findByMemberIdAndBookTitleId(Long memberId, Long titleId);

    boolean existsByMemberIdAndBookTitleId(Long memberId, Long titleId);

    void deleteByMemberIdAndBookTitleId(Long memberId, Long titleId);

    long countByMemberId(Long memberId);
}