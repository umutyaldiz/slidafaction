import { describe, expect, it } from 'vitest';
import {
  canPick,
  categoriesOf,
  filterItems,
  normalizeSelection,
  resolveRanges,
  summaryFor,
} from '../src/picker.js';
import type { StoryItem } from '../src/types.js';

const NOW = Date.UTC(2026, 10, 29, 18, 0, 0);
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

const items: StoryItem[] = [
  { id: 'a', title: 'Fresh politics', category: { id: 'gundem', label: 'Gündem' }, publishedAt: minutesAgo(18) },
  { id: 'b', title: 'Inflation survey', category: { id: 'ekonomi', label: 'Ekonomi' }, publishedAt: minutesAgo(41) },
  { id: 'c', title: 'Metro line', category: { id: 'sehir', label: 'Şehir' }, publishedAt: minutesAgo(70) },
  { id: 'd', title: 'Derby preview', category: { id: 'spor', label: 'Spor' }, publishedAt: minutesAgo(300) },
  { id: 'e', title: 'Export figures', category: { id: 'ekonomi', label: 'Ekonomi' }, publishedAt: minutesAgo(900) },
];

const ranges = resolveRanges(['1h', '6h', '24h', 'all']);
const ctx = { ranges, now: NOW };

describe('picker filtering', () => {
  it('filters by time range', () => {
    const within1h = filterItems(items, { range: '1h', categories: [] }, ctx);
    expect(within1h.map((item) => item.id)).toEqual(['a', 'b']);

    const within6h = filterItems(items, { range: '6h', categories: [] }, ctx);
    expect(within6h.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('filters by categories and keeps the newest first', () => {
    const economy = filterItems(items, { range: 'all', categories: ['ekonomi'] }, ctx);
    expect(economy.map((item) => item.id)).toEqual(['b', 'e']);
  });

  it('combines range and category', () => {
    const result = filterItems(items, { range: '6h', categories: ['ekonomi', 'spor'] }, ctx);
    expect(result.map((item) => item.id)).toEqual(['b', 'd']);
  });

  it('treats an empty category list as "all"', () => {
    expect(filterItems(items, { range: 'all', categories: [] }, ctx)).toHaveLength(items.length);
  });

  it('summarises count and reading time', () => {
    const summary = summaryFor(items, { range: '1h', categories: [] }, ctx);
    expect(summary.count).toBe(2);
    expect(summary.readSeconds).toBeGreaterThan(0);
  });

  it('lists distinct categories with counts', () => {
    const categories = categoriesOf(items);
    expect(categories.map((category) => category.id)).toEqual(['gundem', 'ekonomi', 'sehir', 'spor']);
    expect(categories.find((category) => category.id === 'ekonomi')?.count).toBe(2);
  });

  it('keeps undated items unless asked otherwise', () => {
    const withUndated = [...items, { id: 'x', title: 'Evergreen' } as StoryItem];
    expect(filterItems(withUndated, { range: '1h', categories: [] }, ctx)).toHaveLength(3);
    expect(
      filterItems(withUndated, { range: '1h', categories: [] }, { ...ctx, keepUndated: false }),
    ).toHaveLength(2);
  });
});

describe('selection helpers', () => {
  it('falls back to the widest range for unknown ids', () => {
    const selection = normalizeSelection({ range: 'nope', categories: ['ghost'] }, ranges, categoriesOf(items));
    expect(selection).toEqual({ range: 'all', categories: [] });
  });

  it('keeps known categories', () => {
    const selection = normalizeSelection({ range: '6h', categories: ['spor', 'ghost'] }, ranges, categoriesOf(items));
    expect(selection).toEqual({ range: '6h', categories: ['spor'] });
  });

  it('detects whether a picker makes sense for the data', () => {
    expect(canPick(items)).toBe(true);
    expect(canPick([{ id: 'only', title: 'No dates, no categories' }])).toBe(false);
  });
});
