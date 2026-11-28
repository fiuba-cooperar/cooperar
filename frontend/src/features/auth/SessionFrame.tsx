import { AppShell, Badge, Box, Group, Skeleton, Stack } from '@mantine/core';
import { useLocalStorage } from '@mantine/hooks';
import { Brand } from '@/components/layout/Brand';
import {
  ADMIN_HEADER_HEIGHT,
  ADMIN_MENU_WIDTH,
  COOPERATIVE_MENU_COLLAPSED_KEY,
  COOPERATIVE_MENU_COLLAPSED_WIDTH,
  COOPERATIVE_MENU_WIDTH,
  PANEL_HEADER_HEIGHT,
} from '@/components/layout/panelShell';
import { Delayed } from '@/components/loading/Delayed';
import { LoadingState } from '@/components/loading/LoadingState';
import accountStyles from '@/features/account/AccountLayout.module.css';
import adminStyles from '@/features/admin/AdminLayout.module.css';
import { COOPERATIVE_SECTIONS } from '@/features/cooperative/cooperativeSections';
import { ADMIN_SECTIONS } from '@/features/admin/adminSections';
import cooperativeStyles from '@/features/cooperative/CooperativeLayout.module.css';
import styles from './SessionFrame.module.css';

/** The shell a guarded route is drawn in: each panel's, or the account's, which has no side menu. */
export type SessionFrameKind = 'cooperative' | 'admin' | 'account';

/** Text widths of the menu entries, so they do not look like a ruler. */
const MENU_TEXT_WIDTHS = [90, 60, 140, 80, 70];

/**
 * What a guarded route shows while the session is restored: the frame of the panel it belongs to, with its real logo,
 * and blocks where the account, the menu and the page will be. The blocks appear only after a short delay, so a quick
 * restore shows just the frame, which the panel then fills in without anything moving.
 */
export function SessionFrame({ kind }: { kind: SessionFrameKind }) {
  const [collapsed] = useLocalStorage({ key: COOPERATIVE_MENU_COLLAPSED_KEY, defaultValue: false });
  const layout =
    kind === 'admin' ? adminStyles : kind === 'cooperative' ? cooperativeStyles : accountStyles;
  const menuWidth =
    kind === 'admin'
      ? ADMIN_MENU_WIDTH
      : collapsed
        ? COOPERATIVE_MENU_COLLAPSED_WIDTH
        : COOPERATIVE_MENU_WIDTH;

  return (
    <AppShell
      header={{ height: kind === 'admin' ? ADMIN_HEADER_HEIGHT : PANEL_HEADER_HEIGHT }}
      {...(kind !== 'account' && {
        navbar: { width: menuWidth, breakpoint: 'sm', collapsed: { mobile: true } },
      })}
      padding={0}
    >
      {/* Not a landmark yet: the banner of the page is the panel's, which replaces this one as soon as the session is
          back (tests and assistive technologies looking for it find the real one). */}
      <AppShell.Header className={layout.header} role="none">
        <Group h="100%" px={{ base: 'md', sm: 32 }} justify="space-between" wrap="nowrap">
          <Group gap={12} wrap="nowrap">
            {kind !== 'account' && (
              <Box hiddenFrom="sm" className={styles.burger} aria-hidden>
                <Delayed>
                  <Skeleton height={18} width={22} radius="sm" />
                </Delayed>
              </Box>
            )}
            <Brand />
            {kind === 'admin' && (
              <Badge variant="light" size="lg" visibleFrom="xs">
                Observatorio
              </Badge>
            )}
          </Group>
          <div aria-hidden>
            <Delayed>
              {kind === 'admin' ? <AdminAccountSkeleton /> : <AccountSkeleton kind={kind} />}
            </Delayed>
          </div>
        </Group>
      </AppShell.Header>
      {kind !== 'account' && (
        <AppShell.Navbar className={layout.navbar} p={14} aria-hidden>
          <Delayed>
            {kind === 'admin' ? (
              <MenuSkeleton entries={ADMIN_SECTIONS.length} onBand />
            ) : (
              <Stack gap={20}>
                <Skeleton height={56} radius="md" />
                <MenuSkeleton entries={COOPERATIVE_SECTIONS.length} collapsed={collapsed} />
              </Stack>
            )}
          </Delayed>
        </AppShell.Navbar>
      )}
      <AppShell.Main className={layout.main}>
        <div className={layout.content}>
          <LoadingState label="Verificando tu sesión">
            <Stack gap={10}>
              <Skeleton height={36} width={280} maw="100%" />
              <Skeleton height={14} width={420} maw="100%" />
            </Stack>
          </LoadingState>
        </div>
      </AppShell.Main>
    </AppShell>
  );
}

/** The menu's entries: an icon and its text, or only the icon in the cooperative menu shrunk to a column. */
function MenuSkeleton({
  entries,
  collapsed = false,
  onBand = false,
}: {
  entries: number;
  collapsed?: boolean;
  onBand?: boolean;
}) {
  const tone = onBand ? styles.onBand : undefined;
  return (
    <Stack gap={4}>
      {Array.from({ length: entries }, (_, index) => (
        <div key={index} className={styles.menuItem} data-collapsed={collapsed || undefined}>
          <Skeleton circle height={20} className={tone} />
          {!collapsed && (
            <Skeleton
              height={12}
              width={MENU_TEXT_WIDTHS[index % MENU_TEXT_WIDTHS.length]}
              className={tone}
            />
          )}
        </div>
      ))}
    </Stack>
  );
}

/** «Inicio», the notifications bell and the account menu, as in the account and cooperative headers. */
function AccountSkeleton({ kind }: { kind: SessionFrameKind }) {
  return (
    <Group gap={16} wrap="nowrap">
      {/* The cooperative panel shows «Inicio» only on a wide screen, as its header does. */}
      <Skeleton height={20} width={72} {...(kind === 'cooperative' && { visibleFrom: 'sm' })} />
      <Skeleton circle height={36} />
      <Group gap={10} wrap="nowrap">
        <Skeleton circle height={36} />
        <Skeleton height={14} width={110} visibleFrom="sm" />
      </Group>
    </Group>
  );
}

/** The signed-in admin and «Cerrar sesión», which the observatory header shows only on a wide screen. */
function AdminAccountSkeleton() {
  return (
    <Group gap={12} wrap="nowrap" visibleFrom="sm">
      <Skeleton circle height={36} />
      <Skeleton height={14} width={140} />
      <Skeleton height={44} width={150} radius="md" />
    </Group>
  );
}
