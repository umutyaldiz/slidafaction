import type { FlowItem, StoryItem } from './types.js';
import { isStory } from './types.js';

export function toDate(value: string | number | Date | undefined): Date | null {
  if (value === undefined || value === null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Whole minutes between `publishedAt` and `now`; negative values clamp to 0. */
export function minutesSince(
  value: string | number | Date | undefined,
  now: number = Date.now(),
): number | null {
  const date = toDate(value);
  if (!date) return null;
  return Math.max(0, Math.floor((now - date.getTime()) / 60000));
}

const RELATIVE_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['minute', 60],
  ['hour', 24],
  ['day', 7],
  ['week', 4.345],
  ['month', 12],
];

/**
 * "41 dk önce" / "41 minutes ago", using `Intl.RelativeTimeFormat` when the
 * runtime has it. Falls back to a compact English form.
 */
export function relativeTime(
  value: string | number | Date | undefined,
  opts: { now?: number; locale?: string; numeric?: 'auto' | 'always' } = {},
): string {
  const minutes = minutesSince(value, opts.now ?? Date.now());
  if (minutes === null) return '';
  const locale = opts.locale ?? 'en';

  let unit: Intl.RelativeTimeFormatUnit = 'minute';
  let amount = Math.max(1, minutes);
  for (const [stepUnit, stepSize] of RELATIVE_STEPS) {
    unit = stepUnit;
    if (amount < stepSize) break;
    amount = Math.floor(amount / stepSize);
  }

  if (typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function') {
    try {
      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: opts.numeric ?? 'always' });
      return rtf.format(-amount, unit);
    } catch {
      /* fall through */
    }
  }
  return `${amount} ${unit}${amount === 1 ? '' : 's'} ago`;
}

/** Clock time of a timestamp, e.g. `18:35`. */
export function clockTime(
  value: string | number | Date | undefined,
  opts: { locale?: string; timeZone?: string } = {},
): string {
  const date = toDate(value);
  if (!date) return '';
  try {
    return new Intl.DateTimeFormat(opts.locale ?? 'en', {
      hour: '2-digit',
      minute: '2-digit',
      ...(opts.timeZone ? { timeZone: opts.timeZone } : {}),
    }).format(date);
  } catch {
    const h = `${date.getHours()}`.padStart(2, '0');
    const m = `${date.getMinutes()}`.padStart(2, '0');
    return `${h}:${m}`;
  }
}

const WORDS_PER_MINUTE = 190;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/** Estimated reading time of a story, in seconds (minimum 15). */
export function readingSeconds(item: FlowItem, wpm = WORDS_PER_MINUTE): number {
  if (!isStory(item)) return 0;
  const story = item as StoryItem;
  if (typeof story.readSeconds === 'number') return story.readSeconds;
  const words = countWords([story.title, story.spot ?? '', story.description ?? ''].join(' '));
  return Math.max(15, Math.round((words / wpm) * 60));
}

export function totalReadingSeconds(items: FlowItem[], wpm = WORDS_PER_MINUTE): number {
  return items.reduce((sum, item) => sum + readingSeconds(item, wpm), 0);
}

/**
 * `95` → `1 dk 35 sn` style output, with the unit words supplied by the caller
 * so that the core carries no locale data.
 */
export function formatDuration(
  seconds: number,
  units: { minute: string; second: string } = { minute: 'min', second: 'sec' },
): string {
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total} ${units.second}`;
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${minutes} ${units.minute} ${rest} ${units.second}` : `${minutes} ${units.minute}`;
}
