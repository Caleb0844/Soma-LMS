package com.emC.service;

import com.emC.enums.AvailabilityStatus;
import com.emC.enums.BookStatus;
import com.emC.model.BookTitle;
import com.emC.model.Genre;
import com.emC.repository.BookTitleRepository;
import com.emC.repository.GenreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BookTitleService {

    private final BookTitleRepository bookTitleRepository;
    private final GenreRepository genreRepository;

    // ADD NEW BOOK TITLE
    public BookTitle addBookTitle(BookTitle bookTitle, Long genreId) {
        Genre genre = genreRepository.findById(genreId)
                .orElseThrow(() ->
                        new RuntimeException("Genre not found"));
        bookTitle.setGenre(genre);
        bookTitle.setStatus(BookStatus.PENDING);
        return bookTitleRepository.save(bookTitle);
    }

    // ADD COPIES TO EXISTING TITLE
    public BookTitle addCopies(Long titleId, Integer numberOfCopies) {
        BookTitle book = getBookById(titleId);
        book.setTotalCopies(book.getTotalCopies() + numberOfCopies);
        book.setAvailableCopies(book.getAvailableCopies() + numberOfCopies);
        updateAvailabilityStatus(book);
        return bookTitleRepository.save(book);
    }

    // CONFIRM BOOK — changes status from PENDING to ACTIVE
    public BookTitle confirmBook(Long titleId) {
        BookTitle book = getBookById(titleId);
        book.setStatus(BookStatus.ACTIVE);
        return bookTitleRepository.save(book);
    }
    // Library Manager and Super Admin can each call this independently.
    public BookTitle deactivateBook(Long titleId) {
        BookTitle book = getBookById(titleId);
        book.setStatus(BookStatus.DISCONTINUED);
        return bookTitleRepository.save(book);
    }

    // GET ALL ACTIVE BOOKS — member facing
    public List<BookTitle> getAllActiveBooks() {
        return bookTitleRepository.findByStatus(BookStatus.ACTIVE)
                .stream()
                .filter(book -> isPriced(book))
                .toList();
    }

    // GET ALL BOOKS — admin facing
    public List<BookTitle> getAllBooks() {
        return bookTitleRepository.findAll();
    }

    // GET PENDING BOOKS — librarian and manager
    public List<BookTitle> getPendingBooks() {
        return bookTitleRepository.findByStatus(BookStatus.PENDING);
    }

    // GET UNPRICED BOOKS — finance officer queue
    public List<BookTitle> getUnpricedBooks() {
        return bookTitleRepository
                .findByCustomBorrowingPriceIsNullAndStatus(BookStatus.PENDING);
    }

    // GET BOOKS BY GENRE
    public List<BookTitle> getBooksByGenre(Long genreId) {
        return bookTitleRepository
                .findByGenreIdAndStatus(genreId, BookStatus.ACTIVE)
                .stream()
                .filter(book -> isPriced(book))
                .toList();
    }

    // SEARCH BOOKS
    public List<BookTitle> searchBooks(String keyword) {
        return bookTitleRepository
                .findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCase(
                        keyword, keyword)
                .stream()
                .filter(book -> book.getStatus() == BookStatus.ACTIVE)
                .filter(book -> isPriced(book))
                .toList();
    }

    // GET BOOK BY ID
    public BookTitle getBookById(Long id) {
        return bookTitleRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Book not found"));
    }

    // SET PRICE — finance officer
    public BookTitle setPrice(Long titleId, Double borrowingPrice,
                              Double replacementPrice, Double penaltyRate) {
        BookTitle book = getBookById(titleId);
        book.setCustomBorrowingPrice(borrowingPrice);
        book.setReplacementPrice(replacementPrice);
        book.setDailyPenaltyRate(penaltyRate);
        book.setStatus(BookStatus.ACTIVE);
        return bookTitleRepository.save(book);
    }

    // UPDATE BOOK DETAILS
    public BookTitle updateBook(Long id, BookTitle updated) {
        BookTitle existing = getBookById(id);
        existing.setTitle(updated.getTitle());
        existing.setAuthor(updated.getAuthor());
        existing.setIsbn(updated.getIsbn());
        existing.setPublisher(updated.getPublisher());
        existing.setYearOfPublication(updated.getYearOfPublication());
        existing.setCoverPhotoUrl(updated.getCoverPhotoUrl());
        existing.setEVersionUrl(updated.getEVersionUrl());
        existing.setEVersionAvailable(updated.getEVersionAvailable());
        return bookTitleRepository.save(existing);
    }

    // UPDATE AVAILABILITY STATUS
    public void updateAvailabilityStatus(BookTitle book) {
        if (book.getAvailableCopies() <= 0) {
            book.setAvailabilityStatus(AvailabilityStatus.ALL_COPIES_BORROWED);
        } else {
            book.setAvailabilityStatus(AvailabilityStatus.AVAILABLE);
        }
    }

    // CHECK IF BOOK IS PRICED
    private boolean isPriced(BookTitle book) {
        return book.getCustomBorrowingPrice() != null
                && book.getCustomBorrowingPrice() > 0;
    }

    // GET MOST BORROWED
    public List<BookTitle> getMostBorrowed() {
        return bookTitleRepository.findMostBorrowed();
    }

    // DELETE BOOK
    public void deleteBook(Long id) {
        bookTitleRepository.deleteById(id);
    }
}