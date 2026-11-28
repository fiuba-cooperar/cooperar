import { render } from '@testing-library/react';
import L from 'leaflet';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocationMap } from './LocationMap';

const POINT = { latitude: -34.6, longitude: -58.38, label: 'Mapa con la ubicación' };

function wheelZoomEnabled() {
  const map = vi.mocked(L.map).mock.results[0]?.value as L.Map;
  return map.scrollWheelZoom.enabled();
}

describe('LocationMap', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not zoom with the scroll wheel by default, so scrolling moves the page', () => {
    vi.spyOn(L, 'map');
    render(<LocationMap {...POINT} />);
    expect(wheelZoomEnabled()).toBe(false);
  });

  it('zooms with the scroll wheel when asked to', () => {
    vi.spyOn(L, 'map');
    render(<LocationMap {...POINT} scrollZoom />);
    expect(wheelZoomEnabled()).toBe(true);
  });

  it('zooms with the scroll wheel when large', () => {
    vi.spyOn(L, 'map');
    render(<LocationMap {...POINT} large />);
    expect(wheelZoomEnabled()).toBe(true);
  });
});
