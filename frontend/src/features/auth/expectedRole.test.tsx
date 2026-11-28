import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Role } from '@/api/generated/model';
import { getStoredRole, saveRole, saveTokens } from '@/api/session';
import { stubFetchRoutes } from '@/test/http';
import { renderRoute } from '@/test/render';

const COOPERATIVE = {
  id: 'u2',
  email: 'coop@test.local',
  role: 'COOPERATIVE',
  emailVerified: true,
  organizations: [],
  registrationRequests: [],
};

function serverAsleep() {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>(() => undefined)),
  );
}

describe('header while the stored session is confirmed', () => {
  it('shows the signed-in actions of the role the session had, without waiting for the server', () => {
    saveTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
    saveRole(Role.COOPERATIVE);
    serverAsleep();

    renderRoute('/');

    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: 'Mi panel' })).toHaveAttribute(
      'href',
      '/account',
    );
    expect(within(header).getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
    expect(within(header).queryByRole('link', { name: 'Ingresar' })).not.toBeInTheDocument();
  });

  it('shows nothing yet for a stored session whose role is unknown', () => {
    saveTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
    serverAsleep();

    renderRoute('/');

    const header = screen.getByRole('banner');
    expect(within(header).queryByRole('link', { name: 'Mi panel' })).not.toBeInTheDocument();
    expect(within(header).queryByRole('link', { name: 'Ingresar' })).not.toBeInTheDocument();
  });

  it('remembers the role once the server confirms the session', async () => {
    saveTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
    stubFetchRoutes({ 'GET /api/me': { body: COOPERATIVE } });

    renderRoute('/');

    expect(await screen.findByRole('link', { name: 'Mi panel' })).toBeInTheDocument();
    expect(getStoredRole()).toBe(Role.COOPERATIVE);
  });

  it('falls back to the visitor actions and forgets the role when the session is gone', async () => {
    saveTokens({ accessToken: 'stale', refreshToken: 'stale' });
    saveRole(Role.ADMIN);
    stubFetchRoutes({
      'GET /api/me': { status: 401 },
      'POST /api/auth/refresh': { status: 401 },
    });

    renderRoute('/');

    const header = screen.getByRole('banner');
    expect(await within(header).findByRole('link', { name: 'Ingresar' })).toBeInTheDocument();
    expect(getStoredRole()).toBeNull();
  });
});
