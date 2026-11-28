import { Group, Paper, Skeleton, Stack } from '@mantine/core';

/** A field still loading: its label and its box, 48px tall as the theme's inputs unless `height` says otherwise. */
export function FieldSkeleton({
  labelWidth = 120,
  height = 48,
  width = '100%',
}: {
  labelWidth?: number;
  height?: number;
  width?: number | string;
}) {
  return (
    <Stack gap={10}>
      <Skeleton height={12} width={labelWidth} />
      <Skeleton height={height} width={width} maw="100%" radius="md" />
    </Stack>
  );
}

/** The buttons at the foot of a form, 48px tall as the real ones; `widths` from left to right. */
export function FormActionsSkeleton({ widths = [160, 120] }: { widths?: number[] }) {
  return (
    <Group gap={12}>
      {widths.map((width, index) => (
        <Skeleton key={index} height={48} width={width} radius="md" />
      ))}
    </Group>
  );
}

/** Label widths of the fields of a {@link FormSkeleton}, so the labels do not line up as a ruler. */
const LABEL_WIDTHS = [110, 150, 90, 130, 170, 100];

/**
 * A form card still loading: its heading, `fields` fields and the buttons below a line, as the panel's forms are. Meant
 * to go inside a `LoadingState`.
 */
export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <Paper withBorder radius="lg" p={{ base: 'md', sm: 28 }}>
      <Stack gap={20}>
        <Stack gap={10}>
          <Skeleton height={20} width={200} />
          <Skeleton height={12} width="60%" />
        </Stack>
        {Array.from({ length: fields }, (_, index) => (
          <FieldSkeleton
            key={index}
            labelWidth={LABEL_WIDTHS[index % LABEL_WIDTHS.length] ?? 120}
          />
        ))}
        <Group pt="md" style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}>
          <FormActionsSkeleton />
        </Group>
      </Stack>
    </Paper>
  );
}
