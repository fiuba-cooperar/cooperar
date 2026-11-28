import { VisuallyHidden } from '@mantine/core';
import type { ReactNode } from 'react';
import { Delayed, LOADING_DELAY_MS } from './Delayed';

/**
 * What a page or a block shows while its data is on its way: `children` is a skeleton with the shape of the content
 * (Mantine's `Skeleton`), so nothing jumps when it arrives. Screen readers hear `label` at once; the skeleton itself
 * only appears after `delay`, so a quick load shows nothing.
 */
export function LoadingState({
  label,
  delay = LOADING_DELAY_MS,
  children,
}: {
  label: string;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true">
      <VisuallyHidden>{label}</VisuallyHidden>
      <Delayed delay={delay}>
        <div aria-hidden>{children}</div>
      </Delayed>
    </div>
  );
}
