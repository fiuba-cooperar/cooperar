import {
  AppShell,
  Badge,
  Box,
  Burger,
  Group,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
  VisuallyHidden,
} from '@mantine/core';
import { useDisclosure, useLocalStorage } from '@mantine/hooks';
import { IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand } from '@tabler/icons-react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router';
import { Brand } from '@/components/layout/Brand';
import {
  COOPERATIVE_MENU_COLLAPSED_KEY,
  COOPERATIVE_MENU_COLLAPSED_WIDTH,
  COOPERATIVE_MENU_WIDTH,
  PANEL_HEADER_HEIGHT,
} from '@/components/layout/panelShell';
import { SkipLink } from '@/components/layout/SkipLink';
import { useAuth } from '@/features/auth/useAuth';
import { ACCOUNT_HOME_PATH } from '@/features/account/accountSections';
import { AccountMenu } from '@/features/account/components/AccountMenu';
import { NotificationsBell } from '@/features/notifications/components/NotificationsBell';
import { AccountNav } from '@/features/account/components/AccountNav';
import { useNewInquiryCount } from './api/useInquiries';
import { OrganizationSwitcher } from './components/OrganizationSwitcher';
import { COOPERATIVE_PATH, COOPERATIVE_SECTIONS, cooperativePanel } from './cooperativeSections';
import type { CooperativePanelContext } from './useActiveOrganization';
import styles from './CooperativeLayout.module.css';

/** Shell of the cooperative panel: header with the organization switcher and the account, and a side menu. */
export function CooperativeLayout() {
  const { user } = useAuth();
  const [menuOpened, menu] = useDisclosure(false);
  // On a wide screen the menu can shrink to a column of icons; the choice is remembered.
  const [collapsed, setCollapsed] = useLocalStorage({
    key: COOPERATIVE_MENU_COLLAPSED_KEY,
    defaultValue: false,
  });
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { organizationSlug } = useParams();

  const organizations = user?.organizations ?? [];
  const organization = organizations.find(({ slug }) => slug === organizationSlug);
  // The panel manages an organization, so accounts without one go to their home, where they ask for it, and an
  // address of one that is not the account's goes to the entry, which picks one of its own.
  if (organizations.length === 0) return <Navigate to={ACCOUNT_HOME_PATH} replace />;
  if (!organization) return <Navigate to={COOPERATIVE_PATH} replace />;
  const panel = cooperativePanel(organization.slug);
  const context: CooperativePanelContext = { organization };

  return (
    <AppShell
      header={{ height: PANEL_HEADER_HEIGHT }}
      navbar={{
        width: collapsed ? COOPERATIVE_MENU_COLLAPSED_WIDTH : COOPERATIVE_MENU_WIDTH,
        breakpoint: 'sm',
        collapsed: { mobile: !menuOpened },
      }}
      padding={0}
    >
      <SkipLink />
      <AppShell.Header className={styles.header}>
        <Group h="100%" px={{ base: 'md', sm: 32 }} justify="space-between" wrap="nowrap">
          <Group gap={12} wrap="nowrap">
            <Burger
              opened={menuOpened}
              onClick={menu.toggle}
              hiddenFrom="sm"
              size="sm"
              aria-label={menuOpened ? 'Cerrar el menú' : 'Abrir el menú'}
              aria-expanded={menuOpened}
              aria-controls="cooperative-menu"
            />
            <Brand />
          </Group>
          <Group gap={0} wrap="nowrap">
            <Box visibleFrom="sm">
              <AccountNav />
            </Box>
            {/* The link to the home has its own padding and the bell has room around its icon: these gaps leave the same
                visible space on both sides of the bell. */}
            <Group gap={16} wrap="nowrap">
              <NotificationsBell />
              <AccountMenu />
            </Group>
          </Group>
        </Group>
      </AppShell.Header>
      {/* AppShell.Navbar is already a <nav>. */}
      <AppShell.Navbar
        id="cooperative-menu"
        aria-label="Panel de la cooperativa"
        className={styles.navbar}
        data-collapsed={collapsed || undefined}
        p={14}
      >
        <Stack gap={20} flex={1}>
          <OrganizationSwitcher
            organizations={organizations}
            active={organization}
            compact={collapsed}
            onChange={(slug) => {
              // Same section of the other organization: what is open in this one (a product) is not in the other.
              const section = pathname.slice(panel.home.length).split('/')[1] ?? '';
              void navigate([cooperativePanel(slug).home, section].filter(Boolean).join('/'));
            }}
          />
          <div role="group" aria-labelledby="menu-organization">
            <Text id="menu-organization" className={styles.groupTitle}>
              Esta entidad
            </Text>
            {/* Each tooltip goes on a wrapper: it merges its className into its child, and NavLink takes a function. */}
            <Stack gap={4}>
              {COOPERATIVE_SECTIONS.map(({ segment, label, icon: Icon }) => (
                <Tooltip key={label} label={label} position="right" disabled={!collapsed}>
                  <div>
                    <NavLink
                      to={[panel.home, segment].filter(Boolean).join('/')}
                      end={segment === ''}
                      className={() => styles.navLink}
                      onClick={menu.close}
                    >
                      <Icon size={20} stroke={1.9} aria-hidden />
                      <span className={styles.label}>{label}</span>
                      {segment === 'inquiries' && (
                        <NewInquiriesBadge organizationId={organization.id} />
                      )}
                      {segment === 'team' && (
                        <Badge size="xs" variant="light" className={styles.badge}>
                          Próximamente
                        </Badge>
                      )}
                    </NavLink>
                  </div>
                </Tooltip>
              ))}
            </Stack>
          </div>
        </Stack>
        {/* Only on a wide screen: on a phone the menu already opens and closes with the burger. */}
        <Box visibleFrom="sm">
          <Tooltip label="Expandir el menú" position="right" disabled={!collapsed}>
            <UnstyledButton
              className={styles.navLink}
              aria-expanded={!collapsed}
              aria-controls="cooperative-menu"
              onClick={() => {
                setCollapsed((current) => !current);
              }}
            >
              {collapsed ? (
                <IconLayoutSidebarLeftExpand size={20} stroke={1.9} aria-hidden />
              ) : (
                <IconLayoutSidebarLeftCollapse size={20} stroke={1.9} aria-hidden />
              )}
              <span className={styles.label}>
                {collapsed ? 'Expandir el menú' : 'Contraer el menú'}
              </span>
            </UnstyledButton>
          </Tooltip>
        </Box>
      </AppShell.Navbar>
      <AppShell.Main id="main-content" tabIndex={-1} className={styles.main}>
        <div className={styles.content}>
          <Outlet context={context} />
        </div>
      </AppShell.Main>
    </AppShell>
  );
}

/** How many inquiries are still new, next to «Consultas»; nothing when there are none. */
function NewInquiriesBadge({ organizationId }: { organizationId: string }) {
  const { data: count } = useNewInquiryCount(organizationId);
  if (!count) return null;
  return (
    <Badge size="sm" circle={count < 10} className={styles.badge}>
      {count}
      <VisuallyHidden> {count === 1 ? 'nueva' : 'nuevas'}</VisuallyHidden>
    </Badge>
  );
}
