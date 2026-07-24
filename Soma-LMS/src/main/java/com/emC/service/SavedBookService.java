package com.emC.service;

import com.emC.model.BookTitle;
import com.emC.model.SavedBook;
import com.emC.model.User;
import com.emC.repository.BookTitleRepository;
import com.emC.repository.SavedBookRepository;
import com.emC.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SavedBookService {

    private final SavedBookRepository savedBookRepository;
    private final UserRepository userRepository;
    private final BookTitleRepository bookTitleRepository;

    /**
     * Toggles the bookmark. Saved → removes it, not saved → adds it.
     * Returns whether the book is saved after the call, so the UI can
     * flip the icon from one response.
     *
     * Note: saving is independent of discount state. A saved book stays
     * saved when its discount expires — the member just sees the normal
     * price. Nothing here touches discount fields, which is exactly why
     * that rule holds.
     */
    @Transactional
    public Map<String, Object> toggleSave(Long memberId, Long titleId) {
        boolean alreadySaved = savedBookRepository
                .existsByMemberIdAndBookTitleId(memberId, titleId);

        if (alreadySaved) {
            savedBookRepository.deleteByMemberIdAndBookTitleId(memberId, titleId);
            return Map.of("saved", false, "message", "Removed from saved");
        }

        User member = userRepository.findById(memberId)
                .orElseThrow(() -> new RuntimeException("Member not found"));
        BookTitle book = bookTitleRepository.findById(titleId)
                .orElseThrow(() -> new RuntimeException("Book not found"));

        SavedBook saved = SavedBook.builder()
                .member(member)
                .bookTitle(book)
                .build();
        savedBookRepository.save(saved);

        return Map.of("saved", true, "message", "Added to saved");
    }

    /** The member's Saved Books tab. */
    public List<SavedBook> getMemberSavedBooks(Long memberId) {
        return savedBookRepository.findByMemberIdWithBooks(memberId);
    }

    /** Lets the catalogue mark which cards are already bookmarked. */
    public boolean isSaved(Long memberId, Long titleId) {
        return savedBookRepository
                .existsByMemberIdAndBookTitleId(memberId, titleId);
    }

    public long countSaved(Long memberId) {
        return savedBookRepository.countByMemberId(memberId);
    }
}