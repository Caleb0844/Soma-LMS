package com.emC.controller;

import com.emC.model.SavedBook;
import com.emC.service.SavedBookService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/saved-books")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SavedBookController {

    private final SavedBookService savedBookService;

    // TOGGLE SAVE — the bookmark button
    // POST /api/saved-books/toggle?memberId=1&titleId=1
    @PostMapping("/toggle")
    public ResponseEntity<Map<String, Object>> toggleSave(
            @RequestParam Long memberId,
            @RequestParam Long titleId) {
        return ResponseEntity.ok(
                savedBookService.toggleSave(memberId, titleId));
    }

    // MEMBER'S SAVED BOOKS — the Saved Books profile tab
    // GET /api/saved-books/member/{memberId}
    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<SavedBook>> getMemberSaved(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(
                savedBookService.getMemberSavedBooks(memberId));
    }

    // IS A BOOK SAVED — for the catalogue card state
    // GET /api/saved-books/check?memberId=1&titleId=1
    @GetMapping("/check")
    public ResponseEntity<Map<String, Object>> isSaved(
            @RequestParam Long memberId,
            @RequestParam Long titleId) {
        return ResponseEntity.ok(Map.of(
                "saved", savedBookService.isSaved(memberId, titleId)));
    }

    // COUNT — badge on the saved tab
    // GET /api/saved-books/member/{memberId}/count
    @GetMapping("/member/{memberId}/count")
    public ResponseEntity<Long> countSaved(@PathVariable Long memberId) {
        return ResponseEntity.ok(savedBookService.countSaved(memberId));
    }
}