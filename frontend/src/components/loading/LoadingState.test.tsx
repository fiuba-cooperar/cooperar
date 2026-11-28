import { MantineProvider, Skeleton } from '@mantine/core';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe';
import { LOADING_DELAY_MS } from './Delayed';
import { LoadingState } from './LoadingState';

function renderLoading(delay?: number) {
  return render(
    <MantineProvider env="test">
      <LoadingState label="Cargando la ficha" {...(delay === undefined ? {} : { delay })}>
        <Skeleton height={20} />
      </LoadingState>
    </MantineProvider>,
  );
}

describe('LoadingState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('announces the label at once but shows the skeleton only after the delay', () => {
    const { container } = renderLoading();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando la ficha');
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('.mantine-Skeleton-root')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(LOADING_DELAY_MS);
    });
    expect(container.querySelector('.mantine-Skeleton-root')).not.toBeNull();
  });

  it('shows the skeleton straight away without a delay', () => {
    const { container } = renderLoading(0);
    expect(container.querySelector('.mantine-Skeleton-root')).not.toBeNull();
  });

  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { container } = renderLoading(0);
    await expectNoA11yViolations(container);
  });
});
