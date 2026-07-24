/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Book as AppBook, Loan, PendingPickup, Penalty, UserDiscount, Member } from '../../types';
import { ArrowLeft, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import MasterBooksTable from './MasterBooksTable';

interface StatCardDrilldownProps {
  cardId: string;
  onBack: () => void;
  books: AppBook[];
  loans: Loan[];
  pickups: PendingPickup[];
  penalties: Penalty[];
  role: string;
  userDiscounts?: UserDiscount[];
  onUpdatePenalties?: React.Dispatch<React.SetStateAction<Penalty[]>>;
  // Real member and transaction data — see App.tsx state. Both are
  // required for the Active Members / Suspended / Income drilldowns
  // to show real data instead of the fabricated values this file used
  // to generate.
  members: Member[];
  transactions: any[];
}

export default function StatCardDrilldown({
  cardId,
  onBack,
  books,
  loans,
  pickups,
  penalties,
  role,
  userDiscounts = [],
  onUpdatePenalties,
  members,
  transactions,
}: StatCardDrilldownProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 25;

  // Filter state
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState('');

  React.useEffect(() => {
    setFromDate('');
    setToDate('');
    setSortBy('');
    setSearchQuery('');
    setCurrentPage(1);
  }, [cardId]);

  // 1. Determine configuration based on cardId
  const config = useMemo(() => {
    switch (cardId) {
      case 'active-memberships':
        return {
          title: 'Active Members',
          columns: ['Member ID', 'Full Name', 'Phone Number', 'Join Date', 'Total Borrows'],
          getData: () => {
            const activeMembers = members.filter(m => m.status === 'ACTIVE');
            return activeMembers.map((m) => {
              const totalBorrows = loans.filter(l => l.memberId === m.id).length;
              return {
                id: m.id,
                col1: m.id,
                col2: m.name,
                col3: m.phone || '—',
                col4: new Date(m.joinedAt).toLocaleDateString(),
                col5: totalBorrows,
                rawJoinDate: new Date(m.joinedAt),
                rawBorrows: totalBorrows,
                searchString: `${m.id} ${m.name}`.toLowerCase()
              };
            });
          }
        };

      case 'books-borrowed':
        return {
          title: 'Borrowed',
          columns: ['Borrow ID', 'Member Name', 'Book Title', 'Book ID', 'Borrow Date', 'Due Date', 'Time Remaining'],
          getData: () => {
            return loans.map((l) => {
              const timeRemainingStr = l.daysRemaining > 0 ? `${l.daysRemaining} days` : 'Overdue';
              return {
                id: l.id,
                col1: l.id,
                col2: l.memberName || 'Unknown Member',
                col3: l.bookTitle,
                col4: l.bookId,
                col5: new Date(l.borrowedDate).toLocaleDateString(),
                col6: new Date(l.dueDate).toLocaleDateString(),
                col7: timeRemainingStr,
                rawBorrowDate: new Date(l.borrowedDate),
                searchString: `${l.id} ${l.bookTitle} ${l.memberName || ''}`.toLowerCase()
              };
            });
          }
        };

      case 'returned-books':
        return {
          title: 'Returned',
          columns: ['Borrow ID', 'Member Name', 'Book Title', 'Return Date', 'Amount Paid'],
          getData: () => {
            // No real "returned loans history" state exists on the
            // frontend yet — once a loan is returned it is simply
            // removed from the active loans list. This will show real
            // data once GET /api/borrows?status=RETURNED is wired.
            return [];
          }
        };

      case 'overdue-borrows':
        return {
          title: 'Overdue',
          columns: ['Borrow ID', 'Member Name', 'Book Title', 'Due Date', 'Days Overdue', 'Penalty Accrued'],
          getData: () => {
            const overdue = loans.filter(l => l.isOverdue);
            return overdue.map((l) => {
              const dueDate = new Date(l.dueDate);
              const daysOverdue = Math.max(1, Math.round((Date.now() - dueDate.getTime()) / 86400000));
              const penalty = l.ratePerDay ? daysOverdue * l.ratePerDay : null;
              return {
                id: l.id,
                col1: l.id,
                col2: l.memberName || 'Unknown Member',
                col3: l.bookTitle,
                col4: dueDate.toLocaleDateString(),
                col5: `${daysOverdue} days`,
                col6: penalty != null ? `KES ${penalty}` : '—',
                rawDueDate: dueDate,
                rawDaysOverdue: daysOverdue,
                rawPenalty: penalty ?? 0,
                searchString: `${l.id} ${l.memberName || ''} ${l.bookTitle}`.toLowerCase()
              };
            });
          }
        };

      case 'outstanding-penalties':
        return {
          title: 'Penalties',
          columns: ['Penalty ID', 'Member Name', 'Book Title', 'Days Overdue', 'Daily Rate', 'Total Amount'],
          getData: () => {
            const unpaid = penalties.filter(p => p.status.toLowerCase() === 'unpaid');
            return unpaid.map((p) => {
              const rate = p.accruedDays > 0 ? Math.round(p.amount / p.accruedDays) : null;
              const dateAdded = new Date(p.dateAdded);
              return {
                id: p.id,
                col1: p.id,
                col2: p.memberName || 'Unknown Member',
                col3: p.bookTitle,
                col4: `${p.accruedDays} days`,
                col5: rate != null ? `KES ${rate}` : '—',
                col6: `KES ${p.amount}`,
                rawDate: dateAdded,
                rawDaysOverdue: p.accruedDays,
                rawTotalAmount: p.amount,
                searchString: `${p.id} ${p.memberName || ''} ${p.bookTitle}`.toLowerCase()
              };
            });
          }
        };

      case 'total-income':
        return {
          title: 'Income',
          columns: ['Transaction ID', 'Member Name', 'Book ID', 'Payment Method', 'Amount', 'Date'],
          getData: () => {
            return transactions.map((t) => ({
              id: t.id,
              col1: t.id,
              col2: t.customerName || 'Unknown Member',
              col3: t.bookId || '—',
              col4: t.paymentMethod,
              col5: `KES ${t.amount}`,
              col6: new Date(t.date).toLocaleDateString(),
              rawAmount: t.amount,
              rawDate: new Date(t.date),
              rawMethod: t.paymentMethod,
              searchString: `${t.id} ${t.customerName || ''} ${t.paymentMethod}`.toLowerCase()
            }));
          }
        };

      case 'virtual-books-borrowed':
        return {
          title: 'Virtual Borrows',
          columns: ['Borrow ID', 'Member Name', 'Book Title', 'Start Date', 'Duration Selected', 'Expiry Date', 'Status'],
          getData: () => {
            const eversion = loans.filter(l => l.isDigital);
            return eversion.map((l) => {
              const start = new Date(l.borrowedDate);
              const expiry = new Date(l.dueDate);
              const durationDays = l.originalDurationDays;
              return {
                id: l.id,
                col1: l.id,
                col2: l.memberName || 'Unknown Member',
                col3: l.bookTitle,
                col4: start.toLocaleDateString(),
                col5: `${durationDays} days`,
                col6: expiry.toLocaleDateString(),
                col7: l.isOverdue ? 'Expired' : 'Active',
                rawStartDate: start,
                rawDuration: durationDays,
                rawExpiryDate: expiry,
                searchString: `${l.id} ${l.memberName || ''} ${l.bookTitle}`.toLowerCase()
              };
            });
          }
        };

      case 'active-discounts':
        return {
          title: 'Discounts',
          columns: ['Discount ID', 'Target Type', 'Target Name', 'Percentage', 'Copies Allocated', 'Copies Used', 'Start Date', 'Expires In'],
          getData: () => {
            // Gather book-based campaigns — only real fields, no
            // fabricated allocated/used counts or fake start dates.
            const bookCampaigns = books.filter(b => b.discountPercentage > 0).map((b) => {
              const allocated = b.discountAllocatedCopies ?? null;
              const used = b.discountBorrowedCopiesCount ?? null;
              const expiry = b.discountExpiresAt ? new Date(b.discountExpiresAt) : null;
              return {
                id: `disc-b-${b.id}`,
                col1: `disc-b-${b.id}`,
                col2: 'Book',
                col3: b.title,
                col4: `${b.discountPercentage}%`,
                col5: allocated ?? '—',
                col6: used ?? '—',
                col7: '—',
                col8: expiry ? `${Math.max(1, Math.round((expiry.getTime() - Date.now()) / 86400000))} days` : '—',
                rawPercentage: b.discountPercentage,
                rawExpiry: expiry,
                rawTargetType: 'Book',
                rawStartDate: null,
                searchString: `book ${b.title}`.toLowerCase()
              };
            });

            // Gather user loyalty and overall discounts — real fields only.
            const memberCampaigns = userDiscounts.map((ud) => {
              const expiry = ud.expiresAt ? new Date(ud.expiresAt) : null;
              return {
                id: ud.id,
                col1: ud.id,
                col2: ud.targetType === 'overall' ? 'Overall' : ud.targetType === 'genre' ? 'Genre' : 'Member',
                col3: ud.targetType === 'overall' ? 'Overall Library' : ud.targetType === 'genre' ? `Genre: ${ud.targetValue}` : `Member: ${ud.userId}`,
                col4: `${ud.discountPercentage}%`,
                col5: '—',
                col6: '—',
                col7: '—',
                col8: expiry ? `${Math.max(1, Math.round((expiry.getTime() - Date.now()) / 86400000))} days` : '—',
                rawPercentage: ud.discountPercentage,
                rawExpiry: expiry,
                rawTargetType: ud.targetType === 'overall' ? 'Overall' : ud.targetType === 'genre' ? 'Genre' : 'Member',
                rawStartDate: null,
                searchString: `member genre overall ${ud.userId} ${ud.targetValue}`.toLowerCase()
              };
            });

            const allCampaigns = [...bookCampaigns, ...memberCampaigns];
            const uniqueCampaignsMap = new Map();
            allCampaigns.forEach(c => {
              uniqueCampaignsMap.set(c.id, c);
            });
            return Array.from(uniqueCampaignsMap.values());
          }
        };

      case 'damage-fees-outstanding':
        return {
          title: 'Damage Fees',
          columns: ['Damage ID', 'Member Name', 'Book Title', 'Damage Percentage', 'Damage Fee', 'Date Flagged'],
          getData: () => {
            // No damage-records state exists on the frontend yet.
            // Will show real data once GET /api/damages/flagged is wired.
            return [];
          }
        };

      case 'total-refunds-issued':
        return {
          title: 'Refunds',
          columns: ['Refund ID', 'Member Name', 'Book Title', 'Amount Refunded', 'Refund Date', 'M-Pesa Reference'],
          getData: () => {
            // No refunds-specific state exists on the frontend yet.
            // Will show real data once GET /api/payments/refunds (or
            // filtering the payments feed by type=REFUND) is wired.
            return [];
          }
        };

      case 'pending-pickups':
        return {
          title: 'Pending Pickups',
          columns: ['Member Name', 'Book Title', 'Pickup Code', 'Amount Paid', 'Expires In'],
          getData: () => {
            return pickups.map((p) => {
              const hoursRemaining = Math.max(1, Math.round((new Date(p.expiresAt).getTime() - Date.now()) / 3600000));
              const creationDate = new Date(new Date(p.expiresAt).getTime() - 86400000);
              return {
                id: p.id,
                col1: p.memberName || 'Unknown Member',
                col2: p.bookTitle,
                col3: p.pickupCode,
                col4: `KES ${p.amountPaid}`,
                col5: `${hoursRemaining} hrs`,
                rawDate: creationDate,
                rawAmountPaid: p.amountPaid,
                rawHoursRemaining: hoursRemaining,
                searchString: `${p.bookTitle} ${p.pickupCode} ${p.memberName || ''}`.toLowerCase()
              };
            });
          }
        };

      case 'suspended-accounts':
        return {
          title: 'Suspended',
          columns: ['Member ID', 'Full Name', 'Phone Number', 'Suspension Date', 'Reason'],
          getData: () => {
            const suspended = members.filter(m => m.status === 'SUSPENDED');
            return suspended.map((m) => {
              // No real suspension-date/reason fields exist on Member
              // yet — that detail lives on the backend's penalty/
              // suspension logic, not modeled on the frontend today.
              return {
                id: m.id,
                col1: m.id,
                col2: m.name,
                col3: m.phone || '—',
                col4: '—',
                col5: '—',
                rawSuspensionDate: null,
                searchString: `${m.id} ${m.name}`.toLowerCase()
              };
            });
          }
        };

      default:
        return null;
    }
  }, [cardId, books, loans, pickups, penalties]);

  // 2. Filter & paginate items
  const processedData = useMemo(() => {
    if (!config || cardId === 'total-books' || cardId === 'books-in-stock') return [];
    let data = config.getData();

    // Search query filter
    data = data.filter(item => {
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return item.searchString.includes(q);
    });

    // Date range filter
    if (fromDate || toDate) {
      const from = fromDate ? new Date(fromDate) : null;
      if (from) from.setHours(0, 0, 0, 0);
      const to = toDate ? new Date(toDate) : null;
      if (to) to.setHours(23, 59, 59, 999);

      data = data.filter(item => {
        let itemDate: Date | null = null;
        if (cardId === 'active-memberships') {
          itemDate = item.rawJoinDate || null;
        } else if (cardId === 'books-borrowed') {
          itemDate = item.rawBorrowDate || null;
        } else if (cardId === 'returned-books') {
          itemDate = item.rawReturnDate || null;
        } else if (cardId === 'overdue-borrows') {
          itemDate = item.rawDueDate || null;
        } else if (cardId === 'outstanding-penalties') {
          itemDate = item.rawDate || null;
        } else if (cardId === 'total-income') {
          itemDate = item.rawDate || null;
        } else if (cardId === 'virtual-books-borrowed') {
          itemDate = item.rawStartDate || null;
        } else if (cardId === 'active-discounts') {
          itemDate = item.rawStartDate || null;
        } else if (cardId === 'damage-fees-outstanding') {
          itemDate = item.rawDate || null;
        } else if (cardId === 'total-refunds-issued') {
          itemDate = item.rawDate || null;
        } else if (cardId === 'pending-pickups') {
          itemDate = item.rawDate || null;
        } else if (cardId === 'suspended-accounts') {
          itemDate = item.rawSuspensionDate || null;
        }

        if (!itemDate) return true;

        if (from && itemDate < from) return false;
        if (to && itemDate > to) return false;
        return true;
      });
    }

    // Sort block
    if (sortBy) {
      data = [...data].sort((a, b) => {
        if (cardId === 'active-memberships') {
          if (sortBy === 'name-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'name-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'joined-newest') {
            return b.rawJoinDate.getTime() - a.rawJoinDate.getTime();
          } else if (sortBy === 'joined-oldest') {
            return a.rawJoinDate.getTime() - b.rawJoinDate.getTime();
          } else if (sortBy === 'borrows-desc') {
            return b.rawBorrows - a.rawBorrows;
          } else if (sortBy === 'borrows-asc') {
            return a.rawBorrows - b.rawBorrows;
          }
        } else if (cardId === 'books-borrowed') {
          if (sortBy === 'name-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'name-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'title-asc') {
            return a.col3.localeCompare(b.col3);
          } else if (sortBy === 'title-desc') {
            return b.col3.localeCompare(a.col3);
          } else if (sortBy === 'date-newest') {
            return b.rawBorrowDate.getTime() - a.rawBorrowDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawBorrowDate.getTime() - b.rawBorrowDate.getTime();
          }
        } else if (cardId === 'returned-books') {
          if (sortBy === 'name-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'name-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'title-asc') {
            return a.col3.localeCompare(b.col3);
          } else if (sortBy === 'title-desc') {
            return b.col3.localeCompare(a.col3);
          } else if (sortBy === 'date-newest') {
            return b.rawReturnDate.getTime() - a.rawReturnDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawReturnDate.getTime() - b.rawReturnDate.getTime();
          } else if (sortBy === 'amount-desc') {
            return b.rawAmountPaid - a.rawAmountPaid;
          } else if (sortBy === 'amount-asc') {
            return a.rawAmountPaid - b.rawAmountPaid;
          }
        } else if (cardId === 'overdue-borrows') {
          if (sortBy === 'name-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'name-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'title-asc') {
            return a.col3.localeCompare(b.col3);
          } else if (sortBy === 'title-desc') {
            return b.col3.localeCompare(a.col3);
          } else if (sortBy === 'date-newest') {
            return b.rawDueDate.getTime() - a.rawDueDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawDueDate.getTime() - b.rawDueDate.getTime();
          } else if (sortBy === 'days-desc') {
            return b.rawDaysOverdue - a.rawDaysOverdue;
          } else if (sortBy === 'days-asc') {
            return a.rawDaysOverdue - b.rawDaysOverdue;
          } else if (sortBy === 'penalty-desc') {
            return b.rawPenalty - a.rawPenalty;
          } else if (sortBy === 'penalty-asc') {
            return a.rawPenalty - b.rawPenalty;
          }
        } else if (cardId === 'outstanding-penalties') {
          if (sortBy === 'name-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'name-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'title-asc') {
            return a.col3.localeCompare(b.col3);
          } else if (sortBy === 'title-desc') {
            return b.col3.localeCompare(a.col3);
          } else if (sortBy === 'days-desc') {
            return b.rawDaysOverdue - a.rawDaysOverdue;
          } else if (sortBy === 'days-asc') {
            return a.rawDaysOverdue - b.rawDaysOverdue;
          } else if (sortBy === 'amount-desc') {
            return b.rawTotalAmount - a.rawTotalAmount;
          } else if (sortBy === 'amount-asc') {
            return a.rawTotalAmount - b.rawTotalAmount;
          } else if (sortBy === 'date-newest') {
            return b.rawDate.getTime() - a.rawDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawDate.getTime() - b.rawDate.getTime();
          }
        } else if (cardId === 'total-income') {
          if (sortBy === 'amount-desc') {
            return b.rawAmount - a.rawAmount;
          } else if (sortBy === 'amount-asc') {
            return a.rawAmount - b.rawAmount;
          } else if (sortBy === 'date-newest') {
            return b.rawDate.getTime() - a.rawDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawDate.getTime() - b.rawDate.getTime();
          } else if (sortBy === 'method-mpesa') {
            const m1 = a.rawMethod === 'M-Pesa' ? 0 : 1;
            const m2 = b.rawMethod === 'M-Pesa' ? 0 : 1;
            return m1 - m2;
          } else if (sortBy === 'method-cash') {
            const m1 = a.rawMethod === 'Cash' ? 0 : 1;
            const m2 = b.rawMethod === 'Cash' ? 0 : 1;
            return m1 - m2;
          }
        } else if (cardId === 'virtual-books-borrowed') {
          if (sortBy === 'name-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'name-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'title-asc') {
            return a.col3.localeCompare(b.col3);
          } else if (sortBy === 'title-desc') {
            return b.col3.localeCompare(a.col3);
          } else if (sortBy === 'date-newest') {
            return b.rawStartDate.getTime() - a.rawStartDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawStartDate.getTime() - b.rawStartDate.getTime();
          } else if (sortBy === 'duration-desc') {
            return b.rawDuration - a.rawDuration;
          } else if (sortBy === 'duration-asc') {
            return a.rawDuration - b.rawDuration;
          } else if (sortBy === 'expiry-newest') {
            return b.rawExpiryDate.getTime() - a.rawExpiryDate.getTime();
          } else if (sortBy === 'expiry-oldest') {
            return a.rawExpiryDate.getTime() - b.rawExpiryDate.getTime();
          }
        } else if (cardId === 'active-discounts') {
          if (sortBy === 'pct-desc') {
            return b.rawPercentage - a.rawPercentage;
          } else if (sortBy === 'pct-asc') {
            return a.rawPercentage - b.rawPercentage;
          } else if (sortBy === 'expiry-soonest') {
            return a.rawExpiry.getTime() - b.rawExpiry.getTime();
          } else if (sortBy === 'expiry-latest') {
            return b.rawExpiry.getTime() - a.rawExpiry.getTime();
          } else if (sortBy === 'type-book') {
            const order = ['Book', 'Genre', 'Member', 'Overall'];
            return order.indexOf(a.rawTargetType) - order.indexOf(b.rawTargetType);
          } else if (sortBy === 'type-genre') {
            const order = ['Genre', 'Book', 'Member', 'Overall'];
            return order.indexOf(a.rawTargetType) - order.indexOf(b.rawTargetType);
          } else if (sortBy === 'type-member') {
            const order = ['Member', 'Book', 'Genre', 'Overall'];
            return order.indexOf(a.rawTargetType) - order.indexOf(b.rawTargetType);
          } else if (sortBy === 'type-overall') {
            const order = ['Overall', 'Book', 'Genre', 'Member'];
            return order.indexOf(a.rawTargetType) - order.indexOf(b.rawTargetType);
          }
        } else if (cardId === 'damage-fees-outstanding') {
          if (sortBy === 'name-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'name-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'title-asc') {
            return a.col3.localeCompare(b.col3);
          } else if (sortBy === 'title-desc') {
            return b.col3.localeCompare(a.col3);
          } else if (sortBy === 'fee-desc') {
            return b.rawFee - a.rawFee;
          } else if (sortBy === 'fee-asc') {
            return a.rawFee - b.rawFee;
          } else if (sortBy === 'pct-desc') {
            return b.rawPct - a.rawPct;
          } else if (sortBy === 'pct-asc') {
            return a.rawPct - b.rawPct;
          } else if (sortBy === 'date-newest') {
            return b.rawDate.getTime() - a.rawDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawDate.getTime() - b.rawDate.getTime();
          }
        } else if (cardId === 'total-refunds-issued') {
          if (sortBy === 'name-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'name-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'title-asc') {
            return a.col3.localeCompare(b.col3);
          } else if (sortBy === 'title-desc') {
            return b.col3.localeCompare(a.col3);
          } else if (sortBy === 'amount-desc') {
            return b.rawAmount - a.rawAmount;
          } else if (sortBy === 'amount-asc') {
            return a.rawAmount - b.rawAmount;
          } else if (sortBy === 'date-newest') {
            return b.rawDate.getTime() - a.rawDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawDate.getTime() - b.rawDate.getTime();
          }
        } else if (cardId === 'pending-pickups') {
          if (sortBy === 'name-asc') {
            return a.col1.localeCompare(b.col1);
          } else if (sortBy === 'name-desc') {
            return b.col1.localeCompare(a.col1);
          } else if (sortBy === 'title-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'title-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'amount-desc') {
            return b.rawAmountPaid - a.rawAmountPaid;
          } else if (sortBy === 'amount-asc') {
            return a.rawAmountPaid - b.rawAmountPaid;
          } else if (sortBy === 'hours-desc') {
            return b.rawHoursRemaining - a.rawHoursRemaining;
          } else if (sortBy === 'hours-asc') {
            return a.rawHoursRemaining - b.rawHoursRemaining;
          } else if (sortBy === 'date-newest') {
            return b.rawDate.getTime() - a.rawDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawDate.getTime() - b.rawDate.getTime();
          }
        } else if (cardId === 'suspended-accounts') {
          if (sortBy === 'name-asc') {
            return a.col2.localeCompare(b.col2);
          } else if (sortBy === 'name-desc') {
            return b.col2.localeCompare(a.col2);
          } else if (sortBy === 'date-newest') {
            return b.rawSuspensionDate.getTime() - a.rawSuspensionDate.getTime();
          } else if (sortBy === 'date-oldest') {
            return a.rawSuspensionDate.getTime() - b.rawSuspensionDate.getTime();
          }
        }
        return 0;
      });
    }

    return data;
  }, [config, cardId, searchQuery, fromDate, toDate, sortBy]);

  const allTimeBorrowedCount = useMemo(() => {
    return loans.length;
  }, [loans]);

  const allTimeReturnedCount = useMemo(() => {
    // No returned-loans history state exists on the frontend yet —
    // will be real once GET /api/borrows?status=RETURNED is wired.
    return 0;
  }, []);

  const filteredIncomeTotal = useMemo(() => {
    if (cardId !== 'total-income') return 0;
    return processedData.reduce((acc, curr) => acc + (curr.rawAmount || 0), 0);
  }, [processedData, cardId]);

  const sortOptions = useMemo(() => {
    switch (cardId) {
      case 'active-memberships':
        return [
          { value: 'name-asc', label: 'Full Name (A-Z)' },
          { value: 'name-desc', label: 'Full Name (Z-A)' },
          { value: 'joined-newest', label: 'Join Date (Newest)' },
          { value: 'joined-oldest', label: 'Join Date (Oldest)' },
          { value: 'borrows-desc', label: 'Total Borrows (High to Low)' },
          { value: 'borrows-asc', label: 'Total Borrows (Low to High)' },
        ];
      case 'books-borrowed':
        return [
          { value: 'name-asc', label: 'Member Name (A-Z)' },
          { value: 'name-desc', label: 'Member Name (Z-A)' },
          { value: 'title-asc', label: 'Book Title (A-Z)' },
          { value: 'title-desc', label: 'Book Title (Z-A)' },
          { value: 'date-newest', label: 'Borrow Date (Newest)' },
          { value: 'date-oldest', label: 'Borrow Date (Oldest)' },
        ];
      case 'returned-books':
        return [
          { value: 'name-asc', label: 'Member Name (A-Z)' },
          { value: 'name-desc', label: 'Member Name (Z-A)' },
          { value: 'title-asc', label: 'Book Title (A-Z)' },
          { value: 'title-desc', label: 'Book Title (Z-A)' },
          { value: 'date-newest', label: 'Return Date (Newest)' },
          { value: 'date-oldest', label: 'Return Date (Oldest)' },
          { value: 'amount-desc', label: 'Amount Paid (High to Low)' },
          { value: 'amount-asc', label: 'Amount Paid (Low to High)' },
        ];
      case 'overdue-borrows':
        return [
          { value: 'name-asc', label: 'Member Name (A-Z)' },
          { value: 'name-desc', label: 'Member Name (Z-A)' },
          { value: 'title-asc', label: 'Book Title (A-Z)' },
          { value: 'title-desc', label: 'Book Title (Z-A)' },
          { value: 'date-newest', label: 'Due Date (Newest)' },
          { value: 'date-oldest', label: 'Due Date (Oldest)' },
          { value: 'days-desc', label: 'Days Overdue (High to Low)' },
          { value: 'days-asc', label: 'Days Overdue (Low to High)' },
          { value: 'penalty-desc', label: 'Penalty Accrued (High to Low)' },
          { value: 'penalty-asc', label: 'Penalty Accrued (Low to High)' },
        ];
      case 'outstanding-penalties':
        return [
          { value: 'name-asc', label: 'Member Name (A-Z)' },
          { value: 'name-desc', label: 'Member Name (Z-A)' },
          { value: 'title-asc', label: 'Book Title (A-Z)' },
          { value: 'title-desc', label: 'Book Title (Z-A)' },
          { value: 'days-desc', label: 'Days Overdue (High to Low)' },
          { value: 'days-asc', label: 'Days Overdue (Low to High)' },
          { value: 'amount-desc', label: 'Total Amount (High to Low)' },
          { value: 'amount-asc', label: 'Total Amount (Low to High)' },
          { value: 'date-newest', label: 'Date Added (Newest)' },
          { value: 'date-oldest', label: 'Date Added (Oldest)' },
        ];
      case 'total-income':
        return [
          { value: 'amount-desc', label: 'Amount (High to Low)' },
          { value: 'amount-asc', label: 'Amount (Low to High)' },
          { value: 'date-newest', label: 'Date (Newest)' },
          { value: 'date-oldest', label: 'Date (Oldest)' },
          { value: 'method-mpesa', label: 'M-Pesa First' },
          { value: 'method-cash', label: 'Cash First' },
        ];
      case 'virtual-books-borrowed':
        return [
          { value: 'name-asc', label: 'Member Name (A-Z)' },
          { value: 'name-desc', label: 'Member Name (Z-A)' },
          { value: 'title-asc', label: 'Book Title (A-Z)' },
          { value: 'title-desc', label: 'Book Title (Z-A)' },
          { value: 'date-newest', label: 'Start Date (Newest)' },
          { value: 'date-oldest', label: 'Start Date (Oldest)' },
          { value: 'duration-desc', label: 'Duration (High to Low)' },
          { value: 'duration-asc', label: 'Duration (Low to High)' },
          { value: 'expiry-newest', label: 'Expiry Date (Newest)' },
          { value: 'expiry-oldest', label: 'Expiry Date (Oldest)' },
        ];
      case 'active-discounts':
        return [
          { value: 'pct-desc', label: 'Discount % (High to Low)' },
          { value: 'pct-asc', label: 'Discount % (Low to High)' },
          { value: 'expiry-soonest', label: 'Expiry Date (Soonest)' },
          { value: 'expiry-latest', label: 'Expiry Date (Latest)' },
          { value: 'type-book', label: 'Book Target First' },
          { value: 'type-genre', label: 'Genre Target First' },
          { value: 'type-member', label: 'Member Target First' },
          { value: 'type-overall', label: 'Overall Target First' },
        ];
      case 'damage-fees-outstanding':
        return [
          { value: 'name-asc', label: 'Member Name (A-Z)' },
          { value: 'name-desc', label: 'Member Name (Z-A)' },
          { value: 'title-asc', label: 'Book Title (A-Z)' },
          { value: 'title-desc', label: 'Book Title (Z-A)' },
          { value: 'fee-desc', label: 'Damage Fee (High to Low)' },
          { value: 'fee-asc', label: 'Damage Fee (Low to High)' },
          { value: 'pct-desc', label: 'Damage Percentage (High to Low)' },
          { value: 'pct-asc', label: 'Damage Percentage (Low to High)' },
          { value: 'date-newest', label: 'Date Flagged (Newest)' },
          { value: 'date-oldest', label: 'Date Flagged (Oldest)' },
        ];
      case 'total-refunds-issued':
        return [
          { value: 'name-asc', label: 'Member Name (A-Z)' },
          { value: 'name-desc', label: 'Member Name (Z-A)' },
          { value: 'title-asc', label: 'Book Title (A-Z)' },
          { value: 'title-desc', label: 'Book Title (Z-A)' },
          { value: 'amount-desc', label: 'Amount Refunded (High to Low)' },
          { value: 'amount-asc', label: 'Amount Refunded (Low to High)' },
          { value: 'date-newest', label: 'Refund Date (Newest)' },
          { value: 'date-oldest', label: 'Refund Date (Oldest)' },
        ];
      case 'pending-pickups':
        return [
          { value: 'name-asc', label: 'Member Name (A-Z)' },
          { value: 'name-desc', label: 'Member Name (Z-A)' },
          { value: 'title-asc', label: 'Book Title (A-Z)' },
          { value: 'title-desc', label: 'Book Title (Z-A)' },
          { value: 'amount-desc', label: 'Amount Paid (High to Low)' },
          { value: 'amount-asc', label: 'Amount Paid (Low to High)' },
          { value: 'hours-desc', label: 'Hours Remaining (High to Low)' },
          { value: 'hours-asc', label: 'Hours Remaining (Low to High)' },
          { value: 'date-newest', label: 'Pickup Date (Newest)' },
          { value: 'date-oldest', label: 'Pickup Date (Oldest)' },
        ];
      case 'suspended-accounts':
        return [
          { value: 'name-asc', label: 'Full Name (A-Z)' },
          { value: 'name-desc', label: 'Full Name (Z-A)' },
          { value: 'date-newest', label: 'Suspension Date (Newest)' },
          { value: 'date-oldest', label: 'Suspension Date (Oldest)' },
        ];
      default:
        return [];
    }
  }, [cardId]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return processedData.slice(start, start + rowsPerPage);
  }, [processedData, currentPage]);

  const totalPages = Math.max(1, Math.ceil(processedData.length / rowsPerPage));

  // Render MasterBooksTable or Custom Tables
  const isMasterBooks = cardId === 'total-books' || cardId === 'books-in-stock';

  return (
    <div className="flex-1 flex flex-col bg-[#FAF7F2] h-full" id={`drilldown-view-${cardId}`}>
      {/* Header bar */}
      <div className="flex items-center gap-4 py-3 border-b border-stone-200 mb-4 shrink-0">
        <button
          onClick={onBack}
          className="p-1.5 hover:bg-stone-200/80 rounded-xl transition-all cursor-pointer text-stone-700 active:scale-95 flex items-center justify-center shrink-0"
          title="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-base font-serif font-black text-stone-900 tracking-tight leading-none uppercase">
          {config?.title || 'Detail View'}
        </h2>
      </div>

      {isMasterBooks ? (
        <div className="flex-1 overflow-y-auto">
          <MasterBooksTable 
            books={books} 
            loans={loans} 
            role={role} 
            filterOnlyInStock={cardId === 'books-in-stock'} 
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 bg-white border border-stone-200 rounded-3xl p-5 shadow-sm text-left">
          {/* Books Borrowed Top Static Summaries */}
          {cardId === 'books-borrowed' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 shrink-0">
              <div className="bg-[#FAF7F2] border border-stone-200/80 rounded-2xl p-4 flex flex-col justify-center">
                <span className="text-[10px] font-black text-stone-400 uppercase tracking-wider">Total Borrowed (All-Time)</span>
                <span className="text-2xl font-black text-stone-900 font-mono mt-1">{allTimeBorrowedCount}</span>
              </div>
              <div className="bg-[#FAF7F2] border border-stone-200/80 rounded-2xl p-4 flex flex-col justify-center">
                <span className="text-[10px] font-black text-stone-400 uppercase tracking-wider">Total Returned (All-Time)</span>
                <span className="text-2xl font-black text-stone-900 font-mono mt-1">{allTimeReturnedCount}</span>
              </div>
            </div>
          )}

          {/* Search bar & filter row */}
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-4 shrink-0">
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-9 pr-4 py-2 bg-stone-50 border border-stone-200/80 rounded-xl text-xs font-semibold focus:outline-none focus:border-stone-400 w-full"
              />
            </div>

            {/* Total Results Badges */}
            {cardId === 'active-memberships' && (
              <span className="bg-stone-100 text-stone-700 px-3 py-1.5 rounded-xl font-bold font-mono text-[11px] border border-stone-200/60 shrink-0">
                {processedData.length} members
              </span>
            )}
            {cardId === 'total-income' && (
              <span className="bg-[#FAF7F2] text-[#C85A32] px-3.5 py-1.5 rounded-xl font-bold font-mono text-[11px] border border-[#C85A32]/25 shrink-0">
                KES {filteredIncomeTotal.toLocaleString()} in selected range
              </span>
            )}
            {cardId === 'active-discounts' && (
              <span className="bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-xl font-bold font-mono text-[11px] border border-emerald-200/60 shrink-0">
                {processedData.length} campaigns
              </span>
            )}
          </div>

          {/* Core filters row */}
          {cardId !== 'total-books' && cardId !== 'books-in-stock' && (
            <div className="flex flex-wrap gap-4 items-center bg-stone-50 p-4 rounded-2xl border border-stone-200/60 text-xs mb-4">
              <div className="flex items-center gap-2">
                <span className="font-bold text-stone-400 font-mono text-[10px]">FROM:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-stone-300 rounded-lg px-2.5 py-1 focus:outline-none focus:border-stone-400 font-semibold text-stone-700"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-stone-400 font-mono text-[10px]">TO:</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-stone-300 rounded-lg px-2.5 py-1 focus:outline-none focus:border-stone-400 font-semibold text-stone-700"
                />
              </div>

              {/* Sorting options */}
              {sortOptions.length > 0 && (
                <div className="flex items-center gap-2 ml-auto">
                  <span className="font-bold text-stone-400 font-mono text-[10px]">SORT BY:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-white border border-stone-300 rounded-lg px-2 py-1 focus:outline-none focus:border-stone-400 font-semibold text-stone-700 cursor-pointer"
                  >
                    <option value="">Default</option>
                    {sortOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Table */}
          <div className="flex-1 overflow-auto border border-stone-100 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50/85 border-b border-stone-200/60 sticky top-0 font-bold uppercase tracking-wider text-[9px] text-stone-500">
                <tr>
                  {config?.columns.map((col, idx) => (
                    <th key={idx} className="px-4 py-3 font-extrabold">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 font-semibold text-stone-700">
                {paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan={config?.columns.length} className="px-4 py-10 text-center text-stone-400 italic">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((row) => (
                    <tr key={row.id} className="hover:bg-stone-50/50 transition-colors">
                      <td className="px-4 py-3 font-bold font-mono text-[11px] text-stone-900">{row.col1}</td>
                      <td className="px-4 py-3">{row.col2}</td>
                      <td className="px-4 py-3">{row.col3}</td>
                      <td className="px-4 py-3">{row.col4}</td>
                      <td className="px-4 py-3">{row.col5}</td>
                      {row.col6 !== undefined && <td className="px-4 py-3">{row.col6}</td>}
                      {row.col7 !== undefined && <td className="px-4 py-3">{row.col7}</td>}
                      {row.col8 !== undefined && <td className="px-4 py-3">{row.col8}</td>}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-stone-100 pt-4 mt-4 shrink-0">
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1.5 bg-stone-50 border border-stone-200/80 rounded-lg text-xs font-bold text-stone-600 hover:bg-stone-100 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1.5 bg-stone-50 border border-stone-200/80 rounded-lg text-xs font-bold text-stone-600 hover:bg-stone-100 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
