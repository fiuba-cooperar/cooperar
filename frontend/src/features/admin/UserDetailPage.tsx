import {
  Alert,
  Anchor,
  Badge,
  Box,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { IconAlertCircle, IconExternalLink } from '@tabler/icons-react';
import { BackLink } from '@/components/BackLink';
import { Link, useLocation, useParams } from 'react-router';
import { Role, type AdminUserDetailResponse } from '@/api/generated/model';
import { DetailList } from '@/features/organizations/components/DetailList';
import { ORGANIZATION_TYPE_LABELS } from '@/features/organizations/labels';
import { PageTitle } from '@/components/PageTitle';
import { LoadingState } from '@/components/loading/LoadingState';
import { ADMIN_USERS_PATH } from './adminSections';
import { useUser } from './api/useUser';
import { PasswordResetAction } from './components/PasswordResetAction';
import { fullName, ROLE_LABELS, type UserListState } from './users';
import styles from './UserDetailPage.module.css';

const DATE_FORMAT = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'long',
  timeZone: 'America/Argentina/Buenos_Aires',
});

/** Back to «Usuarios» with the search, filters and page it came from, or to the whole list otherwise. */
function listPath(state: unknown): string {
  const listSearch = (state as Partial<UserListState> | null)?.listSearch;
  return listSearch ? `${ADMIN_USERS_PATH}?${listSearch}` : ADMIN_USERS_PATH;
}

/** The detail of one account: its data and the organizations it manages. */
export function UserDetailPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const { data, isPending, isError } = useUser(id);

  return (
    <Stack gap={24}>
      <PageTitle title={data ? fullName(data) || data.email : 'Usuario'} context="Observatorio" />
      <BackLink to={listPath(location.state)}>Volver a Usuarios</BackLink>
      {isPending && (
        <LoadingState label="Cargando el usuario">
          <UserDetailSkeleton />
        </LoadingState>
      )}
      {isError && (
        <Alert color="red" icon={<IconAlertCircle aria-hidden />} role="alert">
          No pudimos cargar el usuario. Intentá de nuevo en unos minutos.
        </Alert>
      )}
      {data === null && (
        <Stack gap={6}>
          <Title order={1}>No encontramos este usuario</Title>
          <Text c="dimmed">Puede que la cuenta se haya borrado o que la dirección esté mal.</Text>
        </Stack>
      )}
      {data && <UserDetail user={data} />}
    </Stack>
  );
}

/** Term widths of the data card, as its four terms: email, role, email confirmed and sign-up date. */
const DETAIL_WIDTHS = [
  { term: 40, value: 190 },
  { term: 30, value: 70 },
  { term: 110, value: 20 },
  { term: 30, value: 130 },
];

/** The account still loading: its name and email, and the card of its data. */
function UserDetailSkeleton() {
  return (
    <Stack gap={24}>
      <Stack gap={10}>
        <Skeleton height={36} width={240} maw="100%" />
        <Skeleton height={14} width={190} />
      </Stack>
      <Paper withBorder radius="lg" p="lg" className={styles.card}>
        <Stack gap="xs">
          {DETAIL_WIDTHS.map(({ term, value }) => (
            <Group key={term + value} gap="md" wrap="nowrap" mih={22}>
              <Box w={160} style={{ flexShrink: 0 }}>
                <Skeleton height={12} width={term} />
              </Box>
              <Skeleton height={12} width={value} />
            </Group>
          ))}
        </Stack>
      </Paper>
    </Stack>
  );
}

function UserDetail({ user }: { user: AdminUserDetailResponse }) {
  const name = fullName(user);
  return (
    <>
      <Stack gap={6}>
        <Title order={1}>{name || 'Sin nombre'}</Title>
        <Text c="dimmed">{user.email}</Text>
      </Stack>
      <Paper withBorder radius="lg" p="lg" className={styles.card}>
        <DetailList
          details={[
            { term: 'Email', description: user.email },
            { term: 'Rol', description: ROLE_LABELS[user.role] },
            { term: 'Email confirmado', description: user.emailVerified ? 'Sí' : 'No' },
            { term: 'Alta', description: DATE_FORMAT.format(new Date(user.createdAt)) },
          ]}
        />
      </Paper>
      {/* An observatory account recovers its own password, so only organization accounts can be reset. */}
      {user.role === Role.COOPERATIVE && <PasswordResetAction user={user} />}
      {/* An observatory account never manages organizations, so the section would always be empty. */}
      {user.role === Role.COOPERATIVE && (
        <Stack component="section" gap="sm" aria-labelledby="organizations" className={styles.card}>
          <Title order={2} fz={20} id="organizations">
            Entidades
          </Title>
          {user.organizations.length === 0 ? (
            <Text c="dimmed">No administra ninguna entidad.</Text>
          ) : (
            <Stack component="ul" gap="sm" className={styles.list}>
              {user.organizations.map((organization) => (
                <Paper component="li" withBorder radius="md" p="md" key={organization.id}>
                  <Group justify="space-between" gap="xs">
                    <Stack gap={4}>
                      <Text fw={600}>{organization.name}</Text>
                      <Anchor
                        component={Link}
                        to={`/organizations/${organization.slug}`}
                        size="sm"
                        aria-label={`Ver la ficha pública de ${organization.name}`}
                      >
                        <Group gap={4} component="span">
                          Ver la ficha pública
                          <IconExternalLink size={14} aria-hidden />
                        </Group>
                      </Anchor>
                    </Stack>
                    <Badge variant="light">{ORGANIZATION_TYPE_LABELS[organization.type]}</Badge>
                  </Group>
                </Paper>
              ))}
            </Stack>
          )}
        </Stack>
      )}
    </>
  );
}
