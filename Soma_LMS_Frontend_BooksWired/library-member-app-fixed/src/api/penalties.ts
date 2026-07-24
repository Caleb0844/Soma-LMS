/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';
import { Penalty } from '../types';

interface BackendPenalty {
  id: number;
  member: { id: number; fullName: string };
  bookTitle: { id: number; title: string } | null;
  penaltyType: 'OVERDUE' | 'DAMAGE' | 'LOST_BOOK' | 'LATE_PICKUP_REJECTION' | 'PICKUP_RESERVATION_EXPIRED';
  daysOverdue: number | null;
  originalAmount: number;
  outstandingAmount: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'WAIVED';
  lastPaymentDate: string | null;
  createdAt: string;
}

const TYPE_MAP: Record<BackendPenalty['penaltyType'], Penalty['type']> = {
  OVERDUE: 'Overdue',
  DAMAGE: 'Damaged Pages',
  LOST_BOOK: 'Lost Book',
  LATE_PICKUP_REJECTION: 'Late Pickup Rejection',
  PICKUP_RESERVATION_EXPIRED: 'Pickup Reservation Expired',
};

function mapPenalty(p: BackendPenalty): Penalty {
  return {
    id: String(p.id),
    bookTitle: p.bookTitle?.title || '—',
    type: TYPE_MAP[p.penaltyType],
    amount: p.outstandingAmount,
    accruedDays: p.daysOverdue ?? 0,
    status: p.status === 'PAID' || p.status === 'WAIVED' ? 'Paid' : 'Unpaid',
    dateAdded: p.createdAt,
    lastPaymentDate: p.lastPaymentDate,
    memberId: String(p.member.id),
    memberName: p.member.fullName,
  };
}

export async function fetchMemberPenalties(memberId: number): Promise<Penalty[]> {
  const penalties = await apiRequest<BackendPenalty[]>(`/penalties/member/${memberId}`);
  return penalties.map(mapPenalty);
}

export async function payPenalties(memberId: number, amount: number): Promise<void> {
  await apiRequest('/penalties/pay', {
    method: 'POST',
    params: { memberId, amount, method: 'MPESA' },
  });
}
