import { Anchor, Badge, Group, Stack, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { Link } from 'react-router';
import { LoadingState } from '@/components/loading/LoadingState';
import { useOrganizationProducts } from '../api/useOrganizationProducts';
import { CATALOG_PATH } from '../productSearch';
import { useGridColumns } from '../useGridColumns';
import { ProductGridSkeleton } from './ProductCardSkeleton';
import { GRID_GAP, ProductGrid } from './ProductGrid';

/** The profile lists this many full rows of products before sending the visitor to the catalog for the rest. */
const PROFILE_ROWS = 2;

/** The profile's column is narrower than the catalog, so its cards are too: three fit in a row on a desktop. */
const PROFILE_CARD_MIN_WIDTH = 220;

/** Card skeletons as the profile lays out its products; before the column is measured, one row of the usual three. */
export function PublicProductsSkeleton({ columns }: { columns: number | null }) {
  return (
    <ProductGridSkeleton
      count={columns ?? 3}
      minCardWidth={PROFILE_CARD_MIN_WIDTH}
      hideOrganization
    />
  );
}

/**
 * The active products and services of an organization, as its public profile lists them: the same cards as the
 * catalog, without the organization's name and place, which the profile already shows.
 */
export function PublicProducts({ slug }: { slug: string }) {
  const { data: products, isPending, isError } = useOrganizationProducts(slug);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const columns = useGridColumns(element, PROFILE_CARD_MIN_WIDTH, GRID_GAP);
  // Whole rows only: as many cards as fit in two rows at this width.
  const limit = (columns ?? 0) * PROFILE_ROWS;

  const total = products?.length ?? 0;
  const hasMore = total > limit;

  return (
    <Stack gap="xs" ref={setElement}>
      <Group gap="xs" justify="space-between">
        <Group gap="xs">
          <Title order={2} size="h3" id="products">
            Productos y servicios
          </Title>
          {total > 0 && (
            <Badge variant="light" color="gray" size="lg" aria-label={`${String(total)} en total`}>
              {total}
            </Badge>
          )}
        </Group>
        {hasMore && columns !== null && (
          <Anchor component={Link} to={`${CATALOG_PATH}?organization=${slug}`} fw={600}>
            Ver todos
          </Anchor>
        )}
      </Group>
      {isPending && (
        <LoadingState label="Cargando los productos">
          <PublicProductsSkeleton columns={columns} />
        </LoadingState>
      )}
      {isError && <Text c="dimmed">No pudimos cargar los productos y servicios.</Text>}
      {products?.length === 0 && <Text c="dimmed">Esta entidad todavía no cargó productos.</Text>}
      {products && products.length > 0 && (
        <ProductGrid
          products={products.slice(0, limit)}
          organizationSlug={slug}
          minCardWidth={PROFILE_CARD_MIN_WIDTH}
        />
      )}
    </Stack>
  );
}
