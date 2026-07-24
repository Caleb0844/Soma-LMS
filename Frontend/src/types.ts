/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Book {
  id: string;
  title: string;
  author: string;
  publisher: string;
  genre: string;
  description: string;
  coverColor: string; // Tailwinds bg gradient or hex color
  coverImage?: string; // custom book cover image URL
  designType: 'classic' | 'minimal' | 'modern' | 'geometric' | 'academic';
  price: number; // Daily borrow rate in KSh
  discountPercentage: number; // 0 if no discount
  rating: number;
  publishedYear: number;
  pages: number;
  isbn: string;
  discountAllocatedCopies?: number; // point 4
  discountBorrowedCopiesCount?: number; // point 4
  totalCopies?: number;
  availableCopies?: number;
  shelf_section?: string;
  shelf_column?: string;
  shelf_row?: string;
  status?: 'ACTIVE' | 'PENDING' | 'DISCONTINUED';
  addedBy?: string;
  addedAt?: string;
  eVersionAvailable?: boolean;
  isPhysicalAvailable?: boolean;
  eBookUrl?: string;
  eBookFileName?: string;
  penaltyRate?: number;
  discountExpiresAt?: string;
  replacementPrice?: number; // basis for damage fee calculation
}

export interface UserDiscount {
  id: string;
  userId: string;
  targetType: 'book' | 'genre' | 'overall';
  targetValue: string; // book ID, genre name, or "all"
  discountPercentage: number;
  expiresAt: string; // ISO string
}

export interface Loan {
  id: string;
  bookId: string;
  bookTitle: string;
  author: string;
  coverColor: string;
  coverImage?: string;
  designType: 'classic' | 'minimal' | 'modern' | 'geometric' | 'academic';
  dueDate: string; // ISO string
  borrowedDate: string; // ISO string
  daysRemaining: number;
  isOverdue: boolean;
  ratePerDay: number; // current rate, but let's make sure we compute active billing
  isDiscountedLoan: boolean; // if borrowed under discount (applicable for first 14 days)
  hasExtendedDiscountLoan?: boolean; // one-time extension within the 14-day discount window (up to 3 days)
  hasExtendedNormalLoan?: boolean; // one-time extension past the 14-day discount window (up to 7 days)
  originalDurationDays: number; // original requested borrow duration in days
  memberName?: string;
  memberId?: string;
  paymentMethod?: string;
  amountPaid?: number;
  isDigital?: boolean;
}

export interface PendingPickup {
  id: string;
  bookId: string;
  bookTitle: string;
  author: string;
  coverColor: string;
  coverImage?: string;
  designType: 'classic' | 'minimal' | 'modern' | 'geometric' | 'academic';
  pickupCode: string;
  expiresAt: string; // ISO string (24 hours from creation)
  amountPaid: number;
  memberName?: string;
  memberId?: string;
  paymentMethod?: string;
  selectedDurationDays?: number;
}

export interface Penalty {
  id: string;
  bookTitle: string;
  type: 'Overdue' | 'Damaged Pages' | 'Lost Book' | 'Late Pickup Rejection' | 'Pickup Reservation Expired';
  amount: number;
  accruedDays: number;
  status: 'Unpaid' | 'Paid';
  dateAdded: string;
  // Any payment (partial or full) stamps this and resets the
  // 14-day suspension grace window from that date.
  lastPaymentDate?: string | null;
  paymentMethod?: 'Cash' | 'M-Pesa';
  memberId?: string;
  memberName?: string;
}

export type MemberStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' | 'DELETED';

export interface Member {
  id: string;
  name: string;
  email: string;
  phone?: string;
  nationalId?: string;
  status: MemberStatus;
  joinedAt: string;
}

export type Genre =
  | 'All'
  | 'Fiction'
  | 'Science'
  | 'History'
  | 'Law'
  | 'Medicine'
  | 'Biography'
  | 'Technology'
  | 'Religion'
  | 'Politics'
  | 'Philosophy'
  | 'Poetry'
  | 'Drama'
  | 'Travel'
  | 'Children'
  | 'Art';
