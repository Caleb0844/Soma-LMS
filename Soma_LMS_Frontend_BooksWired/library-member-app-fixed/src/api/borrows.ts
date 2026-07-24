/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';

interface BackendBorrowResult {
  id: number;
}

export async function createBorrow(
  memberId: number,
  titleId: number,
  durationHours: number,
  isWalkin: boolean = true
): Promise<BackendBorrowResult> {
  return apiRequest<BackendBorrowResult>('/borrows', {
    method: 'POST',
    params: {
      memberId,
      titleId,
      durationHours,
      borrowType: 'PHYSICAL',
      isWalkin,
    },
  });
}

export async function returnBorrow(borrowId: number, isDamaged: boolean = false): Promise<void> {
  await apiRequest(`/borrows/${borrowId}/return`, {
    method: 'PUT',
    params: { isDamaged },
  });
}
