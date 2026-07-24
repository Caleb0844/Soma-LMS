/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  X, 
  Check, 
  FolderPlus, 
  Layers, 
  Columns, 
  Eye, 
  MinusCircle, 
  MapPin,
  Lock,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { Book } from '../../types';
import {
  fetchFullLibraryLayout,
  createSection, renameSection, deleteSection,
  createColumn, renameColumn, deleteColumn,
  createRow, renameRow, deleteRow,
  assignBookToRow, removeBookFromRow,
} from '../../api/shelf';
import { ApiError } from '../../api/client';

interface LibraryLayoutManagerProps {
  books: Book[];
  onUpdateBooks: React.Dispatch<React.SetStateAction<Book[]>>;
  libraryLayout: {
    sections: { id: string; name: string }[];
    columns: { id: string; sectionId: string; name: string }[];
    rows: { id: string; columnId: string; name: string; bookId?: string; copies?: number }[];
  };
  onUpdateLibraryLayout: React.Dispatch<React.SetStateAction<any>>;
  onAddSystemLog: (log: string) => void;
  onAddAuditLog?: (action: string, performedBy: string, target: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  isDisabled?: boolean;
  currentUserId?: number | null;
}

export default function LibraryLayoutManager({
  books,
  onUpdateBooks,
  libraryLayout,
  onUpdateLibraryLayout,
  onAddSystemLog,
  onAddAuditLog,
  showToast,
  isDisabled = false,
  currentUserId
}: LibraryLayoutManagerProps) {
  // Collapsed Sections tracking
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  // Add Item states
  const [newSectionName, setNewSectionName] = useState('');
  
  const [newColumnName, setNewColumnName] = useState('');
  const [selectedParentSectionId, setSelectedParentSectionId] = useState('');

  const [newRowName, setNewRowName] = useState('');
  const [selectedParentColumnId, setSelectedParentColumnId] = useState('');

  // Editing states
  const [editingItem, setEditingItem] = useState<{ type: 'section' | 'column' | 'row'; id: string; name: string } | null>(null);

  // Manual Assignment states
  const [assigningRowId, setAssigningRowId] = useState<string | null>(null);
  const [selectedBookToAssign, setSelectedBookToAssign] = useState<string>('');
  const [assigningCopies, setAssigningCopies] = useState<number>(1);

  // Tab & Modal states for the selectable shelf management view
  const [viewTab, setViewTab] = useState<'tree' | 'table'>('tree');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalActiveTab, setModalActiveTab] = useState<'section' | 'column' | 'row'>('section');

  // Compute tableRowsData for the shelf inventory table view
  const tableRowsData = useMemo(() => {
    return libraryLayout.rows.map(row => {
      // Find parent column
      const col = libraryLayout.columns.find(c => c.id === row.columnId);
      // Find parent section
      const sec = col ? libraryLayout.sections.find(s => s.id === col.sectionId) : null;
      // Find bound book
      const bk = row.bookId ? books.find(b => b.id === row.bookId) : null;
      
      const rowLabel = `${sec ? sec.name : 'N/A'} → ${col ? col.name : 'N/A'} → ${row.name}`;
      
      // Real copies-in-row count, straight from the backend — no
      // fabricated distribution math needed.
      const numBooks = row.copies ?? 0;

      return {
        rowId: row.id,
        rowLabel,
        bookTitle: bk ? bk.title : 'Vacant Slot',
        bookId: row.bookId || 'N/A',
        numBooks,
        isVacant: !row.bookId,
        sectionId: sec?.id,
        columnId: col?.id,
        rowName: row.name
      };
    });
  }, [libraryLayout, books]);

  // Toggle Collapse helper
  const toggleCollapse = (secId: string) => {
    setCollapsedSections(prev => ({ ...prev, [secId]: !prev[secId] }));
  };

  // Refetches the whole real tree after any mutation — simpler and
  // safer than trying to patch nested local state by hand.
  const refresh = async () => {
    const fresh = await fetchFullLibraryLayout();
    onUpdateLibraryLayout(fresh);
  };

