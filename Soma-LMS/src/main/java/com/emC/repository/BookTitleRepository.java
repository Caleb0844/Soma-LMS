package com.emC.repository;

import com.emC.enums.AvailabilityStatus;
import com.emC.enums.BookStatus;
import com.emC.model.BookTitle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

@Repository
public interface BookTitleRepository extends JpaRepository<BookTitle, Long> {

    // find all active books visible to members
    List<BookTitle> findByStatus(BookStatus status);

    // find books by genre
    List<BookTitle> findByGenreId(Long genreId);

    // find books by genre and status
    List<BookTitle> findByGenreIdAndStatus(Long genreId, BookStatus status);

    // search by title or author
    List<BookTitle> findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCase(
            String title, String author);

    // find books with no price set — for Finance Officer unpriced queue
    List<BookTitle> findByCustomBorrowingPriceIsNullAndStatus(BookStatus status);

    // find books by availability
    List<BookTitle> findByAvailabilityStatus(AvailabilityStatus status);

    // find most borrowed books — joins with borrow_records
    @Query("SELECT b FROM BookTitle b WHERE b.status = 'ACTIVE' " +
            "ORDER BY (b.totalCopies - b.availableCopies) DESC")
    List<BookTitle> findMostBorrowed();

    boolean existsByIsbn(String isbn);

    // Issues a SELECT ... FOR UPDATE. Any other transaction touching
    // this book waits here until we commit, which makes the
    // check-then-insert in issueCode atomic.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM BookTitle b WHERE b.id = :id")
    Optional<BookTitle> findByIdForUpdate(@Param("id") Long id);
}