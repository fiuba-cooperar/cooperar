import { Skeleton } from '@mantine/core';
import { LoadingState } from '@/components/loading/LoadingState';
import styles from './NotificationsSkeleton.module.css';

/** Widths of the title lines, uneven so the rows do not look like a grid. */
const TITLE_WIDTHS = ['78%', '62%', '86%', '70%', '55%'];

/**
 * What the notifications show while they load, row by row: `compact` mirrors the bell's rows (`NotificationRow`), `full`
 * the items of the panel and the notification center (`NotificationItem`), with the description and the button.
 */
export function NotificationsSkeleton({
  variant,
  rows = 3,
}: {
  variant: 'compact' | 'full';
  rows?: number;
}) {
  const widths = Array.from(
    { length: rows },
    (_, index) => TITLE_WIDTHS[index % TITLE_WIDTHS.length] ?? '70%',
  );
  return (
    <LoadingState label="Cargando las notificaciones">
      <ul className={variant === 'compact' ? styles.compactList : styles.fullList}>
        {widths.map((width, index) =>
          variant === 'compact' ? (
            <li key={index} className={styles.compactRow}>
              <Skeleton height={28} width={28} radius="md" />
              <div className={styles.text}>
                <Skeleton height={12} width={width} radius="sm" mt={4} />
                <Skeleton height={10} width={64} radius="sm" mt={8} />
              </div>
            </li>
          ) : (
            <li key={index} className={styles.fullRow}>
              <Skeleton height={28} width={28} radius="md" />
              <div className={styles.text}>
                <Skeleton height={12} width={width} radius="sm" mt={4} />
                <Skeleton height={10} width="90%" radius="sm" mt={10} />
                <div className={styles.actions}>
                  <Skeleton height={26} width={112} radius="sm" />
                  <Skeleton height={10} width={64} radius="sm" ml="auto" />
                </div>
              </div>
            </li>
          ),
        )}
      </ul>
    </LoadingState>
  );
}
