// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { createStoryFlow } from '../src/flow.js';
import { CORE_CSS } from '../src/styles.generated.js';
import type { CustomItem, FlowItem, StoryItem } from '../src/types.js';

const NOW = Date.UTC(2026, 10, 29, 18, 0, 0);
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

const items: FlowItem[] = [
  {
    id: 'a',
    title: 'Bütçe görüşmeleri',
    spot: 'İkinci tur bugün.',
    description: 'Genel kurulda ilk tur dün tamamlandı.',
    category: { id: 'gundem', label: 'Gündem' },
    publishedAt: ago(18),
    href: '/a',
    cover: { background: 'linear-gradient(#123,#012)' },
  } satisfies StoryItem,
  {
    id: 'b',
    title: 'Enflasyon anketi',
    category: { id: 'ekonomi', label: 'Ekonomi' },
    publishedAt: ago(41),
  } satisfies StoryItem,
  {
    id: 'c',
    title: 'Metro etabı',
    category: { id: 'sehir', label: 'Şehir' },
    publishedAt: ago(70),
  } satisfies StoryItem,
  {
    id: 'd',
    title: 'Derbi',
    category: { id: 'spor', label: 'Spor' },
    publishedAt: ago(600),
  } satisfies StoryItem,
  {
    kind: 'custom',
    id: 'ad',
    label: 'Reklam',
    insert: { every: 3 },
    skippable: { after: 1000 },
    meta: { ad: 'air' },
  } satisfies CustomItem,
];

let host: HTMLElement;

beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div>';
  host = document.getElementById('host') as HTMLElement;
});

describe('createStoryFlow — inline', () => {
  it('renders every field of a story slide', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      locale: 'tr',
      now: () => NOW,
    });

    const slides = host.querySelectorAll('[data-sf-slide]');
    expect(slides.length).toBe(5); // 4 stories + 1 injected screen after the 3rd

    const first = slides[0] as HTMLElement;
    expect(first.querySelector('.sf-cat')?.textContent).toBe('Gündem');
    expect(first.querySelector('.sf-title')?.textContent).toBe('Bütçe görüşmeleri');
    expect(first.querySelector('.sf-spot')?.textContent).toBe('İkinci tur bugün.');
    expect(first.querySelector('.sf-desc')?.textContent).toContain('Genel kurulda');
    expect(first.querySelector('.sf-time')?.textContent).toContain('18');
    expect(first.querySelector('.sf-cta')?.getAttribute('href')).toBe('/a');
    expect(first.querySelector('.sf-read')?.textContent).toMatch(/sn|dk/);
    expect(first.querySelector('.sf-cover')).not.toBeNull();

    // the injected custom screen lands in 4th place and carries its skip button
    const custom = slides[3] as HTMLElement;
    expect(custom.dataset.sfKind).toBe('custom');
    expect(custom.querySelector('.sf-skip')).not.toBeNull();

    flow.destroy();
  });

  it('writes the engine contract onto the scroll container', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      effects: { transition: 'fade', coverParallax: 'strong' },
      snap: 'proximity',
    });
    const root = host.querySelector('[data-sf-root]') as HTMLElement;
    expect(root.dataset.sfTransition).toBe('fade');
    expect(root.dataset.sfSnap).toBe('proximity');
    expect(root.style.getPropertyValue('--sf-cover-shift')).toBe('92px');
    flow.destroy();
  });

  it('filters by the picker selection and keeps injected screens', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      locale: 'tr',
      now: () => NOW,
      picker: { enabled: true, ranges: ['1h', '24h', 'all'], defaultSelection: { range: '1h' } },
    });
    // only the two stories inside the last hour -> no room for the ad (notLast)
    expect(host.querySelectorAll('[data-sf-slide]').length).toBe(2);
    expect(host.querySelector('.sf-picker')).not.toBeNull();
    flow.destroy();
  });

  it('renders both chip groups and opens the picker exactly once per click', () => {
    const opens: string[] = [];
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      locale: 'tr',
      now: () => NOW,
      progress: 'segments',
      picker: { enabled: true, ranges: ['1h', '6h', '24h', 'all'], reopenButton: true },
      on: { pickerOpen: (event) => opens.push(event.reason) },
    });

    const groups = host.querySelectorAll('.sf-picker .sf-chips');
    expect(groups.length).toBe(2);
    // four ranges, and "all" plus one chip per category present in the data
    expect(groups[0]?.children.length).toBe(4);
    expect(groups[1]?.children.length).toBe(1 + 4);

    // the picker opened itself on mount (no stored selection)
    expect(opens).toEqual(['initial']);

    // clicking the reopen pill must not recurse through the pickerOpen event
    flow.closePicker();
    (host.querySelector('[data-sf-picker-open]') as HTMLElement).click();
    expect(opens).toEqual(['initial', 'flow-button']);

    flow.destroy();
  });

  it('reports CTA clicks with the item and href', () => {
    const seen: string[] = [];
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      on: { ctaClick: (event) => seen.push(`${event.id}:${event.href}`) },
    });
    (host.querySelector('.sf-cta') as HTMLElement).click();
    expect(seen).toEqual(['a:/a']);
    flow.destroy();
  });

  it('exposes navigation and emits enter events', () => {
    const entered: number[] = [];
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      on: { enter: (event) => entered.push(event.index) },
    });
    flow.goTo(2);
    expect(flow.items.length).toBe(5);
    // happy-dom has no IntersectionObserver, so the engine falls back to the
    // scroll position; the first slide is reported on mount either way.
    expect(entered[0]).toBe(0);
    flow.destroy();
  });
});

