import { Group, Paper, Skeleton, Stack } from '@mantine/core';
import styles from './OrganizationResult.module.css';

/** The shape of an `OrganizationResult` while it loads: logo, name and type, place and sectors, description, button. */
export function OrganizationResultSkeleton() {
  return (
    <Paper withBorder radius={14} className={styles.result}>
      <Skeleton height={72} width={72} radius={12} className={styles.logo} />
      <Stack gap={10} className={styles.body}>
        <Group gap={8}>
          <Skeleton height={22} width={220} maw="70%" />
          <Skeleton height={20} width={90} radius="xl" />
        </Group>
        <Skeleton height={14} width="70%" />
        <Skeleton height={14} />
        <Skeleton height={14} width="55%" />
      </Stack>
      <Skeleton height={44} width={110} className={styles.action} />
    </Paper>
  );
}
