import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageTitle } from './PageTitle';

describe('PageTitle', () => {
  it('names the page and the site', () => {
    render(<PageTitle title="Mi cuenta" />);

    expect(document.title).toBe('Mi cuenta · CooperAR');
  });

  it('puts what the page belongs to between them', () => {
    render(<PageTitle title="Ficha" context="La Litoraleña" />);

    expect(document.title).toBe('Ficha · La Litoraleña · CooperAR');
  });
});
