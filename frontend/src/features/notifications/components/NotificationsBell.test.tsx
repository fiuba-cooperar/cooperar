import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { saveTokens } from '@/api/session';
import { expectNoA11yViolations } from '@/test/axe';
import { holdRequests, stubFetchRoutes } from '@/test/http';
import { expectLoadingSkeleton } from '@/test/loading';
import { renderRoute } from '@/test/render';

const ACCOUNT = {
  id: 'u1',
  email: 'ana@coop.local',
  firstName: 'Ana',
  lastName: 'Pérez',
  role: 'COOPERATIVE',
  emailVerified: true,
  organizations: [{ id: 'c1', name: 'La Litoraleña', slug: 'la-litoralena' }],
  registrationRequests: [],
};

const INQUIRY = {
  id: 'n1',
  type: 'INQUIRY_RECEIVED',
  subject: 'Remera de algodón',
  organizationId: 'c1',
  inquiryId: 'i1',
  createdAt: '2026-11-20T15:00:00Z',
};

function signedIn(notifications: object) {
  saveTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
  return stubFetchRoutes({
    'GET /api/me': { body: ACCOUNT },
    'GET /api/me/notifications': { body: notifications },
    'GET /api/cooperative/organizations/c1/inquiries': {
      body: {
        items: [],
        total: 0,
        page: 0,
        size: 1,
        counts: { newCount: 0, respondedCount: 0, closedCount: 0 },
      },
    },
    'POST /api/me/notifications/read-all': { status: 204 },
  });
}

describe('NotificationsBell', () => {
  it('shows how many are unread and opens the latest from the header', async () => {
    const fetchMock = signedIn({ items: [INQUIRY], total: 1, unread: 1 });

    const { container } = renderRoute('/cooperative/la-litoralena');

    const header = await screen.findByRole('banner');
    const bell = await within(header).findByRole('button', {
      name: 'Notificaciones, 1 sin leer',
    });
    await userEvent.click(bell);

    const dialog = await screen.findByRole('dialog', { name: 'Notificaciones' });
    expect(
      within(dialog).getByRole('link', {
        name: /^Nueva consulta para La Litoraleña sobre «Remera de algodón».*Sin leer$/,
      }),
    ).toHaveAttribute('href', '/cooperative/la-litoralena/inquiries/i1');
    await expectNoA11yViolations(container);

    await userEvent.click(within(dialog).getByRole('button', { name: 'Marcar todas como leídas' }));
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) => url === '/api/me/notifications/read-all' && init?.method === 'POST',
        ),
      ).toBe(true);
    });
  });

  it('closes when following a link inside', async () => {
    signedIn({ items: [INQUIRY], total: 1, unread: 1 });

    renderRoute('/account');
    await userEvent.click(
      await within(await screen.findByRole('banner')).findByRole('button', {
        name: /^Notificaciones/,
      }),
    );
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('link', {
        name: 'Ver todas las notificaciones',
      }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Notificaciones' }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('says so when there are none', async () => {
    signedIn({ items: [], total: 0, unread: 0 });

    renderRoute('/account');
    await userEvent.click(
      await within(await screen.findByRole('banner')).findByRole('button', {
        name: 'Notificaciones',
      }),
    );

    expect(
      within(await screen.findByRole('dialog')).getByText('No tenés notificaciones por ahora.'),
    ).toBeInTheDocument();
  });

  it('shows rows shaped like the notifications while they load', async () => {
    const fetchMock = signedIn({ items: [], total: 0, unread: 0 });
    holdRequests(fetchMock, 'GET /api/me/notifications');

    renderRoute('/cooperative/la-litoralena');

    const header = await screen.findByRole('banner');
    await userEvent.click(await within(header).findByRole('button', { name: 'Notificaciones' }));

    const dialog = await screen.findByRole('dialog', { name: 'Notificaciones' });
    const status = await expectLoadingSkeleton('Cargando las notificaciones', dialog);
    expect(status.querySelectorAll('li')).toHaveLength(3);
  });
});
