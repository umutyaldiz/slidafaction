import type { CustomItem, FlowItem } from './types.js';
import { isCustom } from './types.js';

export interface ComposeOptions {
  /** Inject custom items that carry an `insert` rule. Default: true. */
  injectCustom?: boolean;
  /**
   * Keep custom items that have no `insert` rule where the caller put them.
   * Default: true.
   */
  keepExplicit?: boolean;
}

interface Queue {
  every: number;
  items: CustomItem[];
  cursor: number;
  used: Map<string, number>;
}

/** Second and later copies of an injected screen get their own id. */
function occurrence(item: CustomItem, n: number): CustomItem {
  if (n <= 1) return item;
  return {
    ...item,
    id: `${item.id}#${n}`,
    meta: { ...(item.meta ?? {}), baseId: item.id, occurrence: n },
  };
}

/**
 * Builds the final slide order: stories in the order given, custom screens
 * either where they were placed or spread by their `insert` rule.
 *
 * ```ts
 * compose([...stories, { kind: 'custom', id: 'ad', insert: { every: 3 } }])
 * // story story story ad story story story ad story
 * ```
 *
 * Custom items sharing the same `every` value take turns, so two ad screens
 * with `every: 3` alternate instead of both appearing at once.
 */
export function compose(items: FlowItem[], opts: ComposeOptions = {}): FlowItem[] {
  const injectCustom = opts.injectCustom ?? true;
  const keepExplicit = opts.keepExplicit ?? true;

  const base: FlowItem[] = [];
  const queues = new Map<number, Queue>();
  const absolute: { at: number; item: CustomItem }[] = [];

  for (const item of items) {
    if (isCustom(item) && item.insert) {
      if (!injectCustom) continue;
      const { every, at } = item.insert;
      if (typeof at === 'number') {
        absolute.push({ at, item });
      } else if (typeof every === 'number' && every > 0) {
        const queue: Queue =
          queues.get(every) ?? { every, items: [], cursor: 0, used: new Map<string, number>() };
        queue.items.push(item);
        queues.set(every, queue);
      } else {
        base.push(item);
      }
      continue;
    }
    if (isCustom(item) && !keepExplicit) continue;
    base.push(item);
  }

  const storyTotal = base.reduce((n, item) => (isCustom(item) ? n : n + 1), 0);
  const out: FlowItem[] = [];
  let storySeen = 0;

  for (const item of base) {
    out.push(item);
    if (isCustom(item)) continue;
    storySeen += 1;

    for (const queue of queues.values()) {
      if (storySeen % queue.every !== 0) continue;

      // Try every candidate once, so a queue whose head hit its limit still
      // yields its other screens.
      for (let tried = 0; tried < queue.items.length; tried += 1) {
        const candidate = queue.items[(queue.cursor + tried) % queue.items.length];
        if (!candidate) continue;
        const rule = candidate.insert ?? {};
        const notLast = rule.notLast ?? true;
        const notFirst = rule.notFirst ?? true;
        if (notLast && storySeen >= storyTotal) break;
        if (notFirst && storySeen === 0) break;
        const usedCount = queue.used.get(candidate.id) ?? 0;
        if (rule.limit !== undefined && usedCount >= rule.limit) continue;

        queue.used.set(candidate.id, usedCount + 1);
        queue.cursor = (queue.cursor + tried + 1) % queue.items.length;
        out.push(occurrence(candidate, usedCount + 1));
        break;
      }
    }
  }

  // Absolute positions last, highest index first, so earlier splices do not
  // shift the ones still to come.
  absolute
    .sort((a, b) => b.at - a.at)
    .forEach(({ at, item }) => {
      const index = Math.max(0, Math.min(out.length, at));
      out.splice(index, 0, item);
    });

  return out;
}

/** Items without the injected custom screens — handy for counts and totals. */
export function storiesOf(items: FlowItem[]): FlowItem[] {
  return items.filter((item) => !isCustom(item));
}
