import { describe, expect, it } from 'vitest';
import { formatDuration, minutesSince, readingSeconds, relativeTime } from '../src/time.js';
import type { CustomItem, StoryItem } from '../src/types.js';

const NOW = Date.UTC(2026, 10, 29, 18, 0, 0);

describe('time helpers', () => {
  it('measures age in whole minutes', () => {
    expect(minutesSince(new Date(NOW - 41 * 60_000), NOW)).toBe(41);
    expect(minutesSince(undefined, NOW)).toBeNull();
    expect(minutesSince('not a date', NOW)).toBeNull();
  });

  it('clamps future dates to zero', () => {
    expect(minutesSince(new Date(NOW + 60_000), NOW)).toBe(0);
  });

  it('formats relative time in the requested locale', () => {
    const tr = relativeTime(new Date(NOW - 41 * 60_000), { now: NOW, locale: 'tr' });
    expect(tr).toContain('41');
    const en = relativeTime(new Date(NOW - 3 * 60 * 60_000), { now: NOW, locale: 'en' });
    expect(en).toMatch(/3 hours ago/);
  });

  it('estimates reading time from the text and honours overrides', () => {
    const story: StoryItem = {
      id: 'x',
      title: 'Bir başlık',
      spot: 'Kısa bir spot cümlesi.',
      description: 'Biraz daha uzun bir açıklama metni, iki cümleden oluşuyor. İkinci cümle burada.',
    };
    expect(readingSeconds(story)).toBeGreaterThanOrEqual(15);
    expect(readingSeconds({ ...story, readSeconds: 42 })).toBe(42);
    const ad: CustomItem = { kind: 'custom', id: 'ad' };
    expect(readingSeconds(ad)).toBe(0);
  });

  it('formats durations with caller-supplied units', () => {
    const units = { minute: 'dk', second: 'sn' };
    expect(formatDuration(45, units)).toBe('45 sn');
    expect(formatDuration(60, units)).toBe('1 dk');
    expect(formatDuration(95, units)).toBe('1 dk 35 sn');
  });
});
