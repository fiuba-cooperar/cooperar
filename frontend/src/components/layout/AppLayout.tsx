import { Burger, Button, Container, Drawer, Group, Stack, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconLayoutDashboard, IconLogout } from '@tabler/icons-react';
import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { ROLE_HOME } from '@/features/auth/roleHome';
import { useAuth } from '@/features/auth/useAuth';
import styles from './AppLayout.module.css';
import { Brand } from './Brand';
import { PUBLIC_SECTIONS, REGISTER_PATH } from './publicSections';
import { SkipLink } from './SkipLink';

function AccountActions({ onNavigate }: { onNavigate?: () => void }) {
  const { status, user, expectedRole, logout } = useAuth();
  // While a stored session is confirmed, the role it had stands in for the account: the server may take a while.
  const role = user?.role ?? expectedRole;

  if (role) {
    return (
      <>
        <Button
          component={Link}
          to={ROLE_HOME[role]}
          h={44}
          px={18}
          fz={15}
          leftSection={<IconLayoutDashboard size={18} stroke={1.9} aria-hidden />}
          onClick={onNavigate}
        >
          Mi panel
        </Button>
        <Button
          variant="default"
          h={44}
          px={18}
          fz={15}
          leftSection={<IconLogout size={18} stroke={1.9} aria-hidden />}
          onClick={() => void logout()}
        >
          Cerrar sesión
        </Button>
      </>
    );
  }
  if (status !== 'anonymous') return null;
  return (
    <>
      <Button
        component={Link}
        to="/login"
        variant="outline"
        h={44}
        px={18}
        fz={15}
        onClick={onNavigate}
      >
        Ingresar
      </Button>
      <Button component={Link} to={REGISTER_PATH} h={44} px={18} fz={15} onClick={onNavigate}>
        Registrá tu entidad
      </Button>
    </>
  );
}

function SectionLinks({ onNavigate }: { onNavigate?: () => void }) {
  return PUBLIC_SECTIONS.map(({ path, label }) => (
    <NavLink key={path} to={path} className={() => styles.navLink} onClick={onNavigate}>
      {label}
    </NavLink>
  ));
}

// 44px tall like the other header buttons; tighter on phones so it fits next to the logo in 320px.
const FOCUSED_ACTION_PROPS = {
  h: 44,
  px: { base: 10, sm: 18 },
  fz: { base: 14, sm: 15 },
  miw: 'max-content',
} as const;

const FLUSH_PAGES = new Set(['/', '/organizations', '/catalog']);

export function AppLayout() {
  const { pathname } = useLocation();
  // Going to another page starts at its top, not where the previous one was scrolled; filters only change the query.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const isLoginPage = pathname === '/login';
  const isRegisterPage = pathname === REGISTER_PATH;
  // The login page keeps only the logo: its own form links to the registration.
  const isFocusedPage = isLoginPage || isRegisterPage;
  const focusedAction = isRegisterPage ? (
    <Button component={Link} to="/login" variant="outline" {...FOCUSED_ACTION_PROPS}>
      Ya tengo cuenta
    </Button>
  ) : null;
  // The home page and the directory draw their own full-width bands, so they skip the centered container.
  const isFlushPage = FLUSH_PAGES.has(pathname) || pathname.startsWith('/catalog/');
  // An organization's profile is as wide as a product's page, so its products fit three in a row like there.
  const isWidePage = pathname.startsWith('/organizations/');
  const [menuOpened, menu] = useDisclosure(false);

  return (
    <div className={styles.shell}>
      <SkipLink />
      <header className={styles.header}>
        {/* Same bar on every page, so its height does not jump between screens. */}
        <Container fluid px={{ base: 'md', sm: 48 }} py="md" className={styles.headerBar}>
          {isFocusedPage ? (
            // The login and register pages keep only the logo and, at most, one action, so the form has no distractions.
            <>
              <Brand />
              {focusedAction && <div className={styles.headerEnd}>{focusedAction}</div>}
            </>
          ) : (
            // Logo and buttons at the edges and the menu centered, as in the mock.
            <>
              <div className={styles.headerSide}>
                <Brand />
              </div>
              <Group component="nav" aria-label="Principal" gap="lg" visibleFrom="lg">
                <SectionLinks />
              </Group>
              <div className={[styles.headerSide, styles.headerEnd].join(' ')}>
                <Group gap={10} wrap="nowrap" visibleFrom="lg">
                  <AccountActions />
                </Group>
                <Burger
                  opened={menuOpened}
                  onClick={menu.toggle}
                  hiddenFrom="lg"
                  aria-label="Abrir el menú"
                  aria-expanded={menuOpened}
                />
              </div>
            </>
          )}
        </Container>
      </header>
      <Drawer
        opened={menuOpened}
        onClose={menu.close}
        position="right"
        size="xs"
        title="Menú"
        closeButtonProps={{ 'aria-label': 'Cerrar el menú' }}
        hiddenFrom="lg"
      >
        <Stack gap="lg">
          <Stack component="nav" aria-label="Principal" gap="xs">
            <SectionLinks onNavigate={menu.close} />
          </Stack>
          <Stack gap="sm">
            <AccountActions onNavigate={menu.close} />
          </Stack>
        </Stack>
      </Drawer>
      <main
        id="main-content"
        className={[
          styles.main,
          isLoginPage && styles.mainCentered,
          isRegisterPage && styles.mainForm,
          isFlushPage && styles.mainFlush,
        ]
          .filter(Boolean)
          .join(' ')}
        tabIndex={-1}
      >
        {isFlushPage ? (
          <Outlet />
        ) : (
          <Container
            {...(isWidePage ? { size: 1276, px: { base: 'md', sm: 48 } } : { size: 'lg' })}
          >
            <Outlet />
          </Container>
        )}
      </main>
      {/* Neither the login nor the register mock has a footer. */}
      {!isLoginPage && !isRegisterPage && (
        <footer className={styles.footer}>
          <Container fluid px={{ base: 'md', sm: 48 }} py="lg">
            <Group justify="space-between" gap="sm">
              <Text size="sm" c="dimmed">
                CooperAR · Observatorio de empresas recuperadas
              </Text>
              <Text size="sm" c="dimmed">
                Secretaría de Extensión Universitaria · FIUBA
              </Text>
            </Group>
          </Container>
        </footer>
      )}
    </div>
  );
}
