/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';

interface BackendSavedBook {
  id: number;
  bookTitle: { id: number };
}

interface ToggleResult {
  saved: boolean;
  message: string;
}

export async function fetchMemberSavedBookIds(memberId: number): Promise<string[]> {
  const saved = await apiRequest<BackendSavedBook[]>(`/saved-books/member/${memberId}`);
  return saved.map((s) => String(s.bookTitle.id));
}

export async function toggleSaveBook(memberId: number, titleId: number): Promise<ToggleResult> {
  return apiRequest<ToggleResult>('/saved-books/toggle', {
    method: 'POST',
    params: { memberId, titleId },
  });
}
