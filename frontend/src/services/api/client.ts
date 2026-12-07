import type { AuthResponse } from '../../types/api';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

const ACCESS_TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refreshToken';
const SESSION_ID_KEY = 'sessionId';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthTokens(auth: Partial<AuthResponse>): void {
  try {
    if (auth.token) localStorage.setItem(ACCESS_TOKEN_KEY, auth.token);
    if (auth.refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, auth.refreshToken);
    if (auth.sessionId !== undefined && auth.sessionId !== null) {
      localStorage.setItem(SESSION_ID_KEY, String(auth.sessionId));
    }
  } catch {
    // Ignore storage write errors in restricted browser contexts
  }
}

export function clearAuthStorage(): void {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(SESSION_ID_KEY);
    localStorage.removeItem('username');
    localStorage.removeItem('user');
  } catch {
    // Ignore storage removal errors
  }
}

let unauthorizedListener: (() => void) | null = null;
export function registerUnauthorizedListener(listener: (() => void) | null): void {
  unauthorizedListener = listener;
}

let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as AuthResponse;
      if (!data?.token) {
        return null;
      }
      setAuthTokens(data);
      return data.token;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function parseErrorMessage(response: Response): Promise<string> {
  const errorText = await response.text();
  if (!errorText) {
    return `Request failed (${response.status})`;
  }
  try {
    const parsed = JSON.parse(errorText) as { message?: string; error?: string; detail?: string };
    return parsed.message || parsed.error || parsed.detail || errorText;
  } catch {
    return errorText;
  }
}

async function parseResponseBody<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return null as T;
  }
  const text = await response.text();
  if (!text) {
    return null as T;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return { message: text } as T;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {}
): Promise<T> {
  const { skipAuthRefresh = false, headers: customHeaders, ...restOptions } = options;
  const token = getAccessToken();
  const refreshToken = getRefreshToken();

  const buildHeaders = (activeToken: string | null): Record<string, string> => ({
    'Content-Type': 'application/json',
    ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
    ...(refreshToken ? { 'X-Refresh-Token': refreshToken } : {}),
    ...((customHeaders as Record<string, string>) || {}),
  });

  let response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...restOptions,
    headers: buildHeaders(token),
  });

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !endpoint.includes('/auth/login') &&
    !endpoint.includes('/auth/register') &&
    !endpoint.includes('/auth/refresh')
  ) {
    const newToken = await refreshAccessTokenSingleFlight();
    if (newToken) {
      response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...restOptions,
        headers: buildHeaders(newToken),
      });
    }
  }

  if (response.status === 401 && !endpoint.includes('/auth/login')) {
    clearAuthStorage();
    unauthorizedListener?.();
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(response.status, message);
  }

  return parseResponseBody<T>(response);
}
