import {
  Button,
  Group,
  Modal,
  Stack,
  Text,
  ThemeIcon,
  Title,
  type MantineColor,
} from '@mantine/core';
import type { ReactNode } from 'react';

interface Props {
  opened: boolean;
  title: string;
  /** What the dialog says: what will happen. */
  children: ReactNode;
  icon: ReactNode;
  confirmLabel: string;
  /** Red for what cannot be undone, the brand color for the rest. */
  color?: MantineColor;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  /**
   * A safer way through, offered as the main button (for instance, saving before leaving). With it, the confirmation
   * is shown as the secondary option.
   */
  primaryAction?: { label: string; loading: boolean; onClick: () => void } | undefined;
}

/**
 * A confirmation before something that is hard to undo: what is about to happen, and two clear ways out (three, with a
 * safer main action).
 */
export function ConfirmDialog({
  opened,
  title,
  children,
  icon,
  confirmLabel,
  color = 'red',
  loading = false,
  onConfirm,
  onClose,
  primaryAction,
}: Props) {
  const busy = loading || primaryAction?.loading === true;
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      // The title names the dialog for assistive technology; it is shown again, bigger, in the body.
      title={title}
      centered
      radius="lg"
      // A third button needs more room, so the three stay on one line.
      size={primaryAction ? 620 : 460}
      padding="xl"
      withCloseButton={false}
      closeOnClickOutside={!busy}
      closeOnEscape={!busy}
      // Without its header the body has no top padding of its own, and the icon would touch the edge.
      styles={{ header: { display: 'none' }, body: { paddingTop: 'var(--mantine-spacing-xl)' } }}
    >
      <Stack gap="md">
        <Group gap="sm" wrap="nowrap" align="center">
          <ThemeIcon variant="light" color={color} size={36} radius="xl" aria-hidden>
            {icon}
          </ThemeIcon>
          <Title order={2} fz={20}>
            {title}
          </Title>
        </Group>
        <Text c="dimmed">{children}</Text>
        <Group justify="flex-end" gap="sm" pt="xs">
          <Button variant="default" h={44} disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            color={color === 'red' ? 'red.8' : color}
            variant={primaryAction ? 'outline' : 'filled'}
            h={44}
            loading={loading}
            disabled={primaryAction?.loading === true}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
          {primaryAction && (
            <Button
              h={44}
              loading={primaryAction.loading}
              disabled={loading}
              onClick={primaryAction.onClick}
            >
              {primaryAction.label}
            </Button>
          )}
        </Group>
      </Stack>
    </Modal>
  );
}
