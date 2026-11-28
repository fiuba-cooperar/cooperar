import { afterEach, vi } from 'vitest';

/**
 * Makes the browser answer where the visitor is (`point`), or that the visitor did not allow it (`null`). The permission
 * starts as not yet asked, so a page asks only when the visitor wants. Removed after each test.
 */
export function stubGeolocation(point: { latitude: number; longitude: number } | null) {
  const getCurrentPosition = vi.fn(
    (ok: PositionCallback, fail: (error: { code: number }) => void) => {
      if (point) ok({ coords: point } as GeolocationPosition);
      else fail({ code: 1 });
    },
  );
  Object.defineProperty(navigator, 'geolocation', {
    value: { getCurrentPosition },
    configurable: true,
  });
  Object.defineProperty(navigator, 'permissions', {
    value: { query: () => Promise.resolve({ state: 'prompt' }) },
    configurable: true,
  });
  return getCurrentPosition;
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'geolocation');
  Reflect.deleteProperty(navigator, 'permissions');
});
