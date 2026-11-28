import { Skeleton } from '@mantine/core';
import { LoadingState } from '@/components/loading/LoadingState';
import styles from './MapSkeleton.module.css';

interface MapSkeletonProps {
  /** The height of `LocationMap` with `large` and of `LocationsMap`, for a dialog. */
  large?: boolean;
  /** Gives the skeleton the height of a map sized by its page instead, such as the directory's. */
  className?: string | undefined;
}

/**
 * Stands in for a map while Leaflet loads, with the same size, so the page does not move when the map arrives. The
 * size is kept from the start; the gray block only shows if the load takes a while.
 */
export function MapSkeleton({ large = false, className }: MapSkeletonProps) {
  const size = className ?? (large ? styles.large : styles.normal);
  return (
    <div className={[styles.frame, size].filter(Boolean).join(' ')}>
      <LoadingState label="Cargando el mapa">
        <Skeleton height="100%" radius="md" />
      </LoadingState>
    </div>
  );
}
