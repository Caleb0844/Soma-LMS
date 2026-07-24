/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  getAugmentedBooks, 
  AugmentedBook 
} from './dashboardData';
import { Book as AppBook, Loan } from '../../types';
import { isRoleAllowed } from '../../utils/permission';
import { 
  Search, 
  Download, 
  SlidersHorizontal, 
  ChevronUp, 
  ChevronsUpDown, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight, 
  Eye, 
  EyeOff, 
  BookOpen, 
  AlertCircle 
} from 'lucide-react';

interface MasterBooksTableProps {
  books?: AppBook[];
  loans?: Loan[];
  role?: string;
  filterOnlyInStock?: boolean;
  onDeactivateBook?: (bookId: string) => void;
}

export default function MasterBooksTable({ books = [], loans = [], role, filterOnlyInStock = false, onDeactivateBook }: MasterBooksTableProps) {
  // Library Manager and Super Admin may each deactivate a book on their
  // own — no cross-approval needed.
  const canDeactivate = role === 'Super Admin' || role === 'Library Manager';
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer', 'Branch Manager', 'Librarian'])) return null;

  // Combine books with static and dynamic loan metrics
  const augmentedBooks = useMemo(() => {
    let list = getAugmentedBooks(books, loans);
    if (filterOnlyInStock) {
      list = list.filter(b => b.availableCopies > 0);
    }
    return list;
  }, [books, loans, filterOnlyInStock]);

  // All columns schema
  const COLUMNS = useMemo(() => {
    const list = [
      { key: 'id', label: 'Book ID' },
      { key: 'title', label: 'Title' },
      { key: 'author', label: 'Author' },
      { key: 'publisher', label: 'Publisher' },
      { key: 'publishedYear', label: 'Year' },
      { key: 'isbn', label: 'ISBN' },
      { key: 'genre', label: 'Genre' },
      { key: 'totalCopies', label: 'Total Copies' },
      { key: 'availableCopies', label: 'In Stock' },
      { key: 'borrowedCount', label: 'Borrowed' },
      { key: 'eVersionAvailable', label: 'E-version Available' },
      { key: 'shelf_section', label: 'Shelf Section' },
      { key: 'shelf_column', label: 'Shelf Column' },
      { key: 'shelf_row', label: 'Shelf Row' },
      { key: 'borrowingPriceKsh', label: 'Borrowing Price' },
      { key: 'replacementPriceKsh', label: 'Replacement Price' },
      { key: 'discountStatus', label: 'Discount Status' },
      { key: 'discountPercentage', label: 'Discount %' },
      { key: 'dailyPenaltyRateKsh', label: 'Daily Penalty' },
      { key: 'bookStatus', label: 'Book Status' },
      { key: 'addedBy', label: 'Added By' },
      { key: 'addedAt', label: 'Added At' }
    ];
    return list;
  }, [role]);

  // Column visibility state
  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    // By default show critical columns, hide auxiliary ones
    COLUMNS.forEach((col, idx) => {
      // Show first 11 columns by default
      initial[col.key] = idx < 11 || col.key === 'borrowingPriceKsh' || col.key === 'bookStatus';
    });
    return initial;
  });

  const [showColPicker, setShowColPicker] = useState(false);

  // Search & Pagination States
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<string>('id');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  // Sorting Handler
  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  // 1. FILTER & SEARCH
  const filteredBooks = useMemo(() => {
    return augmentedBooks.filter((book) => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q) ||
        book.genre.toLowerCase().includes(q)
      );
    });
  }, [augmentedBooks, searchQuery]);

  // 2. SORTING
  const sortedBooks = useMemo(() => {
    const copy = [...filteredBooks];
    return copy.sort((a, b) => {
      const valA = a[sortKey as keyof AugmentedBook];
      const valB = b[sortKey as keyof AugmentedBook];

      if (valA === undefined || valB === undefined) return 0;

      let comparison = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        comparison = valA - valB;
      } else {
        comparison = String(valA).localeCompare(String(valB));
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [filteredBooks, sortKey, sortDirection]);

  // 3. PAGINATION SLICE
  const paginatedBooks = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return sortedBooks.slice(start, start + rowsPerPage);
  }, [sortedBooks, currentPage, rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(sortedBooks.length / rowsPerPage));

  // CSV EXPORT HANDLER
  const handleExportCSV = () => {
    // Collect active headers
    const activeCols = COLUMNS.filter((col) => visibleCols[col.key]);
    const headers = activeCols.map((col) => col.label).join(',');

    // Map rows
    const rows = sortedBooks.map((book) => {
      return activeCols
        .map((col) => {
          const val = book[col.key as keyof AugmentedBook];
          let str = val === undefined || val === null ? '-' : String(val);
          // format strings with commas
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            str = `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        })
        .join(',');
    });

    // Create file blob and download
    const csvString = [headers, ...rows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `soma_master_books_catalog_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleToggleColumn = (key: string) => {
    setVisibleCols((prev) => {
      const copy = { ...prev };
      copy[key] = !copy[key];
      // Keep at least one column visible
      const hasAny = Object.values(copy).some((v) => v);
      return hasAny ? copy : prev;
    });
  };

  return (
    <div className="bg-white border border-[#EAE3D5] rounded-2xl p-4 flex flex-col space-y-4 text-left shadow-xs h-full" id="master-books-table-panel">
      
      {/* Table Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div>
          <h3 className="text-xs font-black text-stone-900 uppercase tracking-wider font-serif flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-[#C85A32]" />
            Master Books Catalog Inventory
          </h3>
          <p className="text-[10px] text-stone-500 font-medium">Complete record of physical and digital holdings with audit specs.</p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Global Search */}
          <div className="relative shrink-0">
            <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search title, author, genre..."
              className="pl-8 pr-3 py-1.5 bg-[#FAF7F2] border border-[#EAE3D5] rounded-lg text-xs font-semibold focus:outline-none focus:border-[#C85A32] w-52"
            />
          </div>

          {/* Sliders / Visibility Manager Toggle */}
          <div className="relative">
            <button
              onClick={() => setShowColPicker(!showColPicker)}
              className={`flex items-center gap-1.5 px-3 py-1.5 bg-white border rounded-lg text-xs font-bold active:scale-95 transition-all ${showColPicker ? 'border-[#C85A32] text-[#C85A32]' : 'border-[#EAE3D5] text-stone-600 hover:text-stone-900'}`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Columns</span>
            </button>

            {showColPicker && (
              <div className="absolute right-0 mt-1.5 w-60 bg-white border border-[#EAE3D5] shadow-lg rounded-xl p-3 z-50 text-left max-h-80 overflow-y-auto">
                <div className="flex items-center justify-between border-b border-stone-100 pb-1.5 mb-2">
                  <span className="text-[10px] font-black uppercase text-stone-400">Toggle Columns</span>
                  <button onClick={() => setShowColPicker(false)} className="text-[10px] text-[#C85A32] font-bold hover:underline">Done</button>
                </div>
                <div className="space-y-1.5">
                  {COLUMNS.map((col) => {
                    const isChecked = visibleCols[col.key];
                    return (
                      <label key={col.key} className="flex items-center gap-2 text-[10px] font-bold text-stone-600 hover:text-stone-900 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleColumn(col.key)}
                          className="accent-[#C85A32] rounded"
                        />
                        <span>{col.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Export to CSV Button */}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Grid Table Container */}
      <div className="border border-[#EAE3D5] rounded-xl overflow-hidden bg-white max-w-full">
        {/* Horizontal scroll support */}
        <div className="overflow-x-auto w-full max-h-[440px]">
          <table className="min-w-full table-auto border-collapse">
            {/* Sticky Table Header */}
            <thead className="bg-[#FAF7F2] border-b border-[#EAE3D5] sticky top-0 z-10">
              <tr>
                {COLUMNS.filter((col) => visibleCols[col.key]).map((col) => {
                  const isSorted = sortKey === col.key;
                  return (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className="px-4 py-2.5 text-left text-[9px] font-black uppercase tracking-wider text-stone-500 cursor-pointer select-none hover:bg-[#EAE3D5]/40 transition-all border-r border-[#EAE3D5]/40 last:border-0"
                    >
                      <div className="flex items-center gap-1 shrink-0">
                        <span>{col.label}</span>
                        {isSorted ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp className="w-3 h-3 text-[#C85A32]" />
                          ) : (
                            <ChevronDown className="w-3 h-3 text-[#C85A32]" />
                          )
                        ) : (
                          <ChevronsUpDown className="w-3 h-3 text-stone-300 dark:text-stone-600" />
                        )}
                      </div>
                    </th>
                  );
                })}
                {canDeactivate && onDeactivateBook && (
                  <th className="px-4 py-2.5 text-left text-[9px] font-black uppercase tracking-wider text-stone-500 select-none">
                    Actions
                  </th>
                )}
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-stone-100 text-[11px] font-semibold text-stone-700">
              {paginatedBooks.length === 0 ? (
                <tr>
                  <td
                    colSpan={COLUMNS.filter((col) => visibleCols[col.key]).length}
                    className="px-4 py-12 text-center"
                  >
                    <div className="flex flex-col items-center justify-center text-stone-400 italic space-y-1">
                      <AlertCircle className="w-6 h-6 text-stone-300" />
                      <span>No book holdings match the current search criteria.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedBooks.map((book) => (
                  <tr key={book.id} className="hover:bg-[#FAF7F2]/50 transition-colors group">
                    {COLUMNS.filter((col) => visibleCols[col.key]).map((col) => {
                      const val = book[col.key as keyof AugmentedBook];
                      
                      // Format elements customly
                      if (col.key === 'id') {
                        return (
                          <td key={col.key} className="px-4 py-2 font-mono font-bold text-stone-500 border-r border-stone-100/40">
                            {val}
                          </td>
                        );
                      }

                      if (col.key === 'bookStatus') {
                        const status = val as string;
                        let badgeClass = 'bg-stone-100 text-stone-600 border-stone-200';
                        if (status === 'Active') badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                        else if (status === 'Pending') badgeClass = 'bg-amber-50 text-amber-700 border-amber-200';

                        return (
                          <td key={col.key} className="px-4 py-2 border-r border-stone-100/40">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border uppercase ${badgeClass}`}>
                              {status}
                            </span>
                          </td>
                        );
                      }

                      if (col.key === 'eVersionAvailable') {
                        const eAvail = val as boolean;
                        return (
                          <td key={col.key} className="px-4 py-2 border-r border-stone-100/40">
                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase border ${eAvail ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-stone-50 text-stone-400 border-stone-100'}`}>
                              {eAvail ? 'Yes' : 'No'}
                            </span>
                          </td>
                        );
                      }

                      if (col.key === 'discountStatus') {
                        const dStat = val as string;
                        return (
                          <td key={col.key} className="px-4 py-2 border-r border-stone-100/40">
                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase border ${dStat === 'Active' ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-stone-50 text-stone-400 border-stone-100'}`}>
                              {dStat}
                            </span>
                          </td>
                        );
                      }

                      if (col.key === 'discountPercentage') {
                        const dPct = val as number;
                        return (
                          <td key={col.key} className="px-4 py-2 font-mono border-r border-stone-100/40">
                            {dPct > 0 ? `${dPct}%` : '-'}
                          </td>
                        );
                      }

                      if (col.key === 'borrowingPriceKsh' || col.key === 'replacementPriceKsh' || col.key === 'dailyPenaltyRateKsh') {
                        const amt = val as number;
                        return (
                          <td key={col.key} className="px-4 py-2 font-mono text-stone-800 border-r border-stone-100/40">
                            KES {amt}
                          </td>
                        );
                      }

                      if (col.key === 'title') {
                        return (
                          <td key={col.key} className="px-4 py-2 font-serif font-black text-stone-900 border-r border-stone-100/40">
                            {val}
                          </td>
                        );
                      }

                      if (col.key === 'addedAt' || col.key === 'confirmedAt') {
                        const dateStr = val as string;
                        const dateObj = new Date(dateStr);
                        const formatted = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                        return (
                          <td key={col.key} className="px-4 py-2 text-stone-500 font-mono border-r border-stone-100/40">
                            {formatted}
                          </td>
                        );
                      }

                      return (
                        <td key={col.key} className="px-4 py-2 border-r border-stone-100/40 truncate max-w-[120px]">
                          {val === undefined || val === null ? '-' : String(val)}
                        </td>
                      );
                    })}
                    {canDeactivate && onDeactivateBook && (
                      <td className="px-4 py-2">
                        {book.bookStatus === 'Discontinued' ? (
                          <span className="text-[9px] font-bold uppercase text-stone-400">
                            Deactivated
                          </span>
                        ) : (
                          <button
                            onClick={() => onDeactivateBook(book.id)}
                            className="text-[9px] font-bold uppercase px-2 py-1 rounded-md bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
                            title="Hide this book from members"
                          >
                            Deactivate
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Bar */}
      {filteredBooks.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 text-xs font-bold text-stone-500">
          <div className="flex items-center gap-2">
            <span>Show</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 bg-[#FAF7F2] border border-[#EAE3D5] rounded-md font-mono font-bold text-stone-700 outline-none"
            >
              {[10, 25, 50, 100].map((rows) => (
                <option key={rows} value={rows}>{rows}</option>
              ))}
            </select>
            <span>entries</span>
            <span className="text-stone-300">|</span>
            <span>
              Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, filteredBooks.length)} of {filteredBooks.length} entries
            </span>
          </div>

          <div className="flex items-center gap-1 self-start sm:self-auto">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-[#EAE3D5] hover:bg-stone-50 disabled:opacity-40 disabled:hover:bg-transparent active:scale-95 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-7 h-7 rounded-lg border font-mono font-bold transition-all ${currentPage === page ? 'bg-[#C85A32] border-[#C85A32] text-white' : 'border-[#EAE3D5] text-stone-600 hover:bg-[#FAF7F2]'}`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-[#EAE3D5] hover:bg-stone-50 disabled:opacity-40 disabled:hover:bg-transparent active:scale-95 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
