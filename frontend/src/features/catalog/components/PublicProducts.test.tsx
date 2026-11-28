import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe';
import { holdRequests, stubFetchRoutes } from '@/test/http';
import { renderRoute } from '@/test/render';
import { PublicProducts } from './PublicProducts';

const BREAD = {
  id: 'p1',
  name: 'Pan de campo',
  type: 'PRODUCT',
  category: { id: 'k2', name: 'Alimentos' },
  saleModes: ['WHOLESALE', 'RETAIL'],
  description: 'Horneado a leña',
  indicativePrice: 2200,
  photos: [],
};

const TRAINING = {
  id: 'p2',
  name: 'Capacitación',
  type: 'SERVICE',
  category: { id: 'k4', name: 'Servicios' },
  saleModes: ['WHOLESALE'],
  photos: [],
};

function renderProducts() {
  renderRoute('/profile', [{ path: '/profile', element: <PublicProducts slug="la-cacerola" /> }]);
}

describe('public products of an organization', () => {
  it('shows the same cards as the catalog, without repeating the organization', async () => {
    stubFetchRoutes({
      'GET /api/organizations/la-cacerola/products': { body: [BREAD, TRAINING] },
    });

    renderProducts();

    const bread = await screen.findByRole('article', { name: 'Pan de campo' });
    expect(within(bread).getByText('Alimentos')).toBeInTheDocument();
    expect(within(bread).getByText('Minorista')).toBeInTheDocument();
    expect(within(bread).getByText('Mayorista')).toBeInTheDocument();
    expect(within(bread).getByText('Precio orientativo')).toBeInTheDocument();
    expect(within(bread).getByText('Desde $ 2.200')).toBeInTheDocument();
    expect(within(bread).getByRole('link', { name: 'Pan de campo' })).toHaveAttribute(
      'href',
      '/catalog/p1',
    );
    expect(
      within(bread).getByRole('link', { name: 'Pedir presupuesto de Pan de campo' }),
    ).toHaveAttribute('href', '/catalog/p1#inquiry');
    // Only the product's own links: the profile already says whose it is and where.
    expect(within(bread).getAllByRole('link')).toHaveLength(2);

    const training = screen.getByRole('article', { name: 'Capacitación' });
    expect(within(training).getByText('Precio')).toBeInTheDocument();
    expect(within(training).getByText('Consultar')).toBeInTheDocument();
    expect(within(training).getByText('Mayorista')).toBeInTheDocument();
    expect(within(training).queryByText('Minorista')).not.toBeInTheDocument();
    await expectNoA11yViolations(document.body);
  });
});

describe('public products while they load', () => {
  it('keeps the heading and announces the load, then shows the shape of the cards', async () => {
    holdRequests(stubFetchRoutes({}), 'GET /api/organizations/la-cacerola/products');

    renderProducts();

    expect(screen.getByRole('heading', { name: 'Productos y servicios' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando los productos');
    await waitFor(() => {
      expect(document.querySelector('.mantine-Skeleton-root')).not.toBeNull();
    });
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
});
