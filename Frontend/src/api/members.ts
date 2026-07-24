/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest } from './client';
import { Member, MemberStatus } from '../types';

interface BackendUser {
  id: number;
  fullName: string;
  email: string | null;
  phoneNumber: string;
  nationalId: string | null;
  status: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' | 'DELETED';
  createdAt: string;
}

function mapMember(u: BackendUser): Member {
  return {
    id: String(u.id),
    name: u.fullName,
    email: u.email || '',
    phone: u.phoneNumber,
    nationalId: u.nationalId || undefined,
    status: u.status as MemberStatus,
    joinedAt: u.createdAt,
  };
}

export async function fetchMembers(): Promise<Member[]> {
  const users = await apiRequest<BackendUser[]>('/auth/members');
  return users.map(mapMember);
}

export async function deactivateMember(memberId: number): Promise<void> {
  await apiRequest(`/auth/deactivate/${memberId}`, { method: 'PUT' });
}

/**
 * The backend performs a real, permanent row deletion here — there is
 * no "DELETED" status retained afterward. Once this succeeds, the
 * member is gone from any future fetch, not just hidden.
 */
export async function deleteMember(memberId: number): Promise<void> {
  await apiRequest(`/auth/delete/${memberId}`, { method: 'DELETE' });
}
