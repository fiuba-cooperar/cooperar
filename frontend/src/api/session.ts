import { Role } from '@/api/generated/model';

const ACCESS_TOKEN_KEY = 'cooperar:accessToken';
const REFRESH_TOKEN_KEY = 'cooperar:refreshToken';
const ROLE_KEY = 'cooperar:role';

/** Fired when the stored session can no longer be renewed, so the UI can drop the signed-in state. */
export const SESSION_EXPIRED_EVENT = 'cooperar:session-expired';

// Storage can be unavailable (private mode, blocked site data); the app then behaves as signed out.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  return read(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return read(REFRESH_TOKEN_KEY);
}

export function saveTokens(tokens: { accessToken: string; refreshToken: string }): void {
  try {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  } catch {
    // Without storage the session lasts only until the page is reloaded.
  }
}

/**
 * The role of the stored session's account, kept so the header can show the signed-in actions at once while the
 * server confirms the session (it can take a while to wake up). Only the UI uses it: the API checks every request.
 */
export function getStoredRole(): Role | null {
  const role = read(ROLE_KEY);
  return Object.values(Role).find((value) => value === role) ?? null;
}

export function saveRole(role: Role): void {
  try {
    localStorage.setItem(ROLE_KEY, role);
  } catch {
    // Without storage the header waits for the server, as it does on a first visit.
  }
}

export function clearTokens(): void {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
  } catch {
    // Nothing to clear.
  }
}
