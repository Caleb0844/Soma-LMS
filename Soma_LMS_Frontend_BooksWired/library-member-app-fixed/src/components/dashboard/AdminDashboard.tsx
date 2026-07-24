/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StatCardsGrid } from './StatCards';
import RevenueChart from './RevenueChart';
import MostBorrowedBooksChart from './MostBorrowedBooksChart';
import BorrowTrendsChart from './BorrowTrendsChart';
import { Book, Loan, Penalty, Member, UserDiscount, PendingPickup } from '../../types';

interface AdminDashboardProps {
  books?: Book[];
  loans?: Loan[];
  role?: string;
  onCardClick?: (cardId: string) => void;
  penalties?: Penalty[];
  members?: Member[];
  transactions?: any[];
  userDiscounts?: UserDiscount[];
  pickups?: PendingPickup[];
}

export default function AdminDashboard({
  books = [],
  loans = [],
  role,
  onCardClick,
  penalties = [],
  members = [],
  transactions = [],
  userDiscounts = [],
  pickups = [],
}: AdminDashboardProps) {
  return (
    <div className="space-y-5 w-full pb-6" id="soma-admin-dashboard-container">
      {/* 1. Stat Cards Grid - Full Width */}
      <div id="dashboard-stat-cards-section">
        <StatCardsGrid
          books={books}
          loans={loans}
          role={role}
          onCardClick={onCardClick}
          penalties={penalties}
          members={members}
          transactions={transactions}
          userDiscounts={userDiscounts}
          pickups={pickups}
        />
      </div>

      {/* 2. Revenue & Most Borrowed Charts - Side-by-side on desktop, stacked on mobile */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5" id="dashboard-charts-section">
        <div className="w-full">
          <RevenueChart role={role} transactions={transactions} />
        </div>
        <div className="w-full">
          <MostBorrowedBooksChart books={books} loans={loans} role={role} />
        </div>
      </div>

      {/* 3. Borrow Trends Chart - Full Width */}
      <div className="w-full" id="dashboard-borrow-trends-section">
        <BorrowTrendsChart role={role} loans={loans} />
      </div>
    </div>
  );
}
export { StatCardsGrid, RevenueChart, MostBorrowedBooksChart, BorrowTrendsChart };
