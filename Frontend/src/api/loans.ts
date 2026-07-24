/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';
import { Loan } from '../types';

interface BackendBookRef {
  id: number;
  title: string;
  author: string;
  coverPhotoUrl: string | null;
  customBorrowingPrice: number | null;
  discountPercentage: number | null;
}

interface BackendMemberRef {
  id: number;
  fullName: string;
}

interface BackendBorrowRecord {
  id: number;
  member: BackendMemberRef;
  bookTitle: BackendBookRef;
  borrowType: 'PHYSICAL' | 'WALKIN' | 'EVERSION';
  durationHours: number;
  borrowDate: string;
  dueDate: string;
  returnDate: string | null;
  status: 'ACTIVE' | 'RETURNED' | 'OVERDUE' | 'DAMAGED';
}

const COVER_COLORS = [
  'from-amber-700 to-amber-950',
  'from-emerald-700 to-emerald-950',
  'from-sky-700 to-sky-950',
  'from-rose-700 to-rose-950',
  'from-violet-700 to-violet-950',
  'from-stone-700 to-stone-950',
];
const DESIGN_TYPES: Loan['designType'][] = ['classic', 'minimal', 'modern', 'geometric', 'academic'];
function pickByHash<T>(options: T[], seed: number): T {
  return options[seed % options.length];
}

function mapBorrowRecord(r: BackendBorrowRecord): Loan {
  const due = new Date(r.dueDate);
  const now = Date.now();
  const daysRemaining = Math.ceil((due.getTime() - now) / 86400000);
  const isOverdue = r.status === 'OVERDUE' || (r.status === 'ACTIVE' && due.getTime() < now);

  return {
    id: String(r.id),
    bookId: String(r.bookTitle.id),
    bookTitle: r.bookTitle.title,
    author: r.bookTitle.author,
    coverColor: pickByHash(COVER_COLORS, r.bookTitle.id),
    coverImage: r.bookTitle.coverPhotoUrl || undefined,
    designType: pickByHash(DESIGN_TYPES, r.bookTitle.id),
    dueDate: r.dueDate,
    borrowedDate: r.borrowDate,
    daysRemaining,
    isOverdue,
    ratePerDay: r.bookTitle.customBorrowingPrice ?? 0,
    isDiscountedLoan: (r.bookTitle.discountPercentage ?? 0) > 0,
    originalDurationDays: Math.round(r.durationHours / 24),
    isDigital: r.borrowType === 'EVERSION',
    memberName: r.member.fullName,
    memberId: String(r.member.id),
  };
}

export async function fetchMemberActiveLoans(memberId: number): Promise<Loan[]> {
  const all = await apiRequest<BackendBorrowRecord[]>(`/borrows/member/${memberId}`);
  return all
    .filter((r) => r.status === 'ACTIVE' || r.status === 'OVERDUE')
    .map(mapBorrowRecord);
}

export async function fetchAllActiveLoans(): Promise<Loan[]> {
  const all = await apiRequest<BackendBorrowRecord[]>('/borrows/active');
  return all.map(mapBorrowRecord);
}
