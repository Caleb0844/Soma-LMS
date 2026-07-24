/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Book } from '../../types';

// Row shape consumed by MasterBooksTable.
export interface AugmentedBook extends Book {
  publisher: string;
  publishedYear: number;
  isbn: string;
  totalCopies: number;
  availableCopies: number;
  borrowedCount: number;
  eVersionAvailable: boolean;
  shelf_section: string;
  shelf_column: string;
  shelf_row: string;
  borrowingPriceKsh: number;
  replacementPriceKsh: number;
  discountStatus: 'Active' | 'None';
  dailyPenaltyRateKsh: number;
  bookStatus: 'Active' | 'Pending' | 'Discontinued';
  addedBy: string;
  addedAt: string;
}

/**
 * Maps API book records into the table row shape. Missing fields fall
 * back to empty/zero rather than fabricated values, so a gap in the API
 * response is visible rather than silently invented.
 */
export const getAugmentedBooks = (
  currentBooks: Book[],
  currentLoans: any[]
): AugmentedBook[] => {
  return currentBooks.map((book) => {
    const totalCopies = book.totalCopies ?? 0;
    const borrowedCount = currentLoans.filter((l) => l.bookId === book.id).length;
    const availableCopies = book.availableCopies ?? Math.max(0, totalCopies - borrowedCount);
    const hasDiscount = (book.discountPercentage ?? 0) > 0;

    return {
      ...book,
      publisher: book.publisher || '',
      publishedYear: book.publishedYear || 0,
      isbn: book.isbn || '',
      totalCopies,
      availableCopies,
      borrowedCount,
      eVersionAvailable: book.eVersionAvailable ?? false,
      shelf_section: book.shelf_section || '',
      shelf_column: book.shelf_column || '',
      shelf_row: book.shelf_row || '',
      borrowingPriceKsh: book.price ?? 0,
      replacementPriceKsh: book.replacementPrice ?? 0,
      discountStatus: hasDiscount ? 'Active' : 'None',
      dailyPenaltyRateKsh: book.penaltyRate ?? 0,
      bookStatus:
        book.status === 'ACTIVE'
          ? 'Active'
          : book.status === 'DISCONTINUED'
          ? 'Discontinued'
          : 'Pending',
      addedBy: book.addedBy || '',
      addedAt: book.addedAt || '',
    };
  });
};
