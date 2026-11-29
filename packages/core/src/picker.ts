import { createStore, readJson, writeJson, type KeyValueStore } from './storage.js';
import { minutesSince, readingSeconds } from './time.js';
import type {
  Category,
  FlowItem,
  PersistOptions,
  PickerLabels,
  RangeOption,
  RangePreset,
  Selection,
  StoryItem,
} from './types.js';
import { isCustom } from './types.js';

export const RANGE_PRESETS: Record<RangePreset, RangeOption> = {
  '1h': { id: '1h', label: 'Last hour', minutes: 60 },
  '3h': { id: '3h', label: 'Last 3 hours', minutes: 180 },
  '6h': { id: '6h', label: 'Last 6 hours', minutes: 360 },
  '12h': { id: '12h', label: 'Last 12 hours', minutes: 720 },
  '24h': { id: '24h', label: 'Last 24 hours', minutes: 1440 },
  '48h': { id: '48h', label: 'Last 2 days', minutes: 2880 },
  '7d': { id: '7d', label: 'Last 7 days', minutes: 10080 },
  '30d': { id: '30d', label: 'Last 30 days', minutes: 43200 },
  all: { id: 'all', label: 'All', minutes: Number.POSITIVE_INFINITY },
};

/** Turkish labels for the presets; pass them through `ranges` or `labels`. */
export const TR_RANGE_LABELS: Record<RangePreset, string> = {
  '1h': 'Son 1 saat',
  '3h': 'Son 3 saat',
  '6h': 'Son 6 saat',
  '12h': 'Son 12 saat',
  '24h': 'Son 24 saat',
  '48h': 'Son 2 gün',
  '7d': 'Son 7 gün',
  '30d': 'Son 30 gün',
  all: 'Tümü',
};

export const DEFAULT_PICKER_LABELS: PickerLabels = {
  heading: 'Choose your digest',
  subheading: 'Which window, which topics?',
  rangeLabel: 'Time range',
  categoryLabel: 'Categories',
  allCategories: 'All',
  remember: 'Remember my choice',
  start: 'Start digest',
  empty: 'nothing in this window',
  reopen: 'Change selection',
  summary: (count, seconds) => `${count} stories · ${Math.max(1, Math.round(seconds / 60))} min`,
};

export const TR_PICKER_LABELS: PickerLabels = {
  heading: 'Özetini seç',
  subheading: 'Hangi aralığı, hangi başlıkları görmek istersin?',
  rangeLabel: 'Zaman aralığı',
  categoryLabel: 'Kategoriler',
  allCategories: 'Tümü',
  remember: 'Seçimimi hatırla',
  start: 'Özeti başlat',
  empty: 'bu aralıkta haber yok',
  reopen: 'Seçimi değiştir',
  summary: (count, seconds) =>
    `${count} başlık · ${seconds < 60 ? `${seconds} sn` : `${Math.round(seconds / 60)} dk`}`,
};

export function resolveRanges(
  input?: (RangeOption | RangePreset)[],
  labels?: Partial<Record<string, string>>,
): RangeOption[] {
  const list = input ?? (['1h', '6h', '24h', 'all'] as RangePreset[]);
  return list.map((entry) => {
    const base = typeof entry === 'string' ? RANGE_PRESETS[entry] : entry;
    if (!base) throw new Error(`[slidafaction] unknown range preset: ${String(entry)}`);
    const label = labels?.[base.id];
    return label ? { ...base, label } : { ...base };
  });
}

export function rangeById(ranges: RangeOption[], id: string | undefined): RangeOption {
  return ranges.find((range) => range.id === id) ?? ranges[ranges.length - 1] ?? RANGE_PRESETS.all;
}

export function categoryOf(item: FlowItem): Category | null {
  if (isCustom(item)) return null;
  const category = (item as StoryItem).category;
  if (!category) return null;
  return typeof category === 'string' ? { id: category, label: category } : category;
}

/** Distinct categories present in the items, in first-seen order. */
export function categoriesOf(items: FlowItem[]): (Category & { count: number })[] {
  const map = new Map<string, Category & { count: number }>();
  for (const item of items) {
    const category = categoryOf(item);
    if (!category) continue;
    const entry = map.get(category.id);
    if (entry) entry.count += 1;
    else map.set(category.id, { ...category, count: 1 });
  }
  return [...map.values()];
}

