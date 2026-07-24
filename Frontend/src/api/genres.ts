/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';

export interface BackendGenre {
  id: number;
  name: string;
}

export async function fetchGenres(): Promise<BackendGenre[]> {
  return apiRequest<BackendGenre[]>('/genres');
}
