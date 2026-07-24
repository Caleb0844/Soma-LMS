/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Users, 
  Book, 
  CheckCircle, 
  BookOpen, 
  History, 
  AlertTriangle, 
  DollarSign, 
  TrendingUp, 
  Smartphone, 
  Tag, 
  ShieldAlert, 
  RefreshCw, 
  Clock, 
  UserX 
} from 'lucide-react';
import { getAugmentedBooks } from './dashboardData';
import { Book as AppBook, Loan, Penalty, Member, UserDiscount, PendingPickup } from '../../types';
import { isRoleAllowed } from '../../utils/permission';

// REUSABLE CARD CONTAINER
interface StatCardWrapperProps {
  value: string | number;
  label: string;
  icon: React.ReactNode;
  bgClass: string;
  borderClass: string;
  textClass: string;
  iconBgClass: string;
  onClick?: () => void;
}

const StatCardWrapper = ({
  value,
  label,
  icon,
  bgClass,
  borderClass,
  textClass,
  iconBgClass,
  onClick,
}: StatCardWrapperProps) => {
  return (
    <div 
      onClick={onClick}
      className={`p-4 rounded-2xl border text-left shadow-xs transition-all cursor-pointer hover:scale-[1.02] hover:shadow-md hover:border-stone-400 active:scale-95 ${bgClass} ${borderClass}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1 flex-1">
          <div className="text-2xl font-black font-mono tracking-tight text-stone-900 leading-none">
            {value}
          </div>
          <p className="text-[10px] font-black uppercase tracking-wider text-stone-500 leading-tight">
            {label}
          </p>
        </div>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${iconBgClass} ${textClass}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

interface CardProps {
  books?: AppBook[];
  loans?: Loan[];
  role?: string;
  onClick?: () => void;
  penalties?: Penalty[];
  members?: Member[];
  transactions?: any[];
  userDiscounts?: UserDiscount[];
  pickups?: PendingPickup[];
}

// 1. ACTIVE MEMBERSHIPS
export function ActiveMembershipsCard({ role, onClick, members = [] }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Branch Manager'])) return null;
  const count = members.filter((m) => m.status === 'ACTIVE').length;
  return (
    <StatCardWrapper
      value={count}
      label="Active Memberships"
      icon={<Users className="w-4 h-4" />}
      bgClass="bg-emerald-50/60"
      borderClass="border-emerald-100"
      textClass="text-emerald-700"
      iconBgClass="bg-emerald-100"
      onClick={onClick}
    />
  );
}

// 2. TOTAL BOOKS
export function TotalBooksCard({ books = [], role, onClick }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer', 'Branch Manager', 'Librarian'])) return null;
  const augmented = getAugmentedBooks(books, []);
  const sum = augmented.reduce((acc, b) => acc + b.totalCopies, 0);
  return (
    <StatCardWrapper
      value={sum}
      label="Total Books"
      icon={<Book className="w-4 h-4" />}
      bgClass="bg-blue-50/60"
      borderClass="border-blue-100"
      textClass="text-blue-700"
      iconBgClass="bg-blue-100"
      onClick={onClick}
    />
  );
}

// 3. BOOKS IN STOCK
export function BooksInStockCard({ books = [], loans = [], role, onClick }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer', 'Branch Manager', 'Librarian'])) return null;
  const augmented = getAugmentedBooks(books, loans);
  const sum = augmented.reduce((acc, b) => acc + b.availableCopies, 0);
  return (
    <StatCardWrapper
      value={sum}
      label="Books In Stock"
      icon={<CheckCircle className="w-4 h-4" />}
      bgClass="bg-indigo-50/60"
      borderClass="border-indigo-100"
      textClass="text-indigo-700"
      iconBgClass="bg-indigo-100"
      onClick={onClick}
    />
  );
}

// 4. BOOKS BORROWED
export function BooksBorrowedCard({ books = [], loans = [], role, onClick }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer', 'Branch Manager', 'Librarian'])) return null;
  const augmented = getAugmentedBooks(books, loans);
  const sum = augmented.reduce((acc, b) => acc + (b.totalCopies - b.availableCopies), 0);
  return (
    <StatCardWrapper
      value={sum}
      label="Books Borrowed"
      icon={<BookOpen className="w-4 h-4" />}
      bgClass="bg-amber-50/60"
      borderClass="border-amber-100"
      textClass="text-amber-700"
      iconBgClass="bg-amber-100"
      onClick={onClick}
    />
  );
}

// 5. RETURNED BOOKS
export function ReturnedBooksCard({ role, onClick }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Branch Manager', 'Librarian'])) return null;
  // No returned-loans history state exists on the frontend yet —
  // will be real once GET /api/borrows?status=RETURNED is wired.
  const count = 0;
  return (
    <StatCardWrapper
      value={count}
      label="Returned Books"
      icon={<History className="w-4 h-4" />}
      bgClass="bg-teal-50/60"
      borderClass="border-teal-100"
      textClass="text-teal-700"
      iconBgClass="bg-teal-100"
      onClick={onClick}
    />
  );
}

// 6. OVERDUE BORROWS
export function OverdueBorrowsCard({ role, onClick, loans = [] }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Branch Manager'])) return null;
  const count = loans.filter((l) => l.isOverdue).length;
  return (
    <StatCardWrapper
      value={count}
      label="Overdue Borrows"
      icon={<AlertTriangle className="w-4 h-4" />}
      bgClass="bg-rose-50/60"
      borderClass="border-rose-100"
      textClass="text-rose-700"
      iconBgClass="bg-rose-100"
      onClick={onClick}
    />
  );
}

// 7. OUTSTANDING PENALTIES
export function OutstandingPenaltiesCard({ role, onClick, penalties = [] }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer', 'Branch Manager'])) return null;
  const sum = penalties
    .filter((p) => p.status.toLowerCase() === 'unpaid')
    .reduce((acc, p) => acc + p.amount, 0);
  return (
    <StatCardWrapper
      value={`KES ${sum}`}
      label="Outstanding Penalties"
      icon={<DollarSign className="w-4 h-4" />}
      bgClass="bg-red-50/60"
      borderClass="border-red-100"
      textClass="text-red-700"
      iconBgClass="bg-red-100"
      onClick={onClick}
    />
  );
}

// 8. TOTAL INCOME
export function TotalIncomeCard({ role, onClick, transactions = [] }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer'])) return null;
  const sum = transactions.reduce((acc, t) => acc + (t.amount || 0), 0);
  return (
    <StatCardWrapper
      value={`KES ${sum.toLocaleString()}`}
      label="Total Income"
      icon={<TrendingUp className="w-4 h-4" />}
      bgClass="bg-violet-50/60"
      borderClass="border-violet-100"
      textClass="text-violet-700"
      iconBgClass="bg-violet-100"
      onClick={onClick}
    />
  );
}

// 9. VIRTUAL BOOKS BORROWED
export function VirtualBooksBorrowedCard({ role, onClick, loans = [] }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer'])) return null;
  const count = loans.filter((l) => l.isDigital).length;
  return (
    <StatCardWrapper
      value={count}
      label="Virtual Borrows"
      icon={<Smartphone className="w-4 h-4" />}
      bgClass="bg-sky-50/60"
      borderClass="border-sky-100"
      textClass="text-sky-700"
      iconBgClass="bg-sky-100"
      onClick={onClick}
    />
  );
}

// 10. ACTIVE DISCOUNTS
export function ActiveDiscountsCard({ role, onClick, books = [], userDiscounts = [] }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer'])) return null;
  const now = Date.now();
  const bookDiscounts = books.filter((b) => b.discountPercentage > 0).length;
  const memberDiscounts = userDiscounts.filter((ud) => new Date(ud.expiresAt).getTime() > now).length;
  const count = bookDiscounts + memberDiscounts;
  return (
    <StatCardWrapper
      value={count}
      label="Active Discounts"
      icon={<Tag className="w-4 h-4" />}
      bgClass="bg-lime-50/60"
      borderClass="border-lime-100"
      textClass="text-lime-700"
      iconBgClass="bg-lime-100"
      onClick={onClick}
    />
  );
}

// 11. DAMAGE FEES OUTSTANDING
export function DamageFeesOutstandingCard({ role, onClick }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer', 'Branch Manager'])) return null;
  // No damage-records state exists on the frontend yet — will be real
  // once GET /api/damages/flagged (or the /api/reports/dashboard
  // outstandingDamageFees field) is wired.
  const sum = 0;
  return (
    <StatCardWrapper
      value={`KES ${sum}`}
      label="Outstanding Damage"
      icon={<ShieldAlert className="w-4 h-4" />}
      bgClass="bg-orange-50/60"
      borderClass="border-orange-100"
      textClass="text-orange-700"
      iconBgClass="bg-orange-100"
      onClick={onClick}
    />
  );
}

// 12. TOTAL REFUNDS ISSUED
export function TotalRefundsIssuedCard({ role, onClick }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Finance Officer'])) return null;
  // No refunds-specific state exists on the frontend yet — will be
  // real once GET /api/payments/refunds (or filtering the payments
  // feed by type=REFUND) is wired.
  const sum = 0;
  return (
    <StatCardWrapper
      value={`KES ${sum}`}
      label="Total Refunds"
      icon={<RefreshCw className="w-4 h-4" />}
      bgClass="bg-fuchsia-50/60"
      borderClass="border-fuchsia-100"
      textClass="text-fuchsia-700"
      iconBgClass="bg-fuchsia-100"
      onClick={onClick}
    />
  );
}

// 13. PENDING PICKUPS
export function PendingPickupsCard({ role, onClick, pickups = [] }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin', 'Branch Manager'])) return null;
  const count = pickups.length;
  return (
    <StatCardWrapper
      value={count}
      label="Pending Pickups"
      icon={<Clock className="w-4 h-4" />}
      bgClass="bg-yellow-50/60"
      borderClass="border-yellow-100"
      textClass="text-yellow-700"
      iconBgClass="bg-yellow-100"
      onClick={onClick}
    />
  );
}

// 14. SUSPENDED ACCOUNTS
export function SuspendedAccountsCard({ role, onClick, members = [] }: CardProps) {
  if (!isRoleAllowed(role, ['Super Admin'])) return null;
  const count = members.filter((m) => m.status === 'SUSPENDED').length;
  return (
    <StatCardWrapper
      value={count}
      label="Suspended Accounts"
      icon={<UserX className="w-4 h-4" />}
      bgClass="bg-stone-100"
      borderClass="border-stone-200"
      textClass="text-stone-700"
      iconBgClass="bg-stone-200"
      onClick={onClick}
    />
  );
}

// MASTER GRID RENDERER FOR CONVENIENCE
interface GridProps extends CardProps {
  onCardClick?: (cardId: string) => void;
}

export function StatCardsGrid({
  books = [],
  loans = [],
  role,
  onCardClick,
  penalties = [],
  members = [],
  transactions = [],
  userDiscounts = [],
  pickups = [],
}: GridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
      <ActiveMembershipsCard members={members} role={role} onClick={() => onCardClick?.('active-memberships')} />
      <TotalBooksCard books={books} role={role} onClick={() => onCardClick?.('total-books')} />
      <BooksInStockCard books={books} loans={loans} role={role} onClick={() => onCardClick?.('books-in-stock')} />
      <BooksBorrowedCard books={books} loans={loans} role={role} onClick={() => onCardClick?.('books-borrowed')} />
      <ReturnedBooksCard role={role} onClick={() => onCardClick?.('returned-books')} />
      <OverdueBorrowsCard loans={loans} role={role} onClick={() => onCardClick?.('overdue-borrows')} />
      <OutstandingPenaltiesCard penalties={penalties} role={role} onClick={() => onCardClick?.('outstanding-penalties')} />
      <TotalIncomeCard transactions={transactions} role={role} onClick={() => onCardClick?.('total-income')} />
      <VirtualBooksBorrowedCard loans={loans} role={role} onClick={() => onCardClick?.('virtual-books-borrowed')} />
      <ActiveDiscountsCard books={books} userDiscounts={userDiscounts} role={role} onClick={() => onCardClick?.('active-discounts')} />
      <DamageFeesOutstandingCard role={role} onClick={() => onCardClick?.('damage-fees-outstanding')} />
      <TotalRefundsIssuedCard role={role} onClick={() => onCardClick?.('total-refunds-issued')} />
      <PendingPickupsCard pickups={pickups} role={role} onClick={() => onCardClick?.('pending-pickups')} />
      <SuspendedAccountsCard members={members} role={role} onClick={() => onCardClick?.('suspended-accounts')} />
    </div>
  );
}