export interface MatchContext {
  ranges: RangeOption[];
  now?: number;
  /** Items without a date pass the range filter. Default: true. */
  keepUndated?: boolean;
}

export function matchesSelection(item: FlowItem, selection: Selection, ctx: MatchContext): boolean {
  if (isCustom(item)) return true;
  const story = item as StoryItem;

  const range = rangeById(ctx.ranges, selection.range);
  if (Number.isFinite(range.minutes)) {
    const age = minutesSince(story.publishedAt, ctx.now ?? Date.now());
    if (age === null) {
      if (!(ctx.keepUndated ?? true)) return false;
    } else if (age > range.minutes) {
      return false;
    }
  }

  if (selection.categories.length > 0) {
    const category = categoryOf(story);
    if (!category || !selection.categories.includes(category.id)) return false;
  }
  return true;
}

/** Stories matching the selection, newest first. */
export function filterItems(items: FlowItem[], selection: Selection, ctx: MatchContext): FlowItem[] {
  const now = ctx.now ?? Date.now();
  return items
    .filter((item) => !isCustom(item) && matchesSelection(item, selection, { ...ctx, now }))
    .sort((a, b) => {
      const ageA = minutesSince((a as StoryItem).publishedAt, now);
      const ageB = minutesSince((b as StoryItem).publishedAt, now);
      if (ageA === null || ageB === null) return 0;
      return ageA - ageB;
    });
}

export function countFor(items: FlowItem[], selection: Selection, ctx: MatchContext): number {
  return filterItems(items, selection, ctx).length;
}

export function summaryFor(
  items: FlowItem[],
  selection: Selection,
  ctx: MatchContext,
): { count: number; readSeconds: number } {
  const list = filterItems(items, selection, ctx);
  return {
    count: list.length,
    readSeconds: list.reduce((sum, item) => sum + readingSeconds(item), 0),
  };
}

/** True when the data can actually be filtered — used by `enabled: 'auto'`. */
export function canPick(items: FlowItem[]): boolean {
  let dated = 0;
  let categorised = 0;
  for (const item of items) {
    if (isCustom(item)) continue;
    const story = item as StoryItem;
    if (story.publishedAt !== undefined) dated += 1;
    if (categoryOf(story)) categorised += 1;
    if (dated >= 2 || categorised >= 2) return true;
  }
  return false;
}

export function normalizeSelection(
  partial: Partial<Selection> | null | undefined,
  ranges: RangeOption[],
  categories: Category[],
): Selection {
  const fallbackRange = ranges[ranges.length - 1]?.id ?? 'all';
  const range = partial?.range && ranges.some((r) => r.id === partial.range) ? partial.range : fallbackRange;
  const known = new Set(categories.map((category) => category.id));
  const selected = (partial?.categories ?? []).filter((id) => known.has(id));
  return { range, categories: selected };
}

/* ------------------------------------------------------------- persistence */

export interface SelectionStore {
  load(): Selection | null;
  save(selection: Selection): void;
  clear(): void;
  readonly available: boolean;
}

const noopStore: SelectionStore = {
  load: () => null,
  save: () => {},
  clear: () => {},
  available: false,
};

export function createSelectionStore(persist: false | PersistOptions | undefined): SelectionStore {
  if (!persist) return noopStore;
  let store: KeyValueStore;
  try {
    store = createStore(persist.store ?? 'local');
  } catch {
    return noopStore;
  }
  const key = `slidafaction:${persist.key}`;
  const opts = { version: persist.version ?? 1, maxAge: persist.maxAge };

  return {
    available: store.available,
    load() {
      const data = readJson<Selection>(store, key, opts);
      if (!data || typeof data.range !== 'string') return null;
      return { range: data.range, categories: Array.isArray(data.categories) ? data.categories : [] };
    },
    save(selection) {
      writeJson(store, key, selection, { version: opts.version });
    },
    clear() {
      store.remove(key);
    },
  };
}
