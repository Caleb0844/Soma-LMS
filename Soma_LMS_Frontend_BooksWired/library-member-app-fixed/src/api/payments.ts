/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';

export async function recordWalkinPayment(
  memberId: number,
  walkinClientName: string,
  amount: number,
  method: 'MPESA' | 'CASH',
  referenceId: number,
  mpesaReference?: string
): Promise<void> {
  await apiRequest('/payments/walkin', {
    method: 'POST',
    params: {
      memberId,
      walkinClientName,
      amount,
      method,
      referenceId,
      mpesaReference,
    },
  });
}