describe('createStoryFlow — launcher + overlay', () => {
  it('mounts a launcher with a live preview and opens the overlay on click', () => {
    const opened: string[] = [];
    const flow = createStoryFlow({
      items,
      target: host,
      picker: false,
      locale: 'tr',
      launcher: {
        variant: 'bar',
        title: 'Günün özeti',
        badge: 'YENİ',
        preview: { mode: 'marquee', blur: 12 },
      },
      on: { open: (event) => opened.push(event.from) },
    });

    const launcher = host.querySelector('.sf-launcher') as HTMLElement;
    expect(launcher).not.toBeNull();
    expect(launcher.dataset.sfVariant).toBe('bar');
    expect(launcher.querySelector('.sf-launcher-title')?.textContent).toContain('Günün özeti');
    expect(launcher.querySelector('.sf-launcher-badge')?.textContent).toBe('YENİ');
    // preview tiles are built from the stories' own covers
    const preview = launcher.querySelector('.sf-lp') as HTMLElement;
    expect(preview.dataset.sfMode).toBe('marquee');
    expect(preview.querySelectorAll('.sf-lp-tile').length).toBeGreaterThan(0);
    // subtitle falls back to the count + reading time summary
    expect(launcher.querySelector('.sf-launcher-sub')?.textContent).toMatch(/\d/);

    // the overlay is only appended to the document when it first opens
    expect(document.querySelector('.sf-overlay')).toBeNull();
    launcher.click();
    const overlay = document.querySelector('.sf-overlay') as HTMLElement;
    expect(overlay).not.toBeNull();
    expect(overlay.hidden).toBe(false);
    expect(opened).toEqual(['launcher']);
    expect(overlay.querySelector('[data-sf-slide]')).not.toBeNull();

    flow.close('api');
    flow.destroy();
  });

  it('remembers the selection and skips the picker next time', () => {
    const first = createStoryFlow({
      items,
      target: host,
      picker: { enabled: true, ranges: ['1h', '24h', 'all'], persist: { key: 'test-digest' } },
      launcher: { variant: 'button', title: 'Aç' },
      now: () => NOW,
    });
    (host.querySelector('.sf-launcher') as HTMLElement).click();
    const picker = document.querySelector('.sf-picker') as HTMLElement;
    expect(picker).not.toBeNull();
    const start = picker.querySelector('.sf-start') as HTMLButtonElement;
    (picker.querySelectorAll('.sf-chip')[1] as HTMLElement).click(); // 24h
    start.click();
    expect(window.localStorage.getItem('slidafaction:test-digest')).toContain('range');
    first.destroy();

    const restored: string[] = [];
    const second = createStoryFlow({
      items,
      target: host,
      picker: { enabled: true, ranges: ['1h', '24h', 'all'], persist: { key: 'test-digest' } },
      launcher: { variant: 'button', title: 'Aç' },
      now: () => NOW,
      on: { selectionRestored: (event) => restored.push(event.selection.range) },
    });
    expect(restored).toEqual(['24h']);
    second.destroy();
    window.localStorage.clear();
  });
});

describe('keyboard', () => {
  it('leaves keys typed into a custom screen alone', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      render: {
        renderCustom: () => {
          const form = document.createElement('form');
          form.innerHTML = '<input type="email" /><button type="submit">Gönder</button>';
          return form;
        },
      },
    });

    const root = host.querySelector('[data-sf-root]') as HTMLElement;
    const input = host.querySelector('input') as HTMLInputElement;
    const button = host.querySelector('button[type="submit"]') as HTMLButtonElement;

    // the flow itself still answers to the keyboard
    const onRoot = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    root.dispatchEvent(onRoot);
    expect(onRoot.defaultPrevented).toBe(true);

    // …but a space inside the form is a space, not "next slide"
    for (const key of [' ', 'ArrowDown', 'Home']) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }

    // a focused button keeps its space-to-activate behaviour
    const onButton = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    button.dispatchEvent(onButton);
    expect(onButton.defaultPrevented).toBe(false);

    flow.destroy();
  });
});

