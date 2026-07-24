import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Check, Trash2, ShieldAlert, Plus, X, Lock, 
  ArrowRight, CreditCard, ChevronRight, CheckCircle, RefreshCw, AlertTriangle, BookOpen
} from 'lucide-react';
import { Book, Loan, PendingPickup, Penalty, UserDiscount } from '../types';
import { confirmPickupCode } from '../api/pickups';
import { returnBorrow, createBorrow } from '../api/borrows';
import { findMemberByPhone, registerWalkinMember } from '../api/auth';
import { recordWalkinPayment } from '../api/payments';
import { fetchAllActiveLoans } from '../api/loans';
import { setBookPrice, fetchAllBooksAdmin, createBookTitle, addBookCopies } from '../api/books';
import { fetchGenres } from '../api/genres';
import { createDiscount } from '../api/discounts';
import { fetchStaff, createStaffAccount } from '../api/staff';
import { deactivateMember, deleteMember } from '../api/members';
import { ApiError } from '../api/client';

// Helper to format remaining time
const formatRemainingTime = (expiresAtStr: string): string => {
  const diffMs = new Date(expiresAtStr).getTime() - Date.now();
  if (diffMs <= 0) return 'Expired';
  const days = Math.floor(diffMs / (24 * 3600 * 1000));
  const hours = Math.floor((diffMs % (24 * 3600 * 1000)) / (3600 * 1000));
  const mins = Math.floor((diffMs % (3600 * 1000)) / (60 * 1000));
  const secs = Math.floor((diffMs % (60 * 1000)) / 1000);
  
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m ${secs}s`;
};

/* ==========================================================================
   COMPONENT 1: BORROWED TRACKER (REPLAYED "BOOKS OUTSIDE LIBRARY")
   ========================================================================== */
interface BooksOutsideLibraryTrackerProps {
  books: Book[];
  loans: Loan[];
  pickups?: PendingPickup[];
  onUpdateBooks?: React.Dispatch<React.SetStateAction<Book[]>>;
  onUpdateLoans?: React.Dispatch<React.SetStateAction<Loan[]>>;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onAddSystemLog?: (log: string) => void;
  isDisabled?: boolean;
  tooltipText?: string;
}

export function BooksOutsideLibraryTracker({
  books,
  loans,
  pickups = [],
  onUpdateBooks,
  onUpdateLoans,
  showToast,
  onAddSystemLog,
  isDisabled,
  tooltipText
}: BooksOutsideLibraryTrackerProps) {
  const [tick, setTick] = useState(0);

  // States for search and filter controls
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [borrowTypeFilter, setBorrowTypeFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('days-remaining');

  // Live ticker for countdown
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleReturnBook = async (loanId: string) => {
    const loanToReturn = loans.find(l => l.id === loanId);
    if (!loanToReturn) return;

    try {
      // Real backend call — stock increment happens there, this is
      // the source of truth, not a local guess.
      await returnBorrow(Number(loanId), false);

      // Mirror the same increment locally so the UI doesn't wait for
      // a full refetch to feel responsive.
      if (onUpdateBooks) {
        onUpdateBooks(prevBooks => prevBooks.map(b => {
          if (b.id === loanToReturn.bookId) {
            return {
              ...b,
              availableCopies: (b.availableCopies || 0) + 1
            };
          }
          return b;
        }));
      }

      if (onUpdateLoans) {
        onUpdateLoans(prevLoans => prevLoans.filter(l => l.id !== loanId));
      }

      if (showToast) {
        showToast(`Successfully returned "${loanToReturn.bookTitle}". Available copies incremented!`, 'success');
      }

      if (onAddSystemLog) {
        onAddSystemLog(`Physical book returned: "${loanToReturn.bookTitle}" (Book ID: ${loanToReturn.bookId}) returned by ${loanToReturn.memberName || 'Walk-in Client'} - timestamp recorded.`);
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to return book';
      if (showToast) showToast(message, 'error');
    }
  };

  // Combine Active Loans and Pending Pickups into a unified items list
  const combinedItems = useMemo(() => {
    const list: any[] = [];
    
    // Add active loans
    loans.forEach((loan) => {
      const dueDate = new Date(loan.dueDate);
      const diffTime = dueDate.getTime() - Date.now();
      const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const isOverdue = loan.isOverdue || daysRemaining < 0;

      list.push({
        id: loan.id,
        loanId: loan.id,
        bookId: loan.bookId,
        bookTitle: loan.bookTitle,
        memberName: loan.memberName || 'Guest User',
        memberId: loan.memberId || 'MEM-00000',
        memberPhone: "+254 7" + (loan.memberId ? loan.memberId.replace(/\D/g, '').padEnd(8, '4').substring(0, 8) : '23456789'),
        coverColor: loan.coverColor || 'bg-stone-300',
        coverImage: loan.coverImage,
        borrowType: loan.isDigital ? 'E-Book' : 'Physical',
        paymentMethod: loan.paymentMethod || 'Cash',
        amountPaid: loan.amountPaid || 150.00,
        borrowedDate: loan.borrowedDate,
        dueDate: loan.dueDate,
        daysRemaining: daysRemaining,
        isOverdue: isOverdue,
        status: isOverdue ? 'Overdue' : 'Borrowed',
        isPickup: false
      });
    });

    // Add pending pickups
    if (pickups && pickups.length > 0) {
      pickups.forEach((pickup) => {
        const expiresAt = new Date(pickup.expiresAt);
        const diffTime = expiresAt.getTime() - Date.now();
        const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const isOverdue = diffTime < 0;

        list.push({
          id: pickup.id,
          pickupCode: pickup.pickupCode,
          bookId: pickup.bookId,
          bookTitle: pickup.bookTitle,
          memberName: pickup.memberName || 'Guest User',
          memberId: pickup.memberId || 'MEM-00000',
          memberPhone: "+254 7" + (pickup.memberId ? pickup.memberId.replace(/\D/g, '').padEnd(8, '4').substring(0, 8) : '34567890'),
          coverColor: pickup.coverColor || 'bg-stone-300',
          coverImage: pickup.coverImage,
          borrowType: 'Physical',
          paymentMethod: pickup.paymentMethod || 'Mobile Money',
          amountPaid: pickup.amountPaid || 150.00,
          borrowedDate: new Date().toISOString(), // reserved now
          dueDate: pickup.expiresAt,
          daysRemaining: daysRemaining,
          isOverdue: isOverdue,
          status: 'Pending Pickup',
          isPickup: true
        });
      });
    }

    return list;
  }, [loans, pickups, tick]);

  // Apply search, filters, and sorting
  const processedItems = useMemo(() => {
    let list = [...combinedItems];

    // 1. Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((item) => {
        return (
          item.memberName.toLowerCase().includes(q) ||
          item.memberId.toLowerCase().includes(q) ||
          item.bookTitle.toLowerCase().includes(q)
        );
      });
    }

    // 2. Status filter
    if (statusFilter !== 'All') {
      list = list.filter((item) => item.status === statusFilter);
    }

    // 3. Borrow Type filter
    if (borrowTypeFilter !== 'All') {
      list = list.filter((item) => item.borrowType === borrowTypeFilter);
    }

    // 4. Sort
    list.sort((a, b) => {
      if (sortBy === 'days-remaining') {
        return a.daysRemaining - b.daysRemaining;
      } else if (sortBy === 'amount') {
        return b.amountPaid - a.amountPaid;
      } else if (sortBy === 'name') {
        return a.memberName.localeCompare(b.memberName);
      }
      return 0;
    });

    return list;
  }, [combinedItems, searchQuery, statusFilter, borrowTypeFilter, sortBy]);

  // Compute stats for current subset
  const stats = useMemo(() => {
    const totalItems = processedItems.length;
    const totalRevenue = processedItems.reduce((sum, item) => sum + item.amountPaid, 0);
    
    // Average days remaining for active borrowed loans (non-overdue, non-pickups)
    const activeLoans = processedItems.filter(item => !item.isPickup && !item.isOverdue && item.daysRemaining > 0);
    const avgDays = activeLoans.length > 0 
      ? Math.round(activeLoans.reduce((sum, item) => sum + item.daysRemaining, 0) / activeLoans.length)
      : 0;

    return { totalItems, totalRevenue, avgDays };
  }, [processedItems]);

  return (
    <div className={`bg-white border border-stone-200 rounded-2xl p-5 shadow-sm text-left relative ${isDisabled ? 'opacity-70' : ''}`} title={isDisabled ? tooltipText : undefined}>
      {isDisabled && (
        <div className="absolute top-2 right-2 bg-stone-100 text-stone-500 text-[9px] font-bold px-2 py-1 rounded flex items-center gap-1 z-10">
          <Lock className="w-3 h-3" />
          <span>{tooltipText || 'Read Only'}</span>
        </div>
      )}

      <div className="mb-4">
        <h3 className="text-base font-serif font-black text-stone-900">Books Outside Library Tracker</h3>
        <p className="text-xs text-stone-500">Live consolidated catalog monitoring, filtering, and return logging</p>
      </div>

      {/* Summary Stats Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="bg-[#FAF7F2] p-3 rounded-xl border border-stone-200/60 flex flex-col">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider font-mono">Subset Count</span>
          <span className="text-sm font-black text-stone-800">{stats.totalItems} records displayed</span>
        </div>
        <div className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-100 flex flex-col">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider font-mono">Subset Revenue</span>
          <span className="text-sm font-black text-emerald-800">KES {stats.totalRevenue.toLocaleString()}</span>
        </div>
        <div className="bg-[#FAF7F2] p-3 rounded-xl border border-stone-200/60 flex flex-col">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider font-mono">Avg Days Remaining</span>
          <span className="text-sm font-black text-stone-800">{stats.avgDays} days</span>
        </div>
      </div>

      {/* Control Bar: Search & Advanced Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between mb-4 bg-[#FAF7F2] p-3 rounded-xl border border-[#EAE3D5]/60">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-bold text-stone-400 uppercase tracking-wider text-[9px] font-mono">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-[#EAE3D5] rounded-lg px-2 py-1 text-xs font-semibold text-stone-700 focus:outline-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Pending Pickup">Pending Pickup</option>
              <option value="Borrowed">Borrowed</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>

          {/* Borrow Type Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-bold text-stone-400 uppercase tracking-wider text-[9px] font-mono">Type:</span>
            <select
              value={borrowTypeFilter}
              onChange={(e) => setBorrowTypeFilter(e.target.value)}
              className="bg-white border border-[#EAE3D5] rounded-lg px-2 py-1 text-xs font-semibold text-stone-700 focus:outline-none cursor-pointer"
            >
              <option value="All">All Types</option>
              <option value="Physical">Physical</option>
              <option value="E-Book">E-Book</option>
            </select>
          </div>

          {/* Sorting Selector */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-bold text-stone-400 uppercase tracking-wider text-[9px] font-mono">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-white border border-[#EAE3D5] rounded-lg px-2 py-1 text-xs font-semibold text-stone-700 focus:outline-none cursor-pointer"
            >
              <option value="days-remaining">Days Remaining</option>
              <option value="amount">Amount Paid</option>
              <option value="name">Borrower Name</option>
            </select>
          </div>
        </div>

        {/* Live Search */}
        <div className="relative w-full md:w-60">
          <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
          <input
            type="text"
            placeholder="Search Name, ID or Book..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 bg-white border border-[#EAE3D5] rounded-lg text-xs font-semibold focus:outline-none focus:border-[#C85A32] w-full"
          />
        </div>
      </div>

      {/* Unified Table View */}
      <div className="overflow-x-auto border border-[#EAE3D5] rounded-xl bg-white">
        {processedItems.length === 0 ? (
          <div className="text-center py-10 text-stone-400 text-xs font-medium italic">
            No loans match the active filters.
          </div>
        ) : (
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-[#FAF7F2] border-b border-[#EAE3D5]">
              <tr className="text-stone-500 uppercase tracking-wider text-[9px] font-extrabold">
                <th className="py-2.5 px-3">Cover</th>
                <th className="py-2.5 px-3">Borrower Details</th>
                <th className="py-2.5 px-3">Book details</th>
                <th className="py-2.5 px-3">Borrow Type</th>
                <th className="py-2.5 px-3">Payment</th>
                <th className="py-2.5 px-3">Amount</th>
                <th className="py-2.5 px-3">Borrow & Due Dates</th>
                <th className="py-2.5 px-3">Remaining Time</th>
                <th className="py-2.5 px-3">Status</th>
                {!isDisabled && <th className="py-2.5 px-3 text-center">Returned</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
              {processedItems.map((item) => {
                const bookData = books.find(b => b.id === item.bookId);
                const remainingText = item.daysRemaining < 0
                  ? `Overdue by ${Math.abs(item.daysRemaining)} days`
                  : `${item.daysRemaining} days left`;

                return (
                  <tr key={item.id} className={`hover:bg-stone-50/60 transition-colors ${item.isOverdue ? 'bg-rose-50/40' : ''}`}>
                    {/* Cover image */}
                    <td className="py-3 px-3">
                      {item.coverImage || bookData?.coverImage ? (
                        <img 
                          src={item.coverImage || bookData?.coverImage} 
                          alt={item.bookTitle} 
                          className="w-7 h-10 object-cover rounded shadow-sm border border-stone-200"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className={`w-7 h-10 rounded shadow-sm border border-stone-200 bg-gradient-to-br ${item.coverColor || 'from-stone-700 to-stone-900'} flex items-center justify-center p-0.5 text-[5px] font-black uppercase text-white/95 leading-none text-center`}>
                          <span className="line-clamp-2">{item.bookTitle}</span>
                        </div>
                      )}
                    </td>

                    {/* Borrower Details */}
                    <td className="py-3 px-3">
                      <div className="font-black text-stone-900 text-xs leading-tight">{item.memberName}</div>
                      <div className="text-[10px] text-stone-500 font-mono">ID: {item.memberId}</div>
                      <div className="text-[10px] text-stone-400 font-mono">{item.memberPhone}</div>
                    </td>

                    {/* Book Details */}
                    <td className="py-3 px-3">
                      <div className="font-bold text-stone-800 line-clamp-1 leading-tight">{item.bookTitle}</div>
                      <div className="font-mono text-[10px] text-[#C85A32]">ID: {item.bookId}</div>
                    </td>

                    {/* Borrow Type */}
                    <td className="py-3 px-3">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        item.borrowType === 'E-Book'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-stone-100 text-stone-700'
                      }`}>
                        {item.borrowType}
                      </span>
                    </td>

                    {/* Payment Method */}
                    <td className="py-3 px-3">
                      <span className="font-semibold text-stone-600">{item.paymentMethod}</span>
                    </td>

                    {/* Amount Paid */}
                    <td className="py-3 px-3 font-black text-stone-900">
                      KSh {item.amountPaid.toLocaleString()}
                    </td>

                    {/* Dates */}
                    <td className="py-3 px-3 text-[10px] text-stone-500 leading-normal">
                      <div>Borrowed: {new Date(item.borrowedDate).toLocaleDateString()}</div>
                      <div className="font-semibold text-stone-600">Due: {new Date(item.dueDate).toLocaleDateString()}</div>
                    </td>

                    {/* Days Remaining */}
                    <td className="py-3 px-3 font-mono text-[10px]">
                      <span className={item.isOverdue ? 'text-rose-600 font-black' : 'text-stone-700 font-bold'}>
                        {remainingText}
                      </span>
                    </td>

                    {/* Status badge */}
                    <td className="py-3 px-3">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                        item.status === 'Overdue'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : item.status === 'Pending Pickup'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-green-100 text-green-800 border border-green-200'
                      }`}>
                        {item.status}
                      </span>
                    </td>

                    {/* Returned checkbox */}
                    {!isDisabled && (
                      <td className="py-3 px-3 text-center">
                        {!item.isPickup ? (
                          <input 
                            type="checkbox" 
                            onChange={() => handleReturnBook(item.loanId)}
                            className="w-4 h-4 text-emerald-600 bg-stone-50 border-[#EAE3D5] rounded focus:ring-emerald-500 cursor-pointer"
                          />
                        ) : (
                          <span className="text-[10px] text-stone-400 italic">N/A</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ==========================================================================
   COMPONENT 2: LIBRARY MANAGER COMBINED ACTION PANEL
   ========================================================================== */
interface LibraryManagerCombinedActionPanelProps {
  books: Book[];
  loans: Loan[];
  pickups: PendingPickup[];
  onUpdateBooks: React.Dispatch<React.SetStateAction<Book[]>>;
  onUpdateLoans: React.Dispatch<React.SetStateAction<Loan[]>>;
  onUpdatePickups: React.Dispatch<React.SetStateAction<PendingPickup[]>>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onAddSystemLog: (log: string) => void;
  isDisabled?: boolean;
  tooltipText?: string;
  // The logged-in staff member's real backend id — required so the
  // confirmation is attributed to a real user on the PickupCode record.
  confirmedByUserId?: number;
}

export function LibraryManagerCombinedActionPanel({
  books, loans, pickups, onUpdateBooks, onUpdateLoans, onUpdatePickups,
  showToast, onAddSystemLog, isDisabled, tooltipText, confirmedByUserId
}: LibraryManagerCombinedActionPanelProps) {
  const [activeTab, setActiveTab] = useState<'walk-in' | 'pickup'>('walk-in');
  const [tick, setTick] = useState(0);

  // Walk-in form states
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('+254');
  const [bookSearch, setBookSearch] = useState('');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [mpesaNumber, setMpesaNumber] = useState('+254');
  const [paymentMethod, setPaymentMethod] = useState<'M-Pesa' | 'Cash'>('M-Pesa');
  const [amountReceived, setAmountReceived] = useState<number | ''>('');
  const [borrowDuration, setBorrowDuration] = useState<string>('3'); // days default
  const [customDays, setCustomDays] = useState<string>('5');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // Live countdown timer for pickups
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Searches matching books
  const searchedBooks = useMemo(() => {
    if (!bookSearch.trim()) return [];
    const query = bookSearch.toLowerCase().trim();
    return books.filter(b => 
      b.id.toLowerCase().includes(query) || 
      b.title.toLowerCase().includes(query)
    );
  }, [bookSearch, books]);

  // Duration in hours/days converter
  const calculatedDurationDays = useMemo(() => {
    if (borrowDuration === '12h') return 0.5;
    if (borrowDuration === 'custom') {
      return Math.max(1, parseInt(customDays) || 1);
    }
    return parseInt(borrowDuration) || 3;
  }, [borrowDuration, customDays]);

  // Calculate live total price
  const calculatedTotal = useMemo(() => {
    if (!selectedBook) return 0;
    const rate = selectedBook.discountPercentage > 0 
      ? selectedBook.price - (selectedBook.price * selectedBook.discountPercentage / 100)
      : selectedBook.price;
    return Math.round(rate * calculatedDurationDays);
  }, [selectedBook, calculatedDurationDays]);

  // Submit Walk-in form
  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;
    if (!clientName.trim()) {
      showToast('Please enter the client name first', 'error');
      return;
    }
    if (!selectedBook) {
      showToast('Please search and select a book first', 'error');
      return;
    }
    const phoneRegex = /^\+254\d{9}$/;
    if (!phoneRegex.test(clientPhone)) {
      showToast('Please enter a valid client phone number (+254XXXXXXXXX)', 'error');
      return;
    }
    if (paymentMethod === 'M-Pesa') {
      if (!phoneRegex.test(mpesaNumber)) {
        showToast('Please enter a valid M-Pesa number (+254XXXXXXXXX)', 'error');
        return;
      }
    } else {
      if (amountReceived === '' || amountReceived < calculatedTotal) {
        showToast(`Please enter amount received (at least KSh ${calculatedTotal})`, 'error');
        return;
      }
    }

    // Borrow limits (max 3 same title, max 10 total) are enforced by
    // the backend's real borrow record count — no need to duplicate
    // that logic here against locally-held loan data.

    try {
      // 1. Find the client's existing member account, or register a
      // new one on their first visit.
      let memberId: number;
      const existing = await findMemberByPhone(clientPhone);
      if (existing) {
        memberId = existing.id;
      } else {
        const registered = await registerWalkinMember(clientName.trim(), clientPhone);
        memberId = registered.userId;
      }

      // 2. Issue the borrow directly — handed over in person, so no
      // pickup-code step like an online member borrow has.
      const borrowDays = calculatedDurationDays;
      const borrow = await createBorrow(memberId, Number(selectedBook.id), borrowDays * 24, true);

      // 3. Record the payment against that borrow.
      await recordWalkinPayment(
        memberId,
        clientName.trim(),
        calculatedTotal,
        paymentMethod === 'M-Pesa' ? 'MPESA' : 'CASH',
        borrow.id,
        paymentMethod === 'M-Pesa' ? mpesaNumber : undefined
      );

      // Mirror the real stock decrement locally for a responsive UI.
      onUpdateBooks(prevBooks =>
        prevBooks.map(b => {
          if (b.id === selectedBook.id) {
            const total = b.totalCopies !== undefined ? b.totalCopies : 10;
            const currentAvail = b.availableCopies !== undefined ? b.availableCopies : total;
            return { ...b, availableCopies: Math.max(0, currentAvail - 1) };
          }
          return b;
        })
      );

      // Refetch the real staff-wide loans list rather than guess the
      // new loan's shape locally.
      const refreshedLoans = await fetchAllActiveLoans();
      onUpdateLoans(refreshedLoans);

      onAddSystemLog(`[Library Manager] Processed walk-in issue of "${selectedBook.title}" to client "${clientName.trim()}" via ${paymentMethod} (${calculatedTotal} KSh)`);
      showToast(`Success: Walk-in issue completed for "${selectedBook.title}"!`, 'success');

      // Reset Form
      setClientName('');
      setClientPhone('+254');
      setBookSearch('');
      setSelectedBook(null);
      setMpesaNumber('+254');
      setPaymentMethod('M-Pesa');
      setAmountReceived('');
      setBorrowDuration('3');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to process walk-in issue';
      showToast(message, 'error');
    }
  };

  // Group pending pickups by book title for list view
  const groupedPickups = useMemo(() => {
    const map: Record<string, { bookId: string; title: string; count: number; items: PendingPickup[] }> = {};
    pickups.forEach((pickup) => {
      if (!map[pickup.bookId]) {
        map[pickup.bookId] = {
          bookId: pickup.bookId,
          title: pickup.bookTitle,
          count: 0,
          items: []
        };
      }
      map[pickup.bookId].count++;
      map[pickup.bookId].items.push(pickup);
    });
    return Object.values(map);
  }, [pickups]);

  const [expandedPickupBookId, setExpandedPickupBookId] = useState<string | null>(null);
  const [confirmedPickupIds, setConfirmedPickupIds] = useState<Record<string, boolean>>({});

  const handleConfirmPickup = async (pickup: PendingPickup) => {
    if (isDisabled) return;

    if (confirmedByUserId == null) {
      showToast('You must be logged in as staff to confirm a pickup.', 'error');
      return;
    }

    // Set confirmed checklist row status
    setConfirmedPickupIds(prev => ({ ...prev, [pickup.id]: true }));

    try {
      // Borrow limits, expiry, and stock checks are all enforced by
      // the backend here — no need to duplicate that logic client-side.
      await confirmPickupCode(Number(pickup.id), confirmedByUserId);

      // Remove the confirmed pickup from the pending list. The book
      // catalogue and the member's own loans list will reflect the
      // real state next time each is fetched from the backend.
      onUpdatePickups(prev => prev.filter(p => p.id !== pickup.id));

      onAddSystemLog(`[Library Manager] Confirmed pickup of "${pickup.bookTitle}" using code ${pickup.pickupCode}`);
      showToast(`Success: Confirmed pickup for "${pickup.bookTitle}"!`, 'success');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to confirm pickup';
      showToast(message, 'error');
    } finally {
      setConfirmedPickupIds(prev => {
        const copy = { ...prev };
        delete copy[pickup.id];
        return copy;
      });
    }
  };

  return (
    <div className={`bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden relative ${isDisabled ? 'opacity-70' : ''}`} title={isDisabled ? tooltipText : undefined}>
      {isDisabled && (
        <div className="absolute top-2 right-2 bg-stone-100 text-stone-500 text-[9px] font-bold px-2 py-1 rounded flex items-center gap-1 z-10">
          <Lock className="w-3 h-3" />
          <span>{tooltipText || 'Read Only'}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-stone-100 bg-[#FAF7F2]">
        <button
          onClick={() => setActiveTab('walk-in')}
          className={`flex-1 py-3 text-xs font-serif font-black tracking-wide border-b-2 transition-all ${
            activeTab === 'walk-in' 
              ? 'border-[#C85A32] text-[#C85A32] bg-white' 
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          Walk-in Book Issuing
        </button>
        <button
          onClick={() => setActiveTab('pickup')}
          className={`flex-1 py-3 text-xs font-serif font-black tracking-wide border-b-2 transition-all ${
            activeTab === 'pickup' 
              ? 'border-[#C85A32] text-[#C85A32] bg-white' 
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          Pickup Code Confirmation
        </button>
      </div>

      <div className="p-5">
        {activeTab === 'walk-in' ? (
          /* TAB 1: WALK-IN ISSUE FORM */
          <form onSubmit={handleWalkInSubmit} className="space-y-4 text-left">
            <div>
              <h4 className="text-sm font-serif font-black text-stone-900 mb-1">Issue Walk-in Book</h4>
              <p className="text-xs text-stone-500 mb-4">Complete manual issuing for walk-in clients with instant cash/mobile ledgering</p>
            </div>

            {/* Client Name Input */}
            <div>
              <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Client Name *</label>
              <input
                type="text"
                required
                value={clientName}
                disabled={isDisabled}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Enter client's full name..."
                className="w-full px-3 py-2 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-xl focus:outline-none focus:border-[#C85A32] disabled:bg-stone-100 disabled:text-stone-400"
              />
            </div>

            {/* Client Phone — used to find or register their member
                account; required regardless of payment method. */}
            <div>
              <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Client Phone Number *</label>
              <input
                type="text"
                required
                value={clientPhone}
                disabled={isDisabled}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="+254712345678"
                className="w-full px-3 py-2 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-xl focus:outline-none focus:border-[#C85A32] disabled:bg-stone-100 disabled:text-stone-400"
              />
              <p className="text-[9px] text-stone-400 mt-1">Used to find their account, or register a new one on first visit.</p>
            </div>

            {/* Book Search Autocomplete */}
            <div className="relative">
              <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Search Catalog (Book ID or Title)</label>
              <div className="relative">
                <input
                  type="text"
                  value={bookSearch}
                  disabled={isDisabled}
                  onChange={(e) => {
                    setBookSearch(e.target.value);
                    setShowSearchDropdown(true);
                  }}
                  onFocus={() => setShowSearchDropdown(true)}
                  placeholder="Type book ID or title..."
                  className="w-full px-3 py-2 bg-white border border-[#EAE3D5] text-xs font-medium rounded-xl focus:outline-none focus:border-[#C85A32] disabled:bg-stone-100 disabled:text-stone-400"
                />
                <Search className="w-4 h-4 absolute right-3 top-2.5 text-stone-400" />
              </div>

              {/* Autocomplete Dropdown */}
              {showSearchDropdown && bookSearch.trim() && (
                <div className="absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg z-50 max-h-48 overflow-y-auto">
                  {searchedBooks.length === 0 ? (
                    <div className="p-3 text-xs text-stone-400">No books found matching query.</div>
                  ) : (
                    searchedBooks.map((b) => (
                      <button
                        type="button"
                        key={b.id}
                        onClick={() => {
                          setSelectedBook(b);
                          setBookSearch(b.title);
                          setShowSearchDropdown(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-stone-50 text-xs border-b border-stone-100 last:border-b-0 flex justify-between items-center"
                      >
                        <div>
                          <span className="font-mono text-[9px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded mr-2">{b.id}</span>
                          <span className="font-bold text-stone-800">{b.title}</span>
                        </div>
                        <span className="text-[10px] text-stone-500">In Stock: {b.availableCopies !== undefined ? b.availableCopies : 8}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Selected Book Quick Summary */}
            {selectedBook && (
              <div className="bg-[#FAF7F2] border border-[#EAE3D5] rounded-xl p-3 flex justify-between items-center text-xs animate-fadeIn">
                <div>
                  <span className="text-[9px] uppercase tracking-wider text-stone-400 font-bold">Selected Book Details</span>
                  <h5 className="font-serif font-black text-stone-900 mt-0.5">{selectedBook.title}</h5>
                  <p className="text-[10px] text-stone-500">By {selectedBook.author} • ID: <span className="font-mono text-stone-800 font-bold">{selectedBook.id}</span></p>
                </div>
                <div className="text-right">
                  <p className="text-stone-500 text-[10px]">In Stock: <span className="font-bold text-stone-800">{selectedBook.availableCopies !== undefined ? selectedBook.availableCopies : 8}</span></p>
                  <p className="font-bold text-[#C85A32] mt-0.5">Price: KSh {selectedBook.price}/day</p>
                </div>
              </div>
            )}

            {/* Payment Method Selector */}
            <div>
              <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1.5">Payment Method</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                  <input
                    type="radio"
                    name="payment_method"
                    value="M-Pesa"
                    checked={paymentMethod === 'M-Pesa'}
                    disabled={isDisabled}
                    onChange={() => setPaymentMethod('M-Pesa')}
                    className="accent-[#C85A32]"
                  />
                  <span>M-Pesa STK Push</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                  <input
                    type="radio"
                    name="payment_method"
                    value="Cash"
                    checked={paymentMethod === 'Cash'}
                    disabled={isDisabled}
                    onChange={() => setPaymentMethod('Cash')}
                    className="accent-[#C85A32]"
                  />
                  <span>Cash Payment Ledger</span>
                </label>
              </div>
            </div>

            {/* Amount / M-Pesa Input */}
            {paymentMethod === 'M-Pesa' ? (
              <div>
                <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Client M-Pesa Number</label>
                <input
                  type="text"
                  value={mpesaNumber}
                  disabled={isDisabled}
                  onChange={(e) => setMpesaNumber(e.target.value)}
                  placeholder="+254712345678"
                  className="w-full px-3 py-2 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-xl focus:outline-none focus:border-[#C85A32] disabled:bg-stone-100 disabled:text-stone-400"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Amount Received (KES)</label>
                <input
                  type="number"
                  value={amountReceived}
                  disabled={isDisabled}
                  onChange={(e) => setAmountReceived(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g. 500"
                  className="w-full px-3 py-2 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-xl focus:outline-none focus:border-[#C85A32] disabled:bg-stone-100 disabled:text-stone-400"
                />
              </div>
            )}

            {/* Borrow Duration Selector */}
            <div>
              <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Borrow Duration</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: '0.5', label: '12 Hours' },
                  { value: '1', label: '1 Day' },
                  { value: '2', label: '2 Days' },
                  { value: '3', label: '3 Days' },
                  { value: '7', label: '1 Week' },
                  { value: 'custom', label: 'Custom' },
                ].map((dur) => (
                  <button
                    type="button"
                    key={dur.value}
                    disabled={isDisabled}
                    onClick={() => setBorrowDuration(dur.value)}
                    className={`py-1.5 px-2 text-center text-xs font-bold rounded-lg border transition-all ${
                      borrowDuration === dur.value 
                        ? 'border-[#C85A32] bg-[#C85A32]/5 text-[#C85A32]' 
                        : 'border-[#EAE3D5] bg-white text-stone-600 hover:border-stone-400'
                    }`}
                  >
                    {dur.label}
                  </button>
                ))}
              </div>

              {borrowDuration === 'custom' && (
                <div className="mt-2.5 flex items-center gap-2 animate-fadeIn">
                  <span className="text-[10px] font-bold text-stone-500">Days:</span>
                  <input
                    type="number"
                    min="1"
                    value={customDays}
                    disabled={isDisabled}
                    onChange={(e) => setCustomDays(e.target.value)}
                    className="w-20 px-2.5 py-1 bg-white border border-[#EAE3D5] text-xs font-bold rounded-lg text-center focus:outline-[#C85A32]"
                  />
                </div>
              )}
            </div>

            {/* Calculated Total Card */}
            <div className="bg-[#FAF7F2] rounded-2xl p-4 border border-[#EAE3D5] flex justify-between items-center">
              <div>
                <span className="text-[10px] text-stone-400 uppercase font-black tracking-wider">Total Due Amount</span>
                <p className="text-[10px] text-stone-500 mt-0.5">Calculated based on selected duration ({calculatedDurationDays} {calculatedDurationDays === 1 ? 'day' : 'days'})</p>
              </div>
              <div className="text-right">
                <span className="text-xl font-serif font-black text-stone-900">KSh {calculatedTotal}</span>
                {paymentMethod === 'Cash' && amountReceived !== '' && amountReceived >= calculatedTotal && (
                  <p className="text-[9px] text-green-600 font-bold mt-1">Change: KSh {amountReceived - calculatedTotal}</p>
                )}
              </div>
            </div>

            {/* Issue Button */}
            <button
              type="submit"
              disabled={isDisabled || !selectedBook}
              className="w-full bg-stone-800 hover:bg-stone-900 text-amber-400 font-serif font-black py-3 rounded-xl text-xs tracking-wider transition-all shadow active:scale-[0.98] disabled:bg-stone-100 disabled:text-stone-400 disabled:shadow-none"
            >
              Process Book Issuance
            </button>
          </form>
        ) : (
          /* TAB 2: PICKUP CONFIRMATION LIST */
          <div className="text-left space-y-4">
            <div>
              <h4 className="text-sm font-serif font-black text-stone-900 mb-1">Awaiting Pickup Collections</h4>
              <p className="text-xs text-stone-500 mb-4">Confirm verified offline collection claims from members who paid online within the last 24h</p>
            </div>

            {groupedPickups.length === 0 ? (
              <div className="text-center py-10 text-stone-400 text-xs font-semibold">
                No pending physical collections waiting inside the 24-hour pickup window.
              </div>
            ) : (
              <div className="space-y-3">
                {groupedPickups.map((grp) => {
                  const isExpanded = expandedPickupBookId === grp.bookId;
                  return (
                    <div key={grp.bookId} className="border border-stone-200 rounded-xl overflow-hidden transition-all shadow-sm">
                      {/* Accordion Header */}
                      <button
                        onClick={() => setExpandedPickupBookId(isExpanded ? null : grp.bookId)}
                        className="w-full px-4 py-3 bg-stone-50 hover:bg-stone-100/50 flex justify-between items-center transition-all text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[9px] bg-amber-100 text-amber-800 font-black px-1.5 py-0.5 rounded">{grp.bookId}</span>
                          <span className="font-bold text-stone-800">{grp.title}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="bg-[#C85A32]/10 text-[#C85A32] font-black px-2 py-0.5 rounded-[6px] text-[10px]">
                            {grp.count} {grp.count === 1 ? 'pickup' : 'pickups'} pending
                          </span>
                          <ChevronRight className={`w-3.5 h-3.5 text-stone-400 transform transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                        </div>
                      </button>

                      {/* Accordion Body */}
                      {isExpanded && (
                        <div className="p-4 bg-white border-t border-stone-100 divide-y divide-stone-100">
                          {grp.items.map((item) => {
                            const isBeingConfirmed = !!confirmedPickupIds[item.id];
                            const remainingStr = formatRemainingTime(item.expiresAt);
                            
                            return (
                              <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between text-xs font-medium">
                                <div className="space-y-1">
                                  <p className="font-bold text-stone-900">{item.memberName || 'Unknown Member'}</p>
                                  <p className="text-[10px] text-stone-500 font-mono">
                                    Claim Code: <span className="font-bold text-stone-800 text-xs bg-stone-100 px-1.5 py-0.5 rounded select-all">{item.pickupCode}</span>
                                  </p>
                                  <p className="text-[10px] text-stone-400">
                                    Paid KSh {item.amountPaid} via M-Pesa • Expiring in: <span className="font-mono font-bold text-[#C85A32]">{remainingStr}</span>
                                  </p>
                                </div>
                                
                                <div className="flex items-center gap-2">
                                  {isBeingConfirmed ? (
                                    <span className="text-[10px] text-green-600 font-extrabold flex items-center gap-1">
                                      <Check className="w-3.5 h-3.5 animate-bounce" /> Confirmed!
                                    </span>
                                  ) : (
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        disabled={isDisabled}
                                        checked={false}
                                        onChange={() => handleConfirmPickup(item)}
                                        className="w-4.5 h-4.5 rounded text-[#C85A32] border-[#EAE3D5] focus:ring-[#C85A32] cursor-pointer"
                                      />
                                      <span className="text-[10px] text-stone-500 font-bold select-none">Confirm Collection</span>
                                    </label>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================================
   COMPONENT 3: LIBRARIAN NEW BOOK ENTRY MODAL / PANEL
   ========================================================================== */
interface LibrarianNewBookEntryProps {
  books: Book[];
  onAddBook: (newBook: Book) => void;
  onUpdateBook: (updatedBook: Book) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onAddSystemLog: (log: string) => void;
  isDisabled?: boolean;
  tooltipText?: string;
  libraryLayout?: {
    sections: { id: string; name: string }[];
    columns: { id: string; sectionId: string; name: string }[];
    rows: { id: string; columnId: string; name: string; bookId?: string }[];
  };
  onAssignBookToRow?: (bookId: string, sectionName: string, columnName: string, rowName: string) => void;
  onAddAuditLog?: (action: string, performedBy: string, target: string) => void;
}

export function LibrarianNewBookEntry({
  books,
  onAddBook,
  onUpdateBook,
  showToast,
  onAddSystemLog,
  isDisabled,
  tooltipText,
  libraryLayout = { sections: [], columns: [], rows: [] },
  onAssignBookToRow,
  onAddAuditLog
}: LibrarianNewBookEntryProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // New Title fields
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('');
  const [genre, setGenre] = useState('Fiction');
  const [publishedYear, setPublishedYear] = useState(new Date().getFullYear());
  const [isbn, setIsbn] = useState('');
  const [copies, setCopies] = useState<number>(5);
  const [eVersion, setEVersion] = useState(false);
  const [isPhysical, setIsPhysical] = useState(true);
  const [eBookUrl, setEBookUrl] = useState('');
  const [eBookFileName, setEBookFileName] = useState('');
  const [description, setDescription] = useState('');
  const [addedByName, setAddedByName] = useState('');

  // Real genres — the dropdown was previously a hardcoded list that
  // didn't match the actual seeded genre names, so lookups would have
  // silently failed against the real backend.
  const [realGenres, setRealGenres] = useState<{ id: number; name: string }[]>([]);
  useEffect(() => {
    fetchGenres()
      .then(setRealGenres)
      .catch(() => { /* non-fatal — submission will show an error if attempted */ });
  }, []);
  const [coverImage, setCoverImage] = useState('');
  const [showCoverPreview, setShowCoverPreview] = useState(false);

  // "Add Copies" vs "New Title" Mode
  const [selectedExistingBook, setSelectedExistingBook] = useState<Book | null>(null);

  // Cascading shelf states (by ID)
  const [selectedSecId, setSelectedSecId] = useState('');
  const [selectedColId, setSelectedColId] = useState('');
  const [selectedRowId, setSelectedRowId] = useState('');

  // Compute available options
  const columnOptions = useMemo(() => {
    return libraryLayout.columns.filter(c => c.sectionId === selectedSecId);
  }, [libraryLayout.columns, selectedSecId]);

  const rowOptions = useMemo(() => {
    return libraryLayout.rows.filter(r => {
      // Must belong to active column
      if (r.columnId !== selectedColId) return false;
      // Must be vacant, OR if adding copies to the current book, allow the row assigned to that book
      if (!r.bookId) return true;
      if (selectedExistingBook && r.bookId === selectedExistingBook.id) return true;
      return false;
    });
  }, [libraryLayout.rows, selectedColId, selectedExistingBook]);

  // Check if layout is physically full
  const hasVacantRowsInLayout = useMemo(() => {
    if (libraryLayout.rows.length === 0) return false;
    return libraryLayout.rows.some(r => !r.bookId || (selectedExistingBook && r.bookId === selectedExistingBook.id));
  }, [libraryLayout.rows, selectedExistingBook]);

  // When opening or mode shifting, dynamically select initial cascading values
  useEffect(() => {
    if (libraryLayout.sections.length > 0) {
      // Try to find a section that has vacant rows
      let defaultSec = libraryLayout.sections.find(s => {
        const cols = libraryLayout.columns.filter(c => c.sectionId === s.id);
        return cols.some(c => {
          const rows = libraryLayout.rows.filter(r => r.columnId === c.id);
          return rows.some(r => !r.bookId || (selectedExistingBook && r.bookId === selectedExistingBook.id));
        });
      }) || libraryLayout.sections[0];

      setSelectedSecId(defaultSec.id);

      const cols = libraryLayout.columns.filter(c => c.sectionId === defaultSec.id);
      if (cols.length > 0) {
        // Try to find column with vacant rows
        let defaultCol = cols.find(c => {
          const rows = libraryLayout.rows.filter(r => r.columnId === c.id);
          return rows.some(r => !r.bookId || (selectedExistingBook && r.bookId === selectedExistingBook.id));
        }) || cols[0];

        setSelectedColId(defaultCol.id);

        const rows = libraryLayout.rows.filter(r => r.columnId === defaultCol.id && (!r.bookId || (selectedExistingBook && r.bookId === selectedExistingBook.id)));
        if (rows.length > 0) {
          setSelectedRowId(rows[0].id);
        } else {
          setSelectedRowId('');
        }
      } else {
        setSelectedColId('');
        setSelectedRowId('');
      }
    }
  }, [libraryLayout, selectedExistingBook, isOpen]);

  const handleSectionChange = (secId: string) => {
    setSelectedSecId(secId);
    const cols = libraryLayout.columns.filter(c => c.sectionId === secId);
    if (cols.length > 0) {
      setSelectedColId(cols[0].id);
      const rows = libraryLayout.rows.filter(r => r.columnId === cols[0].id && (!r.bookId || (selectedExistingBook && r.bookId === selectedExistingBook.id)));
      if (rows.length > 0) {
        setSelectedRowId(rows[0].id);
      } else {
        setSelectedRowId('');
      }
    } else {
      setSelectedColId('');
      setSelectedRowId('');
    }
  };

  const handleColumnChange = (colId: string) => {
    setSelectedColId(colId);
    const rows = libraryLayout.rows.filter(r => r.columnId === colId && (!r.bookId || (selectedExistingBook && r.bookId === selectedExistingBook.id)));
    if (rows.length > 0) {
      setSelectedRowId(rows[0].id);
    } else {
      setSelectedRowId('');
    }
  };

  const matchedSuggestions = useMemo(() => {
    if (!titleInput.trim()) return [];
    const query = titleInput.toLowerCase().trim();
    return books.filter(b => b.title.toLowerCase().includes(query));
  }, [titleInput, books]);

  const handleAutocompleteSelect = (book: Book) => {
    setSelectedExistingBook(book);
    setTitleInput(book.title);
    setShowSuggestions(false);
  };

  const handleReset = () => {
    setTitleInput('');
    setAuthor('');
    setPublisher('');
    setGenre('Fiction');
    setPublishedYear(new Date().getFullYear());
    setIsbn('');
    setCopies(5);
    setEVersion(false);
    setIsPhysical(true);
    setEBookUrl('');
    setEBookFileName('');
    setDescription('');
    setAddedByName('');
    setSelectedExistingBook(null);
    setCoverImage('');
    setShowCoverPreview(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;

    if (!titleInput.trim()) {
      showToast('Book Name/Title is required', 'error');
      return;
    }

    if (!selectedExistingBook) {
      if (!author.trim()) {
        showToast('Author is required for a new title', 'error');
        return;
      }
      if (!addedByName.trim()) {
        showToast('Please enter who brought this book in', 'error');
        return;
      }
      if (!coverImage.trim()) {
        showToast('Cover Photo URL is required for new titles', 'error');
        return;
      }
    }

    if (!isPhysical && !eVersion) {
      showToast('Please select at least one format: Physical Copy or E-Version', 'error');
      return;
    }

    // Shelf row assignment is not yet wired to the real backend shelf
    // hierarchy — a book can still be added without a shelf placement
    // for now; the Library Layout panel will handle real placement
    // separately once that piece is built.

    try {
      if (selectedExistingBook) {
        // ADD COPIES MODE
        if (isPhysical && copies > 0) {
          const updatedBook = await addBookCopies(Number(selectedExistingBook.id), copies);
          onUpdateBook(updatedBook);
        }

        onAddSystemLog(`[Librarian] Added ${copies} cop${copies === 1 ? 'y' : 'ies'} to "${selectedExistingBook.title}"`);
        if (onAddAuditLog) {
          onAddAuditLog('Book Updated', 'Librarian', `${selectedExistingBook.title}`);
        }
        showToast(`Success: Added copies to "${selectedExistingBook.title}"!`, 'success');
      } else {
        // NEW TITLE MODE
        const matchedGenre = realGenres.find(g => g.name === genre);
        if (!matchedGenre) {
          showToast(`Could not find genre "${genre}" on the backend`, 'error');
          return;
        }

        const newBook = await createBookTitle(matchedGenre.id, {
          title: titleInput.trim(),
          author: author.trim(),
          isbn: isbn.trim() || undefined,
          publisher: publisher.trim() || undefined,
          yearOfPublication: Number(publishedYear) || undefined,
          totalCopies: isPhysical ? copies : 0,
          availableCopies: isPhysical ? copies : 0,
          eVersionAvailable: eVersion,
          isPhysicalAvailable: isPhysical,
          coverPhotoUrl: coverImage.trim() || undefined,
          eVersionUrl: eVersion ? eBookUrl.trim() || undefined : undefined,
          addedBy: addedByName.trim(),
        });

        onAddBook(newBook);

        onAddSystemLog(`[Librarian] Logged new pending title "${newBook.title}". Format: ${isPhysical ? 'Physical' : ''} ${eVersion ? 'E-Version' : ''}`);
        if (onAddAuditLog) {
          onAddAuditLog('Book Added', 'Librarian', `${newBook.title} (${isPhysical ? `${copies} physical copies` : ''} ${eVersion ? 'e-version' : ''})`);
        }
        showToast(`Success: Created new pending entry for "${newBook.title}"! Awaiting Finance pricing.`, 'success');
      }

      handleReset();
      setIsOpen(false);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to save book';
      showToast(message, 'error');
    }
  };

  return (
    <div className="relative text-left">
      <button
        onClick={() => {
          if (!isDisabled) {
            handleReset();
            setIsOpen(true);
          }
        }}
        disabled={isDisabled}
        className={`bg-stone-800 hover:bg-stone-900 text-amber-400 font-serif font-black py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all active:scale-95 disabled:bg-stone-200 disabled:text-stone-400`}
        title={isDisabled ? tooltipText : undefined}
      >
        <span>New Book Entry</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-stone-900/55 flex items-center justify-center p-4 z-[999] animate-fadeIn backdrop-blur-[2px]">
          <div className="bg-white border border-[#EAE3D5] rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="bg-[#FAF7F2] border-b border-[#EAE3D5] px-6 py-4 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-sm font-serif font-black text-stone-900">New Physical Book Arrival</h3>
                <p className="text-[10px] text-stone-500">Record inventory count, shelf catalog coordinates, and e-version availability</p>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center transition-all"
              >
                <X className="w-4 h-4 text-stone-600" />
              </button>
            </div>

            {/* Form Scroll Body */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
              
              {/* Autocomplete Search input */}
              <div className="relative">
                <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Book Name / Title</label>
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => {
                    setTitleInput(e.target.value);
                    setShowSuggestions(true);
                    if (selectedExistingBook && e.target.value !== selectedExistingBook.title) {
                      setSelectedExistingBook(null);
                    }
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Enter book title..."
                  className="w-full px-3 py-2 border border-[#EAE3D5] text-xs font-semibold rounded-xl focus:outline-none focus:border-[#C85A32]"
                  required
                />

                {/* Suggestions List */}
                {showSuggestions && titleInput.trim() && (
                  <div className="absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg z-50 max-h-36 overflow-y-auto">
                    {matchedSuggestions.map(s => (
                      <button
                        type="button"
                        key={s.id}
                        onClick={() => handleAutocompleteSelect(s)}
                        className="w-full text-left px-3 py-2 hover:bg-stone-50 text-xs border-b border-stone-100 flex justify-between items-center"
                      >
                        <div>
                          <span className="font-bold text-stone-800">{s.title}</span>
                          <p className="text-[10px] text-stone-400">By {s.author}</p>
                        </div>
                        <span className="text-[9px] font-bold bg-[#C85A32]/10 text-[#C85A32] px-1.5 py-0.5 rounded uppercase">Add Copies Mode</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Mode Alerts */}
              {selectedExistingBook ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[11px] text-amber-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-black uppercase tracking-wider text-[9px] text-amber-700 block">Inventory replenishment mode</span>
                    <p className="leading-normal">This book title is already in the system. The arrival forms will increment its total stock and update its shelf coordinates.</p>
                  </div>
                </div>
              ) : (
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-[11px] text-stone-700 flex items-start gap-2">
                  <Plus className="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-black uppercase tracking-wider text-[9px] text-stone-600 block">New title registration mode</span>
                    <p className="leading-normal">This is a new book title. Fill out its catalog specs to register it in the Finance pricing queue.</p>
                  </div>
                </div>
              )}

              {/* Format Selectors */}
              <div className="bg-stone-50 border border-[#EAE3D5] rounded-2xl p-4 space-y-3">
                <span className="block text-[10px] font-black text-stone-500 uppercase tracking-wider text-left">Book Format & Availability</span>
                <div className="flex flex-wrap gap-6 text-left">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-stone-700">
                    <input
                      type="checkbox"
                      checked={isPhysical}
                      onChange={(e) => setIsPhysical(e.target.checked)}
                      className="w-4.5 h-4.5 text-[#C85A32] border-[#EAE3D5] rounded focus:ring-[#C85A32]"
                    />
                    <span>Physical Copy</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-stone-700">
                    <input
                      type="checkbox"
                      checked={eVersion}
                      onChange={(e) => setEVersion(e.target.checked)}
                      className="w-4.5 h-4.5 text-[#C85A32] border-[#EAE3D5] rounded focus:ring-[#C85A32]"
                    />
                    <span>Digital E-Version</span>
                  </label>
                </div>
              </div>

              {/* Conditional fields if New Title */}
              {!selectedExistingBook && (
                <div className="grid grid-cols-2 gap-3 animate-fadeIn">
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Author Name</label>
                    <input
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="e.g. Walter Isaacson"
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Publisher</label>
                    <input
                      type="text"
                      value={publisher}
                      onChange={(e) => setPublisher(e.target.value)}
                      placeholder="e.g. Simon & Schuster"
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Genre</label>
                    <select
                      value={genre}
                      onChange={(e) => setGenre(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                    >
                      {realGenres.map(g => (
                        <option key={g.id} value={g.name}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Year of Publication</label>
                    <input
                      type="number"
                      value={publishedYear}
                      onChange={(e) => setPublishedYear(Number(e.target.value))}
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">ISBN Number</label>
                    <input
                      type="text"
                      value={isbn}
                      onChange={(e) => setIsbn(e.target.value)}
                      placeholder="e.g. 978-3-16-148410-0"
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Cover Photo URL</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={coverImage}
                        onChange={(e) => {
                          setCoverImage(e.target.value);
                          setShowCoverPreview(false);
                        }}
                        placeholder="e.g. https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=300"
                        className="flex-1 px-3 py-1.5 border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowCoverPreview(true)}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-xs font-bold transition-all active:scale-95"
                      >
                        Preview
                      </button>
                    </div>
                    {showCoverPreview && coverImage.trim() && (
                      <div className="mt-2.5 p-2 border border-[#EAE3D5] rounded-xl bg-stone-50 flex items-center gap-3 animate-fadeIn">
                        <img
                          src={coverImage}
                          alt="Cover Thumbnail Preview"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://placehold.co/120x180?text=Invalid+Image';
                          }}
                          className="w-12 h-16 object-cover rounded shadow border border-stone-200 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="text-[10px] text-stone-500 leading-normal text-left">
                          <span className="font-bold text-stone-700 block text-left">Cover Image Preview</span>
                          Aspect ratio: 3:4. Make sure this URL is publicly accessible.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Physical placement details block - only if isPhysical is checked */}
              {isPhysical && (
                <div className="space-y-4 border-t border-stone-100 pt-3 animate-fadeIn text-left">
                  <span className="block text-[10px] font-black text-stone-500 uppercase tracking-wider">Physical Inventory & Placement</span>

                  {/* Physical Inventory Warnings */}
                  {!hasVacantRowsInLayout && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-[11px] text-rose-800 font-bold">
                      Physical inventory full. Provision new shelves in the Layout Manager.
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Copies Arrived</label>
                      <input
                        type="number"
                        min="1"
                        value={copies}
                        onChange={(e) => setCopies(Math.max(1, Number(e.target.value)))}
                        className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                      />
                    </div>
                    
                    {/* Cascading Dropdown 1: Section */}
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Shelf Section</label>
                      <select
                        value={selectedSecId}
                        onChange={(e) => handleSectionChange(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                        required
                      >
                        {libraryLayout.sections.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Cascading Dropdown 2: Column */}
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Shelf Column</label>
                      <select
                        value={selectedColId}
                        onChange={(e) => handleColumnChange(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                        required
                      >
                        {columnOptions.length === 0 ? (
                          <option value="">No Columns Found</option>
                        ) : (
                          columnOptions.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))
                        )}
                      </select>
                    </div>

                    {/* Cascading Dropdown 3: Row */}
                    <div className="col-span-2">
                      <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Shelf Row (Vacant Only)</label>
                      <select
                        value={selectedRowId}
                        onChange={(e) => setSelectedRowId(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                        required
                      >
                        {rowOptions.length === 0 ? (
                          <option value="">No Vacant Rows Found</option>
                        ) : (
                          rowOptions.map(r => (
                            <option key={r.id} value={r.id}>{r.name}</option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Digital E-Version Asset setup block - only if eVersion is checked */}
              {eVersion && (
                <div className="bg-amber-50/40 border border-amber-200/60 rounded-2xl p-4 space-y-3.5 animate-fadeIn text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-amber-800 uppercase tracking-wider block">Digital E-Book Asset Setup</span>
                    <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded uppercase font-mono">E-Version</span>
                  </div>

                  <div className="space-y-3">
                    {/* Option 1: URL Link */}
                    <div>
                      <label className="block text-[9px] font-bold text-stone-500 uppercase tracking-wider mb-1">Enter Digital E-Book Link / URL</label>
                      <input
                        type="text"
                        value={eBookUrl}
                        onChange={(e) => setEBookUrl(e.target.value)}
                        placeholder="e.g. https://example.com/books/quantum_physics.pdf"
                        className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                      />
                    </div>

                    {/* Divider */}
                    <div className="flex items-center justify-center gap-2 text-[9px] text-stone-400 font-bold uppercase tracking-wider my-1">
                      <span className="h-px bg-stone-200 flex-1"></span>
                      <span>OR</span>
                      <span className="h-px bg-stone-200 flex-1"></span>
                    </div>

                    {/* Option 2: Browse Files / Drag & Drop */}
                    <div>
                      <label className="block text-[9px] font-bold text-stone-500 uppercase tracking-wider mb-1">Upload / Browse E-Book File</label>
                      <div 
                        onClick={() => document.getElementById('ebook-file-input')?.click()}
                        className="border-2 border-dashed border-stone-300 hover:border-[#C85A32] bg-white rounded-xl p-4 text-center cursor-pointer transition-colors"
                      >
                        <input
                          type="file"
                          id="ebook-file-input"
                          accept=".pdf,.epub,.mobi,.txt"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setEBookFileName(file.name);
                              setEBookUrl(URL.createObjectURL(file));
                              showToast(`Selected e-book file: ${file.name}`, 'info');
                            }
                          }}
                          className="hidden"
                        />
                        {eBookFileName ? (
                          <div className="flex items-center justify-center gap-2 text-stone-700 font-semibold text-xs">
                            <BookOpen className="w-5 h-5 text-[#C85A32]" />
                            <span className="truncate max-w-[220px]">{eBookFileName}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEBookFileName('');
                                setEBookUrl('');
                              }}
                              className="text-stone-400 hover:text-red-500 font-bold text-sm ml-1"
                            >
                              ×
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <span className="block text-xs font-bold text-stone-600">Click to browse or Drag & Drop E-Book</span>
                            <span className="block text-[9px] text-stone-400 font-medium">Supports PDF, EPUB, MOBI up to 25MB</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {!selectedExistingBook && (
                <div className="text-left">
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Added By *</label>
                  <input
                    type="text"
                    value={addedByName}
                    onChange={(e) => setAddedByName(e.target.value)}
                    placeholder="Name of the person who brought this book in"
                    className="w-full px-3 py-2 border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                  />
                </div>
              )}

              {!selectedExistingBook && (
                <div className="text-left">
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Book Summary/Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Summarize book themes..."
                    rows={2}
                    className="w-full px-3 py-2 border border-[#EAE3D5] text-xs rounded-lg focus:outline-none focus:border-[#C85A32]"
                  />
                </div>
              )}
            </form>

            {/* Footer Actions */}
            <div className="bg-[#FAF7F2] border-t border-[#EAE3D5] px-6 py-4 flex gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex-1 border border-[#EAE3D5] hover:bg-stone-50 text-stone-700 font-bold py-2 rounded-xl text-xs transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!hasVacantRowsInLayout}
                className="flex-1 bg-stone-800 hover:bg-stone-900 text-amber-400 font-serif font-black py-2 rounded-xl text-xs shadow-md transition-all active:scale-95 disabled:bg-stone-200 disabled:text-stone-400"
              >
                {selectedExistingBook ? 'Update Inventory' : 'Register in Pricing Queue'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   COMPONENT 4: FINANCE OFFICER CONSOLE
   ========================================================================== */
interface FinanceOfficerConsoleProps {
  books: Book[];
  onUpdateBooks: React.Dispatch<React.SetStateAction<Book[]>>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onAddSystemLog: (log: string) => void;
  transactions: any[];
  onUpdateTransactions: React.Dispatch<React.SetStateAction<any[]>>;
  isDisabled?: boolean;
  tooltipText?: string;
  defaultTab?: string;
  userDiscounts?: UserDiscount[];
  onUpdateUserDiscounts?: React.Dispatch<React.SetStateAction<UserDiscount[]>>;
  currentUserId?: number | null;
}

export function FinanceOfficerConsole({
  books,
  onUpdateBooks,
  showToast,
  onAddSystemLog,
  transactions,
  onUpdateTransactions,
  isDisabled,
  tooltipText,
  defaultTab,
  userDiscounts,
  onUpdateUserDiscounts,
  currentUserId
}: FinanceOfficerConsoleProps) {
  const [activeFinanceTab, setActiveFinanceTab] = useState<'queue' | 'prices' | 'manipulate' | 'discounts' | 'transactions'>(
    (defaultTab as any) || 'queue'
  );
  const [selectedQueueBook, setSelectedQueueBook] = useState<Book | null>(null);

  // Real genre list — needed to resolve a genre name to its backend
  // id when assigning a genre-wide discount.
  const [realGenres, setRealGenres] = useState<{ id: number; name: string }[]>([]);
  useEffect(() => {
    fetchGenres()
      .then(setRealGenres)
      .catch(() => { /* non-fatal — genre discount assignment will show an error if attempted */ });
  }, []);

  // Filter unpriced books
  const unpricedQueue = useMemo(() => {
    return books.filter(b => b.status === 'PENDING' || b.price === 0);
  }, [books]);

  // Price Assignment States
  const [pricingMode, setPricingMode] = useState<'standard' | 'genre' | 'book'>('book');
  const [borrowPrice, setBorrowPrice] = useState<string>('50');
  const [replacementPrice, setReplacementPrice] = useState<string>('1250');
  const [penaltyRate, setPenaltyRate] = useState<string>('50');
  const [genreRate, setGenreRate] = useState<string>('45');
  const [standardRate, setStandardRate] = useState<string>('40');

  // Price Manipulation inline states
  const [priceSearch, setPriceSearch] = useState('');
  const [inlinePriceMap, setInlinePriceMap] = useState<Record<string, number>>({});

  // Discount States
  const [discountType, setDiscountType] = useState<'book' | 'overall' | 'genre' | 'user'>('book');
  const [discountBookSearch, setDiscountBookSearch] = useState('');
  const [selectedDiscountBook, setSelectedDiscountBook] = useState<Book | null>(null);
  const [discountGenre, setDiscountGenre] = useState('Fiction');
  const [discountUserId, setDiscountUserId] = useState('');
  const [discountPercent, setDiscountPercent] = useState<string>('20');
  const [discountCopies, setDiscountCopies] = useState<string>('5');
  const [durationDays, setDurationDays] = useState<string>('3');
  const [durationHours, setDurationHours] = useState<string>('0');
  const [durationMinutes, setDurationMinutes] = useState<string>('0');
  const [discountShowDropdown, setDiscountShowDropdown] = useState(false);

  // User discount sub-states
  const [userDiscountTarget, setUserDiscountTarget] = useState<'book' | 'genre' | 'overall'>('overall');
  const [userDiscountBookSearch, setUserDiscountBookSearch] = useState('');
  const [selectedUserDiscountBook, setSelectedUserDiscountBook] = useState<Book | null>(null);
  const [userDiscountGenre, setUserDiscountGenre] = useState('Fiction');
  const [userDiscountShowDropdown, setUserDiscountShowDropdown] = useState(false);

  // Live countdown update ticker
  const [discountTick, setDiscountTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      setDiscountTick(t => t + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const userDiscountMatchedBooks = useMemo(() => {
    if (!userDiscountBookSearch.trim()) return [];
    const q = userDiscountBookSearch.toLowerCase().trim();
    return books.filter(b => b.title.toLowerCase().includes(q));
  }, [userDiscountBookSearch, books]);

  // Saved inline success indicators
  const [recentSavedBooks, setRecentSavedBooks] = useState<Record<string, boolean>>({});

  const triggerInlineSave = (book: Book, type: 'price' | 'penalty', value: number) => {
    if (isDisabled) return;
    if (isNaN(value) || value < 0) {
      showToast(`Invalid rate value: rate must be 0 or greater`, 'error');
      return;
    }

    const currentPrice = type === 'price' ? value : (inlinePriceMap[book.id] !== undefined ? inlinePriceMap[book.id] : book.price);
    const defaultPenalty = book.penaltyRate !== undefined ? book.penaltyRate : 50;
    const currentPenalty = type === 'penalty' ? value : (inlinePenaltyMap[book.id] !== undefined ? inlinePenaltyMap[book.id] : defaultPenalty);

    const hasPriceChanged = currentPrice !== book.price;
    const hasPenaltyChanged = currentPenalty !== defaultPenalty;

    if (!hasPriceChanged && !hasPenaltyChanged) return;

    onUpdateBooks(prev => 
      prev.map(b => b.id === book.id ? { ...b, price: currentPrice, penaltyRate: currentPenalty } : b)
    );

    let logMsg = `[Finance] Inline adjusted rates for "${book.title}":`;
    if (hasPriceChanged) logMsg += ` price to KSh ${currentPrice}/day;`;
    if (hasPenaltyChanged) logMsg += ` penalty to KSh ${currentPenalty}/day;`;

    onAddSystemLog(logMsg);
    
    // Set success indicator
    setRecentSavedBooks(prev => ({ ...prev, [book.id]: true }));
    setTimeout(() => {
      setRecentSavedBooks(prev => ({ ...prev, [book.id]: false }));
    }, 2000);
  };

  // Transactions list sort state
  const [txFilter, setTxFilter] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [txStartDate, setTxStartDate] = useState('');
  const [txEndDate, setTxEndDate] = useState('');
  const [txSortBy, setTxSortBy] = useState<'newest' | 'oldest' | 'amount-high' | 'amount-low'>('newest');

  // Match suggestions for discount book autocomplete
  const discountMatchedBooks = useMemo(() => {
    if (!discountBookSearch.trim()) return [];
    const q = discountBookSearch.toLowerCase().trim();
    return books.filter(b => b.title.toLowerCase().includes(q));
  }, [discountBookSearch, books]);

  // Handle price assignment save
  const handleSavePrices = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;
    if (!selectedQueueBook) {
      showToast('No book selected for pricing', 'error');
      return;
    }

    let finalPrice = 50;
    let finalReplacement = 1250;
    let finalPenalty = 50;

    if (pricingMode === 'book') {
      finalPrice = Number(borrowPrice) || 50;
      finalReplacement = Number(replacementPrice) || finalPrice * 25;
      finalPenalty = Number(penaltyRate) || finalPrice;
    } else if (pricingMode === 'genre') {
      finalPrice = Number(genreRate) || 45;
      finalReplacement = Number(replacementPrice) || finalPrice * 25;
      finalPenalty = finalPrice;
    } else {
      finalPrice = Number(standardRate) || 40;
      finalReplacement = finalPrice * 25;
      finalPenalty = finalPrice;
    }

    try {
      // Real backend call — this is also what flips the book from
      // PENDING to ACTIVE, making it visible to members for real.
      const updatedBook = await setBookPrice(
        Number(selectedQueueBook.id),
        finalPrice,
        finalReplacement,
        finalPenalty
      );

      onUpdateBooks(prev =>
        prev.map(b => (b.id === updatedBook.id ? updatedBook : b))
      );

      onAddSystemLog(`[Finance] Set pricing on "${selectedQueueBook.title}" (KSh ${finalPrice}/day) using mode: ${pricingMode.toUpperCase()}. Activated catalog listing.`);
      showToast(`Success: Pricing assigned. "${selectedQueueBook.title}" is now ACTIVE!`, 'success');

      setSelectedQueueBook(null);
      setActiveFinanceTab('queue');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to save pricing';
      showToast(message, 'error');
    }
  };

  // Inline pricing and penalties states/handlers
  const [inlinePenaltyMap, setInlinePenaltyMap] = useState<Record<string, number>>({});

  const handleInlinePriceChange = (bookId: string, value: number) => {
    if (isDisabled) return;
    setInlinePriceMap(prev => ({ ...prev, [bookId]: value }));
  };

  const handleInlinePenaltyChange = (bookId: string, value: number) => {
    if (isDisabled) return;
    setInlinePenaltyMap(prev => ({ ...prev, [bookId]: value }));
  };

  const handleSaveInlineRates = async (book: Book) => {
    if (isDisabled) return;
    const newPrice = inlinePriceMap[book.id] !== undefined ? inlinePriceMap[book.id] : book.price;
    const defaultPenalty = book.penaltyRate !== undefined ? book.penaltyRate : 50;
    const newPenalty = inlinePenaltyMap[book.id] !== undefined ? inlinePenaltyMap[book.id] : defaultPenalty;

    const hasPriceChanged = newPrice !== book.price;
    const hasPenaltyChanged = newPenalty !== defaultPenalty;

    if (!hasPriceChanged && !hasPenaltyChanged) return;

    try {
      const updatedBook = await setBookPrice(
        Number(book.id),
        newPrice,
        book.replacementPrice ?? newPrice * 25,
        newPenalty
      );

      onUpdateBooks(prev =>
        prev.map(b => (b.id === updatedBook.id ? updatedBook : b))
      );

      let logMsg = `[Finance] Manually adjusted rates for "${book.title}":`;
      if (hasPriceChanged) logMsg += ` price from KSh ${book.price} to KSh ${newPrice}/day;`;
      if (hasPenaltyChanged) logMsg += ` penalty from KSh ${defaultPenalty} to KSh ${newPenalty}/day;`;

      onAddSystemLog(logMsg);
      showToast(`Successfully saved rates for "${book.title}"!`, 'success');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to save rates';
      showToast(message, 'error');
    }
  };

  // Discount assignment handler
  const handleAssignDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;

    if (currentUserId == null) {
      showToast('You must be logged in to assign a discount.', 'error');
      return;
    }

    const pct = Number(discountPercent) || 20;
    const maxCopies = Number(discountCopies) || 5;
    const dDays = Number(durationDays) || 0;
    const dHours = Number(durationHours) || 0;
    const dMins = Number(durationMinutes) || 0;
    const expiryDateStr = new Date(
      Date.now() + (dDays * 24 * 3600 + dHours * 3600 + dMins * 60) * 1000
    ).toLocaleString();

    try {
      if (discountType === 'book') {
        if (!selectedDiscountBook) {
          showToast('Please search and select a specific book first', 'error');
          return;
        }
        await createDiscount('BOOK', Number(selectedDiscountBook.id), pct, maxCopies, dDays, dHours, dMins, currentUserId);
        onAddSystemLog(`[Finance] Created promo discount of ${pct}% for book "${selectedDiscountBook.title}" (Limit: ${maxCopies} copies, Expires: ${expiryDateStr})`);
        showToast(`Promo Active: "${selectedDiscountBook.title}" discounted at ${pct}%. Expires: ${expiryDateStr}`, 'success');
      } else if (discountType === 'genre') {
        const genre = realGenres.find(g => g.name === discountGenre);
        if (!genre) {
          showToast(`Could not find genre "${discountGenre}" on the backend`, 'error');
          return;
        }
        await createDiscount('GENRE', genre.id, pct, maxCopies, dDays, dHours, dMins, currentUserId);
        onAddSystemLog(`[Finance] Created genre-wide discount of ${pct}% for all books in "${discountGenre}" (Expires: ${expiryDateStr})`);
        showToast(`Genre Promo Active: All "${discountGenre}" books discounted at ${pct}%. Expires: ${expiryDateStr}`, 'success');
      } else if (discountType === 'user') {
        const memberIdNum = Number(discountUserId);
        if (!discountUserId.trim() || isNaN(memberIdNum)) {
          showToast('Please enter a valid numeric member ID', 'error');
          return;
        }
        await createDiscount('MEMBER', memberIdNum, pct, maxCopies, dDays, dHours, dMins, currentUserId);
        onAddSystemLog(`[Finance] Created user loyalty discount of ${pct}% for Member ID ${memberIdNum} (Expires: ${expiryDateStr})`);
        showToast(`User Discount Active: Member ${memberIdNum} granted ${pct}% reduction! Expires: ${expiryDateStr}`, 'success');
      } else {
        // Overall discount — no target id needed.
        await createDiscount('OVERALL', undefined, pct, maxCopies, dDays, dHours, dMins, currentUserId);
        onAddSystemLog(`[Finance] Applied overall promo discount of ${pct}% to ALL books in store (Expires: ${expiryDateStr})`);
        showToast(`Overall Active: Entire catalog discounted at ${pct}%! Expires: ${expiryDateStr}`, 'success');
      }

      // Refresh the book catalogue so any book-level discount snapshot
      // fields (used elsewhere in the UI) reflect the real backend state.
      const refreshedBooks = await fetchAllBooksAdmin();
      onUpdateBooks(refreshedBooks);

      // Reset Form
      setDiscountBookSearch('');
      setSelectedDiscountBook(null);
      setUserDiscountBookSearch('');
      setSelectedUserDiscountBook(null);
      setDiscountUserId('');
      setDiscountPercent('20');
      setDiscountCopies('5');
      setDurationDays('3');
      setDurationHours('0');
      setDurationMinutes('0');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to assign discount';
      showToast(message, 'error');
    }
  };

  const booksWithDiscounts = useMemo(() => {
    return books.filter(b => b.discountPercentage > 0);
  }, [books]);


  // Filter and sort transactions based on date filter (Daily/Weekly/Monthly or Date range) and sort state
  const filteredTransactions = useMemo(() => {
    let result = [...transactions];

    // Apply date range if set, otherwise apply standard txFilter
    if (txStartDate || txEndDate) {
      if (txStartDate) {
        const start = new Date(txStartDate).getTime();
        result = result.filter(tx => new Date(tx.date).getTime() >= start);
      }
      if (txEndDate) {
        // Set end of day for end date to make it inclusive
        const end = new Date(txEndDate).setHours(23, 59, 59, 999);
        result = result.filter(tx => new Date(tx.date).getTime() <= end);
      }
    } else {
      const now = Date.now();
      let limitMs = 24 * 3600 * 1000; // Daily
      if (txFilter === 'weekly') limitMs = 7 * 24 * 3600 * 1000;
      if (txFilter === 'monthly') limitMs = 30 * 24 * 3600 * 1000;
      result = result.filter(tx => (now - new Date(tx.date).getTime()) <= limitMs);
    }

    // Apply Sorting
    result.sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      if (txSortBy === 'newest') return timeB - timeA;
      if (txSortBy === 'oldest') return timeA - timeB;
      if (txSortBy === 'amount-high') return b.amount - a.amount;
      if (txSortBy === 'amount-low') return a.amount - b.amount;
      return 0;
    });

    return result;
  }, [transactions, txFilter, txStartDate, txEndDate, txSortBy]);

  // Running Total of displayed transactions
  const txRunningTotal = useMemo(() => {
    return filteredTransactions.reduce((acc, tx) => acc + tx.amount, 0);
  }, [filteredTransactions]);

  return (
    <div className={`bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden text-left relative ${isDisabled ? 'opacity-70' : ''}`} title={isDisabled ? tooltipText : undefined}>
      {isDisabled && (
        <div className="absolute top-2 right-2 bg-stone-100 text-stone-500 text-[9px] font-bold px-2 py-1 rounded flex items-center gap-1 z-10">
          <Lock className="w-3 h-3" />
          <span>{tooltipText || 'Read Only'}</span>
        </div>
      )}

      {/* Mini Tabs */}
      <div className="flex border-b border-stone-100 bg-[#FAF7F2] text-xs font-serif font-black overflow-x-auto">
        {[
          { key: 'queue', label: `Unpriced Queue (${unpricedQueue.length})` },
          { key: 'prices', label: 'Assign Pricing' },
          { key: 'manipulate', label: 'Price List' },
          { key: 'discounts', label: 'Manage Discounts' },
          { key: 'transactions', label: 'Recent Ledger' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveFinanceTab(tab.key as any)}
            className={`py-3 px-4 whitespace-nowrap border-b-2 transition-all ${
              activeFinanceTab === tab.key 
                ? 'border-[#C85A32] text-[#C85A32] bg-white' 
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-5">
        {activeFinanceTab === 'queue' && (
          /* PANEL 1: UNPRICED BOOKS QUEUE */
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-serif font-black text-stone-900 mb-1">Pending Book Pricing Queue</h4>
              <p className="text-xs text-stone-500">Unpriced arrivals waiting for pricing metrics assignment to launch them into catalog search availability.</p>
            </div>

            <div className="overflow-x-auto">
              {unpricedQueue.length === 0 ? (
                <div className="text-center py-8 text-stone-400 text-xs font-semibold">
                  Excellent! The pending unpriced books queue is completely empty.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-100 text-stone-400 uppercase tracking-wider text-[9px] font-bold">
                      <th className="py-2.5">Book ID</th>
                      <th className="py-2.5">Book Title</th>
                      <th className="py-2.5">Genre</th>
                      <th className="py-2.5">Arrival Qty</th>
                      <th className="py-2.5">Shelf Location</th>
                      <th className="py-2.5">Logged At</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50 font-medium">
                    {unpricedQueue.map((b) => (
                      <tr key={b.id} className="hover:bg-stone-50">
                        <td className="py-3 font-mono text-[#C85A32] font-bold">{b.id}</td>
                        <td className="py-3 font-bold text-stone-800">{b.title}</td>
                        <td className="py-3 text-stone-500">{b.genre}</td>
                        <td className="py-3 text-stone-700 font-bold">{b.totalCopies !== undefined ? b.totalCopies : 5} copies</td>
                        <td className="py-3 text-stone-500 text-[10px]">{b.shelf_section || 'N/A'} → {b.shelf_column || 'N/A'} → {b.shelf_row || 'N/A'}</td>
                        <td className="py-3 text-stone-400 text-[10px]">{b.addedAt ? new Date(b.addedAt).toLocaleDateString() : 'Just now'}</td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            disabled={isDisabled}
                            onClick={() => {
                              setSelectedQueueBook(b);
                              setActiveFinanceTab('prices');
                            }}
                            className="bg-stone-800 hover:bg-stone-950 text-amber-400 font-serif font-black py-1 px-2.5 rounded text-[10px] transition-all disabled:bg-stone-100 disabled:text-stone-400"
                          >
                            Set Pricing
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeFinanceTab === 'prices' && (
          /* PANEL 2: PRICE ASSIGNMENT FORM */
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-serif font-black text-stone-900 mb-1">Set Book Capitalization Specs</h4>
              <p className="text-xs text-stone-500">Configure book borrow fees, asset evaluation replacement prices, and daily breach fine penalty rates.</p>
            </div>

            {selectedQueueBook ? (
              <div className="bg-[#FAF7F2] border border-[#EAE3D5] rounded-xl p-3 text-xs mb-3 flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-stone-400 uppercase font-bold block">Assigning Prices for:</span>
                  <h5 className="font-serif font-black text-[#C85A32] mt-0.5">{selectedQueueBook.title}</h5>
                  <p className="text-[10px] text-stone-500">By {selectedQueueBook.author} • Genre: <span className="font-semibold">{selectedQueueBook.genre}</span></p>
                  <p className="text-[10px] text-stone-600 font-bold mt-1.5 flex items-center gap-1 bg-amber-50 border border-amber-200/60 rounded px-2 py-0.5 w-fit">
                    Shelf Location: {selectedQueueBook.shelf_section || 'N/A'} → {selectedQueueBook.shelf_column || 'N/A'} → {selectedQueueBook.shelf_row || 'N/A'}
                  </p>
                </div>
                <button 
                  onClick={() => setSelectedQueueBook(null)}
                  className="text-[10px] text-[#C85A32] font-bold hover:underline shrink-0"
                >
                  Clear Selection
                </button>
              </div>
            ) : (
              <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl">
                Please go to the <button onClick={() => setActiveFinanceTab('queue')} className="font-bold underline text-[#C85A32]">Unpriced Queue</button> and click "Set Pricing" on a pending book to load it into this editor.
              </div>
            )}

            <form onSubmit={handleSavePrices} className="space-y-4">
              {/* Pricing Mode Radio Selector */}
              <div>
                <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-2">Pricing Strategy Mode</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { key: 'book', label: 'Title Specific' },
                    { key: 'genre', label: 'Genre Default' },
                    { key: 'standard', label: 'Global Standard' },
                  ].map((mode) => (
                    <button
                      type="button"
                      key={mode.key}
                      disabled={isDisabled}
                      onClick={() => setPricingMode(mode.key as any)}
                      className={`py-2 px-3 text-center text-xs font-bold rounded-xl border transition-all ${
                        pricingMode === mode.key 
                          ? 'border-[#C85A32] bg-[#C85A32]/5 text-[#C85A32]' 
                          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Strategy Fields */}
              {pricingMode === 'book' && (
                <div className="grid grid-cols-3 gap-3 animate-fadeIn">
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Borrow Fee (KSh/day)</label>
                    <input
                      type="number"
                      value={borrowPrice}
                      disabled={isDisabled}
                      onChange={(e) => setBorrowPrice(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Asset Value (KSh)</label>
                    <input
                      type="number"
                      value={replacementPrice}
                      disabled={isDisabled}
                      onChange={(e) => setReplacementPrice(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Penalty (KSh/day)</label>
                    <input
                      type="number"
                      value={penaltyRate}
                      disabled={isDisabled}
                      onChange={(e) => setPenaltyRate(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      required
                    />
                  </div>
                </div>
              )}

              {pricingMode === 'genre' && (
                <div className="grid grid-cols-2 gap-3 animate-fadeIn">
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Genre Daily Rate (KSh/day)</label>
                    <input
                      type="number"
                      value={genreRate}
                      disabled={isDisabled}
                      onChange={(e) => setGenreRate(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Asset Replacement Price (KSh)</label>
                    <input
                      type="number"
                      value={replacementPrice}
                      disabled={isDisabled}
                      onChange={(e) => setReplacementPrice(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      required
                    />
                  </div>
                </div>
              )}

              {pricingMode === 'standard' && (
                <div className="grid grid-cols-1 gap-3 animate-fadeIn">
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Base Global Borrow Rate (KSh/day)</label>
                    <input
                      type="number"
                      value={standardRate}
                      disabled={isDisabled}
                      onChange={(e) => setStandardRate(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      required
                    />
                    <p className="text-[10px] text-stone-400 mt-1">Saves immediately as active for any pending title with replacement price auto-calculated as rate × 25.</p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isDisabled || !selectedQueueBook}
                className="w-full bg-stone-800 hover:bg-stone-950 text-amber-400 font-serif font-black py-2.5 rounded-xl text-xs shadow-md transition-all active:scale-95 disabled:bg-stone-100 disabled:text-stone-400 disabled:shadow-none"
              >
                Confirm Pricing
              </button>
            </form>
          </div>
        )}

        {activeFinanceTab === 'manipulate' && (
          /* PANEL 3: PRICE MANIPULATION (SEARCHABLE LIST, INLINE EDIT) */
          <div className="space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <div>
                <h4 className="text-sm font-serif font-black text-stone-900 mb-1">Active Catalog Price Sheets</h4>
                <p className="text-xs text-stone-500">Quick-edit any live borrow fee price directly from this index sheet.</p>
              </div>
              
              {/* Search bar */}
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  value={priceSearch}
                  disabled={isDisabled}
                  onChange={(e) => setPriceSearch(e.target.value)}
                  placeholder="Filter by title, genre..."
                  className="w-full pl-8 pr-3 py-1.5 border border-[#EAE3D5] text-xs font-medium rounded-lg focus:outline-none focus:border-[#C85A32]"
                />
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-stone-400" />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-semibold">
                <thead>
                  <tr className="border-b border-stone-100 text-stone-400 uppercase tracking-wider text-[9px] font-bold">
                    <th className="py-2.5">Book ID</th>
                    <th className="py-2.5">Title</th>
                    <th className="py-2.5">Genre</th>
                    <th className="py-2.5">In Stock</th>
                    <th className="py-2.5">Shelf Location</th>
                    <th className="py-2.5">Lending Rate</th>
                    <th className="py-2.5">Penalty Rate</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50">
                  {books
                    .filter(b => b.status !== 'PENDING' && (
                      b.title.toLowerCase().includes(priceSearch.toLowerCase()) ||
                      b.genre.toLowerCase().includes(priceSearch.toLowerCase()) ||
                      b.id.toLowerCase().includes(priceSearch.toLowerCase())
                    ))
                    .map((b) => {
                      const currentPrice = inlinePriceMap[b.id] !== undefined ? inlinePriceMap[b.id] : b.price;
                      const defaultPenalty = b.penaltyRate !== undefined ? b.penaltyRate : 50;
                      const currentPenalty = inlinePenaltyMap[b.id] !== undefined ? inlinePenaltyMap[b.id] : defaultPenalty;
                      
                      const hasChanged = currentPrice !== b.price || currentPenalty !== defaultPenalty;

                      return (
                        <tr key={b.id} className="hover:bg-stone-50">
                          <td className="py-3 font-mono text-[#C85A32] font-black">{b.id}</td>
                          <td className="py-3 text-stone-900">{b.title}</td>
                          <td className="py-3 text-stone-500 font-medium">{b.genre}</td>
                          <td className="py-3 text-stone-600 font-mono text-[11px]">{b.availableCopies !== undefined ? b.availableCopies : 8} copies</td>
                          <td className="py-3 text-stone-500 text-[10px] font-mono">{b.shelf_section || 'N/A'} → {b.shelf_column || 'N/A'} → {b.shelf_row || 'N/A'}</td>
                          
                          {/* Inline Lending Rate Input */}
                          <td className="py-3">
                            <div className="flex items-center gap-1 font-mono">
                              <span className="text-stone-400 text-[10px]">KSh</span>
                              <input
                                type="number"
                                value={currentPrice}
                                disabled={isDisabled}
                                onChange={(e) => handleInlinePriceChange(b.id, Number(e.target.value))}
                                className="w-14 px-1.5 py-0.5 border border-stone-200 text-xs rounded text-center font-bold focus:outline-none focus:border-[#C85A32]"
                              />
                            </div>
                          </td>

                          {/* Inline Penalty Rate Input */}
                          <td className="py-3">
                            <div className="flex items-center gap-1 font-mono">
                              <span className="text-stone-400 text-[10px]">KSh</span>
                              <input
                                type="number"
                                value={currentPenalty}
                                disabled={isDisabled}
                                onChange={(e) => handleInlinePenaltyChange(b.id, Number(e.target.value))}
                                className="w-14 px-1.5 py-0.5 border border-stone-200 text-xs rounded text-center font-bold focus:outline-none focus:border-[#C85A32]"
                              />
                            </div>
                          </td>

                          <td className="py-3 text-right">
                            <button
                              onClick={() => handleSaveInlineRates(b)}
                              disabled={isDisabled || !hasChanged}
                              className="bg-stone-800 hover:bg-stone-900 text-amber-400 text-[10px] font-serif font-black px-2.5 py-1 rounded-lg transition-all disabled:bg-stone-100 disabled:text-stone-300"
                            >
                              Save
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeFinanceTab === 'discounts' && (
          /* PANEL 4: DISCOUNT ASSIGNMENT */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <form onSubmit={handleAssignDiscount} className="space-y-4">
            <div>
              <h4 className="text-sm font-serif font-black text-stone-900 mb-1">Create Promotional Fee Reductions</h4>
              <p className="text-xs text-stone-500">Configure target-specific discount percentages with automated volume triggers and strict durations.</p>
            </div>

            {discountType === 'user' ? (
              /* Dynamic Custom Order for By User Discount Assignment */
              <div className="space-y-4 border border-stone-200/60 rounded-xl p-4 bg-[#FAF7F2]">
                {/* 1. User ID Field */}
                <div>
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1 font-mono text-[#C85A32]">1. TARGET USER ID</label>
                  <input
                    type="text"
                    value={discountUserId}
                    disabled={isDisabled}
                    onChange={(e) => setDiscountUserId(e.target.value)}
                    placeholder="e.g. 4 (real member ID)"
                    className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                  />
                </div>

                {/* 2. Target Selector & Fields */}
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">2. TARGET SCOPE (Specific Book / By Genre / Overall)</label>
                    <select
                      value={userDiscountTarget}
                      disabled={isDisabled}
                      onChange={(e) => {
                        setUserDiscountTarget(e.target.value as any);
                        setSelectedUserDiscountBook(null);
                        setUserDiscountBookSearch('');
                      }}
                      className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                    >
                      <option value="overall">Overall Store Wide</option>
                      <option value="book">Specific Book Title</option>
                      <option value="genre">Category Genre Wide</option>
                    </select>
                  </div>

                  {userDiscountTarget === 'book' && (
                    <div className="relative">
                      <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Search Target Title</label>
                      <input
                        type="text"
                        value={userDiscountBookSearch}
                        disabled={isDisabled}
                        onChange={(e) => {
                          setUserDiscountBookSearch(e.target.value);
                          setUserDiscountShowDropdown(true);
                        }}
                        onFocus={() => setUserDiscountShowDropdown(true)}
                        placeholder="Type book name..."
                        className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      />

                      {userDiscountShowDropdown && userDiscountBookSearch.trim() && (
                        <div className="absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-lg shadow-lg z-50 max-h-32 overflow-y-auto">
                          {userDiscountMatchedBooks.map(s => (
                            <button
                              type="button"
                              key={s.id}
                              onClick={() => {
                                setSelectedUserDiscountBook(s);
                                setUserDiscountBookSearch(s.title);
                                setUserDiscountShowDropdown(false);
                              }}
                              className="w-full text-left px-2.5 py-1.5 hover:bg-stone-50 text-xs border-b border-stone-100 font-bold text-stone-800"
                            >
                              {s.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {userDiscountTarget === 'genre' && (
                    <div>
                      <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Select Target Genre</label>
                      <select
                        value={userDiscountGenre}
                        disabled={isDisabled}
                        onChange={(e) => setUserDiscountGenre(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      >
                        {['Fiction', 'Science', 'Technology', 'Medicine', 'History', 'Philosophy', 'Law', 'Politics'].map(g => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* 3. Discount Percentage Field */}
                <div>
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">3. DISCOUNT RATE PERCENTAGE (1-100)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={discountPercent}
                    disabled={isDisabled}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg"
                  />
                </div>

                {/* 4. Duration Fields */}
                <div>
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1.5">4. PROMOTION TIMEFRAME DURATION</label>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-[9px] text-stone-400 font-bold block mb-0.5">Days</span>
                      <input
                        type="number"
                        min="0"
                        value={durationDays}
                        disabled={isDisabled}
                        onChange={(e) => setDurationDays(e.target.value)}
                        className="w-full px-2.5 py-1 bg-white border border-[#EAE3D5] text-xs text-center font-bold rounded-lg focus:outline-[#C85A32]"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-stone-400 font-bold block mb-0.5">Hours</span>
                      <input
                        type="number"
                        min="0"
                        max="23"
                        value={durationHours}
                        disabled={isDisabled}
                        onChange={(e) => setDurationHours(e.target.value)}
                        className="w-full px-2.5 py-1 bg-white border border-[#EAE3D5] text-xs text-center font-bold rounded-lg focus:outline-[#C85A32]"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-stone-400 font-bold block mb-0.5">Minutes</span>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={durationMinutes}
                        disabled={isDisabled}
                        onChange={(e) => setDurationMinutes(e.target.value)}
                        className="w-full px-2.5 py-1 bg-white border border-[#EAE3D5] text-xs text-center font-bold rounded-lg focus:outline-[#C85A32]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Standard Non-User Discount Layout */
              <>
                <div className="grid grid-cols-2 gap-3">
                  {/* Target Type selector */}
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Target Audience Segment</label>
                    <select
                      value={discountType}
                      disabled={isDisabled}
                      onChange={(e) => {
                        setDiscountType(e.target.value as any);
                        setSelectedDiscountBook(null);
                        setDiscountBookSearch('');
                      }}
                      className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                    >
                      <option value="book">Specific Book Title</option>
                      <option value="genre">Category Genre Wide</option>
                      <option value="overall">Overall Store Wide</option>
                      <option value="user">Individual User Account</option>
                    </select>
                  </div>

                  {/* Dynamic Target Input */}
                  {discountType === 'book' && (
                    <div className="relative">
                      <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Search Target Title</label>
                      <input
                        type="text"
                        value={discountBookSearch}
                        disabled={isDisabled}
                        onChange={(e) => {
                          setDiscountBookSearch(e.target.value);
                          setDiscountShowDropdown(true);
                        }}
                        onFocus={() => setDiscountShowDropdown(true)}
                        placeholder="Type book name..."
                        className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      />

                      {discountShowDropdown && discountBookSearch.trim() && (
                        <div className="absolute left-0 right-0 mt-1 bg-white border border-stone-200 rounded-lg shadow-lg z-50 max-h-32 overflow-y-auto">
                          {discountMatchedBooks.map(s => (
                            <button
                              type="button"
                              key={s.id}
                              onClick={() => {
                                setSelectedDiscountBook(s);
                                setDiscountBookSearch(s.title);
                                setDiscountShowDropdown(false);
                              }}
                              className="w-full text-left px-2.5 py-1.5 hover:bg-stone-50 text-xs border-b border-stone-100 font-bold text-stone-800"
                            >
                              {s.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {discountType === 'genre' && (
                    <div>
                      <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Select Target Genre</label>
                      <select
                        value={discountGenre}
                        disabled={isDisabled}
                        onChange={(e) => setDiscountGenre(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
                      >
                        {['Fiction', 'Science', 'Technology', 'Medicine', 'History', 'Philosophy', 'Law', 'Politics'].map(g => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-stone-100 pt-3">
                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Discount Rate Percentage (%)</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={discountPercent}
                      disabled={isDisabled}
                      onChange={(e) => setDiscountPercent(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Deactivation Copy Limit Count</label>
                    <input
                      type="number"
                      min="1"
                      value={discountCopies}
                      disabled={isDisabled}
                      onChange={(e) => setDiscountCopies(e.target.value)}
                      className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg"
                    />
                  </div>
                </div>

                {/* Expiry Duration Selector */}
                <div>
                  <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1.5">Promotion Active Lifespan Duration</label>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-[9px] text-stone-400 font-bold block mb-0.5">Days</span>
                      <input
                        type="number"
                        min="0"
                        value={durationDays}
                        disabled={isDisabled}
                        onChange={(e) => setDurationDays(e.target.value)}
                        className="w-full px-2.5 py-1 border border-[#EAE3D5] text-xs text-center font-bold rounded-lg focus:outline-[#C85A32]"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-stone-400 font-bold block mb-0.5">Hours</span>
                      <input
                        type="number"
                        min="0"
                        max="23"
                        value={durationHours}
                        disabled={isDisabled}
                        onChange={(e) => setDurationHours(e.target.value)}
                        className="w-full px-2.5 py-1 border border-[#EAE3D5] text-xs text-center font-bold rounded-lg focus:outline-[#C85A32]"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-stone-400 font-bold block mb-0.5">Minutes</span>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={durationMinutes}
                        disabled={isDisabled}
                        onChange={(e) => setDurationMinutes(e.target.value)}
                        className="w-full px-2.5 py-1 border border-[#EAE3D5] text-xs text-center font-bold rounded-lg focus:outline-[#C85A32]"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Toggle Back Button for By User */}
            {discountType === 'user' && (
              <button
                type="button"
                onClick={() => setDiscountType('book')}
                className="text-stone-400 hover:text-stone-600 text-[10px] block font-bold"
              >
                ← Switch back to standard segments
              </button>
            )}

            <button
              type="submit"
              disabled={isDisabled}
              className="w-full bg-[#C85A32] hover:bg-[#B34E29] text-white font-serif font-black py-2.5 rounded-xl text-xs shadow-md transition-all active:scale-95 disabled:bg-stone-100 disabled:text-stone-400 disabled:shadow-none"
            >
              Assign Promo Campaign
            </button>
          </form>

          {/* Right Column: Active Discounts Panel */}
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-serif font-black text-stone-900 mb-1">Currently Active Discounts</h4>
              <p className="text-xs text-stone-500">Live promotional fee reductions currently running in the system.</p>
            </div>

            <div className="border border-stone-200 rounded-2xl overflow-hidden bg-[#FAF7F2] p-4">
              {booksWithDiscounts.length === 0 ? (
                <div className="text-center py-10 text-stone-400 text-xs font-semibold">
                  No active discount campaigns found.
                </div>
              ) : (
                <div className="overflow-y-auto max-h-[360px] space-y-2.5 pr-1">
                  {booksWithDiscounts.map(b => (
                    <div key={b.id} className="bg-white border border-stone-200/60 rounded-xl p-3 flex justify-between items-center shadow-xs">
                      <div className="space-y-1 text-left min-w-0 pr-2">
                        <span className="font-extrabold text-xs text-stone-800 block truncate">{b.title}</span>
                        <div className="flex flex-wrap gap-1.5 items-center text-[9px]">
                          <span className="bg-emerald-600 text-white font-extrabold px-1.5 py-0.5 rounded text-[8px] tracking-wider uppercase">
                            {b.discountPercentage}% OFF
                          </span>
                          <span className="bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-medium">
                            {b.genre}
                          </span>
                          {b.discountAllocatedCopies && (
                            <span className="text-stone-500 font-mono">
                              ({b.discountAllocatedCopies} copies cap)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* User Specific Loyalty Discounts */}
            {userDiscounts && userDiscounts.length > 0 && (
              <div className="space-y-2 mt-4 text-left">
                <h5 className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">User Loyalty Discounts</h5>
                <div className="border border-stone-200 rounded-2xl overflow-hidden bg-[#FAF7F2] p-4">
                  <div className="overflow-y-auto max-h-[200px] space-y-2.5 pr-1">
                    {userDiscounts.map(ud => (
                      <div key={ud.id} className="bg-white border border-stone-200/60 rounded-xl p-3 flex justify-between items-center shadow-xs">
                        <div className="space-y-1 text-left min-w-0 pr-2">
                          <span className="font-extrabold text-xs text-stone-800 block">Member ID: {ud.userId}</span>
                          <div className="flex flex-wrap gap-1.5 items-center text-[9px]">
                            <span className="bg-[#C85A32] text-white font-extrabold px-1.5 py-0.5 rounded text-[8px] tracking-wider uppercase">
                              {ud.discountPercentage}% OFF
                            </span>
                            <span className="bg-stone-100 text-[#C85A32] font-semibold px-1.5 py-0.5 rounded capitalize">
                              {ud.targetType} target
                            </span>
                            <span className="text-stone-500 font-mono truncate max-w-[120px]" title={ud.targetValue}>
                              {ud.targetValue}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

        {activeFinanceTab === 'transactions' && (
          /* PANEL 5: RECENT TRANSACTIONS LEDGER */
          <div className="space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center">
              <div>
                <h4 className="text-sm font-serif font-black text-stone-900 mb-1">Financial Receipts Ledger</h4>
                <p className="text-xs text-stone-500">Live payments received for loans, extensions, physical collections, or damage replacement fees.</p>
              </div>
            </div>

            {/* Filter and Sort Toolbar */}
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-stone-500">From:</span>
                  <input
                    type="date"
                    value={txStartDate}
                    onChange={(e) => setTxStartDate(e.target.value)}
                    className="px-2 py-1 bg-white border border-stone-200 text-[11px] font-semibold rounded-md focus:outline-none focus:border-[#C85A32]"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-stone-500">To:</span>
                  <input
                    type="date"
                    value={txEndDate}
                    onChange={(e) => setTxEndDate(e.target.value)}
                    className="px-2 py-1 bg-white border border-stone-200 text-[11px] font-semibold rounded-md focus:outline-none focus:border-[#C85A32]"
                  />
                </div>
                {(txStartDate || txEndDate) && (
                  <button
                    onClick={() => {
                      setTxStartDate('');
                      setTxEndDate('');
                    }}
                    className="text-[10px] text-[#C85A32] hover:underline font-bold"
                  >
                    Clear Dates
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-stone-500">Sort:</span>
                  <select
                    value={txSortBy}
                    onChange={(e) => setTxSortBy(e.target.value as any)}
                    className="px-2 py-1 bg-white border border-stone-200 text-[11px] font-semibold rounded-md focus:outline-none focus:border-[#C85A32]"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="amount-high">Amount: High to Low</option>
                    <option value="amount-low">Amount: Low to High</option>
                  </select>
                </div>

                {/* Standard presets only active if no custom dates selected */}
                {!txStartDate && !txEndDate && (
                  <div className="flex border border-stone-200 rounded-lg overflow-hidden text-[10px] font-bold">
                    {[
                      { key: 'daily', label: 'Daily' },
                      { key: 'weekly', label: 'Weekly' },
                      { key: 'monthly', label: 'Monthly' }
                    ].map(flt => (
                      <button
                        key={flt.key}
                        type="button"
                        onClick={() => setTxFilter(flt.key as any)}
                        className={`py-1 px-2.5 transition-all ${
                          txFilter === flt.key 
                            ? 'bg-stone-800 text-amber-400' 
                            : 'bg-white text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        {flt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Running Total Stats Strip */}
            <div className="bg-[#FAF7F2] border border-[#EAE3D5] rounded-xl px-4 py-3 flex items-center justify-between text-xs font-serif font-black text-stone-900">
              <div className="flex items-center gap-1.5">
                <span className="text-stone-500 font-sans text-[10px] uppercase font-bold tracking-wider">Results Scope:</span>
                <span>{filteredTransactions.length} Transactions</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-stone-500 font-sans text-[10px] uppercase font-bold tracking-wider">Running Total Revenue:</span>
                <span className="text-[#C85A32] text-sm">KSh {txRunningTotal.toLocaleString()}</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              {filteredTransactions.length === 0 ? (
                <div className="text-center py-8 text-stone-400 text-xs font-semibold">
                  No transaction records found matching the {txFilter} filter.
                </div>
              ) : (
                <table className="w-full text-left text-xs font-medium">
                  <thead>
                    <tr className="border-b border-stone-100 text-stone-400 uppercase tracking-wider text-[9px] font-bold">
                      <th className="py-2.5">Transaction ID</th>
                      <th className="py-2.5">Customer Name</th>
                      <th className="py-2.5">Book ID</th>
                      <th className="py-2.5">Method</th>
                      <th className="py-2.5">Processed At</th>
                      <th className="py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                    {filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-stone-50">
                        <td className="py-3 font-mono text-stone-500 text-[10px]">{tx.id}</td>
                        <td className="py-3 font-bold text-stone-800">{tx.customerName}</td>
                        <td className="py-3 font-mono text-[#C85A32] text-[10px] font-bold">{tx.bookId}</td>
                        <td className="py-3 text-stone-600">{tx.paymentMethod}</td>
                        <td className="py-3 text-stone-400 text-[10px]">{new Date(tx.date).toLocaleDateString()} {new Date(tx.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                        <td className="py-3 text-right font-black text-stone-900">KSh {tx.amount.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================================
   COMPONENT 5: ADMIN MANAGEMENT (SUPER ADMIN)
   ========================================================================== */
interface AdminManagementProps {
  staffAccounts: any[];
  onUpdateStaffAccounts: React.Dispatch<React.SetStateAction<any[]>>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onAddSystemLog: (log: string) => void;
  isDisabled?: boolean;
  tooltipText?: string;
  currentUserRole?: string;
  currentUsername?: string;
  currentUserId?: number | null;
}

export function AdminManagement({
  staffAccounts, onUpdateStaffAccounts, showToast, onAddSystemLog, isDisabled, tooltipText, currentUserRole, currentUsername, currentUserId
}: AdminManagementProps) {
  const [newFullName, setNewFullName] = useState('');
  const [newPhone, setNewPhone] = useState('+254');
  const [newRole, setNewRole] = useState<'Library Manager' | 'Librarian' | 'Finance Officer' | 'Super Admin'>('Librarian');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Tabs and Sorting state
  const [activeTab, setActiveTab] = useState<'All' | 'Active' | 'Deactivated'>('All');

  // Fetch the real staff directory on mount.
  useEffect(() => {
    fetchStaff()
      .then(onUpdateStaffAccounts)
      .catch((err) => {
        const message = err instanceof ApiError ? err.message : 'Failed to load staff directory';
        showToast(message, 'error');
      });
  }, []);
  const [sortBy, setSortBy] = useState<string>('');

  const counts = useMemo(() => {
    const all = staffAccounts.length;
    const active = staffAccounts.filter(acc => acc.status === 'Active').length;
    const deactivated = staffAccounts.filter(acc => acc.status === 'Deactivated').length;
    return { all, active, deactivated };
  }, [staffAccounts]);

  const filteredAccounts = useMemo(() => {
    let list = [...staffAccounts];
    if (activeTab === 'Active') {
      list = list.filter(acc => acc.status === 'Active');
    } else if (activeTab === 'Deactivated') {
      list = list.filter(acc => acc.status === 'Deactivated');
    }

    if (sortBy) {
      list.sort((a, b) => {
        if (sortBy === 'role') {
          return a.role.localeCompare(b.role);
        } else if (sortBy === 'status') {
          return a.status.localeCompare(b.status);
        } else if (sortBy === 'name-asc') {
          return a.fullName.localeCompare(b.fullName);
        } else if (sortBy === 'name-desc') {
          return b.fullName.localeCompare(a.fullName);
        } else if (sortBy === 'date-newest') {
          const d1 = a.id.startsWith('st-') ? parseInt(a.id.replace('st-', '')) : 0;
          const d2 = b.id.startsWith('st-') ? parseInt(b.id.replace('st-', '')) : 0;
          return d2 - d1;
        } else if (sortBy === 'date-oldest') {
          const d1 = a.id.startsWith('st-') ? parseInt(a.id.replace('st-', '')) : 0;
          const d2 = b.id.startsWith('st-') ? parseInt(b.id.replace('st-', '')) : 0;
          return d1 - d2;
        }
        return 0;
      });
    }
    return list;
  }, [staffAccounts, activeTab, sortBy]);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;

    if (!newFullName.trim() || !newPhone.trim() || !newUsername.trim() || !newPassword) {
      showToast('Please fill in all staff details, including phone number', 'error');
      return;
    }

    if (currentUserId == null) {
      showToast('You must be logged in to create a staff account.', 'error');
      return;
    }

    const un = newUsername.trim().toLowerCase();
    if (staffAccounts.some(acc => acc.username === un)) {
      showToast('This username is already taken', 'error');
      return;
    }

    try {
      const newAccount = await createStaffAccount(
        newFullName.trim(),
        newPhone.trim(),
        un,
        newPassword,
        newRole,
        currentUserId
      );

      onUpdateStaffAccounts(prev => [...prev, newAccount]);
      onAddSystemLog(`[Super Admin] Provisioned new ${newRole} account for "${newFullName.trim()}" (@${un})`);
      showToast(`Success: Created ${newRole} account for @${un}!`, 'success');

      // Reset Form
      setNewFullName('');
      setNewPhone('+254');
      setNewUsername('');
      setNewPassword('');
      setNewRole('Librarian');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to create staff account';
      showToast(message, 'error');
    }
  };

  const handleToggleStatus = async (account: any) => {
    if (isDisabled) return;
    if (account.role === currentUserRole && account.username === currentUsername) {
      showToast('You cannot deactivate your own account!', 'error');
      return;
    }

    if (account.status !== 'Active') {
      // The backend has no re-activation endpoint yet — only
      // deactivate exists. Reversing this currently requires a
      // direct database update, not something this UI can do honestly.
      showToast('Re-activating a deactivated account is not yet supported.', 'error');
      return;
    }

    try {
      await deactivateMember(Number(account.id));
      onUpdateStaffAccounts(prev =>
        prev.map(acc => acc.id === account.id ? { ...acc, status: 'Deactivated' } : acc)
      );
      onAddSystemLog(`[Super Admin] Deactivated account of "${account.fullName}" (@${account.username})`);
      showToast(`Account for @${account.username} is now Deactivated!`, 'info');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to deactivate account';
      showToast(message, 'error');
    }
  };

  const handleDeleteStaff = async (account: any) => {
    if (isDisabled) return;
    if (account.role === currentUserRole && account.username === currentUsername) {
      showToast('You cannot delete your own account!', 'error');
      return;
    }
    const confirmed = window.confirm(`Are you absolutely sure you want to permanently delete the staff account for ${account.fullName}?`);
    if (!confirmed) return;

    try {
      await deleteMember(Number(account.id));
      onUpdateStaffAccounts(prev => prev.filter(acc => acc.id !== account.id));
      onAddSystemLog(`[Super Admin] Deleted staff account of "${account.fullName}" (@${account.username}) permanently.`);
      showToast(`Permanently deleted @${account.username} account`, 'success');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Failed to delete account';
      showToast(message, 'error');
    }
  };

  return (
    <div className={`w-full text-left relative ${isDisabled ? 'opacity-70' : ''}`} title={isDisabled ? tooltipText : undefined}>
      {isDisabled && (
        <div className="absolute top-2 right-2 bg-stone-100 text-stone-500 text-[9px] font-bold px-2 py-1 rounded flex items-center gap-1 z-10">
          <Lock className="w-3 h-3" />
          <span>{tooltipText || 'Read Only'}</span>
        </div>
      )}

      {/* Add Admin Form — previously missing entirely from the UI */}
      <form onSubmit={handleAddStaff} className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm mb-4">
        <h3 className="text-base font-serif font-black text-stone-900 mb-1">Add Admin</h3>
        <p className="text-xs text-stone-500 mb-4">Create a new staff account directly — no self-signup exists for staff roles.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Full Name</label>
            <input
              type="text"
              value={newFullName}
              disabled={isDisabled}
              onChange={(e) => setNewFullName(e.target.value)}
              placeholder="Full name"
              className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
            />
          </div>
          <div>
            <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Phone Number</label>
            <input
              type="text"
              value={newPhone}
              disabled={isDisabled}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+254712345678"
              className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
            />
          </div>
          <div>
            <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Type</label>
            <select
              value={newRole}
              disabled={isDisabled}
              onChange={(e) => setNewRole(e.target.value as any)}
              className="w-full px-3 py-1.5 bg-white border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
            >
              <option value="Library Manager">Library Manager</option>
              <option value="Librarian">Librarian</option>
              <option value="Finance Officer">Finance Officer</option>
              <option value="Super Admin">Super Admin</option>
            </select>
          </div>
          <div>
            <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Username</label>
            <input
              type="text"
              value={newUsername}
              disabled={isDisabled}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="Username"
              className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
            />
          </div>
          <div>
            <label className="block text-[9px] font-bold text-stone-400 uppercase tracking-wider mb-1">Password</label>
            <input
              type="password"
              value={newPassword}
              disabled={isDisabled}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-3 py-1.5 border border-[#EAE3D5] text-xs font-semibold rounded-lg focus:outline-none focus:border-[#C85A32]"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={isDisabled}
          className="mt-4 bg-stone-800 hover:bg-stone-900 text-amber-400 font-serif font-black py-2 px-4 rounded-xl text-xs shadow-sm transition-all active:scale-95 disabled:bg-stone-200 disabled:text-stone-400"
        >
          Add Admin
        </button>
      </form>

      {/* Table of staff accounts */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm overflow-hidden flex flex-col">
        <div>
          <h3 className="text-base font-serif font-black text-stone-900">Privileged Staff Directory</h3>
          <p className="text-xs text-stone-500 mb-4">View, suspend, deactivate, or delete console access privileges for Soma LMS operators.</p>
        </div>

        {/* Filter Tabs & Sort Dropdown */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4 pb-3 border-b border-stone-100 shrink-0">
          <div className="flex flex-wrap gap-2 text-xs font-bold font-mono">
            <button
              type="button"
              onClick={() => setActiveTab('All')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'All'
                  ? 'bg-stone-800 text-amber-400'
                  : 'bg-stone-100 text-stone-500 hover:text-stone-800'
              }`}
            >
              All ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('Active')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'Active'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-stone-100 text-stone-500 hover:text-stone-800'
              }`}
            >
              Active ({counts.active})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('Deactivated')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'Deactivated'
                  ? 'bg-stone-600 text-white'
                  : 'bg-stone-100 text-stone-500 hover:text-stone-800'
              }`}
            >
              Deactivated ({counts.deactivated})
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs w-full sm:w-auto">
            <span className="font-bold text-stone-400 font-mono text-[10px] shrink-0">SORT BY:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-white border border-stone-300 rounded-lg px-2.5 py-1 focus:outline-none focus:border-stone-400 font-semibold text-stone-700 text-xs w-full sm:w-auto"
            >
              <option value="">Default</option>
              <option value="role">Role</option>
              <option value="status">Status</option>
              <option value="name-asc">Full Name (A-Z)</option>
              <option value="name-desc">Full Name (Z-A)</option>
              <option value="date-newest">Date Created (Newest First)</option>
              <option value="date-oldest">Date Created (Oldest First)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-medium">
            <thead>
              <tr className="border-b border-stone-100 text-stone-400 uppercase tracking-wider text-[9px] font-bold">
                <th className="py-2.5">Full Name</th>
                <th className="py-2.5">Console Role</th>
                <th className="py-2.5">Username</th>
                <th className="py-2.5">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {filteredAccounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-stone-50">
                  <td className="py-3 font-bold text-stone-900">{acc.fullName}</td>
                  <td className="py-3 text-[#C85A32] font-semibold">{acc.role}</td>
                  <td className="py-3 font-mono text-stone-500">@{acc.username}</td>
                  <td className="py-3">
                    <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                      acc.status === 'Active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-stone-100 text-stone-600'
                    }`}>
                      {acc.status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-2">
                      {acc.role === currentUserRole && acc.username === currentUsername ? (
                        <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2.5 py-1 rounded-lg">
                          Logged In
                        </span>
                      ) : (
                        <>
                          <button
                            onClick={() => handleToggleStatus(acc)}
                            disabled={isDisabled}
                            className="border border-[#EAE3D5] bg-white hover:bg-stone-50 text-stone-700 text-[10px] font-bold px-2 py-1 rounded-lg transition-all"
                          >
                            {acc.status === 'Active' ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            onClick={() => handleDeleteStaff(acc)}
                            disabled={isDisabled}
                            className="text-stone-400 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
