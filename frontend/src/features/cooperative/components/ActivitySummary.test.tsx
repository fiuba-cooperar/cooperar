import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe';
import { holdRequests, stubFetchRoutes } from '@/test/http';
import { expectLoadingSkeleton } from '@/test/loading';
import { renderRoute } from '@/test/render';
import { ActivitySummary } from './ActivitySummary';

const ORGANIZATION = { id: 'c1', name: 'La Litoraleña', slug: 'la-litoralena' };
const URL = '/api/cooperative/organizations/c1/activity';

function activity(overrides: object = {}) {
  return {
    from: '2026-11-22',
    to: '2026-11-28',
    profileViews: 0,
    productViews: 0,
    inquiries: 0,
    topProducts: [],
    ...overrides,
  };
}

const BUSY_WEEK = activity({
  profileViews: 1234,
  productViews: 9,
  inquiries: 2,
  topProducts: [
    { id: 'p1', name: 'Fideos al huevo', views: 8 },
    { id: 'p2', name: 'Ravioles', views: 1 },
  ],
});

function renderSummary() {
  return renderRoute('/', [
    { path: '/', element: <ActivitySummary organization={ORGANIZATION} /> },
  ]);
}

describe('ActivitySummary', () => {
  it('shows the visits, the inquiries and the most seen products of the last 7 days', async () => {
    const fetchMock = stubFetchRoutes({ [`GET ${URL}?days=7`]: { body: BUSY_WEEK } });

    renderSummary();

    const block = screen.getByRole('region', { name: 'Actividad' });
    expect(await within(block).findByText('1.234')).toBeInTheDocument();
    expect(within(block).getByText('Visitas a tu ficha')).toBeInTheDocument();
    expect(within(block).getByText('Visitas a tus productos')).toBeInTheDocument();
    expect(within(block).getByText('Consultas recibidas')).toBeInTheDocument();
    expect(within(block).getByRole('link', { name: 'Ver consultas' })).toHaveAttribute(
      'href',
      '/cooperative/la-litoralena/inquiries',
    );
    const top = within(block).getByRole('region', { name: 'Productos más vistos' });
    // The most seen first; the whole row, with its name and its views, leads to the product.
    const links = within(top).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      '1Fideos al huevo8 visitas',
      '2Ravioles1 visita',
    ]);
    expect(links[0]).toHaveAccessibleName(/^Fideos al huevo\s*8 visitas$/);
    expect(links[0]).toHaveAttribute('href', '/cooperative/la-litoralena/products/p1');
    expect(fetchMock).toHaveBeenCalledWith(`${URL}?days=7`, expect.anything());
  });

  it('switches to the last 30 days', async () => {
    stubFetchRoutes({
      [`GET ${URL}?days=7`]: { body: BUSY_WEEK },
      [`GET ${URL}?days=30`]: { body: activity({ profileViews: 4321 }) },
    });

    renderSummary();
    await screen.findByText('1.234');
    await userEvent.click(screen.getByRole('radio', { name: 'Últimos 30 días' }));

    expect(await screen.findByText('4.321')).toBeInTheDocument();
    // Without views on the products the section stays, and says so instead of leaving an empty list.
    expect(
      within(screen.getByRole('region', { name: 'Productos más vistos' })).getByText(
        'Tus productos todavía no tuvieron visitas en este período.',
      ),
    ).toBeInTheDocument();
  });

  it('explains that there is no activity yet instead of showing zeros', async () => {
    stubFetchRoutes({ [`GET ${URL}?days=7`]: { body: activity() } });

    renderSummary();

    expect(
      await screen.findByText(/Todavía no hubo visitas ni consultas en los últimos 7 días/),
    ).toBeInTheDocument();
    expect(screen.queryByText('Visitas a tu ficha')).toBeNull();
    expect(screen.queryByText('0')).toBeNull();
  });

  it('shows a skeleton while the activity loads', async () => {
    const fetchMock = stubFetchRoutes({});
    holdRequests(fetchMock, `GET ${URL}`);

    renderSummary();

    await expectLoadingSkeleton('Cargando la actividad');
  });

  it('says so when the activity cannot be loaded', async () => {
    stubFetchRoutes({ [`GET ${URL}`]: { status: 500 } });

    renderSummary();

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar la actividad.');
  });

  it('has no accessibility violations', async () => {
    stubFetchRoutes({ [`GET ${URL}?days=7`]: { body: BUSY_WEEK } });

    const { container } = renderSummary();
    await screen.findByText('1.234');

    await expectNoA11yViolations(container);
  });
});