describe('shadow DOM', () => {
  it('mounts the flow inside a shadow root with the core CSS adopted', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      locale: 'tr',
      shadow: true,
      now: () => NOW,
    });

    const shadowHost = host.querySelector('[data-sf-shadow]') as HTMLElement;
    expect(shadowHost).not.toBeNull();
    expect(flow.shadowHosts).toEqual([shadowHost]);

    // nothing of ours is left in the light DOM, so the page's CSS cannot reach it
    expect(host.querySelector('[data-sf-slide]')).toBeNull();
    expect(host.querySelector('.sf-shell')).toBeNull();

    const root = shadowHost.shadowRoot as ShadowRoot;
    expect(root.querySelectorAll('[data-sf-slide]').length).toBe(5);
    expect(root.querySelector('.sf-title')?.textContent).toBe('Bütçe görüşmeleri');
    // :host rule + the stylesheet itself
    expect(root.adoptedStyleSheets.length).toBe(2);

    flow.destroy();
    expect(host.querySelector('[data-sf-shadow]')).toBeNull();
  });

  it('keeps delegated events working across the shadow boundary', () => {
    const seen: string[] = [];
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      shadow: { mode: 'open' },
      on: { ctaClick: (event) => seen.push(`${event.id}:${event.href}`) },
    });

    const root = (host.querySelector('[data-sf-shadow]') as HTMLElement).shadowRoot as ShadowRoot;
    (root.querySelector('.sf-cta') as HTMLElement).click();
    expect(seen).toEqual(['a:/a']);

    flow.destroy();
  });

  it('gives the launcher and the overlay their own roots', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      picker: false,
      locale: 'tr',
      shadow: true,
      launcher: { variant: 'bar', title: 'Günün özeti' },
    });

    const launcherRoot = (host.querySelector('[data-sf-shadow]') as HTMLElement)
      .shadowRoot as ShadowRoot;
    const launcher = launcherRoot.querySelector('.sf-launcher') as HTMLElement;
    expect(launcher).not.toBeNull();

    launcher.click();

    const overlay = Array.from(document.querySelectorAll('[data-sf-shadow]'))
      .map((node) => (node as HTMLElement).shadowRoot?.querySelector('.sf-overlay'))
      .find(Boolean);
    expect(overlay).toBeTruthy();
    // the shell moved into the overlay's root, not the page
    expect(document.body.querySelector('.sf-overlay')).toBeNull();

    flow.close('api');
    flow.destroy();
  });

  it('skips the stylesheet when asked, and appends extra CSS', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      shadow: { styles: false, extraStyles: '.sf-title{letter-spacing:-0.02em}' },
    });

    const root = (host.querySelector('[data-sf-shadow]') as HTMLElement).shadowRoot as ShadowRoot;
    // :host rule + extraStyles, without the 26 kB core sheet
    expect(root.adoptedStyleSheets.length).toBe(2);

    flow.destroy();
  });

  it('ships the stylesheet as a string that matches styles.css', () => {
    // vitest runs from the package root; happy-dom's URL is not a node fs URL
    const css = readFileSync('src/styles.css', 'utf8');
    expect(CORE_CSS).toBe(css);
    expect(CORE_CSS).toContain('.sf-shell');
  });
});

describe('top-right chrome', () => {
  it('marks the shell and overlay when a HUD is drawn', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      picker: false,
      progress: 'segments',
      locale: 'tr',
      launcher: { variant: 'button', title: 'Aç' },
    });

    // the ad tag drops below the HUD row, the close button moves onto its line
    expect(flow.element.dataset.sfHud).toBe('1');

    flow.open('api');
    const overlay = document.querySelector('.sf-overlay') as HTMLElement;
    expect(overlay.dataset.sfHud).toBe('1');
    expect(overlay.dataset.sfClose).toBe('1');

    flow.close('api');
    flow.destroy();
  });

  it('leaves the corner alone when there is no HUD', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      progress: 'off',
    });
    expect(flow.element.dataset.sfHud).toBe('0');
    flow.destroy();
  });

  it('hides the close button from the HUD row only when it exists', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      picker: false,
      progress: 'segments',
      launcher: { variant: 'button', title: 'Aç' },
      overlay: { closeButton: false },
    });
    flow.open('api');
    const overlay = document.querySelector('.sf-overlay') as HTMLElement;
    expect(overlay.dataset.sfClose).toBeUndefined();
    flow.close('api');
    flow.destroy();
  });
});

