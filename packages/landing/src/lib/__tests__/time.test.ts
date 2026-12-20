import { describe, expect, it } from 'vitest';
import { formatClock, formatDayLabel } from '@/lib/time';

describe('formatClock', () => {
  it('formats a timestamp as HH:MM', () => {
    const ts = new Date(2026, 11, 20, 9, 5).getTime();
    expect(formatClock(ts)).toMatch(/^\d{1,2}:\d{2}/);
  });
});

describe('formatDayLabel', () => {
  const now = new Date(2026, 11, 20, 12, 0).getTime();

  it('labels today', () => {
    const ts = new Date(2026, 11, 20, 8, 0).getTime();
    expect(formatDayLabel(ts, now)).toBe('Today');
  });

  it('labels yesterday', () => {
    const ts = new Date(2026, 11, 19, 8, 0).getTime();
    expect(formatDayLabel(ts, now)).toBe('Yesterday');
  });

  it('labels older dates with weekday and date', () => {
    const ts = new Date(2026, 11, 15, 8, 0).getTime();
    expect(formatDayLabel(ts, now)).toContain('December');
  });
});
