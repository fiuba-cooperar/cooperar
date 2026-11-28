import { Skeleton, type MantineRadius } from '@mantine/core';
import type { ReactNode } from 'react';
import styles from './TableSkeleton.module.css';

/** One column of a {@link TableSkeleton}: its real header and the block that stands for its value. */
export interface SkeletonColumn {
  /** The header of the real table, shown as is (empty for a column whose header is hidden). */
  header: string;
  /** Width of the block in the first row; text columns vary a little from row to row, as real text does. */
  width: number;
  /** Height of the block: a line of text unless said otherwise. */
  height?: number;
  radius?: MantineRadius | number;
  /** Same width on every row: a photo, a badge, a button. */
  fixed?: boolean;
  align?: 'right';
  /** A cell made of more than one block, such as a row of buttons, instead of the single block. */
  cell?: ReactNode;
}

/** How much of `width` each row's text blocks take, so the column does not look like a ruler. */
const ROW_WIDTHS = [1, 0.7, 0.85, 0.6, 0.9, 0.75];

/**
 * The rows of a table that is still loading, with the same columns and headers as the real one. `className` is the real
 * table's, so the paddings and borders, and so the row heights, are the same. Meant to go inside a `LoadingState`.
 */
export function TableSkeleton({
  columns,
  rows = 5,
  className,
}: {
  columns: SkeletonColumn[];
  rows?: number;
  className?: string | undefined;
}) {
  return (
    <table className={className}>
      <thead>
        <tr>
          {columns.map(({ header, align }, index) => (
            <th key={index} style={align && { textAlign: align }}>
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }, (_, row) => (
          <tr key={row}>
            {columns.map(({ width, height = 12, radius, fixed, align, cell }, index) => (
              <td key={index}>
                <div className={styles.cell} data-align={align}>
                  {cell ?? (
                    <Skeleton
                      height={height}
                      width={
                        fixed
                          ? width
                          : Math.round(width * (ROW_WIDTHS[row % ROW_WIDTHS.length] ?? 1))
                      }
                      {...(radius !== undefined && { radius })}
                    />
                  )}
                </div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
