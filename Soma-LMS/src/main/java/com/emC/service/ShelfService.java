package com.emC.service;

import com.emC.model.*;
import com.emC.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ShelfService {

    private final SectionRepository sectionRepository;
    private final ShelfColumnRepository shelfColumnRepository;
    private final ShelfRowRepository shelfRowRepository;
    private final BookTitleRepository bookTitleRepository;
    private final UserRepository userRepository;

    private User staff(Long userId) {
        if (userId == null) return null;
        return userRepository.findById(userId).orElse(null);
    }

    // ---------- SECTION ----------

    public Section createSection(String name, Long createdBy) {
        if (sectionRepository.existsByNameIgnoreCase(name)) {
            throw new RuntimeException("A section with this name already exists");
        }
        return sectionRepository.save(Section.builder()
                .name(name).createdBy(staff(createdBy)).build());
    }

    public Section renameSection(Long id, String name) {
        Section s = getSection(id);
        s.setName(name);
        return sectionRepository.save(s);
    }

    @Transactional
    public void deleteSection(Long id) {
        // Can't remove a section that still holds columns.
        if (shelfColumnRepository.countBySectionId(id) > 0) {
            throw new RuntimeException(
                    "Remove all columns in this section before deleting it");
        }
        sectionRepository.delete(getSection(id));
    }

    // ---------- COLUMN ----------

    public ShelfColumn createColumn(Long sectionId, String name, Long createdBy) {
        Section section = getSection(sectionId);
        return shelfColumnRepository.save(ShelfColumn.builder()
                .section(section).name(name).createdBy(staff(createdBy)).build());
    }

    public ShelfColumn renameColumn(Long id, String name) {
        ShelfColumn c = getColumn(id);
        c.setName(name);
        return shelfColumnRepository.save(c);
    }

    @Transactional
    public void deleteColumn(Long id) {
        // Can't remove a column that still holds rows.
        if (shelfRowRepository.existsByShelfColumnId(id)) {
            throw new RuntimeException(
                    "Remove all rows in this column before deleting it");
        }
        shelfColumnRepository.delete(getColumn(id));
    }

    // ---------- ROW ----------

    public ShelfRow createRow(Long columnId, String name, Long createdBy) {
        ShelfColumn column = getColumn(columnId);
        return shelfRowRepository.save(ShelfRow.builder()
                .shelfColumn(column).name(name).createdBy(staff(createdBy))
                .copiesInRow(0).build());
    }

    public ShelfRow renameRow(Long id, String name) {
        ShelfRow r = getRow(id);
        r.setName(name);
        return shelfRowRepository.save(r);
    }

    @Transactional
    public void deleteRow(Long id) {
        // Can't remove a row that still holds a book.
        if (shelfRowRepository.rowHasBook(id)) {
            throw new RuntimeException(
                    "Remove the assigned book from this row before deleting it");
        }
        shelfRowRepository.delete(getRow(id));
    }

    // ---------- ASSIGN / MOVE ----------

    /**
     * Puts a title in an empty row. Hard block: if the row already has
     * a title, the assignment is refused — no override. A title may sit
     * in several rows, so we don't stop the same title being assigned
     * elsewhere, only two titles sharing one row.
     */
    @Transactional
    public ShelfRow assignBook(Long rowId, Long titleId, Integer copies) {
        ShelfRow row = getRow(rowId);

        if (row.getBookTitle() != null) {
            throw new RuntimeException(
                    "Row occupied. Remove existing book first.");
        }

        BookTitle book = bookTitleRepository.findById(titleId)
                .orElseThrow(() -> new RuntimeException("Book not found"));

        row.setBookTitle(book);
        row.setCopiesInRow(copies != null && copies > 0 ? copies : 1);
        return shelfRowRepository.save(row);
    }

    /** Clears a row. The book record is untouched — only the shelf link. */
    @Transactional
    public ShelfRow removeBook(Long rowId) {
        ShelfRow row = getRow(rowId);
        row.setBookTitle(null);
        row.setCopiesInRow(0);
        return shelfRowRepository.save(row);
    }

    /**
     * Moves a title from one row to another empty row in one step.
     * Target must be empty; source is cleared. Atomic — no need to
     * remove first.
     */
    @Transactional
    public ShelfRow moveBook(Long fromRowId, Long toRowId) {
        ShelfRow from = getRow(fromRowId);
        ShelfRow to = getRow(toRowId);

        if (from.getBookTitle() == null) {
            throw new RuntimeException("Source row has no book to move");
        }
        if (to.getBookTitle() != null) {
            throw new RuntimeException(
                    "Target row occupied. Choose an empty row.");
        }

        to.setBookTitle(from.getBookTitle());
        to.setCopiesInRow(from.getCopiesInRow());
        from.setBookTitle(null);
        from.setCopiesInRow(0);

        shelfRowRepository.save(from);
        return shelfRowRepository.save(to);
    }

    // ---------- READS ----------

    public List<Section> getAllSections() {
        return sectionRepository.findAllByOrderByNameAsc();
    }

    public List<ShelfColumn> getColumnsBySection(Long sectionId) {
        return shelfColumnRepository.findBySectionId(sectionId);
    }

    public List<ShelfRow> getRowsByColumn(Long columnId) {
        return shelfRowRepository.findByShelfColumnId(columnId);
    }

    /** Only empty rows — feeds the book-entry location picker. */
    public List<ShelfRow> getEmptyRowsByColumn(Long columnId) {
        return shelfRowRepository.findEmptyByColumn(columnId);
    }

    /** Every row holding a title — a title can span several. */
    public List<ShelfRow> getRowsForBook(Long titleId) {
        return shelfRowRepository.findByBookTitleId(titleId);
    }

    public Section getSection(Long id) {
        return sectionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Section not found"));
    }

    public ShelfColumn getColumn(Long id) {
        return shelfColumnRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Column not found"));
    }

    public ShelfRow getRow(Long id) {
        return shelfRowRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Row not found"));
    }
}