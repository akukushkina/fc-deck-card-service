// Thin fetch wrapper. Requests go through the api-gateway, which checks the access token and
// passes the user on to the services. The browser never sends X-User-Id itself (the gateway removes it).
//
// The session (access token, refresh token, username) is kept in localStorage. When a request gets 401
// because the access token expired (after 15 minutes), the refresh token is exchanged once for a new pair
// and the request is repeated.

const SESSION_KEY = 'fc.session';
// Empty string = same origin (Vite proxies /api to the gateway in dev). Set VITE_API_BASE_URL for other setups.
const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '';

export interface Session {
  token: string;
  refreshToken: string;
  username: string;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type SessionListener = (session: Session | null) => void;
const listeners = new Set<SessionListener>();

export function onSessionChange(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSession(): Session | null {
  try {
    const stored = localStorage.getItem(SESSION_KEY);
    return stored ? (JSON.parse(stored) as Session) : null;
  } catch {
    return null;
  }
}

function setSession(session: Session | null): void {
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
  listeners.forEach((listener) => listener(session));
}

interface AuthResponse {
  token: string;
  refreshToken: string;
  username: string;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the api-gateway is running.');
  }
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response));
  }
  return (await response.json()) as T;
}

export async function login(email: string, password: string): Promise<Session> {
  const data = await post<AuthResponse>('/api/v1/auth/login', { email, password });
  const session = { token: data.token, refreshToken: data.refreshToken, username: data.username };
  setSession(session);
  return session;
}

/** Creates an account (POST /api/v1/auth/register). It returns no tokens; sign in afterwards. */
export async function register(username: string, email: string, password: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ username, email, password }),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the api-gateway is running.');
  }
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response));
  }
}
/** Revokes the refresh tokens on the server, then forgets the session. */
export async function logout(): Promise<void> {
  const session = getSession();
  setSession(null);
  if (!session) {
    return;
  }
  try {
    await fetch(`${BASE_URL}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.token}` },
    });
  } catch {
    // The local session is gone either way.
  }
}

/** Forgets the local session without calling the server, for example after the account is deleted. */
export function forgetSession(): void {
  setSession(null);
}

// One refresh at a time, shared by the requests that got 401 together.
let refreshing: Promise<Session | null> | null = null;

function refreshSession(): Promise<Session | null> {
  if (!refreshing) {
    const current = getSession();
    refreshing = (async () => {
      if (!current?.refreshToken) {
        return null;
      }
      try {
        const data = await post<AuthResponse>('/api/v1/auth/refresh', { refreshToken: current.refreshToken });
        const next = { token: data.token, refreshToken: data.refreshToken, username: data.username ?? current.username };
        setSession(next);
        return next;
      } catch {
        setSession(null);
        return null;
      }
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** Sent as JSON, or as multipart form data when it is a FormData (file uploads). */
  body?: unknown;
  query?: Record<string, string | number>;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return handle<T>(await sendWithRefresh(path, options));
}

/** Fetches a file (for example an export) and returns its content and the file name the server suggests. */
export async function download(path: string): Promise<{ blob: Blob; fileName: string | null }> {
  const response = await sendWithRefresh(path, {});
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response));
  }
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  return { blob: await response.blob(), fileName: match ? decodeURIComponent(match[1]) : null };
}

// Sends once; on 401 renews the access token with the refresh token and sends again.
async function sendWithRefresh(path: string, options: RequestOptions): Promise<Response> {
  const response = await send(path, options, getSession());
  if (response.status !== 401) {
    return response;
  }
  const renewed = await refreshSession();
  if (!renewed) {
    throw new ApiError(401, 'Your session has ended. Please sign in again.');
  }
  return send(path, options, renewed);
}

async function send(path: string, options: RequestOptions, session: Session | null): Promise<Response> {
  const { method = 'GET', body, query } = options;
  const url = new URL(`${BASE_URL}${path}`, window.location.origin);
  if (query) {
    Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, String(value)));
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (session) {
    headers.Authorization = `Bearer ${session.token}`;
  }
  const multipart = body instanceof FormData;
  if (body !== undefined && !multipart) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    return await fetch(url, {
      method,
      headers,
      // For FormData the browser sets the multipart Content-Type with its boundary itself.
      body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the api-gateway is running.');
  }
}

async function handle<T>(response: Response): Promise<T> {
  if (!response.ok) {
    if (response.status === 401) {
      setSession(null);
    }
    throw new ApiError(response.status, await readErrorMessage(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string };
    if (data.message) {
      return data.message;
    }
  } catch {
    // Response had no JSON body; fall through to a generic message.
  }
  switch (response.status) {
    case 401:
      return 'Your session has ended. Please sign in again.';
    case 403:
      return 'You do not have access to this resource.';
    case 404:
      return 'Not found.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    default:
      return `Request failed (${response.status}).`;
  }
}