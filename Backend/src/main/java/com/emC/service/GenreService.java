package com.emC.service;

import com.emC.model.Genre;
import com.emC.repository.GenreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
@RequiredArgsConstructor
public class GenreService {

    private final GenreRepository genreRepository;

    // CREATE GENRE
    public Genre createGenre(Genre genre) {
        if (genreRepository.existsByName(genre.getName())) {
            throw new RuntimeException("Genre already exists");
        }
        return genreRepository.save(genre);
    }

    // GET ALL GENRES
    public List<Genre> getAllGenres() {
        return genreRepository.findAll();
    }

    // GET GENRE BY ID
    public Genre getGenreById(Long id) {
        return genreRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Genre not found"));
    }

    // UPDATE GENRE
    public Genre updateGenre(Long id, Genre updatedGenre) {
        Genre existing = getGenreById(id);
        existing.setName(updatedGenre.getName());
        existing.setGenreBorrowingRate(updatedGenre.getGenreBorrowingRate());
        return genreRepository.save(existing);
    }

    // DELETE GENRE
    public void deleteGenre(Long id) {
        Genre genre = getGenreById(id);
        genreRepository.delete(genre);
    }

    // SEED DEFAULT GENRES
    public void seedDefaultGenres() {
        List<String> defaultGenres = List.of(
                "Fiction", "Science", "History", "Law",
                "Medicine", "Biography", "Technology",
                "Religion", "Politics", "Philosophy",
                "Poetry", "Drama", "Travel", "Children", "Art"
        );

        for (String name : defaultGenres) {
            if (!genreRepository.existsByName(name)) {
                genreRepository.save(
                        Genre.builder().name(name).build()
                );
            }
        }
    }
}