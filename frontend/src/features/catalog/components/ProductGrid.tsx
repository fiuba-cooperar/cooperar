import type { CatalogProductResponse, PublicProductResponse } from '@/api/generated/model';
import { ProductCard } from './ProductCard';
import styles from './ProductGrid.module.css';

export const CARD_MIN_WIDTH = 260;
export const GRID_GAP = 20;

export type ProductGridProps = (
  | { products: CatalogProductResponse[]; organizationSlug?: undefined }
  /** All of them from this organization, which the page is already about: the cards do not repeat it. */
  | { products: PublicProductResponse[]; organizationSlug: string }
) & {
  /** Narrower cards fit more per row in a narrow column, such as the profile's. */
  minCardWidth?: number;
};

/**
 * Product cards in a responsive grid: the catalog, the organization's profile and "more from this organization"
 * share it, so they look the same.
 */
export function ProductGrid(props: ProductGridProps) {
  return (
    <ul
      className={styles.grid}
      style={{
        gridTemplateColumns: `repeat(auto-fill, minmax(${String(props.minCardWidth ?? CARD_MIN_WIDTH)}px, 1fr))`,
        gap: GRID_GAP,
      }}
    >
      {props.organizationSlug === undefined
        ? props.products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))
        : props.products.map((product) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                organizationSlug={props.organizationSlug}
                hideOrganization
              />
            </li>
          ))}
    </ul>
  );
}
