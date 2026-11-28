import { Group, Skeleton, Stack } from '@mantine/core';
import { LoadingState } from '@/components/loading/LoadingState';

/** Widths of the field labels, uneven like the real ones. */
const LABEL_WIDTHS = [150, 90, 120, 70, 160, 110];

/**
 * A registration request while it loads to be corrected: what the observatory asked for, the fields of
 * `RegistrationRequestForm` (each a label over a 48px field) and its two buttons.
 */
export function RegistrationFormSkeleton({ label }: { label: string }) {
  return (
    <LoadingState label={label}>
      <Stack gap={22}>
        <Skeleton height={72} radius="md" />
        {LABEL_WIDTHS.map((width) => (
          <Stack key={width} gap={8}>
            <Skeleton height={12} width={width} radius="sm" />
            <Skeleton height={48} radius="sm" />
          </Stack>
        ))}
        <Group gap="sm" wrap="nowrap">
          <Skeleton height={48} width={110} radius="sm" />
          <Skeleton height={48} flex={1} radius="sm" />
        </Group>
      </Stack>
    </LoadingState>
  );
}
