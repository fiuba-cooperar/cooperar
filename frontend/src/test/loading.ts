import { screen, waitFor, within } from '@testing-library/react';
import { expect } from 'vitest';

/**
 * Checks a `LoadingState`: the status with its `label` is there at once (for screen readers) and the skeleton shows
 * once the delay passes. Looks inside `container` when given. Returns the status, for further checks.
 */
export async function expectLoadingSkeleton(label: string, container?: HTMLElement) {
  const scope = container ? within(container) : screen;
  const status = (await scope.findByText(label)).closest<HTMLElement>('[role="status"]');
  expect(status).toHaveAttribute('aria-busy', 'true');
  await waitFor(() => {
    expect(status?.querySelector('.mantine-Skeleton-root')).not.toBeNull();
  });
  if (!status) throw new Error(`No status for «${label}»`);
  return status;
}
