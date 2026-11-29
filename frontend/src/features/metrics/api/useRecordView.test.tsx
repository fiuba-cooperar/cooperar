import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { saveTokens } from '@/api/session';
import { stubFetchRoutes } from '@/test/http';
import { renderRoute } from '@/test/render';
import { useAuth } from '@/features/auth/useAuth';
import { useRecordView, type ViewedPage } from './useRecordView';

function Page({ page }: { page: ViewedPage }) {
  useRecordView(page);
  return <p>Página ({useAuth().status})</p>;
}

function renderPage(page: ViewedPage) {
  return renderRoute('/', [{ path: '/', element: <Page page={page} /> }]);
}

function viewsSent(fetchMock: ReturnType<typeof stubFetchRoutes>, url: string) {
  return fetchMock.mock.calls.filter(([input, init]) => input === url && init?.method === 'POST')
    .length;
}

const PROFILE: ViewedPage = { kind: 'organization', slug: 'la-litoralena' };
const PRODUCT: ViewedPage = { kind: 'product', id: 'p1', organizationSlug: 'la-litoralena' };

describe('useRecordView', () => {
  it('sends the view of a page once per browser session', async () => {
    const url = '/api/organizations/la-litoralena/views';
    const fetchMock = stubFetchRoutes({ [`POST ${url}`]: { status: 204 } });

    const first = renderPage(PROFILE);
    await screen.findByText(/Página/);
    await waitFor(() => {
      expect(viewsSent(fetchMock, url)).toBe(1);
    });
    first.unmount();
    renderPage(PROFILE);
    await screen.findByText(/Página/);

    expect(viewsSent(fetchMock, url)).toBe(1);
  });

  it('sends the view of a product to its own address', async () => {
    const url = '/api/products/p1/views';
    const fetchMock = stubFetchRoutes({ [`POST ${url}`]: { status: 204 } });

    renderPage(PRODUCT);

    await waitFor(() => {
      expect(viewsSent(fetchMock, url)).toBe(1);
    });
  });

  it('shows the page even when the view cannot be sent', async () => {
    stubFetchRoutes({ 'POST /api/organizations/la-litoralena/views': { status: 429 } });

    renderPage(PROFILE);

    expect(await screen.findByText(/Página/)).toBeInTheDocument();
  });

  it('does not send the views of the organizations of the account', async () => {
    saveTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
    const fetchMock = stubFetchRoutes({
      'GET /api/me': {
        body: {
          id: 'u1',
          email: 'ana@coop.local',
          role: 'COOPERATIVE',
          emailVerified: true,
          organizations: [{ id: 'c1', name: 'La Litoraleña', slug: 'la-litoralena' }],
          registrationRequests: [],
        },
      },
    });

    renderPage(PRODUCT);
    await screen.findByText('Página (authenticated)');

    expect(viewsSent(fetchMock, '/api/products/p1/views')).toBe(0);
  });
});
