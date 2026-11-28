import { describe, expect, it } from 'vitest';
import { shortWhen } from './shortWhen';

describe('shortWhen', () => {
  const now = new Date(2026, 10, 27, 15, 0);

  it('says minutes within the hour, the time today and yesterday, the day within a week, and the date after', () => {
    expect(shortWhen(new Date(2026, 10, 27, 14, 59, 40), now)).toBe('recién');
    expect(shortWhen(new Date(2026, 10, 27, 14, 55), now)).toBe('hace 5 min');
    expect(shortWhen(new Date(2026, 10, 27, 9, 5), now)).toMatch(/^hoy, 0?9:05/);
    expect(shortWhen(new Date(2026, 10, 26, 23, 0), now)).toMatch(/^ayer, 23:00/);
    expect(shortWhen(new Date(2026, 10, 23, 10, 0), now)).toBe('hace 4 días');
    expect(shortWhen(new Date(2026, 10, 10, 10, 0), now)).toMatch(/^10 nov/);
  });
});
