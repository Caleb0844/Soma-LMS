package com.emC.controller;

import com.emC.model.BookTitle;
import com.emC.service.BookTitleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/books")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class BookTitleController {

    private final BookTitleService bookTitleService;

    // ADD NEW BOOK TITLE — librarian
    // POST /api/books?genreId=1
    @PostMapping
    public ResponseEntity<BookTitle> addBook(
            @Valid @RequestBody BookTitle bookTitle,
            @RequestParam Long genreId) {
        return ResponseEntity.ok(
                bookTitleService.addBookTitle(bookTitle, genreId));
    }

    // ADD COPIES TO EXISTING TITLE — librarian
    // PUT /api/books/{id}/copies?count=5
    @PutMapping("/{id}/copies")
    public ResponseEntity<BookTitle> addCopies(
            @PathVariable Long id,
            @RequestParam Integer count) {
        return ResponseEntity.ok(
                bookTitleService.addCopies(id, count));
    }

    // CONFIRM BOOK — branch manager
    // PUT /api/books/{id}/confirm
    @PutMapping("/{id}/confirm")
    public ResponseEntity<BookTitle> confirmBook(@PathVariable Long id) {
        return ResponseEntity.ok(bookTitleService.confirmBook(id));
    }

    // GET ALL ACTIVE BOOKS — member facing
    // GET /api/books
    @GetMapping
    public ResponseEntity<List<BookTitle>> getAllActiveBooks() {
        return ResponseEntity.ok(bookTitleService.getAllActiveBooks());
    }

    // GET ALL BOOKS — admin facing
    // GET /api/books/admin/all
    @GetMapping("/admin/all")
    public ResponseEntity<List<BookTitle>> getAllBooks() {
        return ResponseEntity.ok(bookTitleService.getAllBooks());
    }

    // GET PENDING BOOKS
    // GET /api/books/pending
    @GetMapping("/pending")
    public ResponseEntity<List<BookTitle>> getPendingBooks() {
        return ResponseEntity.ok(bookTitleService.getPendingBooks());
    }

    // GET UNPRICED BOOKS — finance officer queue
    // GET /api/books/unpriced
    @GetMapping("/unpriced")
    public ResponseEntity<List<BookTitle>> getUnpricedBooks() {
        return ResponseEntity.ok(bookTitleService.getUnpricedBooks());
    }

    // GET BOOKS BY GENRE
    // GET /api/books/genre/{genreId}
    @GetMapping("/genre/{genreId}")
    public ResponseEntity<List<BookTitle>> getBooksByGenre(
            @PathVariable Long genreId) {
        return ResponseEntity.ok(
                bookTitleService.getBooksByGenre(genreId));
    }

    // SEARCH BOOKS
    // GET /api/books/search?keyword=java
    @GetMapping("/search")
    public ResponseEntity<List<BookTitle>> searchBooks(
            @RequestParam String keyword) {
        return ResponseEntity.ok(bookTitleService.searchBooks(keyword));
    }

    // GET BOOK BY ID
    // GET /api/books/{id}
    @GetMapping("/{id}")
    public ResponseEntity<BookTitle> getBookById(@PathVariable Long id) {
        return ResponseEntity.ok(bookTitleService.getBookById(id));
    }

    // SET PRICE — finance officer
    // PUT /api/books/{id}/price
    @PutMapping("/{id}/price")
    public ResponseEntity<BookTitle> setPrice(
            @PathVariable Long id,
            @RequestParam Double borrowingPrice,
            @RequestParam Double replacementPrice,
            @RequestParam Double penaltyRate) {
        return ResponseEntity.ok(
                bookTitleService.setPrice(
                        id, borrowingPrice, replacementPrice, penaltyRate));
    }

    // UPDATE BOOK DETAILS
    // PUT /api/books/{id}
    @PutMapping("/{id}")
    public ResponseEntity<BookTitle> updateBook(
            @PathVariable Long id,
            @Valid @RequestBody BookTitle bookTitle) {
        return ResponseEntity.ok(
                bookTitleService.updateBook(id, bookTitle));
    }
    // DEACTIVATE BOOK — library manager or super admin
    // PUT /api/books/{id}/deactivate
    @PutMapping("/{id}/deactivate")
    public ResponseEntity<BookTitle> deactivateBook(@PathVariable Long id) {
        return ResponseEntity.ok(bookTitleService.deactivateBook(id));
    }

    // GET MOST BORROWED
    // GET /api/books/most-borrowed
    @GetMapping("/most-borrowed")
    public ResponseEntity<List<BookTitle>> getMostBorrowed() {
        return ResponseEntity.ok(bookTitleService.getMostBorrowed());
    }

    // DELETE BOOK
    // DELETE /api/books/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteBook(@PathVariable Long id) {
        bookTitleService.deleteBook(id);
        return ResponseEntity.ok("Book deleted successfully");
    }
}