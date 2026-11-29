import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe';
import { stubGeolocation } from '@/test/geolocation';
import { holdRequests, stubFetchRoutes } from '@/test/http';
import { renderRoute } from '@/test/render';

const BAKERY = {
  slug: 'panaderia-la-union',
  name: 'Panadería La Unión',
  type: 'COOPERATIVE',
  sectors: ['FOOD'],
  activityTypes: ['PRODUCT'],
  province: 'SANTA_FE',
  district: 'Rosario',
  locality: 'Centro',
  description: 'Panificados, facturas y viandas para comedores.',
};

const PRINTER = {
  slug: 'grafica-norte',
  name: 'Gráfica Norte',
  type: 'ERT',
  sectors: ['PRINTING', 'SERVICES'],
  activityTypes: ['SERVICE'],
  province: 'CORDOBA',
  district: 'Capital',
  locality: 'Alberdi',
};

function result(items: unknown[], total = items.length) {
  return {
    items,
    total,
    page: 0,
    size: 20,
    types: [
      { type: 'COOPERATIVE', count: 1 },
      { type: 'ERT', count: 1 },
    ],
    sectors: [
      { sector: 'FOOD', count: 1 },
      { sector: 'TEXTILE', count: 0 },
      { sector: 'METALWORKING', count: 0 },
      { sector: 'PRINTING', count: 1 },
      { sector: 'SERVICES', count: 1 },
      { sector: 'OTHER', count: 0 },
    ],
    activityTypes: [
      { activityType: 'WORK', count: 0 },
      { activityType: 'SERVICE', count: 1 },
      { activityType: 'PRODUCT', count: 1 },
    ],
  };
}

const SEARCH = 'GET /api/organizations';

function requestedUrls(fetchMock: ReturnType<typeof stubFetchRoutes>) {
  return fetchMock.mock.calls
    .map(([input]) => input)
    .filter(
      (url): url is string => typeof url === 'string' && url.startsWith('/api/organizations'),
    );
}

function names() {
  return screen
    .getAllByRole('article')
    .map((article) => within(article).getByRole('heading').textContent);
}

const LOCATED_BAKERY = {
  slug: 'panaderia-la-union',
  name: 'Panadería La Unión',
  type: 'COOPERATIVE',
  sectors: ['FOOD'],
  places: [
    {
      type: 'MAIN',
      province: 'SANTA_FE',
      district: 'Rosario',
      locality: 'Centro',
      latitude: -32.95,
      longitude: -60.64,
      approximate: false,
    },
  ],
};

