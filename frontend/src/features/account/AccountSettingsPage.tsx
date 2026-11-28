import { Alert, Button, Group, PasswordInput, Stack, TextInput, Title } from '@mantine/core';
import { IconAlertCircle, IconCircleCheck, IconLock, IconUser } from '@tabler/icons-react';
import { useState, type SyntheticEvent } from 'react';
import type { CurrentUserResponse } from '@/api/generated/model';
import { LabelWithHint } from '@/components/form/LabelWithHint';
import { PASSWORD_HINT, passwordErrors } from '@/features/auth/passwordRules';
import { useAuth } from '@/features/auth/useAuth';
import {
  AccountSettingsError,
  useChangePassword,
  useRenameAccount,
} from './api/useAccountSettings';
import { PageTitle } from '@/components/PageTitle';
import { Panel } from './components/Panel';

const MAX_NAME_LENGTH = 100;

const EMAIL_HINT = 'Es el usuario con el que ingresás a CooperAR.';

const UNAVAILABLE =
  'No pudimos guardar los cambios por un problema de conexión. Intentá de nuevo en unos minutos.';

function nameError(value: string, missing: string): string | undefined {
  if (!value.trim()) return missing;
  if (value.trim().length > MAX_NAME_LENGTH)
    return `Usá como máximo ${String(MAX_NAME_LENGTH)} caracteres.`;
  return undefined;
}

function PersonalDetails({ user }: { user: CurrentUserResponse }) {
  const rename = useRenameAccount();
  const [firstName, setFirstName] = useState(user.firstName ?? '');
  const [lastName, setLastName] = useState(user.lastName ?? '');
  const [errors, setErrors] = useState<{
    firstName?: string | undefined;
    lastName?: string | undefined;
  }>({});
  const unchanged =
    firstName.trim() === (user.firstName ?? '') && lastName.trim() === (user.lastName ?? '');

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      firstName: nameError(firstName, 'Ingresá tu nombre.'),
      lastName: nameError(lastName, 'Ingresá tu apellido.'),
    };
    setErrors(found);
    if (found.firstName || found.lastName) return;
    rename.mutate({ firstName: firstName.trim(), lastName: lastName.trim() });
  }

  return (
    <Panel id="personal-details" icon={<IconUser size={16} />} title="Datos personales">
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap="md">
          {rename.isSuccess && unchanged && (
            <Alert color="green" icon={<IconCircleCheck aria-hidden />} role="status">
              Guardamos tus datos.
            </Alert>
          )}
          {rename.isError && (
            <Alert color="red" icon={<IconAlertCircle aria-hidden />} role="alert">
              {UNAVAILABLE}
            </Alert>
          )}
          <Group grow align="flex-start" wrap="wrap">
            <TextInput
              label="Nombre"
              autoComplete="given-name"
              miw={200}
              value={firstName}
              error={errors.firstName}
              onChange={(event) => {
                setFirstName(event.currentTarget.value);
              }}
            />
            <TextInput
              label="Apellido"
              autoComplete="family-name"
              miw={200}
              value={lastName}
              error={errors.lastName}
              onChange={(event) => {
                setLastName(event.currentTarget.value);
              }}
            />
          </Group>
          <div>
            <LabelWithHint htmlFor="account-email" label="Email" hint={EMAIL_HINT} />
            <TextInput
              id="account-email"
              aria-description={EMAIL_HINT}
              value={user.email}
              readOnly
              variant="filled"
            />
          </div>
          <Group justify="flex-end">
            <Button
              type="submit"
              h={44}
              disabled={unchanged}
              loading={rename.isPending}
              loaderProps={{ type: 'dots' }}
            >
              Guardar los cambios
            </Button>
          </Group>
        </Stack>
      </form>
    </Panel>
  );
}

const PASSWORD_ERRORS: Record<AccountSettingsError['reason'], string> = {
  'wrong-password': 'La contraseña actual no es correcta.',
  'rate-limited':
    'Hubo demasiados intentos con una contraseña incorrecta. Intentá de nuevo en unos minutos.',
  unavailable: UNAVAILABLE,
};

function PasswordChange({ email }: { email: string }) {
  const change = useChangePassword();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<{
    current?: string | undefined;
    password?: string;
    passwordConfirmation?: string;
  }>({});

  const failure = change.error instanceof AccountSettingsError ? change.error.reason : null;

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      current: current ? undefined : 'Ingresá tu contraseña actual.',
      ...passwordErrors(password, confirmation),
    };
    setErrors(found);
    if (found.current || found.password || found.passwordConfirmation) return;
    change.mutate(
      { currentPassword: current, newPassword: password },
      {
        onSuccess: () => {
          setCurrent('');
          setPassword('');
          setConfirmation('');
        },
      },
    );
  }

  return (
    <Panel id="password" icon={<IconLock size={16} />} title="Contraseña">
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap="md">
          {change.isSuccess && (
            <Alert color="green" icon={<IconCircleCheck aria-hidden />} role="status">
              Cambiamos tu contraseña y cerramos las sesiones abiertas en otros dispositivos.
            </Alert>
          )}
          {failure && failure !== 'wrong-password' && (
            <Alert color="red" icon={<IconAlertCircle aria-hidden />} role="alert">
              {PASSWORD_ERRORS[failure]}
            </Alert>
          )}
          {/* Lets password managers save the new password under the right account. */}
          <input type="email" value={email} autoComplete="username" readOnly hidden />
          <PasswordInput
            label="Contraseña actual"
            autoComplete="current-password"
            value={current}
            error={
              errors.current ??
              (failure === 'wrong-password' ? PASSWORD_ERRORS['wrong-password'] : undefined)
            }
            onChange={(event) => {
              setCurrent(event.currentTarget.value);
            }}
          />
          <div>
            <LabelWithHint htmlFor="new-password" label="Contraseña nueva" hint={PASSWORD_HINT} />
            <PasswordInput
              id="new-password"
              aria-description={PASSWORD_HINT}
              autoComplete="new-password"
              value={password}
              error={errors.password}
              onChange={(event) => {
                setPassword(event.currentTarget.value);
              }}
            />
          </div>
          <PasswordInput
            label="Repetí la contraseña nueva"
            autoComplete="new-password"
            value={confirmation}
            error={errors.passwordConfirmation}
            onChange={(event) => {
              setConfirmation(event.currentTarget.value);
            }}
          />
          <Group justify="flex-end">
            <Button type="submit" h={44} loading={change.isPending} loaderProps={{ type: 'dots' }}>
              Cambiar la contraseña
            </Button>
          </Group>
        </Stack>
      </form>
    </Panel>
  );
}

/** «Mi cuenta»: the name the account goes by, its email and the change of its password. */
export function AccountSettingsPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <Stack gap="lg">
      <PageTitle title="Mi cuenta" />
      <Title order={1}>Mi cuenta</Title>
      <PersonalDetails user={user} />
      <PasswordChange email={user.email} />
    </Stack>
  );
}
