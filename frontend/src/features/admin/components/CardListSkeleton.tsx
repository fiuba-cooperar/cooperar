import { Group, Paper, Skeleton, Stack } from '@mantine/core';

/** Name widths of the cards still loading, so they do not look like a ruler. */
const NAME_WIDTHS = [220, 160, 260];

/**
 * The cards of a list still loading: the name with the type's badge, the line with the CUIT, place and date, and below
 * it what each list adds: the sectors, the users and the public profile link of an organization (`organizations`), or
 * the badges of a registration, still collapsed, with its expand button (`registrations`). Meant to go inside a
 * `LoadingState`.
 */
export function CardListSkeleton({ kind }: { kind: 'organizations' | 'registrations' }) {
  return (
    <Stack gap="md">
      {NAME_WIDTHS.map((width) => (
        <Paper key={width} withBorder radius="md" p="lg">
          {kind === 'organizations' ? (
            <Stack gap={10}>
              <Group justify="space-between" wrap="nowrap" align="flex-start">
                <Skeleton height={20} width={width} />
                <Skeleton height={20} width={90} radius="xl" />
              </Group>
              <Skeleton height={12} width="55%" />
              <Skeleton height={12} width="35%" />
              <Skeleton height={12} width={80} />
              <Skeleton height={12} width={130} />
            </Stack>
          ) : (
            <Group justify="space-between" wrap="nowrap" align="flex-start">
              <Stack gap={10} flex={1}>
                <Skeleton height={20} width={width} maw="100%" />
                <Skeleton height={12} width="65%" />
                <Group gap="xs" mt={4}>
                  <Skeleton height={20} width={90} radius="xl" />
                  <Skeleton height={20} width={80} radius="xl" />
                </Group>
              </Stack>
              <Skeleton height={44} width={44} radius="md" />
            </Group>
          )}
        </Paper>
      ))}
    </Stack>
  );
}
