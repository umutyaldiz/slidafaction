// @vitest-environment happy-dom
import { createApp, h, nextTick, ref, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SlidaFaction } from '../src/SlidaFaction.js';
import { useSlidaFaction } from '../src/useSlidaFaction.js';
import type { CustomItem, FlowItem, ProgressMode, StoryItem } from 'slidafaction';

const NOW = Date.UTC(2026, 10, 29, 18, 0, 0);
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

const stories: FlowItem[] = [
  {
    id: 'a',
    title: 'Bütçe görüşmeleri',
    category: { id: 'gundem', label: 'Gündem' },
    publishedAt: ago(18),
    href: '/a',
  } satisfies StoryItem,
  {
    id: 'b',
    title: 'Enflasyon anketi',
    category: { id: 'ekonomi', label: 'Ekonomi' },
    publishedAt: ago(41),
  } satisfies StoryItem,
];

const ad: CustomItem = { kind: 'custom', id: 'ad', label: 'Reklam', insert: { at: 1 } };

let host: HTMLElement;
let app: App | null = null;

beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div>';
  host = document.getElementById('host') as HTMLElement;
});

afterEach(() => {
  app?.unmount();
  app = null;
  window.localStorage.clear();
});

describe('<SlidaFaction>', () => {
  it('mounts the core flow into its container and forwards attrs', () => {
    const onMount = vi.fn();
    const onEnter = vi.fn();

    app = createApp(SlidaFaction, {
      items: stories,
      mode: 'inline',
      picker: false,
      locale: 'tr',
      now: () => NOW,
      class: 'demo',
      onMount,
      onEnter,
    });
    app.mount(host);

    const container = host.querySelector('[data-sf-host]') as HTMLElement;
    expect(container.className).toBe('demo');
    expect(container.querySelectorAll('[data-sf-slide]').length).toBe(2);
    expect(container.querySelector('.sf-title')?.textContent).toBe('Bütçe görüşmeleri');
    expect(onMount).toHaveBeenCalledWith({ count: 2 });
    expect(onEnter.mock.calls[0]?.[0]).toMatchObject({ index: 0, id: 'a' });
  });

  it('gives the default slot live state and exposes the controls', async () => {
    app = createApp({
      setup() {
        return () =>
          h(
            SlidaFaction,
            { items: stories, mode: 'inline', picker: false, now: () => NOW },
            {
              default: ({ index, count }: { index: number; count: number }) =>
                h('p', { id: 'hud' }, `${index + 1}/${count}`),
            },
          );
      },
    });
    app.mount(host);
    await nextTick();

    expect(host.querySelector('#hud')?.textContent).toBe('1/2');
  });

  it('teleports the custom slot into the custom slide', async () => {
    app = createApp(
      {
        setup() {
          return () =>
            h(
              SlidaFaction,
              { items: [...stories, ad], mode: 'inline', picker: false, now: () => NOW },
              {
                custom: ({ item }: { item: CustomItem }) =>
                  h('button', { type: 'button' }, `abone ol: ${item.id}`),
              },
            );
        },
      },
    );
    app.mount(host);
    await nextTick();

    const custom = host.querySelector('[data-sf-kind="custom"]') as HTMLElement;
    expect(custom).not.toBeNull();
    const slot = custom.querySelector('.sf-slot') as HTMLElement;
    expect(slot).not.toBeNull();
    expect(slot.querySelector('button')?.textContent).toBe('abone ol: ad');
  });

  it('rebuilds the slides when the items prop changes', async () => {
    const items = ref<FlowItem[]>(stories);
    app = createApp({
      setup() {
        return () =>
          h(SlidaFaction, { items: items.value, mode: 'inline', picker: false, now: () => NOW });
      },
    });
    app.mount(host);
    expect(host.querySelectorAll('[data-sf-slide]').length).toBe(2);

    items.value = [stories[0] as FlowItem];
    await nextTick();
    expect(host.querySelectorAll('[data-sf-slide]').length).toBe(1);
  });

  it('builds a launcher in overlay mode and opens from the exposed api', async () => {
    const onOpen = vi.fn();
    app = createApp(SlidaFaction, {
      items: stories,
      picker: false,
      locale: 'tr',
      now: () => NOW,
      launcher: { variant: 'bar', title: 'Günün özeti' },
      onOpen,
    });
    const vm = app.mount(host) as unknown as {
      open: () => void;
      isOpen: boolean;
      count: number;
    };

    expect(host.querySelector('.sf-launcher')).not.toBeNull();
    expect(document.querySelector('.sf-overlay')).toBeNull();

    vm.open();
    await nextTick();
    expect(document.querySelector('.sf-overlay')).not.toBeNull();
    expect(onOpen.mock.calls[0]?.[0]).toMatchObject({ from: 'api' });
    expect(vm.isOpen).toBe(true);
    expect(vm.count).toBe(2);
  });

  it('tears the flow down on unmount', () => {
    app = createApp(SlidaFaction, { items: stories, mode: 'inline', picker: false, now: () => NOW });
    app.mount(host);
    expect(host.querySelector('[data-sf-slide]')).not.toBeNull();

    app.unmount();
    app = null;
    expect(host.querySelector('.sf-shell')).toBeNull();
  });
});

