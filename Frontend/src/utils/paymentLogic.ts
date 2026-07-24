/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Penalty } from '../types';

// Members may only split a payment when the outstanding balance
// exceeds this amount. At or below it, they must settle in full.
export const PARTIAL_PAYMENT_THRESHOLD = 300;

// Days a member has to make *any* payment before suspension.
// Any payment resets this window from the date of that payment.
export const SUSPENSION_GRACE_DAYS = 14;

/**
 * Applies a payment across unpaid penalties, oldest first, until the
 * amount is exhausted. Partially covered penalties have their amount
 * reduced and stay Unpaid. Fully covered ones flip to Paid.
 * Every touched penalty gets lastPaymentDate stamped, which is what
 * resets the suspension countdown.
 */
export function applyPartialPayment(
  penalties: Penalty[],
  amountToApply: number,
  method: 'Cash' | 'M-Pesa' = 'M-Pesa'
): { updatedPenalties: Penalty[]; remainingUnpaid: number; amountConsumed: number } {
  const now = new Date().toISOString();
  let remaining = Math.max(0, amountToApply);
  const originalAmount = remaining;

  // Oldest first — index the sort so we can restore original order after.
  const order = penalties.map((p, i) => i);
  order.sort(
    (a, b) =>
      new Date(penalties[a].dateAdded).getTime() -
      new Date(penalties[b].dateAdded).getTime()
  );

  const updated = [...penalties];

  for (const idx of order) {
    const penalty = updated[idx];
    if (penalty.status === 'Paid' || remaining <= 0) continue;

    if (remaining >= penalty.amount) {
      remaining -= penalty.amount;
      updated[idx] = {
        ...penalty,
        amount: 0,
        status: 'Paid',
        lastPaymentDate: now,
        paymentMethod: method,
      };
    } else {
      updated[idx] = {
        ...penalty,
        amount: penalty.amount - remaining,
        lastPaymentDate: now,
        paymentMethod: method,
      };
      remaining = 0;
    }
  }

  const remainingUnpaid = updated
    .filter((p) => p.status === 'Unpaid')
    .reduce((sum, p) => sum + p.amount, 0);

  return {
    updatedPenalties: updated,
    remainingUnpaid,
    amountConsumed: originalAmount - remaining,
  };
}

/**
 * Settles a single penalty in full — used by the Library Manager's
 * "Mark as Paid" checkbox at the desk. Always a full settlement.
 */
export function settlePenaltyInFull(
  penalties: Penalty[],
  penaltyId: string,
  method: 'Cash' | 'M-Pesa'
): Penalty[] {
  const now = new Date().toISOString();
  return penalties.map((p) =>
    p.id === penaltyId
      ? { ...p, amount: 0, status: 'Paid' as const, lastPaymentDate: now, paymentMethod: method }
      : p
  );
}

/**
 * The reference date the grace window counts from: the most recent
 * payment across a member's unpaid penalties, or the oldest unpaid
 * fine's date if no payment has ever been made.
 */
function getGraceReferenceDate(unpaidPenalties: Penalty[]): Date | null {
  if (unpaidPenalties.length === 0) return null;

  const paymentDates = unpaidPenalties
    .map((p) => p.lastPaymentDate)
    .filter((d): d is string => !!d)
    .map((d) => new Date(d).getTime());

  if (paymentDates.length > 0) {
    return new Date(Math.max(...paymentDates));
  }

  const incurredDates = unpaidPenalties.map((p) => new Date(p.dateAdded).getTime());
  return new Date(Math.min(...incurredDates));
}

/**
 * The date at which the account will be suspended if no further
 * payment is made. Null when there is nothing outstanding.
 */
export function getSuspensionDeadline(penalties: Penalty[]): Date | null {
  const unpaid = penalties.filter((p) => p.status === 'Unpaid' && p.amount > 0);
  const reference = getGraceReferenceDate(unpaid);
  if (!reference) return null;

  const deadline = new Date(reference);
  deadline.setDate(deadline.getDate() + SUSPENSION_GRACE_DAYS);
  return deadline;
}

/**
 * A member is suspended only if they have an outstanding balance AND
 * have gone longer than the grace window without paying anything.
 * Paying any amount resets the clock.
 */
export function isAccountSuspended(penalties: Penalty[]): boolean {
  const deadline = getSuspensionDeadline(penalties);
  if (!deadline) return false;
  return new Date() > deadline;
}

/** Whole days left before suspension. Null when nothing is outstanding. */
export function getDaysUntilSuspension(penalties: Penalty[]): number | null {
  const deadline = getSuspensionDeadline(penalties);
  if (!deadline) return null;
  const ms = deadline.getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

/** Whether the member is allowed to split this balance. */
export function canPayPartially(totalOutstanding: number): boolean {
  return totalOutstanding > PARTIAL_PAYMENT_THRESHOLD;
}
