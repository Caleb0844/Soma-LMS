/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Base URL of the Spring Boot backend. Change this one line when you
// deploy — nothing else in the app should ever hardcode localhost.
export const API_BASE_URL = 'http://localhost:8080/api';

const TOKEN_KEY = 'soma_lms_token';

// ---------- token storage ----------

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// ---------- envelope shape ----------
// Every backend response is wrapped by GlobalResponseWrapper /
// GlobalExceptionHandler as { status, message, data }. This mirrors
// that shape so callers can rely on it instead of guessing.

export interface ApiEnvelope<T> {
  status: number;
  message: string;
  data: T;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

// ---------- core request function ----------

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  params?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  // Some endpoints (login, register) must work with no token yet.
  skipAuth?: boolean;
}

function buildUrl(path: string, params?: RequestOptions['params']): string {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url.toString();
}

/**
 * The one function every API module calls through. Attaches the JWT
 * automatically, unwraps the { status, message, data } envelope, and
 * turns a non-2xx response into a thrown ApiError with the backend's
 * actual message (never a generic "request failed").
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', params, body, skipAuth = false } = options;

  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(buildUrl(path, params), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Some endpoints (e.g. deleteBook) return a plain string, which the
  // backend's ResponseBodyAdvice deliberately does not wrap. Handle
  // both shapes rather than assuming JSON.
  const text = await response.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }

  if (!response.ok) {
    const envelope = parsed as Partial<ApiEnvelope<unknown>> | null;
    const message =
      envelope && typeof envelope === 'object' && 'message' in envelope
        ? String(envelope.message)
        : `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }

  // Wrapped success response.
  if (
    parsed &&
    typeof parsed === 'object' &&
    'data' in (parsed as Record<string, unknown>) &&
    'status' in (parsed as Record<string, unknown>)
  ) {
    return (parsed as ApiEnvelope<T>).data;
  }

  // Plain string or already-bare JSON — return as-is.
  return parsed as T;
}
