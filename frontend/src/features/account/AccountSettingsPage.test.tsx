import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { getAccessToken, getRefreshToken, saveTokens } from '@/api/session';
import { expectNoA11yViolations } from '@/test/axe';
import { stubFetchRoutes } from '@/test/http';
import { renderRoute } from '@/test/render';

const ACCOUNT = {
  id: 'u1',
  email: 'ana@coop.local',
  firstName: 'Ana',
  lastName: 'Pérez',
  role: 'COOPERATIVE',
  emailVerified: true,
  organizations: [],
  registrationRequests: [],
};

const NEW_TOKENS = { accessToken: 'access-2', refreshToken: 'refresh-2', expiresIn: 900 };

function signedIn(routes: Parameters<typeof stubFetchRoutes>[0] = {}) {
  saveTokens({ accessToken: 'access-1', refreshToken: 'refresh-1' });
  return stubFetchRoutes({
    'GET /api/me': { body: ACCOUNT },
    'GET /api/me/notifications': { body: { items: [], total: 0, unread: 0 } },
    ...routes,
  });
}

function bodiesOf(fetchMock: ReturnType<typeof stubFetchRoutes>, method: string, url: string) {
  return fetchMock.mock.calls
    .filter(([path, init]) => path === url && init?.method === method)
    .map(([, init]) => init?.body);
}

async function changePassword(current: string, next: string, confirmation = next) {
  await userEvent.type(await screen.findByLabelText('Contraseña actual'), current);
  await userEvent.type(screen.getByLabelText('Contraseña nueva'), next);
  await userEvent.type(screen.getByLabelText('Repetí la contraseña nueva'), confirmation);
  await userEvent.click(screen.getByRole('button', { name: 'Cambiar la contraseña' }));
}

describe('account settings', () => {
  it('is reached from the account menu', async () => {
    signedIn();

    renderRoute('/account');
    await userEvent.click(await screen.findByRole('button', { name: /Ana Pérez/ }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Mi cuenta' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Mi cuenta' })).toBeInTheDocument();
  });

  it('shows the name and the email, which cannot be changed', async () => {
    signedIn();

    const { container } = renderRoute('/account/settings');

    expect(await screen.findByLabelText('Nombre')).toHaveValue('Ana');
    expect(screen.getByLabelText('Apellido')).toHaveValue('Pérez');
    expect(screen.getByLabelText('Email')).toHaveValue('ana@coop.local');
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Guardar los cambios' })).toBeDisabled();
    await expectNoA11yViolations(container);
  });

  it('saves the new name and shows it in the header', async () => {
    let account = ACCOUNT;
    const fetchMock = signedIn({
      'GET /api/me': () => ({ body: account }),
      'PUT /api/me': () => {
        account = { ...ACCOUNT, firstName: 'Ana María', lastName: 'Gómez' };
        return { body: account };
      },
    });

    renderRoute('/account/settings');
    const firstName = await screen.findByLabelText('Nombre');
    await userEvent.clear(firstName);
    await userEvent.type(firstName, ' Ana María ');
    await userEvent.clear(screen.getByLabelText('Apellido'));
    await userEvent.type(screen.getByLabelText('Apellido'), 'Gómez');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar los cambios' }));

    expect(await screen.findByText('Guardamos tus datos.')).toBeInTheDocument();
    expect(bodiesOf(fetchMock, 'PUT', '/api/me')).toEqual([
      JSON.stringify({ firstName: 'Ana María', lastName: 'Gómez' }),
    ]);
    expect(
      within(screen.getByRole('banner')).getByRole('button', { name: /Ana María Gómez/ }),
    ).toBeInTheDocument();
  });

  it('asks for the name before saving it', async () => {
    const fetchMock = signedIn();

    renderRoute('/account/settings');
    await userEvent.clear(await screen.findByLabelText('Nombre'));
    await userEvent.type(screen.getByLabelText('Apellido'), ' ');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar los cambios' }));

    expect(await screen.findByText('Ingresá tu nombre.')).toBeInTheDocument();
    expect(bodiesOf(fetchMock, 'PUT', '/api/me')).toHaveLength(0);
  });

  it('says when the name could not be saved', async () => {
    signedIn({ 'PUT /api/me': { status: 500 } });

    renderRoute('/account/settings');
    await userEvent.type(await screen.findByLabelText('Apellido'), ' Gómez');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar los cambios' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos guardar los cambios por un problema de conexión.',
    );
  });

  it('changes the password and keeps the session open with the new tokens', async () => {
    const fetchMock = signedIn({ 'POST /api/me/password': { body: NEW_TOKENS } });

    renderRoute('/account/settings');
    await changePassword('old-password', 'new-password');

    expect(
      await screen.findByText(
        'Cambiamos tu contraseña y cerramos las sesiones abiertas en otros dispositivos.',
      ),
    ).toBeInTheDocument();
    expect(bodiesOf(fetchMock, 'POST', '/api/me/password')).toEqual([
      JSON.stringify({ currentPassword: 'old-password', newPassword: 'new-password' }),
    ]);
    expect(getAccessToken()).toBe('access-2');
    expect(getRefreshToken()).toBe('refresh-2');
    expect(screen.getByLabelText('Contraseña actual')).toHaveValue('');
  });

  it('checks the passwords before sending them', async () => {
    const fetchMock = signedIn();

    renderRoute('/account/settings');
    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar la contraseña' }));
    expect(await screen.findByText('Ingresá tu contraseña actual.')).toBeInTheDocument();
    expect(
      screen.getByText('La contraseña tiene que tener al menos 8 caracteres.'),
    ).toBeInTheDocument();

    await changePassword('old-password', 'new-password', 'other-password');
    expect(await screen.findByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(bodiesOf(fetchMock, 'POST', '/api/me/password')).toHaveLength(0);
  });

  it('points at the current password when it is wrong', async () => {
    signedIn({ 'POST /api/me/password': { status: 400 } });

    renderRoute('/account/settings');
    await changePassword('wrong-password', 'new-password');

    expect(await screen.findByText('La contraseña actual no es correcta.')).toBeInTheDocument();
    expect(getRefreshToken()).toBe('refresh-1');
  });

  it('says when there were too many wrong attempts', async () => {
    signedIn({ 'POST /api/me/password': { status: 429 } });

    renderRoute('/account/settings');
    await changePassword('wrong-password', 'new-password');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Hubo demasiados intentos con una contraseña incorrecta.',
    );
  });
});