describe('custom screens', () => {
  it('badges a custom screen with its own label, falling back to the ad marker', () => {
    const flow = createStoryFlow({
      items: [
        items[0] as FlowItem,
        { kind: 'custom', id: 'uyelik', label: 'Üyelik', insert: { at: 1 } },
        { kind: 'custom', id: 'ad', insert: { at: 2 } },
      ],
      target: host,
      mode: 'inline',
      picker: false,
      locale: 'tr',
    });

    const tags = Array.from(host.querySelectorAll('.sf-adtag')).map((node) => node.textContent);
    expect(tags).toEqual(['Üyelik', 'Reklam']);

    flow.destroy();
  });

  it('hands the whole slide body to the renderer and keeps the engine contract', () => {
    const flow = createStoryFlow({
      items: [items[0] as FlowItem, { kind: 'custom', id: 'anket', insert: { at: 1 } }],
      target: host,
      mode: 'inline',
      picker: false,
      render: {
        showAdLabel: false,
        renderCustom: ({ item, index }) => {
          const body = document.createElement('div');
          body.className = 'my-poll';
          body.textContent = `${item.id}:${index}`;
          return body;
        },
      },
    });

    const slide = host.querySelector('[data-sf-kind="custom"]') as HTMLElement;
    expect(slide.dataset.sfId).toBe('anket');
    expect(slide.dataset.sfIndex).toBe('1');
    // nothing of the story layout is drawn: no cover, no title, no CTA, no tag
    expect(slide.querySelector('.sf-cover')).toBeNull();
    expect(slide.querySelector('.sf-title')).toBeNull();
    expect(slide.querySelector('.sf-cta')).toBeNull();
    expect(slide.querySelector('.sf-adtag')).toBeNull();
    expect(slide.querySelector('.my-poll')?.textContent).toBe('anket:1');

    flow.destroy();
  });

  it('numbers repeated copies and points them back at the template', () => {
    const flow = createStoryFlow({
      items: [
        ...items.filter((item) => item.kind !== 'custom'),
        // her haberden sonra; sonuncuda notLast devreye girer
        { kind: 'custom', id: 'ad', insert: { every: 1 } },
      ],
      target: host,
      mode: 'inline',
      picker: false,
    });

    const ids = flow.items.filter((item) => item.kind === 'custom').map((item) => item.id);
    expect(ids).toEqual(['ad', 'ad#2', 'ad#3']);
    const second = flow.items.find((item) => item.id === 'ad#2');
    expect(second?.meta).toMatchObject({ baseId: 'ad', occurrence: 2 });

    flow.destroy();
  });
});

describe('scroll hint', () => {
  it('nudges on the first slide and steps aside once the viewer moves', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      locale: 'tr',
    });

    const shell = flow.element;
    const hint = shell.querySelector('.sf-hint') as HTMLElement;
    expect(hint).not.toBeNull();
    expect(hint.textContent).toContain('Kaydırarak ilerle');
    expect(shell.dataset.sfHint).toBe('1');

    // any real interaction dismisses it, for good
    (shell.querySelector('[data-sf-root]') as HTMLElement).dispatchEvent(
      new Event('wheel', { bubbles: true }),
    );
    expect(shell.dataset.sfHint).toBeUndefined();

    flow.destroy();
  });

  it('waits for the picker, then nudges', () => {
    const flow = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      locale: 'tr',
      now: () => NOW,
      picker: { enabled: true, ranges: ['1h', '24h', 'all'] },
    });

    // the picker opened itself on mount, so the hint stays back
    expect(flow.element.dataset.sfHint).toBeUndefined();

    const picker = host.querySelector('.sf-picker') as HTMLElement;
    (picker.querySelector('.sf-start') as HTMLButtonElement).click();
    expect(flow.element.dataset.sfHint).toBe('1');

    flow.destroy();
  });

  it('can be turned off, or given its own label', () => {
    const off = createStoryFlow({ items, target: host, mode: 'inline', picker: false, hint: false });
    expect(off.element.querySelector('.sf-hint')).toBeNull();
    off.destroy();

    const custom = createStoryFlow({
      items,
      target: host,
      mode: 'inline',
      picker: false,
      hint: { label: 'Yukarı kaydır', timeout: 0 },
    });
    expect(custom.element.querySelector('.sf-hint')?.textContent).toContain('Yukarı kaydır');
    custom.destroy();
  });
});
