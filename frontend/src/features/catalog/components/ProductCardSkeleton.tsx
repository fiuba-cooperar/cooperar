import { Group, Paper, Skeleton, Stack } from '@mantine/core';
import cardStyles from './ProductCard.module.css';
import { CARD_MIN_WIDTH, GRID_GAP } from './ProductGrid';
import gridStyles from './ProductGrid.module.css';

/**
 * The shape of a `ProductCard` while it loads: photo, category, name, organization and place (unless the page is
 * already about it), description, sale modes, price and the quote button, at the same sizes.
 */
export function ProductCardSkeleton({ hideOrganization = false }: { hideOrganization?: boolean }) {
  return (
    <Paper withBorder radius={14} className={cardStyles.card}>
      <Skeleton height={170} radius={0} />
      <div className={cardStyles.body}>
        <Skeleton height={20} width={90} radius="xl" />
        <Skeleton height={20} width="75%" />
        {!hideOrganization && (
          <>
            <Skeleton height={14} width="55%" />
            <Skeleton height={13} width="65%" />
          </>
        )}
        <Stack gap={8}>
          <Skeleton height={12} />
          <Skeleton height={12} width="85%" />
        </Stack>
        <Group gap={6}>
          <Skeleton height={20} width={72} radius="xl" />
          <Skeleton height={20} width={80} radius="xl" />
        </Group>
        <Stack gap={6} className={cardStyles.price}>
          <Skeleton height={12} width="45%" />
          <Skeleton height={24} width="40%" />
        </Stack>
        <Skeleton height={44} radius="md" />
      </div>
    </Paper>
  );
}

/** A grid of card skeletons laid out as `ProductGrid` lays out the cards. */
export function ProductGridSkeleton({
  count,
  minCardWidth = CARD_MIN_WIDTH,
  hideOrganization = false,
}: {
  count: number;
  minCardWidth?: number;
  hideOrganization?: boolean;
}) {
  return (
    <div
      className={gridStyles.grid}
      style={{
        gridTemplateColumns: `repeat(auto-fill, minmax(${String(minCardWidth)}px, 1fr))`,
        gap: GRID_GAP,
      }}
    >
      {Array.from({ length: count }, (_, index) => (
        <ProductCardSkeleton key={index} hideOrganization={hideOrganization} />
      ))}
    </div>
  );
}