describe('public directory of organizations', () => {
  it('shows the organization of a pin while the mouse is over it', async () => {
    stubFetchRoutes({
      [SEARCH]: { body: result([BAKERY, PRINTER]) },
      'GET /api/map/organizations': { body: [LOCATED_BAKERY] },
    });

    renderRoute('/organizations?view=map');
    const pin = await screen.findByTitle('Panadería La Unión', undefined, { timeout: 5000 });
    await userEvent.hover(pin);

    expect(
      await screen.findByRole('group', { name: 'Entidad elegida: Panadería La Unión' }),
    ).toBeVisible();
    await userEvent.unhover(pin);
    await waitFor(() => {
      expect(
        screen.queryByRole('group', { name: 'Entidad elegida: Panadería La Unión' }),
      ).not.toBeInTheDocument();
    });
  });

  it('has no accessibility violations on the map view', async () => {
    stubFetchRoutes({
      [SEARCH]: { body: result([BAKERY, PRINTER]) },
      'GET /api/map/organizations': { body: [LOCATED_BAKERY] },
    });

    const { container } = renderRoute('/organizations?view=map');
    await screen.findByRole(
      'region',
      { name: 'Mapa de las entidades encontradas' },
      { timeout: 5000 },
    );
    // userEvent clicks without a position, which Leaflet needs to place the click on the map.
    fireEvent.click(await screen.findByTitle('Panadería La Unión'));

    await expectNoA11yViolations(container);
  });

  it('shows the same search on a map in place of the list, and back', async () => {
    const fetchMock = stubFetchRoutes({
      [SEARCH]: { body: result([BAKERY, PRINTER]) },
      'GET /api/map/organizations': { body: [LOCATED_BAKERY] },
    });

    renderRoute('/organizations?q=pan&sector=food');
    await screen.findByText(/2 entidades/);
    await userEvent.click(screen.getByRole('button', { name: 'Ver en el mapa' }));

    expect(
      await screen.findByRole(
        'region',
        { name: 'Mapa de las entidades encontradas' },
        { timeout: 5000 },
      ),
    ).toBeVisible();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/map/organizations?q=pan&sector=FOOD',
      expect.anything(),
    );
    expect(screen.queryByText(/En el mapa está/)).not.toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Gráfica Norte' })).not.toBeInTheDocument();

    // userEvent clicks without a position, which Leaflet needs to place the click on the map.
    fireEvent.click(await screen.findByTitle('Panadería La Unión'));
    expect(
      screen.getByRole('group', { name: 'Entidad elegida: Panadería La Unión' }),
    ).toBeVisible();
    // Two user clicks this close make Leaflet simulate a double click, which jsdom cannot place on the map.
    fireEvent.click(screen.getByRole('button', { name: 'Close popup' }));
    expect(
      screen.queryByRole('group', { name: 'Entidad elegida: Panadería La Unión' }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Ver el listado' }));
    expect(await screen.findByRole('article', { name: 'Gráfica Norte' })).toBeInTheDocument();
  });

  it('lists the organizations with what they do, where they are and the way to their profile', async () => {
    stubFetchRoutes({ [SEARCH]: { body: result([PRINTER, BAKERY]) } });

    renderRoute('/organizations');

    expect(screen.getByRole('heading', { level: 1, name: 'Entidades' })).toBeInTheDocument();
    expect(await screen.findByText('2 entidades')).toBeInTheDocument();
    expect(names()).toEqual(['Gráfica Norte', 'Panadería La Unión']);

    const bakery = screen.getByRole('article', { name: 'Panadería La Unión' });
    expect(within(bakery).getByText('Cooperativa')).toBeInTheDocument();
    expect(within(bakery).getByText('Centro, Rosario, Santa Fe')).toBeInTheDocument();
    expect(within(bakery).getByText('Alimentos')).toBeInTheDocument();
    expect(within(bakery).getByText(BAKERY.description)).toBeInTheDocument();
    expect(
      within(bakery).getByRole('link', { name: 'Ver la ficha de Panadería La Unión' }),
    ).toHaveAttribute('href', '/organizations/panaderia-la-union');

    const printer = screen.getByRole('article', { name: 'Gráfica Norte' });
    expect(within(printer).getByText('Empresa recuperada')).toBeInTheDocument();
    expect(within(printer).getByText('Gráfica, Servicios')).toBeInTheDocument();
  });

  it('shows how many organizations each filter value would leave', async () => {
    stubFetchRoutes({ [SEARCH]: { body: result([PRINTER, BAKERY]) } });

    renderRoute('/organizations');

    const filters = await screen.findByRole('complementary', { name: 'Filtros' });
    expect(await within(filters).findByRole('checkbox', { name: 'Alimentos 1' })).not.toBeChecked();
    expect(within(filters).getByRole('checkbox', { name: 'Textil 0' })).toBeInTheDocument();
    expect(
      within(filters).getByRole('checkbox', { name: 'Empresa recuperada 1' }),
    ).toBeInTheDocument();
  });

  it('searches the typed words and keeps them in the address', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([BAKERY]) } });

    renderRoute('/organizations');

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar entidades' }),
      'panaderia rosario',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(await screen.findByText('1 entidad encontrada')).toBeInTheDocument();
    expect(requestedUrls(fetchMock)).toContain('/api/organizations?q=panaderia+rosario&size=20');
    expect(
      screen.getByRole('button', { name: 'Quitar la búsqueda panaderia rosario' }),
    ).toBeInTheDocument();
  });

  it('reads the search and the filters from the address', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([PRINTER]) } });

    renderRoute(
      '/organizations?q=grafica&type=ert&sector=printing&sector=services&sector=mining&province=cordoba&sort=relevance&page=2',
    );

    expect(await screen.findByRole('searchbox', { name: 'Buscar entidades' })).toHaveValue(
      'grafica',
    );
    expect(requestedUrls(fetchMock)).toContain(
      '/api/organizations?q=grafica&type=ERT&sector=PRINTING&sector=SERVICES&province=CORDOBA&page=1&size=20',
    );
    const filters = screen.getByRole('complementary', { name: 'Filtros' });
    expect(await within(filters).findByRole('checkbox', { name: /^Gráfica/ })).toBeChecked();
    expect(within(filters).getByRole('combobox', { name: 'Provincia' })).toHaveValue('Córdoba');
  });

  it('narrows by a filter from the first page and removes it from its pill', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([BAKERY]) } });

    renderRoute('/organizations?page=3');

    const filters = await screen.findByRole('complementary', { name: 'Filtros' });
    await userEvent.click(await within(filters).findByRole('checkbox', { name: 'Alimentos 1' }));

    expect(requestedUrls(fetchMock)).toContain('/api/organizations?sector=FOOD&size=20');

    await userEvent.click(screen.getByRole('button', { name: 'Quitar el filtro Alimentos' }));
    expect(requestedUrls(fetchMock).at(-1)).toBe('/api/organizations?size=20');
  });

  it('clears every filter at once', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([BAKERY]) } });

    renderRoute('/organizations?q=pan&type=cooperative');

    await userEvent.click(await screen.findByRole('button', { name: 'Limpiar' }));

    expect(requestedUrls(fetchMock).at(-1)).toBe('/api/organizations?size=20');
    expect(screen.getByRole('searchbox', { name: 'Buscar entidades' })).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Limpiar' })).not.toBeInTheDocument();
  });

  it('orders by distance by default, and by relevance once there are words to match', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([BAKERY]) } });
    stubGeolocation({ latitude: -34.60372, longitude: -58.38159 });

    renderRoute('/organizations');

    await waitFor(() => {
      expect(requestedUrls(fetchMock).at(-1)).toBe(
        '/api/organizations?sort=DISTANCE&lat=-34.6&lng=-58.38&size=20',
      );
    });
    expect(screen.getByRole('combobox', { name: 'Ordenar por' })).toHaveValue('Más cercanas');

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar entidades' }), {
      target: { value: 'pan' },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));

    await waitFor(() => {
      expect(requestedUrls(fetchMock).at(-1)).toBe('/api/organizations?q=pan&size=20');
    });
    expect(screen.getByRole('combobox', { name: 'Ordenar por' })).toHaveValue('Relevancia');
  });

  it('orders by relevance without words when the visitor chooses it', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([BAKERY]) } });

    renderRoute('/organizations?sort=relevance');

    expect(await screen.findByRole('combobox', { name: 'Ordenar por' })).toHaveValue('Relevancia');
    expect(requestedUrls(fetchMock)).toEqual(['/api/organizations?size=20']);
  });

  it('keeps ordering by distance when the visitor chose it before searching', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([BAKERY]) } });
    stubGeolocation({ latitude: -34.60372, longitude: -58.38159 });

    renderRoute('/organizations?q=pan&sort=distance');

    await waitFor(() => {
      expect(requestedUrls(fetchMock).at(-1)).toBe(
        '/api/organizations?q=pan&sort=DISTANCE&lat=-34.6&lng=-58.38&size=20',
      );
    });
  });

  it('orders by distance with the location of the visitor rounded to about a kilometer', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([BAKERY]) } });
    const getCurrentPosition = stubGeolocation({ latitude: -34.60372, longitude: -58.38159 });

    renderRoute('/organizations?q=pan');

    await userEvent.click(await screen.findByRole('combobox', { name: 'Ordenar por' }));
    expect(getCurrentPosition).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('option', { name: 'Más cercanas' }));

    await waitFor(() => {
      expect(requestedUrls(fetchMock).at(-1)).toBe(
        '/api/organizations?q=pan&sort=DISTANCE&lat=-34.6&lng=-58.38&size=20',
      );
    });
    expect(screen.queryByText(/ubicación/)).not.toBeInTheDocument();
    expect(requestedUrls(fetchMock).join()).not.toContain('-34.6037');
  });

  it('does not order by distance when the visitor does not share the location', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([BAKERY]) } });
    stubGeolocation(null);

    renderRoute('/organizations?sort=distance');

    expect(await screen.findByText(/No nos diste permiso para ver tu ubicación/)).toBeVisible();
    expect(await screen.findByRole('article')).toBeVisible();
    expect(requestedUrls(fetchMock)).toEqual(['/api/organizations?size=20']);
  });

  it('pages through the results', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([BAKERY], 45) } });

    renderRoute('/organizations');

    const pages = await screen.findByRole('navigation', { name: 'Páginas de resultados' });
    await userEvent.click(within(pages).getByRole('button', { name: 'Página 3' }));

    expect(requestedUrls(fetchMock).at(-1)).toBe('/api/organizations?page=2&size=20');
  });

  it('suggests what to do when nothing is found', async () => {
    const fetchMock = stubFetchRoutes({ [SEARCH]: { body: result([]) } });

    renderRoute('/organizations?q=zapatillas');

    expect(
      await screen.findByText('No encontramos entidades con esa búsqueda'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ver todas las entidades' }));

    expect(requestedUrls(fetchMock).at(-1)).toBe('/api/organizations?size=20');
  });

  it('says when the organizations cannot be loaded', async () => {
    stubFetchRoutes({ [SEARCH]: { status: 500 } });

    renderRoute('/organizations');

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar las entidades');
  });

  it('has no accessibility violations', async () => {
    stubFetchRoutes({ [SEARCH]: { body: result([PRINTER, BAKERY], 45) } });

    const { container } = renderRoute('/organizations?q=pan&sector=food');
    await screen.findAllByRole('article');

    await expectNoA11yViolations(container);
  });
});

describe('public directory while the first search loads', () => {
  it('says it is searching and shows the shape of the results, without any organization', async () => {
    holdRequests(stubFetchRoutes({}), SEARCH);

    renderRoute('/organizations');

    // The count's heading is the live region that says it.
    expect(await screen.findByText('Buscando entidades…')).toHaveAttribute('role', 'status');
    await waitFor(() => {
      expect(document.querySelector('.mantine-Skeleton-root')).not.toBeNull();
    });
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
});