  // 1. ADD SECTION
  const handleAddSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;
    if (!newSectionName.trim()) return;
    if (currentUserId == null) {
      showToast('You must be logged in to add a section.', 'error');
      return;
    }

    const name = newSectionName.trim();
    if (libraryLayout.sections.some(s => s.name.toLowerCase() === name.toLowerCase())) {
      showToast('A section with this name already exists', 'error');
      return;
    }

    try {
      await createSection(name, currentUserId);
      await refresh();
      onAddSystemLog(`[Librarian] Added new physical Section: "${name}"`);
      if (onAddAuditLog) {
        onAddAuditLog('Book Added', 'Librarian', `Section: ${name}`);
      }
      showToast(`Successfully created Section: ${name}`, 'success');
      setNewSectionName('');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to create section';
      showToast(message, 'error');
    }
  };

  // 2. ADD COLUMN
  const handleAddColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;
    if (!newColumnName.trim() || !selectedParentSectionId) {
      showToast('Please specify Name and select a Parent Section', 'error');
      return;
    }
    if (currentUserId == null) {
      showToast('You must be logged in to add a column.', 'error');
      return;
    }

    const name = newColumnName.trim();
    const parentSec = libraryLayout.sections.find(s => s.id === selectedParentSectionId);
    if (!parentSec) return;

    if (libraryLayout.columns.some(c => c.sectionId === selectedParentSectionId && c.name.toLowerCase() === name.toLowerCase())) {
      showToast(`A column named "${name}" already exists in ${parentSec.name}`, 'error');
      return;
    }

    try {
      await createColumn(Number(selectedParentSectionId), name, currentUserId);
      await refresh();
      onAddSystemLog(`[Librarian] Added new Column: "${name}" in Section: "${parentSec.name}"`);
      showToast(`Successfully created Column: ${name}`, 'success');
      setNewColumnName('');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to create column';
      showToast(message, 'error');
    }
  };

  // 3. ADD ROW
  const handleAddRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;
    if (!newRowName.trim() || !selectedParentColumnId) {
      showToast('Please specify Name and select a Parent Column', 'error');
      return;
    }
    if (currentUserId == null) {
      showToast('You must be logged in to add a row.', 'error');
      return;
    }

    const name = newRowName.trim();
    const parentCol = libraryLayout.columns.find(c => c.id === selectedParentColumnId);
    if (!parentCol) return;

    if (libraryLayout.rows.some(r => r.columnId === selectedParentColumnId && r.name.toLowerCase() === name.toLowerCase())) {
      showToast(`A row named "${name}" already exists in this column`, 'error');
      return;
    }

    try {
      await createRow(Number(selectedParentColumnId), name, currentUserId);
      await refresh();
      onAddSystemLog(`[Librarian] Added new Row: "${name}" in Column: "${parentCol.name}"`);
      showToast(`Successfully created Row: ${name}`, 'success');
      setNewRowName('');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to create row';
      showToast(message, 'error');
    }
  };

  // 4. EDIT NAMES SAVING
  const handleSaveEdit = async () => {
    if (isDisabled || !editingItem || !editingItem.name.trim()) return;
    const name = editingItem.name.trim();

    try {
      if (editingItem.type === 'section') {
        await renameSection(Number(editingItem.id), name);
      } else if (editingItem.type === 'column') {
        await renameColumn(Number(editingItem.id), name);
      } else {
        await renameRow(Number(editingItem.id), name);
      }
      await refresh();
      onAddSystemLog(`[Librarian] Renamed ${editingItem.type} to: "${name}"`);
      showToast(`Renamed successfully!`, 'success');
      setEditingItem(null);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to rename';
      showToast(message, 'error');
    }
  };

  // 5. DELETE ACTIONS — the backend enforces these same constraints
  // authoritatively (can't delete a section with columns, etc.), so
  // these client-side checks are just a fast pre-check for a nicer
  // error, not the real source of truth.
  const handleDeleteSection = async (secId: string, secName: string) => {
    if (isDisabled) return;
    const hasColumns = libraryLayout.columns.some(c => c.sectionId === secId);
    if (hasColumns) {
      showToast(`Constraint Error: Cannot delete Section "${secName}" because it contains Columns. Delete columns first.`, 'error');
      return;
    }

    try {
      await deleteSection(Number(secId));
      await refresh();
      onAddSystemLog(`[Librarian] Deleted empty Section: "${secName}"`);
      showToast(`Deleted Section: ${secName}`, 'success');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to delete section';
      showToast(message, 'error');
    }
  };

  const handleDeleteColumn = async (colId: string, colName: string) => {
    if (isDisabled) return;
    const hasRows = libraryLayout.rows.some(r => r.columnId === colId);
    if (hasRows) {
      showToast(`Constraint Error: Cannot delete Column "${colName}" because it contains Rows. Delete rows first.`, 'error');
      return;
    }

    try {
      await deleteColumn(Number(colId));
      await refresh();
      onAddSystemLog(`[Librarian] Deleted empty Column: "${colName}"`);
      showToast(`Deleted Column: ${colName}`, 'success');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to delete column';
      showToast(message, 'error');
    }
  };

  const handleDeleteRow = async (rowId: string, rName: string) => {
    if (isDisabled) return;
    const row = libraryLayout.rows.find(r => r.id === rowId);
    if (row?.bookId) {
      const bookObj = books.find(b => b.id === row.bookId);
      showToast(`Constraint Error: Cannot delete Row "${rName}" because it is currently occupied by "${bookObj?.title || row.bookId}". Evict book first.`, 'error');
      return;
    }

    try {
      await deleteRow(Number(rowId));
      await refresh();
      onAddSystemLog(`[Librarian] Deleted vacant Row: "${rName}"`);
      showToast(`Deleted Row: ${rName}`, 'success');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to delete row';
      showToast(message, 'error');
    }
  };

  // 6. MANUAL BOOK ASSIGNMENT
  const handleAssignBook = async (rowId: string) => {
    if (isDisabled) return;
    if (!selectedBookToAssign) {
      showToast('Please select a book to assign', 'error');
      return;
    }

    const row = libraryLayout.rows.find(r => r.id === rowId);
    const bookObj = books.find(b => b.id === selectedBookToAssign);
    if (!row || !bookObj) return;

    try {
      // The backend hard-blocks a row that already has a book — no
      // override, matching the one-row-one-book rule.
      await assignBookToRow(Number(rowId), Number(selectedBookToAssign), assigningCopies);
      await refresh();

      onAddSystemLog(`[Librarian] Manually assigned book "${bookObj.title}" to row "${row.name}"`);
      if (onAddAuditLog) {
        onAddAuditLog('Price Changed', 'Librarian', `Shelf Assigned: ${bookObj.title}`);
      }
      showToast(`Successfully assigned "${bookObj.title}" to ${row.name}!`, 'success');
      setAssigningRowId(null);
      setSelectedBookToAssign('');
      setAssigningCopies(1);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to assign book';
      showToast(message, 'error');
    }
  };

  // 7. EVICT BOOK FROM ROW
  const handleEvictBook = async (rowId: string, bookId: string) => {
    if (isDisabled) return;
    const bookObj = books.find(b => b.id === bookId);
    if (!bookObj) return;

    try {
      await removeBookFromRow(Number(rowId));
      await refresh();
      onAddSystemLog(`[Librarian] Evicted book "${bookObj.title}" from its physical slot. It is now unassigned.`);
      showToast(`Evicted "${bookObj.title}" from physical slot.`, 'info');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to evict book';
      showToast(message, 'error');
    }
  };

  // Find book details helper
  const getBookName = (bookId?: string) => {
    if (!bookId) return null;
    const b = books.find(x => x.id === bookId);
    return b ? `${b.title} (${b.id})` : `Unpriced Pending Entry (${bookId})`;
  };

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-3 gap-6 relative text-left ${isDisabled ? 'opacity-70' : ''}`}>
      {isDisabled && (
        <div className="absolute top-2 right-2 bg-stone-100 text-stone-500 text-[9px] font-bold px-2 py-1 rounded flex items-center gap-1 z-10">
          <Lock className="w-3 h-3" />
          <span>Read Only Layout</span>
        </div>
      )}

      {/* LEFT: SHELF MANAGEMENT PANEL */}
      <div className={`bg-white border border-stone-200 rounded-3xl p-5 shadow-sm flex flex-col min-h-[550px] ${editingItem ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3 mb-4">
          <div>
            <h3 className="text-base font-serif font-black text-stone-900 tracking-tight flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#C85A32]" />
              <span>Shelf Space Manager</span>
            </h3>
            <p className="text-xs text-stone-500 font-medium">Physical shelf bindings and live inventory positioning.</p>
          </div>

          <div className="flex items-center gap-2">
            {/* +Add New button */}
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => {
                setIsAddModalOpen(true);
                setModalActiveTab('section');
              }}
              className="bg-[#C85A32] hover:bg-[#B34E29] text-white text-xs font-serif font-black px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all active:scale-95 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New</span>
            </button>
          </div>
        </div>

        {true && (
          /* Visual Map Tree */
          <div className="space-y-3.5 flex-1 max-h-[500px] overflow-y-auto pr-1">
            {libraryLayout.sections.length === 0 ? (
              <div className="text-stone-400 italic text-xs py-8 text-center">No physical sections defined. Create a section below.</div>
            ) : (
              libraryLayout.sections.map((sec) => {
                const columnsInSec = libraryLayout.columns.filter(c => c.sectionId === sec.id);
                const isCollapsed = collapsedSections[sec.id];

                return (
                  <div key={sec.id} className="border border-stone-100 rounded-2xl bg-stone-50/40 p-3">
                    {/* Section Node */}
                    <div className="flex items-center justify-between bg-stone-100/75 px-3 py-2 rounded-xl">
                      <button 
                        type="button" 
                        onClick={() => toggleCollapse(sec.id)}
                        className="flex items-center gap-2 text-xs font-bold text-stone-800 hover:text-stone-950"
                      >
                        {isCollapsed ? <ChevronRight className="w-4 h-4 text-[#C85A32]" /> : <ChevronDown className="w-4 h-4 text-[#C85A32]" />}
                        <span className="font-serif font-black">{sec.name}</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditingItem({ type: 'section', id: sec.id, name: sec.name })}
                          disabled={isDisabled}
                          className="text-stone-400 hover:text-[#C85A32]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSection(sec.id, sec.name)}
                          disabled={isDisabled}
                          className="text-stone-300 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Section Content (Columns & Rows) */}
                    {!isCollapsed && (
                      <div className="pl-4 mt-2.5 space-y-3 border-l-2 border-stone-200/60 ml-2 animate-fadeIn">
                        {columnsInSec.length === 0 ? (
                          <p className="text-[11px] text-stone-400 italic pl-2 py-1">No columns in this section.</p>
                        ) : (
                          columnsInSec.map((col) => {
                            const rowsInCol = libraryLayout.rows.filter(r => r.columnId === col.id);

                            return (
                              <div key={col.id} className="bg-white border border-stone-100/80 rounded-xl p-2.5 shadow-sm">
                                {/* Column Node */}
                                <div className="flex items-center justify-between border-b border-stone-50 pb-1.5 mb-2">
                                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-stone-700">
                                    <Columns className="w-3.5 h-3.5 text-[#C85A32]/60" />
                                    <span>{col.name}</span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      onClick={() => setEditingItem({ type: 'column', id: col.id, name: col.name })}
                                      disabled={isDisabled}
                                      className="text-stone-400 hover:text-[#C85A32]"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteColumn(col.id, col.name)}
                                      disabled={isDisabled}
                                      className="text-stone-300 hover:text-rose-600"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>

                                {/* Rows list */}
                                <div className="space-y-1.5 pl-2">
                                  {rowsInCol.length === 0 ? (
                                    <p className="text-[10px] text-stone-400 italic py-0.5">No rows defined in this column.</p>
                                  ) : (
                                    rowsInCol.map((row) => {
                                      const rData = tableRowsData.find(r => r.rowId === row.id);
                                      const occupiedBook = row.bookId ? books.find(b => b.id === row.bookId) : null;

                                      return (
                                        <div key={row.id} className="flex flex-wrap items-center justify-between text-[11px] bg-[#FAF7F2]/40 border border-stone-100/50 p-2 rounded-lg">
                                          <div className="flex items-center gap-2">
                                            {occupiedBook && rData ? (
                                              <span className="text-stone-800 font-medium text-left">
                                                Row {row.name}: {rData.bookTitle} — ID: {row.bookId} — Copies: {rData.numBooks}
                                              </span>
                                            ) : (
                                              <span className="text-stone-400 italic text-left">
                                                Row {row.name}: Empty
                                              </span>
                                            )}
                                          </div>

                                          <div className="flex items-center gap-2 mt-1 sm:mt-0">
                                            {/* Inline Edit Row Name */}
                                            <button
                                              onClick={() => setEditingItem({ type: 'row', id: row.id, name: row.name })}
                                              disabled={isDisabled}
                                              className="text-stone-400 hover:text-[#C85A32]"
                                            >
                                              <Edit3 className="w-2.5 h-2.5" />
                                            </button>

                                            {/* Assign/Evict */}
                                            {occupiedBook ? (
                                              <button
                                                onClick={() => handleDeleteRow(row.id, row.name)}
                                                disabled={isDisabled}
                                                className="text-stone-300 hover:text-rose-600"
                                                title="Delete Row"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            ) : (
                                              <div className="flex items-center gap-1.5">
                                                {assigningRowId === row.id ? (
                                                  <div className="flex items-center gap-1">
                                                    <select
                                                      value={selectedBookToAssign}
                                                      onChange={(e) => setSelectedBookToAssign(e.target.value)}
                                                      className="px-1.5 py-0.5 bg-white border border-[#EAE3D5] text-[10px] rounded focus:outline-none"
                                                    >
                                                      <option value="">Select Book...</option>
                                                      {books.map(b => (
                                                        <option key={b.id} value={b.id}>{b.title} ({b.id})</option>
                                                      ))}
                                                    </select>
                                                    <input
                                                      type="number"
                                                      min={1}
                                                      value={assigningCopies}
                                                      onChange={(e) => setAssigningCopies(Math.max(1, Number(e.target.value)))}
                                                      title="Copies in this row"
                                                      className="w-10 px-1 py-0.5 bg-white border border-[#EAE3D5] text-[10px] rounded focus:outline-none"
                                                    />
                                                    <button
                                                      onClick={() => handleAssignBook(row.id)}
                                                      className="bg-stone-800 text-amber-400 p-0.5 rounded"
                                                    >
                                                      <Check className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                      onClick={() => setAssigningRowId(null)}
                                                      className="bg-stone-100 text-stone-500 p-0.5 rounded"
                                                    >
                                                      <X className="w-3 h-3" />
                                                    </button>
                                                  </div>
                                                ) : (
                                                  <button
                                                    onClick={() => {
                                                      setAssigningRowId(row.id);
                                                      setSelectedBookToAssign('');
                                                    }}
                                                    disabled={isDisabled}
                                                    className="text-[9px] font-black uppercase text-[#C85A32] hover:underline"
                                                  >
                                                    Bind Book
                                                  </button>
                                                )}

                                                <button
                                                  onClick={() => handleDeleteRow(row.id, row.name)}
                                                  disabled={isDisabled}
                                                  className="text-stone-300 hover:text-rose-600"
                                                  title="Delete Row"
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              </div>
                                            )}

                                            {occupiedBook && (
                                              <button
                                                onClick={() => handleEvictBook(row.id, row.bookId!)}
                                                disabled={isDisabled}
                                                className="text-stone-400 hover:text-rose-600 flex items-center gap-0.5 font-bold"
                                                title="Evict book from slot"
                                              >
                                                <MinusCircle className="w-3 h-3" />
                                                <span className="text-[9px] uppercase font-black">Evict</span>
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* RIGHT: INLINE EDIT POPUP */}
      {editingItem && (
        <div className="col-span-1 space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 shadow-sm space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-serif font-black text-stone-900 uppercase">Rename Physical Node</h4>
              <button onClick={() => setEditingItem(null)} className="text-stone-400 hover:text-stone-700 animate-none cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[10px] text-amber-800 font-bold uppercase tracking-wider">Type: {editingItem.type}</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={editingItem.name}
                onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                className="flex-1 px-3 py-1.5 bg-white border border-amber-300 text-xs rounded-lg focus:outline-none"
              />
              <button
                onClick={handleSaveEdit}
                className="bg-stone-800 hover:bg-stone-900 text-amber-400 px-3 rounded-lg text-xs font-serif font-black"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD NEW MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-2xl max-w-md w-full relative space-y-4">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 p-1 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 cursor-pointer animate-none"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-base font-serif font-black text-stone-900">Provision Shelf Space</h3>
              <p className="text-xs text-stone-500 font-medium">Extend your library physical shelf storage hierarchy.</p>
            </div>

            {/* Modal Tabs */}
            <div className="bg-[#FAF7F2] border border-[#EAE3D5] p-0.5 rounded-lg flex items-center font-mono text-[10px] font-bold w-full justify-between">
              {(['section', 'column', 'row'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setModalActiveTab(tab)}
                  className={`flex-1 py-1 text-center rounded-md transition-all capitalize ${modalActiveTab === tab ? 'bg-[#C85A32] text-white shadow-xs' : 'text-stone-500 hover:text-stone-800'}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Modal Form Content */}
            {modalActiveTab === 'section' && (
              <form onSubmit={(e) => { handleAddSection(e); setIsAddModalOpen(false); }} className="space-y-3 pt-2">
                <div>
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Section Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Humanities & Philosophy"
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value)}
                    className="w-full px-3 py-2 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-[#C85A32]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-serif font-black py-2 rounded-xl text-xs shadow-md transition-all active:scale-95"
                >
                  Create New Section
                </button>
              </form>
            )}

            {modalActiveTab === 'column' && (
              <form onSubmit={(e) => { handleAddColumn(e); setIsAddModalOpen(false); }} className="space-y-3 pt-2">
                <div>
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Select Parent Section</label>
                  <select
                    required
                    value={selectedParentSectionId}
                    onChange={(e) => setSelectedParentSectionId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-[#C85A32]"
                  >
                    <option value="">Choose Parent Section...</option>
                    {libraryLayout.sections.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Column Label</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Column 12"
                    value={newColumnName}
                    onChange={(e) => setNewColumnName(e.target.value)}
                    className="w-full px-3 py-2 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-[#C85A32]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-serif font-black py-2 rounded-xl text-xs shadow-md transition-all active:scale-95"
                >
                  Create New Column
                </button>
              </form>
            )}

            {modalActiveTab === 'row' && (
              <form onSubmit={(e) => { handleAddRow(e); setIsAddModalOpen(false); }} className="space-y-3 pt-2">
                <div>
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Select Parent Column</label>
                  <select
                    required
                    value={selectedParentColumnId}
                    onChange={(e) => setSelectedParentColumnId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-[#C85A32]"
                  >
                    <option value="">Choose Parent Column...</option>
                    {libraryLayout.columns.map(c => {
                      const sec = libraryLayout.sections.find(s => s.id === c.sectionId);
                      return (
                        <option key={c.id} value={c.id}>
                          {sec ? `${sec.name} → ` : ''}{c.name}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Row Label</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Row A"
                    value={newRowName}
                    onChange={(e) => setNewRowName(e.target.value)}
                    className="w-full px-3 py-2 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-[#C85A32]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-serif font-black py-2 rounded-xl text-xs shadow-md transition-all active:scale-95"
                >
                  Create New Row
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

