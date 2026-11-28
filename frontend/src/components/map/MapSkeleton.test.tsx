import { MantineProvider } from '@mantine/core';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOADING_DELAY_MS } from '@/components/loading/Delayed';
import { expectNoA11yViolations } from '@/test/axe';
import { MapSkeleton } from './MapSkeleton';

function renderSkeleton(props: { large?: boolean; className?: string } = {}) {
  return render(
    <MantineProvider env="test">
      <MapSkeleton {...props} />
    </MantineProvider>,
  );
}

describe('MapSkeleton', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('announces the map at once and shows its gray block only after the delay', () => {
    const { container } = renderSkeleton();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando el mapa');
    expect(container.querySelector('.mantine-Skeleton-root')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(LOADING_DELAY_MS);
    });
    expect(container.querySelector('.mantine-Skeleton-root')).not.toBeNull();
  });

  it('takes the size of the map it stands for from the page', () => {
    const { container } = renderSkeleton({ className: 'page-map' });
    expect(container.querySelector('.page-map')).toContainElement(screen.getByRole('status'));
  });

  it('has no accessibility violations', async () => {
    const { container } = renderSkeleton({ large: true });
    act(() => {
      vi.advanceTimersByTime(LOADING_DELAY_MS);
    });
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });
});
