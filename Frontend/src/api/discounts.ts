/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';

export type BackendDiscountTargetType = 'BOOK' | 'GENRE' | 'MEMBER' | 'OVERALL';

export async function createDiscount(
  targetType: BackendDiscountTargetType,
  targetId: number | undefined,
  percentage: number,
  copiesAllocated: number,
  days: number,
  hours: number,
  minutes: number,
  createdBy: number
): Promise<void> {
  await apiRequest('/discounts', {
    method: 'POST',
    params: {
      targetType,
      targetId,
      percentage,
      copiesAllocated,
      days,
      hours,
      minutes,
      createdBy,
    },
  });
}
