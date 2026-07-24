package com.emC.controller;

import com.emC.enums.BorrowType;
import com.emC.model.BorrowRecord;
import com.emC.service.BorrowRecordService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/borrows")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class BorrowRecordController {

    private final BorrowRecordService borrowRecordService;

    // BORROW A BOOK
    // POST /api/borrows?memberId=1&titleId=1&durationHours=24&borrowType=PHYSICAL&isWalkin=false
    @PostMapping
    public ResponseEntity<BorrowRecord> borrowBook(
            @RequestParam Long memberId,
            @RequestParam Long titleId,
            @RequestParam Integer durationHours,
            @RequestParam BorrowType borrowType,
            @RequestParam(defaultValue = "false") Boolean isWalkin) {
        return ResponseEntity.ok(
                borrowRecordService.borrowBook(
                        memberId, titleId,
                        durationHours, borrowType, isWalkin));
    }

    // RETURN A BOOK
    // PUT /api/borrows/{id}/return?isDamaged=false
    @PutMapping("/{id}/return")
    public ResponseEntity<BorrowRecord> returnBook(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") Boolean isDamaged) {
        return ResponseEntity.ok(
                borrowRecordService.returnBook(id, isDamaged));
    }

    // EXTEND BORROW
    // PUT /api/borrows/{id}/extend?extraDays=3
    @PutMapping("/{id}/extend")
    public ResponseEntity<BorrowRecord> extendBorrow(
            @PathVariable Long id,
            @RequestParam Integer extraDays) {
        return ResponseEntity.ok(
                borrowRecordService.extendBorrow(id, extraDays));
    }

    // GET BORROW BY ID
    // GET /api/borrows/{id}
    @GetMapping("/{id}")
    public ResponseEntity<BorrowRecord> getBorrowById(
            @PathVariable Long id) {
        return ResponseEntity.ok(
                borrowRecordService.getBorrowById(id));
    }

    // GET ALL BORROWS BY MEMBER
    // GET /api/borrows/member/{memberId}
    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<BorrowRecord>> getMemberBorrows(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(
                borrowRecordService.getMemberBorrows(memberId));
    }

    // GET ACTIVE BORROWS BY MEMBER
    // GET /api/borrows/member/{memberId}/active
    @GetMapping("/member/{memberId}/active")
    public ResponseEntity<List<BorrowRecord>> getMemberActiveBorrows(
            @PathVariable Long memberId) {
        return ResponseEntity.ok(
                borrowRecordService.getMemberActiveBorrows(memberId));
    }

    // GET ALL ACTIVE BORROWS — borrowed panel
    // GET /api/borrows/active
    @GetMapping("/active")
    public ResponseEntity<List<BorrowRecord>> getAllActiveBorrows() {
        return ResponseEntity.ok(
                borrowRecordService.getAllActiveBorrows());
    }

    // GET ALL OVERDUE BORROWS
    // GET /api/borrows/overdue
    @GetMapping("/overdue")
    public ResponseEntity<List<BorrowRecord>> getAllOverdueBorrows() {
        return ResponseEntity.ok(
                borrowRecordService.getAllOverdueBorrows());
    }

    // GET BORROWS BY BOOK TITLE
    // GET /api/borrows/title/{titleId}
    @GetMapping("/title/{titleId}")
    public ResponseEntity<List<BorrowRecord>> getBorrowsByTitle(
            @PathVariable Long titleId) {
        return ResponseEntity.ok(
                borrowRecordService.getBorrowsByTitle(titleId));
    }

    // MARK OVERDUE — scheduled or manual trigger
    // POST /api/borrows/mark-overdue
    @PostMapping("/mark-overdue")
    public ResponseEntity<String> markOverdue() {
        borrowRecordService.markOverdueBorrows();
        return ResponseEntity.ok("Overdue borrows updated");
    }
}