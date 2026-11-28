import { MantineProvider, Skeleton } from '@mantine/core';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe';
import { TableSkeleton } from './TableSkeleton';

function renderTable() {
  return render(
    <MantineProvider env="test">
      <div aria-hidden>
        <TableSkeleton
          rows={3}
          columns={[
            { header: 'Nombre', width: 120 },
            { header: 'Estado', width: 80, height: 24, fixed: true },
            { header: '', width: 0, cell: <Skeleton height={38} width={90} /> },
          ]}
        />
      </div>
    </MantineProvider>,
  );
}

describe('TableSkeleton', () => {
  it('keeps the real headers over the given number of rows, one block per cell', () => {
    const { container } = renderTable();

    expect(screen.getByText('Nombre')).toBeInTheDocument();
    expect(screen.getByText('Estado')).toBeInTheDocument();
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(container.querySelectorAll('tbody .mantine-Skeleton-root')).toHaveLength(9);
  });

  it('has no accessibility violations', async () => {
    const { container } = renderTable();
    await expectNoA11yViolations(container);
  });
});
