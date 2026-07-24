/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';
import { PendingPickup } from '../types';

interface BackendBookRef {
  id: number;
  title: string;
  author: string;
  coverPhotoUrl: string | null;
}

export interface BackendPickupCode {
  id: number;
  bookTitle: BackendBookRef;
  member: { id: number; fullName: string };
  code: string;
  amountPaid: number;
  durationHours: number;
  expiresAt: string;
  status: 'PENDING' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED';
}

const COVER_COLORS = [
  'from-amber-700 to-amber-950',
  'from-emerald-700 to-emerald-950',
  'from-sky-700 to-sky-950',
  'from-rose-700 to-rose-950',
  'from-violet-700 to-violet-950',
  'from-stone-700 to-stone-950',
];
const DESIGN_TYPES: PendingPickup['designType'][] = ['classic', 'minimal', 'modern', 'geometric', 'academic'];
function pickByHash<T>(options: T[], seed: number): T {
  return options[seed % options.length];
}

function mapPickup(p: BackendPickupCode): PendingPickup {
  return {
    id: String(p.id),
    bookId: String(p.bookTitle.id),
    bookTitle: p.bookTitle.title,
    author: p.bookTitle.author,
    coverColor: pickByHash(COVER_COLORS, p.bookTitle.id),
    coverImage: p.bookTitle.coverPhotoUrl || undefined,
    designType: pickByHash(DESIGN_TYPES, p.bookTitle.id),
    pickupCode: p.code,
    expiresAt: p.expiresAt,
    amountPaid: p.amountPaid,
    memberName: p.member.fullName,
    memberId: String(p.member.id),
  };
}

export async function issuePickupCode(
  memberId: number,
  titleId: number,
  durationHours: number,
  amountPaid: number
): Promise<BackendPickupCode> {
  return apiRequest<BackendPickupCode>('/pickups', {
    method: 'POST',
    params: { memberId, titleId, durationHours, amountPaid },
  });
}

export async function fetchMemberPendingPickups(memberId: number): Promise<PendingPickup[]> {
  const pickups = await apiRequest<BackendPickupCode[]>(`/pickups/member/${memberId}/pending`);
  return pickups.map(mapPickup);
}

export async function confirmPickupCode(pickupId: number, confirmedByUserId: number): Promise<void> {
  await apiRequest(`/pickups/${pickupId}/confirm`, {
    method: 'PUT',
    params: { confirmedBy: confirmedByUserId },
  });
}

/**
 * Every member's pending pickups — the Library Manager's real
 * confirmation queue. Requires PICKUP_READ (Library Manager, Super
 * Admin), not available to Librarian or Finance Officer.
 */
export async function fetchAllPendingPickups(): Promise<PendingPickup[]> {
  const pickups = await apiRequest<BackendPickupCode[]>('/pickups/pending');
  return pickups.map(mapPickup);
}
