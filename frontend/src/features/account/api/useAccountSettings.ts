import { useMutation } from '@tanstack/react-query';
import { changePassword, updateCurrentUser } from '@/api/generated/auth/auth';
import type { ChangePasswordRequest, UpdateAccountRequest } from '@/api/generated/model';
import { saveTokens } from '@/api/session';
import { useAuth } from '@/features/auth/useAuth';

/** Why a change to the account failed: a wrong current password, too many wrong ones, or no usable answer. */
export class AccountSettingsError extends Error {
  readonly reason: 'wrong-password' | 'rate-limited' | 'unavailable';

  constructor(reason: AccountSettingsError['reason']) {
    super(reason);
    this.reason = reason;
  }
}

async function rename(data: UpdateAccountRequest): Promise<void> {
  let response;
  try {
    response = await updateCurrentUser(data);
  } catch {
    throw new AccountSettingsError('unavailable');
  }
  const httpStatus: number = response.status;
  if (httpStatus !== 200) throw new AccountSettingsError('unavailable');
}

async function choosePassword(data: ChangePasswordRequest): Promise<void> {
  let response;
  try {
    response = await changePassword(data);
  } catch {
    throw new AccountSettingsError('unavailable');
  }
  const httpStatus: number = response.status;
  if (httpStatus === 200) {
    // The other sessions were closed; these tokens keep this one open.
    saveTokens(response.data);
    return;
  }
  // The page checks the new password before sending it, so a 400 can only be the current one.
  if (httpStatus === 400) throw new AccountSettingsError('wrong-password');
  throw new AccountSettingsError(httpStatus === 429 ? 'rate-limited' : 'unavailable');
}

/** Changes the name of the account and reloads it, so the header shows the new one; rejects with an {@link AccountSettingsError}. */
export function useRenameAccount() {
  const { refreshUser } = useAuth();
  return useMutation({ mutationFn: rename, onSuccess: refreshUser });
}

/** Changes the password and keeps this session open; rejects with an {@link AccountSettingsError}. */
export function useChangePassword() {
  return useMutation({ mutationFn: choosePassword });
}
