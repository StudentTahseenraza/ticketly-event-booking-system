import { loadSession } from '../auth/session';

const BASE_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/$/, '');

export interface FieldIssue {
  field: string;
  message: string;
}

/** An error response from the API (or a failure to reach it, status 0). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: FieldIssue[];

  constructor(status: number, code: string, message: string, details?: FieldIssue[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let onUnauthorized: () => void = () => undefined;
/** The auth provider registers a logout here, so an expired token logs the user out everywhere. */
export const setUnauthorizedHandler = (handler: () => void): void => {
  onUnauthorized = handler;
};

type Query = Record<string, string | number | undefined>;
interface RequestOptions {
  body?: unknown;
  query?: Query;
}

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return `${BASE_URL}${path}${qs ? `?${qs}` : ''}`;
}

export async function request<T>(method: string, path: string, { body, query }: RequestOptions = {}): Promise<T> {
  const token = loadSession()?.token;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    // A 401 with a token means the session expired; a 401 without one is just a failed login.
    if (res.status === 401 && token) onUnauthorized();
    const e = data?.error;
    throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? 'Request failed', e?.details);
  }
  return data as T;
}

/** A message that is safe to show a user. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.details?.length ? err.details.map((d) => d.message).join('. ') : err.message;
  }
  return 'Something went wrong. Please try again.';
}
