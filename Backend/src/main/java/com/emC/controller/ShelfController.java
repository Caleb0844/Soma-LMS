package com.emC.controller;

import com.emC.model.Section;
import com.emC.model.ShelfColumn;
import com.emC.model.ShelfRow;
import com.emC.service.ShelfService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/shelf")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ShelfController {

    private final ShelfService shelfService;

    // ---------- SECTION ----------

    // POST /api/shelf/sections?name=Science&createdBy=2
    @PostMapping("/sections")
    public ResponseEntity<Section> createSection(
            @RequestParam String name,
            @RequestParam(required = false) Long createdBy) {
        return ResponseEntity.ok(shelfService.createSection(name, createdBy));
    }

    // GET /api/shelf/sections
    @GetMapping("/sections")
    public ResponseEntity<List<Section>> getAllSections() {
        return ResponseEntity.ok(shelfService.getAllSections());
    }

    // PUT /api/shelf/sections/{id}?name=Humanities
    @PutMapping("/sections/{id}")
    public ResponseEntity<Section> renameSection(
            @PathVariable Long id, @RequestParam String name) {
        return ResponseEntity.ok(shelfService.renameSection(id, name));
    }

    // DELETE /api/shelf/sections/{id}
    @DeleteMapping("/sections/{id}")
    public ResponseEntity<String> deleteSection(@PathVariable Long id) {
        shelfService.deleteSection(id);
        return ResponseEntity.ok("Section deleted");
    }

    // ---------- COLUMN ----------

    // POST /api/shelf/columns?sectionId=1&name=Column A&createdBy=2
    @PostMapping("/columns")
    public ResponseEntity<ShelfColumn> createColumn(
            @RequestParam Long sectionId,
            @RequestParam String name,
            @RequestParam(required = false) Long createdBy) {
        return ResponseEntity.ok(
                shelfService.createColumn(sectionId, name, createdBy));
    }

    // GET /api/shelf/sections/{sectionId}/columns
    @GetMapping("/sections/{sectionId}/columns")
    public ResponseEntity<List<ShelfColumn>> getColumns(
            @PathVariable Long sectionId) {
        return ResponseEntity.ok(shelfService.getColumnsBySection(sectionId));
    }

    // PUT /api/shelf/columns/{id}?name=Column B
    @PutMapping("/columns/{id}")
    public ResponseEntity<ShelfColumn> renameColumn(
            @PathVariable Long id, @RequestParam String name) {
        return ResponseEntity.ok(shelfService.renameColumn(id, name));
    }

    // DELETE /api/shelf/columns/{id}
    @DeleteMapping("/columns/{id}")
    public ResponseEntity<String> deleteColumn(@PathVariable Long id) {
        shelfService.deleteColumn(id);
        return ResponseEntity.ok("Column deleted");
    }

    // ---------- ROW ----------

    // POST /api/shelf/rows?columnId=1&name=Row 1&createdBy=2
    @PostMapping("/rows")
    public ResponseEntity<ShelfRow> createRow(
            @RequestParam Long columnId,
            @RequestParam String name,
            @RequestParam(required = false) Long createdBy) {
        return ResponseEntity.ok(
                shelfService.createRow(columnId, name, createdBy));
    }

    // GET /api/shelf/columns/{columnId}/rows
    @GetMapping("/columns/{columnId}/rows")
    public ResponseEntity<List<ShelfRow>> getRows(
            @PathVariable Long columnId) {
        return ResponseEntity.ok(shelfService.getRowsByColumn(columnId));
    }

    // GET /api/shelf/columns/{columnId}/rows/empty — location picker
    @GetMapping("/columns/{columnId}/rows/empty")
    public ResponseEntity<List<ShelfRow>> getEmptyRows(
            @PathVariable Long columnId) {
        return ResponseEntity.ok(shelfService.getEmptyRowsByColumn(columnId));
    }

    // PUT /api/shelf/rows/{id}?name=Row 2
    @PutMapping("/rows/{id}")
    public ResponseEntity<ShelfRow> renameRow(
            @PathVariable Long id, @RequestParam String name) {
        return ResponseEntity.ok(shelfService.renameRow(id, name));
    }

    // DELETE /api/shelf/rows/{id}
    @DeleteMapping("/rows/{id}")
    public ResponseEntity<String> deleteRow(@PathVariable Long id) {
        shelfService.deleteRow(id);
        return ResponseEntity.ok("Row deleted");
    }

    // ---------- ASSIGN / MOVE ----------

    // PUT /api/shelf/rows/{rowId}/assign?titleId=1&copies=3
    @PutMapping("/rows/{rowId}/assign")
    public ResponseEntity<ShelfRow> assignBook(
            @PathVariable Long rowId,
            @RequestParam Long titleId,
            @RequestParam(required = false) Integer copies) {
        return ResponseEntity.ok(
                shelfService.assignBook(rowId, titleId, copies));
    }

    // PUT /api/shelf/rows/{rowId}/remove
    @PutMapping("/rows/{rowId}/remove")
    public ResponseEntity<ShelfRow> removeBook(@PathVariable Long rowId) {
        return ResponseEntity.ok(shelfService.removeBook(rowId));
    }

    // PUT /api/shelf/rows/move?fromRowId=1&toRowId=2
    @PutMapping("/rows/move")
    public ResponseEntity<ShelfRow> moveBook(
            @RequestParam Long fromRowId,
            @RequestParam Long toRowId) {
        return ResponseEntity.ok(shelfService.moveBook(fromRowId, toRowId));
    }

    // GET /api/shelf/book/{titleId}/rows — every row holding this title
    @GetMapping("/book/{titleId}/rows")
    public ResponseEntity<List<ShelfRow>> getRowsForBook(
            @PathVariable Long titleId) {
        return ResponseEntity.ok(shelfService.getRowsForBook(titleId));
    }
}