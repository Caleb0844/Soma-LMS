package com.emC.controller;

import com.emC.model.Genre;
import com.emC.service.GenreService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/genres")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class GenreController {

    private final GenreService genreService;

    // CREATE GENRE
    // POST /api/genres
    @PostMapping
    public ResponseEntity<Genre> createGenre(
            @Valid @RequestBody Genre genre) {
        return ResponseEntity.ok(genreService.createGenre(genre));
    }

    // GET ALL GENRES
    // GET /api/genres
    @GetMapping
    public ResponseEntity<List<Genre>> getAllGenres() {
        return ResponseEntity.ok(genreService.getAllGenres());
    }

    // GET GENRE BY ID
    // GET /api/genres/{id}
    @GetMapping("/{id}")
    public ResponseEntity<Genre> getGenreById(@PathVariable Long id) {
        return ResponseEntity.ok(genreService.getGenreById(id));
    }

    // UPDATE GENRE
    // PUT /api/genres/{id}
    @PutMapping("/{id}")
    public ResponseEntity<Genre> updateGenre(
            @PathVariable Long id,
            @Valid @RequestBody Genre genre) {
        return ResponseEntity.ok(genreService.updateGenre(id, genre));
    }

    // DELETE GENRE
    // DELETE /api/genres/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteGenre(@PathVariable Long id) {
        genreService.deleteGenre(id);
        return ResponseEntity.ok("Genre deleted successfully");
    }

    // SEED DEFAULT 15 GENRES
    // POST /api/genres/seed
    @PostMapping("/seed")
    public ResponseEntity<String> seedGenres() {
        genreService.seedDefaultGenres();
        return ResponseEntity.ok("Default genres seeded successfully");
    }
}