/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';

export type DisplayRole = 'Library Manager' | 'Librarian' | 'Finance Officer' | 'Super Admin';
type BackendRole = 'LIBRARY_MANAGER' | 'LIBRARIAN' | 'FINANCE_OFFICER' | 'SUPER_ADMIN';

const TO_BACKEND_ROLE: Record<DisplayRole, BackendRole> = {
  'Library Manager': 'LIBRARY_MANAGER',
  'Librarian': 'LIBRARIAN',
  'Finance Officer': 'FINANCE_OFFICER',
  'Super Admin': 'SUPER_ADMIN',
};

const TO_DISPLAY_ROLE: Record<string, DisplayRole> = {
  LIBRARY_MANAGER: 'Library Manager',
  LIBRARIAN: 'Librarian',
  FINANCE_OFFICER: 'Finance Officer',
  SUPER_ADMIN: 'Super Admin',
};

// Shape the existing AdminManagement UI already expects.
export interface StaffAccount {
  id: string;
  fullName: string;
  role: DisplayRole;
  username: string;
  status: 'Active' | 'Deactivated';
}

interface BackendUser {
  id: number;
  fullName: string;
  username: string | null;
  role: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' | 'DELETED';
}

function mapStaff(u: BackendUser): StaffAccount {
  return {
    id: String(u.id),
    fullName: u.fullName,
    role: TO_DISPLAY_ROLE[u.role] || 'Librarian',
    username: u.username || '',
    status: u.status === 'ACTIVE' ? 'Active' : 'Deactivated',
  };
}

export async function fetchStaff(): Promise<StaffAccount[]> {
  const users = await apiRequest<BackendUser[]>('/auth/staff');
  return users.map(mapStaff);
}

export async function createStaffAccount(
  fullName: string,
  phoneNumber: string,
  username: string,
  password: string,
  role: DisplayRole,
  createdByUserId: number
): Promise<StaffAccount> {
  const result = await apiRequest<BackendUser>('/auth/staff', {
    method: 'POST',
    params: { createdBy: createdByUserId },
    body: {
      fullName,
      username,
      password,
      phoneNumber,
      role: TO_BACKEND_ROLE[role],
    },
  });
  return mapStaff(result);
}
