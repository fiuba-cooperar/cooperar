import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { saveTokens } from '@/api/session';
import { expectNoA11yViolations } from '@/test/axe';
import { holdRequests, stubFetchNetworkError, stubFetchRoutes } from '@/test/http';
import { fill } from '@/test/form';
import { renderRoute } from '@/test/render';

const fullProfile = {
  slug: 'la-cacerola',
  name: 'La Cacerola',
  type: 'ERT',
  legalName: 'Cooperativa de Trabajo La Cacerola Ltda.',
  sectors: ['FOOD'],
  activityTypes: ['PRODUCT', 'SERVICE'],
  description: 'Panificados para comercios y particulares.',
  startYear: 2003,
  workerCount: 45,
  phone: '11 1234-5678',
  whatsapp: '11 8765-4321',
  email: 'contacto@example.org',
  website: 'https://lacacerola.example.org',
  socialMedia: '@lacacerola',
  openingHours: [
    ...(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'] as const).map((day) => ({
      day,
      opensAt: '08:00',
      closesAt: '17:00',
    })),
    { day: 'SATURDAY', opensAt: '09:00', closesAt: '12:00' },
    { day: 'SATURDAY', opensAt: '15:00', closesAt: '18:00' },
  ],
  responseTime: 'TWO_DAYS',
  addresses: [
    {
      type: 'MAIN',
      province: 'CITY_OF_BUENOS_AIRES',
      district: 'Comuna 5',
      locality: 'Almagro',
      street: 'Gascón 1234',
      additionalReferences: 'Portón verde',
      location: { latitude: -34.6, longitude: -58.42, approximate: false },
    },
  ],
  photos: { logoUrl: null, coverUrl: null, gallery: [] },
};

const minimalProfile = {
  slug: 'sin-datos',
  name: 'Sin Datos',
  type: 'COOPERATIVE',
  legalName: null,
  sectors: ['OTHER'],
  activityTypes: ['WORK'],
  description: null,
  startYear: null,
  workerCount: null,
  phone: null,
  whatsapp: null,
  email: null,
  website: null,
  socialMedia: null,
  openingHours: [],
  responseTime: null,
  addresses: [
    {
      type: 'MAIN',
      province: 'SANTA_FE',
      district: 'Rosario',
      locality: 'Centro',
      street: null,
      additionalReferences: null,
      location: null,
    },
  ],
  photos: { logoUrl: null, coverUrl: null, gallery: [] },
};

/** Answers the profile of `slug` and an empty product list. */
function stubProfile(slug: string, profile: unknown) {
  return stubFetchRoutes({
    [`GET /api/organizations/${slug}`]: { body: profile },
    [`GET /api/organizations/${slug}/products`]: { body: [] },
  });
}

