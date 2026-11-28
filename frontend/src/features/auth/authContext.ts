import { createContext } from 'react';
import type { CurrentUserResponse, Role } from '@/api/generated/model';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

/** Why a sign-in attempt failed: wrong credentials, too many tries, or the server could not be reached or answered badly. */
export class LoginError extends Error {
  readonly reason: 'invalid-credentials' | 'rate-limited' | 'unavailable';

  constructor(reason: LoginError['reason']) {
    super(reason);
    this.reason = reason;
  }
}

export interface AuthContextValue {
  status: AuthStatus;
  user: CurrentUserResponse | null;
  /**
   * While the stored session is being confirmed (`loading`), the role it had last time, if known; null otherwise. The
   * header uses it so it does not stay empty while the server wakes up.
   */
  expectedRole: Role | null;
  /** Resolves with the signed-in account; rejects with a {@link LoginError}. */
  login: (email: string, password: string) => Promise<CurrentUserResponse>;
  logout: () => Promise<void>;
  /** Reloads the signed-in account, e.g. after it confirms its email; keeps the current one if that fails. */
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
