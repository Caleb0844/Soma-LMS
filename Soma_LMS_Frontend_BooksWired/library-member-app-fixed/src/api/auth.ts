/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiRequest, setToken, clearToken } from './client';

// Mirrors com.emC.enums.Roles on the backend exactly.
export type BackendRole =
  | 'MEMBER'
  | 'LIBRARY_MANAGER'
  | 'LIBRARIAN'
  | 'FINANCE_OFFICER'
  | 'SUPER_ADMIN';

// The app's own role labels, used throughout the existing UI.
export type AppRole =
  | 'Member'
  | 'Library Manager'
  | 'Librarian'
  | 'Finance Officer'
  | 'Super Admin';

const ROLE_MAP: Record<BackendRole, AppRole> = {
  MEMBER: 'Member',
  LIBRARY_MANAGER: 'Library Manager',
  LIBRARIAN: 'Librarian',
  FINANCE_OFFICER: 'Finance Officer',
  SUPER_ADMIN: 'Super Admin',
};

export function toAppRole(role: BackendRole): AppRole {
  return ROLE_MAP[role];
}

export interface AuthResponse {
  token: string;
  username: string;
  role: BackendRole;
  userId: number;
}

export interface RegisterRequest {
  fullName: string;
  phoneNumber: string;
  nationalId?: string;
  address?: string;
  username?: string;
  password: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

/** Decoded JWT payload — permissions travel here per-request. */
export interface DecodedToken {
  role: BackendRole;
  permissions: string[];
  userId: number;
  sub: string;
  iat: number;
  exp: number;
}

/**
 * Decodes the JWT payload without verifying the signature — signature
 * verification is the server's job. This only reads claims already
 * trusted because the token came straight from a successful login.
 */
export function decodeToken(token: string): DecodedToken {
  const payload = token.split('.')[1];
  const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(json);
}

export async function login(username: string, password: string): Promise<AuthResponse> {
  const body: LoginRequest = { username, password };
  const result = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body,
    skipAuth: true,
  });
  setToken(result.token);
  return result;
}

/** Member self-registration. Always creates a MEMBER account. */
export async function registerMember(request: RegisterRequest): Promise<AuthResponse> {
  const result = await apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: request,
    skipAuth: true,
  });
  setToken(result.token);
  return result;
}

export function logout(): void {
  clearToken();
}

/**
 * Registers a walk-in client as a real member WITHOUT touching the
 * current session's stored token. Using the plain registerMember()
 * here would silently log out whichever staff member is at the desk.
 * A random password is generated since the client sets none at the
 * desk — they collect real credentials from the office later.
 */
export async function registerWalkinMember(fullName: string, phoneNumber: string): Promise<AuthResponse> {
  const randomPassword = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const request: RegisterRequest = {
    fullName,
    phoneNumber,
    password: randomPassword,
  };
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: request,
    skipAuth: true,
  });
}

export interface BackendMember {
  id: number;
  fullName: string;
  phoneNumber: string;
}

export async function findMemberByPhone(phoneNumber: string): Promise<BackendMember | null> {
  try {
    return await apiRequest<BackendMember>(`/auth/members/by-phone/${encodeURIComponent(phoneNumber)}`);
  } catch {
    return null;
  }
}
