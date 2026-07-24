/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';

export interface LayoutSection { id: string; name: string }
export interface LayoutColumn { id: string; sectionId: string; name: string }
export interface LayoutRow { id: string; columnId: string; name: string; bookId?: string; copies?: number }

export interface FullLibraryLayout {
  sections: LayoutSection[];
  columns: LayoutColumn[];
  rows: LayoutRow[];
}

interface BackendSection { id: number; name: string }
interface BackendColumn { id: number; name: string }
interface BackendRow { id: number; name: string; bookTitle: { id: number } | null; copiesInRow: number }

/**
 * Builds the full tree by walking Section → Column → Row, since the
 * backend only exposes "columns for one section" and "rows for one
 * column" endpoints, not a single flattened fetch. Library layouts are
 * small enough that this N+1 pattern is fine in practice.
 */
export async function fetchFullLibraryLayout(): Promise<FullLibraryLayout> {
  const backendSections = await apiRequest<BackendSection[]>('/shelf/sections');

  const sections: LayoutSection[] = backendSections.map((s) => ({
    id: String(s.id),
    name: s.name,
  }));

  const columns: LayoutColumn[] = [];
  const rows: LayoutRow[] = [];

  for (const section of backendSections) {
    const backendColumns = await apiRequest<BackendColumn[]>(
      `/shelf/sections/${section.id}/columns`
    );
    for (const column of backendColumns) {
      columns.push({ id: String(column.id), sectionId: String(section.id), name: column.name });

      const backendRows = await apiRequest<BackendRow[]>(
        `/shelf/columns/${column.id}/rows`
      );
      for (const row of backendRows) {
        rows.push({
          id: String(row.id),
          columnId: String(column.id),
          name: row.name,
          bookId: row.bookTitle ? String(row.bookTitle.id) : undefined,
          copies: row.copiesInRow,
        });
      }
    }
  }

  return { sections, columns, rows };
}

export async function createSection(name: string, createdBy: number): Promise<void> {
  await apiRequest('/shelf/sections', { method: 'POST', params: { name, createdBy } });
}

export async function renameSection(id: number, name: string): Promise<void> {
  await apiRequest(`/shelf/sections/${id}`, { method: 'PUT', params: { name } });
}

export async function deleteSection(id: number): Promise<void> {
  await apiRequest(`/shelf/sections/${id}`, { method: 'DELETE' });
}

export async function createColumn(sectionId: number, name: string, createdBy: number): Promise<void> {
  await apiRequest('/shelf/columns', { method: 'POST', params: { sectionId, name, createdBy } });
}

export async function renameColumn(id: number, name: string): Promise<void> {
  await apiRequest(`/shelf/columns/${id}`, { method: 'PUT', params: { name } });
}

export async function deleteColumn(id: number): Promise<void> {
  await apiRequest(`/shelf/columns/${id}`, { method: 'DELETE' });
}

export async function createRow(columnId: number, name: string, createdBy: number): Promise<void> {
  await apiRequest('/shelf/rows', { method: 'POST', params: { columnId, name, createdBy } });
}

export async function renameRow(id: number, name: string): Promise<void> {
  await apiRequest(`/shelf/rows/${id}`, { method: 'PUT', params: { name } });
}

export async function deleteRow(id: number): Promise<void> {
  await apiRequest(`/shelf/rows/${id}`, { method: 'DELETE' });
}

export async function assignBookToRow(rowId: number, titleId: number, copies: number): Promise<void> {
  await apiRequest(`/shelf/rows/${rowId}/assign`, { method: 'PUT', params: { titleId, copies } });
}

export async function removeBookFromRow(rowId: number): Promise<void> {
  await apiRequest(`/shelf/rows/${rowId}/remove`, { method: 'PUT' });
}
