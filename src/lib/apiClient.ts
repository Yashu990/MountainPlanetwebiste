/** JSON requests to the Mountain Planet backend, with the customer session cookie. */
import { API_URL } from './api';

export interface User { id: string; email: string; name: string; phone: string; country: string; createdAt: string }

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields: Record<string, string[]> = {}) { super(message); }
}

/** JSON request to the backend with the session cookie. */
export async function api<T = unknown>(path: string, init: { method?: string; json?: unknown } = {}): Promise<T> {
  const res = await fetch(`${API_URL}/api${path}`, {
    method: init.method ?? 'GET',
    credentials: 'include',
    headers: init.json !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: init.json !== undefined ? JSON.stringify(init.json) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? 'Something went wrong. Please try again.', res.status, data.details ?? {});
  return data as T;
}

