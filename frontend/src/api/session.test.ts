import { describe, expect, it } from 'vitest';
import { Role } from '@/api/generated/model';
import { clearTokens, getStoredRole, saveRole } from './session';

describe('stored role', () => {
  it('keeps the role until the session is cleared', () => {
    saveRole(Role.ADMIN);
    expect(getStoredRole()).toBe(Role.ADMIN);

    clearTokens();
    expect(getStoredRole()).toBeNull();
  });

  it('ignores a value that is not a role', () => {
    localStorage.setItem('cooperar:role', 'SUPERUSER');
    expect(getStoredRole()).toBeNull();
  });
});
