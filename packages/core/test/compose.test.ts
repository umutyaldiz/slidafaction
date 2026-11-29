import { describe, expect, it } from 'vitest';
import { compose } from '../src/compose.js';
import type { CustomItem, FlowItem, StoryItem } from '../src/types.js';

const story = (id: string): StoryItem => ({ id, title: `Story ${id}` });
const ad = (id: string, insert?: CustomItem['insert']): CustomItem => ({
  kind: 'custom',
  id,
  ...(insert ? { insert } : {}),
});

const ids = (items: FlowItem[]): string[] => items.map((item) => item.id);

describe('compose', () => {
  it('keeps stories in order when there is nothing to inject', () => {
    expect(ids(compose([story('a'), story('b')]))).toEqual(['a', 'b']);
  });

  it('injects a custom screen after every N stories', () => {
    const items = [story('1'), story('2'), story('3'), story('4'), story('5'), story('6'), story('7')];
    expect(ids(compose([...items, ad('ad', { every: 3 })]))).toEqual([
      '1',
      '2',
      '3',
      'ad',
      '4',
      '5',
      '6',
      'ad#2',
      '7',
    ]);
  });

  it('never makes an injected screen the last slide', () => {
    const items = [story('1'), story('2'), story('3')];
    expect(ids(compose([...items, ad('ad', { every: 3 })]))).toEqual(['1', '2', '3']);
  });

  it('alternates screens that share the same interval', () => {
    const items = Array.from({ length: 7 }, (_, index) => story(`${index + 1}`));
    const result = ids(compose([...items, ad('air', { every: 3 }), ad('coffee', { every: 3 })]));
    expect(result).toEqual(['1', '2', '3', 'air', '4', '5', '6', 'coffee', '7']);
  });

  it('honours a per-item limit', () => {
    const items = Array.from({ length: 10 }, (_, index) => story(`${index + 1}`));
    const result = ids(compose([...items, ad('ad', { every: 2, limit: 2 })]));
    expect(result.filter((id) => id.startsWith('ad'))).toEqual(['ad', 'ad#2']);
  });

  it('places an absolute position with `at`', () => {
    const result = ids(compose([story('a'), story('b'), story('c'), ad('promo', { at: 1 })]));
    expect(result).toEqual(['a', 'promo', 'b', 'c']);
  });

  it('can skip injection entirely', () => {
    const result = ids(
      compose([story('a'), story('b'), ad('ad', { every: 1 })], { injectCustom: false }),
    );
    expect(result).toEqual(['a', 'b']);
  });

  it('keeps explicitly placed custom screens', () => {
    const result = ids(compose([story('a'), ad('mid'), story('b')]));
    expect(result).toEqual(['a', 'mid', 'b']);
  });
});
