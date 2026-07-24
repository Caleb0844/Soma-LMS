/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Book, Loan, PendingPickup, Penalty, Member } from './types';

// Seed data removed — populate from the Spring Boot API.
//
//   BOOKS_DATA        <- GET /api/books
//   INITIAL_LOANS     <- GET /api/borrows/member/{id}
//   INITIAL_PICKUPS   <- GET /api/pickups/member/{id}
//   INITIAL_PENALTIES <- GET /api/penalties/member/{id}
//   INITIAL_MEMBERS   <- GET /api/auth/members
//
// Type definitions live in types.ts and are unchanged.

export const BOOKS_DATA: Book[] = [];

export const INITIAL_LOANS: Loan[] = [];

export const INITIAL_PICKUPS: PendingPickup[] = [];

export const INITIAL_PENALTIES: Penalty[] = [];

export const INITIAL_MEMBERS: Member[] = [];
