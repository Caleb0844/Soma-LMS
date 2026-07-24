/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';
import { Book } from '../types';

// Shape returned by Spring Boot's BookTitle entity (GET /api/books etc).
// Genre comes back as a nested object, not a plain string.
interface BackendBookTitle {
  id: number;
  genre: { id: number; name: string } | null;
  title: string;
  author: string;
  isbn: string | null;
  publisher: string | null;
  yearOfPublication: number | null;
  totalCopies: number;
  availableCopies: number;
  availabilityStatus: string;
  eVersionAvailable: boolean;
  coverPhotoUrl: string | null;
  eVersionUrl: string | null;
  customBorrowingPrice: number | null;
  replacementPrice: number | null;
  dailyPenaltyRate: number | null;
  isPhysicalAvailable: boolean;
  discountPercentage: number | null;
  discountAllocatedCopies: number | null;
  discountBorrowedCopiesCount: number | null;
  discountExpiresAt: string | null;
  status: 'PENDING' | 'ACTIVE' | 'DISCONTINUED';
  addedBy: string | null;
  addedAt: string | null;
}

// Cosmetic-only display variety — the backend has no per-book color or
// card design field, so these two are picked deterministically from the
// book's own id (same book always renders the same way) purely for
// visual variety. They are never treated as real data anywhere else.
const COVER_COLORS = [
  'from-amber-700 to-amber-950',
  'from-emerald-700 to-emerald-950',
  'from-sky-700 to-sky-950',
  'from-rose-700 to-rose-950',
  'from-violet-700 to-violet-950',
  'from-stone-700 to-stone-950',
];
const DESIGN_TYPES: Book['designType'][] = ['classic', 'minimal', 'modern', 'geometric', 'academic'];

function pickByHash<T>(options: T[], seed: number): T {
  return options[seed % options.length];
}

/** Maps one backend BookTitle record into the shape the UI already expects. */
function mapBookTitle(b: BackendBookTitle): Book {
  return {
    id: String(b.id),
    title: b.title,
    author: b.author,
    publisher: b.publisher || '',
    genre: b.genre?.name || '',
    // No description field exists on the backend yet — honest empty
    // string rather than invented cover copy.
    description: '',
    coverColor: pickByHash(COVER_COLORS, b.id),
    coverImage: b.coverPhotoUrl || undefined,
    designType: pickByHash(DESIGN_TYPES, b.id),
    price: b.customBorrowingPrice ?? 0,
    discountPercentage: b.discountPercentage ?? 0,
    // Ratings are intentionally not wired yet (added back to the UI later).
    rating: 0,
    publishedYear: b.yearOfPublication ?? 0,
    // No page count field exists on the backend yet.
    pages: 0,
    isbn: b.isbn || '',
    discountAllocatedCopies: b.discountAllocatedCopies ?? undefined,
    discountBorrowedCopiesCount: b.discountBorrowedCopiesCount ?? undefined,
    totalCopies: b.totalCopies,
    availableCopies: b.availableCopies,
    status: b.status,
    addedBy: b.addedBy || undefined,
    addedAt: b.addedAt || undefined,
    eVersionAvailable: b.eVersionAvailable,
    isPhysicalAvailable: b.isPhysicalAvailable,
    eBookUrl: b.eVersionUrl || undefined,
    penaltyRate: b.dailyPenaltyRate ?? undefined,
    discountExpiresAt: b.discountExpiresAt || undefined,
    replacementPrice: b.replacementPrice ?? undefined,
  };
}

/** Member-facing catalogue — only active, priced books (backend already filters this). */
export async function fetchActiveBooks(): Promise<Book[]> {
  const books = await apiRequest<BackendBookTitle[]>('/books');
  return books.map(mapBookTitle);
}

/** Admin-facing full catalogue, including PENDING/DISCONTINUED titles. */
export async function fetchAllBooksAdmin(): Promise<Book[]> {
  const books = await apiRequest<BackendBookTitle[]>('/books/admin/all');
  return books.map(mapBookTitle);
}

export async function searchBooks(keyword: string): Promise<Book[]> {
  const books = await apiRequest<BackendBookTitle[]>('/books/search', {
    params: { keyword },
  });
  return books.map(mapBookTitle);
}

export async function fetchBooksByGenre(genreId: number): Promise<Book[]> {
  const books = await apiRequest<BackendBookTitle[]>(`/books/genre/${genreId}`);
  return books.map(mapBookTitle);
}

/**
 * Sets pricing on a book — Finance Officer's price assignment. This is
 * also what flips a PENDING book to ACTIVE on the backend, making it
 * visible in the member catalogue for the first time.
 */
export async function setBookPrice(
  titleId: number,
  borrowingPrice: number,
  replacementPrice: number,
  penaltyRate: number
): Promise<Book> {
  const result = await apiRequest<BackendBookTitle>(`/books/${titleId}/price`, {
    method: 'PUT',
    params: { borrowingPrice, replacementPrice, penaltyRate },
  });
  return mapBookTitle(result);
}

export interface NewBookPayload {
  title: string;
  author: string;
  isbn?: string;
  publisher?: string;
  yearOfPublication?: number;
  totalCopies: number;
  availableCopies: number;
  eVersionAvailable: boolean;
  isPhysicalAvailable: boolean;
  coverPhotoUrl?: string;
  eVersionUrl?: string;
  addedBy: string;
}

/** Creates a brand new title — lands as PENDING, in Finance's unpriced queue. */
export async function createBookTitle(genreId: number, payload: NewBookPayload): Promise<Book> {
  const result = await apiRequest<BackendBookTitle>('/books', {
    method: 'POST',
    params: { genreId },
    body: payload,
  });
  return mapBookTitle(result);
}

/** Adds copies to an existing title. */
export async function addBookCopies(titleId: number, count: number): Promise<Book> {
  const result = await apiRequest<BackendBookTitle>(`/books/${titleId}/copies`, {
    method: 'PUT',
    params: { count },
  });
  return mapBookTitle(result);
}