describe('useSlidaFaction', () => {
  it('drives a container the caller renders itself', async () => {
    const captured: { api: ReturnType<typeof useSlidaFaction> | null } = { api: null };

    app = createApp({
      setup() {
        const flow = useSlidaFaction({ items: stories, mode: 'inline', picker: false, now: () => NOW });
        captured.api = flow;
        return () => h('section', { ref: flow.container });
      },
    });
    app.mount(host);
    await nextTick();

    expect(captured.api?.ready.value).toBe(true);
    expect(captured.api?.count.value).toBe(2);
    expect(captured.api?.index.value).toBe(0);
    expect(host.querySelectorAll('[data-sf-slide]').length).toBe(2);
  });
});

describe('reactivity', () => {
  it('patches the flow only when an option really changed', async () => {
    const onRefresh = vi.fn();
    const progress = ref<ProgressMode>('segments');
    const tick = ref(0);

    app = createApp({
      setup() {
        return () =>
          h(SlidaFaction, {
            items: stories,
            mode: 'inline',
            picker: false,
            now: () => NOW,
            progress: progress.value,
            // A fresh object on every render, on purpose.
            effects: { kenBurns: false },
            'data-tick': tick.value,
            onRefresh,
          });
      },
    });
    app.mount(host);

    expect(host.querySelector('.sf-pbar')).not.toBeNull();
    expect(onRefresh).not.toHaveBeenCalled();

    tick.value += 1;
    await nextTick();
    expect(onRefresh).not.toHaveBeenCalled();

    progress.value = 'line';
    await nextTick();
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect((host.querySelector('.sf-pbar') as HTMLElement).dataset.sfProgress).toBe('line');
  });
});

describe('shadow DOM', () => {
  it('mounts inside a shadow root and teleports the custom slot into it', async () => {
    const clicks: string[] = [];

    app = createApp({
      setup() {
        return () =>
          h(
            SlidaFaction,
            { items: [...stories, ad], mode: 'inline', picker: false, shadow: true, now: () => NOW },
            {
              custom: ({ item }: { item: CustomItem }) =>
                h('button', { type: 'button', onClick: () => clicks.push(item.id) }, 'abone ol'),
            },
          );
      },
    });
    app.mount(host);
    await nextTick();

    const shadowHost = host.querySelector('[data-sf-shadow]') as HTMLElement;
    expect(shadowHost).not.toBeNull();
    expect(host.querySelector('[data-sf-slide]')).toBeNull();

    const shadowRoot = shadowHost.shadowRoot as ShadowRoot;
    expect(shadowRoot.querySelectorAll('[data-sf-slide]').length).toBe(3);

    const button = shadowRoot.querySelector('.sf-slot button') as HTMLElement;
    expect(button.textContent).toBe('abone ol');

    button.click();
    await nextTick();
    expect(clicks).toEqual(['ad']);
  });
});
