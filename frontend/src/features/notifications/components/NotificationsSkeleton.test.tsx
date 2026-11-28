import { MantineProvider } from '@mantine/core';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOADING_DELAY_MS } from '@/components/loading/Delayed';
import { expectNoA11yViolations } from '@/test/axe';
import { NotificationsSkeleton } from './NotificationsSkeleton';

function renderSkeleton(variant: 'compact' | 'full', rows?: number) {
  return render(
    <MantineProvider env="test">
      <NotificationsSkeleton variant={variant} {...(rows === undefined ? {} : { rows })} />
    </MantineProvider>,
  );
}

function skeletonRows(container: HTMLElement) {
  return container.querySelectorAll('li');
}

describe('NotificationsSkeleton', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('announces the loading at once and shows the rows only after the delay', () => {
    const { container } = renderSkeleton('compact');

    expect(screen.getByRole('status')).toHaveTextContent('Cargando las notificaciones');
    expect(skeletonRows(container)).toHaveLength(0);

    act(() => {
      vi.advanceTimersByTime(LOADING_DELAY_MS);
    });
    expect(skeletonRows(container)).toHaveLength(3);
  });

  it('shapes the full rows like the items, with their button, as many as asked', () => {
    const { container } = renderSkeleton('full', 5);
    act(() => {
      vi.advanceTimersByTime(LOADING_DELAY_MS);
    });

    const rows = skeletonRows(container);
    expect(rows).toHaveLength(5);
    // Icon, title, description, button and date.
    expect(rows[0]?.querySelectorAll('.mantine-Skeleton-root')).toHaveLength(5);
  });

  it('has no accessibility violations once the skeleton shows', async () => {
    const { container } = renderSkeleton('full');
    act(() => {
      vi.advanceTimersByTime(LOADING_DELAY_MS);
    });
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });
});