describe('OrganizationProfilePage', () => {
  it('asks the API for the organization in the URL', async () => {
    const fetchMock = stubProfile('la-cacerola', fullProfile);

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByRole('heading', { level: 1, name: 'La Cacerola' })).toBeVisible();
    expect(fetchMock).toHaveBeenCalledWith('/api/organizations/la-cacerola', expect.anything());
  });

  it('counts a view of the profile', async () => {
    const fetchMock = stubProfile('la-cacerola', fullProfile);

    renderRoute('/organizations/la-cacerola');

    await screen.findByRole('heading', { level: 1, name: 'La Cacerola' });
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/organizations/la-cacerola/views',
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });

  it('shows the logo, the cover and the gallery', async () => {
    stubProfile('la-cacerola', {
      ...fullProfile,
      photos: {
        logoUrl: 'https://img.example/logo.png',
        coverUrl: 'https://img.example/cover.png',
        gallery: [
          { id: 'g1', url: 'https://img.example/1.png' },
          { id: 'g2', url: 'https://img.example/2.png' },
        ],
      },
    });

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByRole('img', { name: 'Logo de La Cacerola' })).toHaveAttribute(
      'src',
      'https://img.example/logo.png',
    );
    const photos = screen.getByRole('region', { name: 'Fotos' });
    expect(within(photos).getByRole('img', { name: 'Foto 2 de La Cacerola' })).toHaveAttribute(
      'src',
      'https://img.example/2.png',
    );
    expect(document.querySelector('img[src="https://img.example/cover.png"]')).not.toBeNull();
  });

  it('opens the gallery photos over the page and goes through them', async () => {
    stubProfile('la-cacerola', {
      ...fullProfile,
      photos: {
        logoUrl: null,
        coverUrl: null,
        gallery: [
          { id: 'g1', url: 'https://img.example/1.png' },
          { id: 'g2', url: 'https://img.example/2.png' },
          { id: 'g3', url: 'https://img.example/3.png' },
        ],
      },
    });

    renderRoute('/organizations/la-cacerola');

    await userEvent.click(await screen.findByRole('button', { name: 'Ver Foto 3 de La Cacerola' }));

    const viewer = await screen.findByRole('dialog');
    expect(within(viewer).getByText('Foto 3 de 3')).toBeInTheDocument();
    expect(within(viewer).getByRole('img', { name: 'Foto 3 de La Cacerola' })).toHaveAttribute(
      'src',
      'https://img.example/3.png',
    );

    await userEvent.click(within(viewer).getByRole('button', { name: 'Foto siguiente' }));
    expect(within(viewer).getByRole('img', { name: 'Foto 1 de La Cacerola' })).toBeInTheDocument();

    await userEvent.keyboard('{ArrowLeft}');
    expect(within(viewer).getByRole('img', { name: 'Foto 3 de La Cacerola' })).toBeInTheDocument();

    await userEvent.click(within(viewer).getByRole('button', { name: 'Foto anterior' }));
    expect(within(viewer).getByText('Foto 2 de 3')).toBeInTheDocument();

    await userEvent.click(within(viewer).getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('shows no empty strip when the organization has no cover', async () => {
    stubProfile('la-cacerola', {
      ...fullProfile,
      photos: { logoUrl: 'https://img.example/logo.png', coverUrl: null, gallery: [] },
    });

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByRole('heading', { level: 1, name: 'La Cacerola' })).toBeVisible();
    expect(screen.getByRole('img', { name: 'Logo de La Cacerola' })).toBeVisible();
    // The page has other images (the site logo, the map tiles): only the ones of the organization count.
    const sources = Array.from(document.querySelectorAll('img')).map((image) =>
      image.getAttribute('src'),
    );
    expect(sources.filter((src) => src?.startsWith('https://img.example/'))).toEqual([
      'https://img.example/logo.png',
    ]);
  });

  it('lists the other addresses, without the street the organization keeps private', async () => {
    stubProfile('la-cacerola', {
      ...fullProfile,
      addresses: [
        ...fullProfile.addresses,
        {
          type: 'SECONDARY',
          province: 'BUENOS_AIRES',
          district: 'Quilmes',
          locality: 'Bernal',
          street: 'Belgrano 10',
          additionalReferences: 'Galpón azul',
          location: null,
        },
        {
          type: 'SECONDARY',
          name: 'Depósito',
          province: 'CORDOBA',
          district: 'Capital',
          locality: 'Alberdi',
          street: null,
          additionalReferences: null,
          location: null,
        },
      ],
    });

    renderRoute('/organizations/la-cacerola');

    const contact = await screen.findByRole('region', { name: 'Datos de contacto' });
    expect(within(contact).getByText('Secundaria Quilmes')).toBeVisible();
    expect(within(contact).getByText('Depósito · Secundaria')).toBeVisible();
    expect(within(contact).getByText(/Belgrano 10, Bernal, Quilmes, Buenos Aires/)).toBeVisible();
    expect(within(contact).getByText('Galpón azul')).toBeVisible();
    expect(within(contact).getByText('Alberdi, Capital, Córdoba')).toBeVisible();
  });

  it('titles the main address with its name when it has one', async () => {
    stubProfile('la-cacerola', {
      ...fullProfile,
      addresses: [{ ...fullProfile.addresses[0], name: 'Planta' }],
    });

    renderRoute('/organizations/la-cacerola');

    const contact = await screen.findByRole('region', { name: 'Datos de contacto' });
    expect(within(contact).getByText('Planta')).toBeVisible();
    expect(within(contact).queryByText('Dirección')).not.toBeInTheDocument();
    expect(within(contact).getByText('Gascón 1234, Almagro, Comuna 5')).toBeVisible();
  });

  it('shows every located address on a larger map, each pin with its title', async () => {
    stubProfile('la-cacerola', {
      ...fullProfile,
      addresses: [
        { ...fullProfile.addresses[0], name: 'Planta' },
        {
          type: 'SECONDARY',
          province: 'BUENOS_AIRES',
          district: 'Quilmes',
          locality: 'Bernal',
          street: 'Belgrano 10',
          additionalReferences: null,
          location: { latitude: -34.71, longitude: -58.28, approximate: false },
        },
        {
          type: 'SECONDARY',
          name: 'Depósito',
          province: 'CORDOBA',
          district: 'Capital',
          locality: 'Alberdi',
          street: null,
          additionalReferences: null,
          location: { latitude: -31.4, longitude: -64.2, approximate: true },
        },
      ],
    });

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByRole('heading', { name: 'Ubicación principal' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Ver otras ubicaciones' }));

    const dialog = await screen.findByRole('dialog', { name: 'Ubicaciones de La Cacerola' });
    expect(
      await within(dialog).findByRole(
        'region',
        { name: 'Mapa con todas las ubicaciones de La Cacerola' },
        { timeout: 5000 },
      ),
    ).toBeVisible();
    expect(within(dialog).getByText('Planta · Principal')).toBeInTheDocument();
    expect(within(dialog).getByText('Secundaria Quilmes')).toBeInTheDocument();
    expect(within(dialog).getByText('Depósito · Secundaria')).toBeInTheDocument();
  });

  it('keeps the plain title and no button when there is only the main address', async () => {
    stubProfile('la-cacerola', fullProfile);

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByRole('heading', { name: 'Ubicación' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Ver otras ubicaciones' })).not.toBeInTheDocument();
  });

  it('leaves the photos section out when the gallery is empty', async () => {
    stubProfile('la-cacerola', fullProfile);

    renderRoute('/organizations/la-cacerola');

    await screen.findByRole('heading', { level: 1, name: 'La Cacerola' });
    expect(screen.queryByRole('region', { name: 'Fotos' })).not.toBeInTheDocument();
  });

  it('shows the public data, the contact details and the map', async () => {
    stubProfile('la-cacerola', fullProfile);

    renderRoute('/organizations/la-cacerola');

    await screen.findByRole('heading', { level: 1, name: 'La Cacerola' });
    expect(screen.getByText('Alimentos')).toBeVisible();
    expect(screen.getByText('Empresa recuperada')).toBeVisible();
    const about = screen.getByRole('region', { name: 'Sobre la entidad' });
    expect(within(about).getByText('Cooperativa de Trabajo La Cacerola Ltda.')).toBeVisible();
    expect(within(about).getByText('2003')).toBeVisible();
    expect(within(about).getByText('45')).toBeVisible();
    expect(within(about).getByText('Servicio')).toBeVisible();
    expect(screen.getByText('Almagro, Ciudad Autónoma de Buenos Aires')).toBeVisible();
    expect(screen.getByText('Panificados para comercios y particulares.')).toBeVisible();

    const contact = screen.getByRole('region', { name: 'Datos de contacto' });
    expect(within(contact).getByText('Gascón 1234, Almagro, Comuna 5')).toBeVisible();
    expect(within(contact).getByText('Portón verde')).toBeVisible();
    expect(within(contact).getByRole('link', { name: '11 8765-4321' })).toBeVisible();
    expect(within(contact).getByRole('link', { name: 'lacacerola.example.org' })).toHaveAttribute(
      'href',
      'https://lacacerola.example.org',
    );
    expect(within(contact).getByText('@lacacerola')).toBeVisible();
    expect(within(contact).getByText('Lunes a viernes: 8:00 a 17:00')).toBeVisible();
    expect(within(contact).getByText('Sábado: 9:00 a 12:00 y 15:00 a 18:00')).toBeVisible();
    expect(within(contact).getByText('48 horas')).toBeVisible();
    expect(within(contact).getByRole('link', { name: '11 1234-5678' })).toHaveAttribute(
      'href',
      'tel:1112345678',
    );
    expect(within(contact).getByRole('link', { name: 'contacto@example.org' })).toHaveAttribute(
      'href',
      'mailto:contacto@example.org',
    );
    // The map is lazy-loaded, and the first import of Leaflet can take a while.
    expect(
      await screen.findByRole(
        'region',
        { name: 'Mapa con la ubicación de La Cacerola' },
        { timeout: 5000 },
      ),
    ).toBeVisible();
  });

  it('shows the products section empty when the organization has none', async () => {
    stubFetchRoutes({
      'GET /api/organizations/la-cacerola': { body: fullProfile },
      'GET /api/organizations/la-cacerola/products': { body: [] },
    });

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByRole('heading', { name: 'Productos y servicios' })).toBeVisible();
    expect(await screen.findByText('Esta entidad todavía no cargó productos.')).toBeVisible();
  });

  it('lists the active products and services of the organization', async () => {
    stubFetchRoutes({
      'GET /api/organizations/la-cacerola': { body: fullProfile },
      'GET /api/organizations/la-cacerola/products': {
        body: [
          {
            id: 'p1',
            name: 'Pan de campo',
            category: { id: 'k2', name: 'Alimentos' },
            saleModes: ['RETAIL', 'WHOLESALE'],
            description: 'Horneado a leña',
            indicativePrice: 2200,
            photos: [],
          },
          {
            id: 'p2',
            name: 'Capacitación',
            category: { id: 'k4', name: 'Servicios' },
            saleModes: ['WHOLESALE'],
            description: null,
            indicativePrice: null,
            photos: [],
          },
        ],
      },
    });

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByText('Pan de campo')).toBeVisible();
    expect(screen.getByText('Desde $ 2.200')).toBeVisible();
    const bread = screen.getByRole('article', { name: 'Pan de campo' });
    expect(within(bread).getByText('Minorista')).toBeVisible();
    expect(within(bread).getByText('Mayorista')).toBeVisible();
    expect(screen.getByText('Horneado a leña')).toBeVisible();
    expect(screen.getByText('Capacitación')).toBeVisible();
    expect(
      within(screen.getByRole('article', { name: 'Capacitación' })).getByText('Consultar'),
    ).toBeVisible();
  });

  it('lists two full rows of products and links to the catalog for the rest', async () => {
    const product = (n: number) => ({
      id: `p${String(n)}`,
      name: `Producto ${String(n)}`,
      category: { id: 'k2', name: 'Alimentos' },
      saleModes: ['RETAIL'],
      description: null,
      indicativePrice: null,
      photos: [],
    });
    stubFetchRoutes({
      'GET /api/organizations/la-cacerola': { body: fullProfile },
      'GET /api/organizations/la-cacerola/products': {
        body: Array.from({ length: 10 }, (_, index) => product(index + 1)),
      },
    });

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByText('Producto 6')).toBeVisible();
    expect(screen.queryByText('Producto 7')).not.toBeInTheDocument();
    expect(screen.getByLabelText('10 en total')).toHaveTextContent('10');
    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute(
      'href',
      '/catalog?organization=la-cacerola',
    );
  });

  it('does not offer the catalog when every product is already listed', async () => {
    stubFetchRoutes({
      'GET /api/organizations/la-cacerola': { body: fullProfile },
      'GET /api/organizations/la-cacerola/products': {
        body: [
          {
            id: 'p1',
            name: 'Pan de campo',
            category: { id: 'k2', name: 'Alimentos' },
            saleModes: ['RETAIL'],
            description: null,
            indicativePrice: null,
            photos: [],
          },
        ],
      },
    });

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByText('Pan de campo')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Ver todos' })).not.toBeInTheDocument();
  });

  it('leaves out the data the organization did not load or keeps private', async () => {
    stubProfile('sin-datos', minimalProfile);

    renderRoute('/organizations/sin-datos');

    await screen.findByRole('heading', { level: 1, name: 'Sin Datos' });
    const about = screen.getByRole('region', { name: 'Sobre la entidad' });
    expect(within(about).queryByText('Razón social')).not.toBeInTheDocument();
    expect(within(about).queryByText('Trabajadores')).not.toBeInTheDocument();
    const contact = screen.getByRole('region', { name: 'Datos de contacto' });
    expect(within(contact).getByText('Centro, Rosario')).toBeVisible();
    expect(within(contact).queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Ubicación' })).not.toBeInTheDocument();
  });

  it('marks only the area on the map when the street is private', async () => {
    stubProfile('sin-datos', {
      ...minimalProfile,
      addresses: [
        {
          ...minimalProfile.addresses[0],
          location: { latitude: -32.95, longitude: -60.64, approximate: true },
        },
      ],
    });

    renderRoute('/organizations/sin-datos');

    expect(
      await screen.findByRole(
        'region',
        { name: 'Mapa con la zona de Sin Datos' },
        { timeout: 5000 },
      ),
    ).toBeVisible();
    expect(screen.getByText(/el mapa marca solo la zona/i)).toBeVisible();
  });

  it('copies the link to the profile', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    stubProfile('la-cacerola', fullProfile);

    renderRoute('/organizations/la-cacerola');
    await userEvent.click(await screen.findByRole('button', { name: 'Copiar enlace' }));

    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(await screen.findByRole('button', { name: 'Enlace copiado' })).toBeVisible();
  });

  it('shows the not found page for an unknown organization', async () => {
    stubFetchRoutes({
      'GET /api/organizations/no-existe': { status: 404, body: { status: 404 } },
    });

    renderRoute('/organizations/no-existe');

    expect(await screen.findByRole('heading', { name: 'Página no encontrada' })).toBeVisible();
  });

  it('shows an error when the backend is unreachable', async () => {
    stubFetchNetworkError();

    renderRoute('/organizations/la-cacerola');

    expect(await screen.findByText('No pudimos cargar la ficha')).toBeVisible();
  });

  it('has no accessibility violations', async () => {
    stubProfile('la-cacerola', fullProfile);

    const { container } = renderRoute('/organizations/la-cacerola');
    await screen.findByRole('heading', { level: 1, name: 'La Cacerola' });

    await expectNoA11yViolations(container);
  });

  it('hides the facts it has no value for, also what the organization offers', async () => {
    stubProfile('sin-datos', { ...minimalProfile, activityTypes: [], startYear: 1998 });

    renderRoute('/organizations/sin-datos');

    const about = await screen.findByRole('region', { name: 'Sobre la entidad' });
    expect(within(about).getByText('Año de inicio')).toBeVisible();
    expect(within(about).queryByText('Qué ofrecen')).not.toBeInTheDocument();
  });

  it('leaves out the section about the organization when it has nothing to show', async () => {
    stubProfile('sin-datos', { ...minimalProfile, activityTypes: [] });

    renderRoute('/organizations/sin-datos');

    await screen.findByRole('heading', { level: 1, name: 'Sin Datos' });
    expect(screen.queryByRole('region', { name: 'Sobre la entidad' })).not.toBeInTheDocument();
  });

  it('sends a general inquiry to the organization, without a quantity', async () => {
    const fetchMock = stubFetchRoutes({
      'GET /api/organizations/la-cacerola': { body: fullProfile },
      'GET /api/organizations/la-cacerola/products': { body: [] },
      'POST /api/organizations/la-cacerola/inquiries': {
        status: 201,
        body: { id: 'q1', sentAt: '2026-11-23T12:00:00Z' },
      },
    });
    const user = userEvent.setup();
    renderRoute('/organizations/la-cacerola');

    await user.click(await screen.findByRole('button', { name: 'Contactar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Contactar a La Cacerola' });
    expect(within(dialog).queryByRole('textbox', { name: /Cantidad/ })).not.toBeInTheDocument();
    await fill(within(dialog).getByRole('textbox', { name: /Nombre/ }), 'Ana Pérez');
    await fill(within(dialog).getByRole('textbox', { name: 'Email' }), 'ana@example.com');
    await fill(within(dialog).getByRole('textbox', { name: /Mensaje/ }), '¿Hacen envíos?');
    await user.click(within(dialog).getByRole('button', { name: 'Enviar consulta' }));

    expect(await screen.findByText('Consulta enviada')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('fue derivada a La Cacerola');
    const post = fetchMock.mock.calls.find(
      ([input, init]) =>
        init?.method === 'POST' && typeof input === 'string' && input.endsWith('/inquiries'),
    );
    expect(post?.[0]).toBe('/api/organizations/la-cacerola/inquiries');
    expect(JSON.parse(post?.[1]?.body as string)).toEqual({
      senderName: 'Ana Pérez',
      senderEmail: 'ana@example.com',
      message: '¿Hacen envíos?',
    });
  });

  it('tells when the organization is no longer available to be asked', async () => {
    stubFetchRoutes({
      'GET /api/organizations/la-cacerola': { body: fullProfile },
      'GET /api/organizations/la-cacerola/products': { body: [] },
      'POST /api/organizations/la-cacerola/inquiries': { status: 404, body: {} },
    });
    const user = userEvent.setup();
    renderRoute('/organizations/la-cacerola');

    await user.click(await screen.findByRole('button', { name: 'Contactar' }));
    const dialog = await screen.findByRole('dialog');
    await fill(within(dialog).getByRole('textbox', { name: /Nombre/ }), 'Ana');
    await fill(within(dialog).getByRole('textbox', { name: 'Email' }), 'ana@example.com');
    await fill(within(dialog).getByRole('textbox', { name: /Mensaje/ }), 'Hola');
    await user.click(within(dialog).getByRole('button', { name: 'Enviar consulta' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'La entidad ya no está disponible',
    );
  });

  it('disables the contact button on an organization the account manages', async () => {
    saveTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
    stubFetchRoutes({
      'GET /api/me': {
        body: {
          id: 'u1',
          email: 'ana@example.com',
          role: 'COOPERATIVE',
          emailVerified: true,
          organizations: [{ id: 'o1', name: 'La Cacerola', slug: 'la-cacerola' }],
          registrationRequests: [],
        },
      },
      'GET /api/organizations/la-cacerola': { body: fullProfile },
      'GET /api/organizations/la-cacerola/products': { body: [] },
    });
    const user = userEvent.setup();
    renderRoute('/organizations/la-cacerola');

    const button = await screen.findByRole('button', { name: 'Contactar' });
    await vi.waitFor(() => {
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });
    await user.hover(button);
    expect(await screen.findByText('Esta es una de tus entidades')).toBeInTheDocument();
    await user.click(button);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('public profile while it loads', () => {
  it('announces the load at once and then shows the shape of the profile', async () => {
    holdRequests(stubFetchRoutes({}), 'GET /api/organizations/la-cacerola');

    renderRoute('/organizations/la-cacerola');

    // A single announcement: the products inside the skeleton do not add their own.
    expect(screen.getByRole('status')).toHaveTextContent('Cargando la ficha');
    expect(document.querySelector('.mantine-Skeleton-root')).toBeNull();
    await waitFor(() => {
      expect(document.querySelector('.mantine-Skeleton-root')).not.toBeNull();
    });
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    await expectNoA11yViolations(document.body);
  });
});
