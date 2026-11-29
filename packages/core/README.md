# slidafaction

[![npm](https://img.shields.io/npm/v/slidafaction.svg)](https://www.npmjs.com/package/slidafaction)
[![npm downloads](https://img.shields.io/npm/dm/slidafaction.svg)](https://www.npmjs.com/package/slidafaction)
[![TypeScript types](https://img.shields.io/npm/types/slidafaction.svg)](https://github.com/umutyaldiz/slidafaction/blob/main/packages/core/src/types.ts)
[![runtime dependencies](https://img.shields.io/badge/runtime%20deps-0-brightgreen.svg)](https://github.com/umutyaldiz/slidafaction)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/umutyaldiz/slidafaction/blob/main/LICENSE)

A vertical, Instagram-style story flow engine: **native scroll-snap**, optional parallax, interstitial screens, a time/category picker and typed events. Framework-agnostic — the React and Vue bindings drive this same engine.

- No runtime dependencies. Ships ESM, CJS and an IIFE build for a plain `<script>`.
- The browser's own scrolling: touch momentum, keyboard and accessibility come for free.
- Parallax runs as a scroll-driven animation (`animation-timeline: view()`) where the browser supports it, and falls back to a single rAF loop everywhere else.
- Written in TypeScript; types ship with the package.

```bash
npm i slidafaction
```

## One call

```ts
import { createStoryFlow } from 'slidafaction';
import 'slidafaction/styles.css';
import type { FlowItem } from 'slidafaction';

const items: FlowItem[] = [
  {
    id: 'budget',
    title: 'Budget talks enter their second round',
    spot: 'The floor reconvenes this afternoon.',
    description: 'The text approved in committee goes to the floor with three amendments.',
    category: { id: 'politics', label: 'Politics' },
    publishedAt: '2026-11-29T15:20:00Z',
    cover: { src: '/covers/budget.jpg', focus: '60% 35%' },
    href: '/news/budget-talks',
  },
  // an interstitial screen: ad, poll, sign-up — you draw the body
  { kind: 'custom', id: 'subscribe', label: 'Newsletter', insert: { every: 4 }, skippable: { after: 2000 } },
];

const flow = createStoryFlow({
  items,
  target: '#digest',
  launcher: { variant: 'card', title: 'Daily digest', preview: { mode: 'marquee' } },
  picker: { ranges: ['6h', '24h', '7d'], persist: { key: 'digest' } },
  render: {
    renderCustom: ({ item }) => `<div class="my-screen">${item.id}</div>`,
  },
});

flow.on('ctaClick', ({ href }) => href && location.assign(href));
flow.on('viewable', ({ id, elapsed }) => report(id, elapsed));
```

With a `launcher`, the mode defaults to `overlay`: the flow opens in a full-screen layer and only the launcher sits on the page. For a flow embedded in the page, pass `mode: 'inline'` and give the container a **definite height** — the engine works off `height: 100%`.

## Without a build step

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/slidafaction/dist/styles.css" />
<div id="digest" style="height: 100dvh"></div>

<script src="https://cdn.jsdelivr.net/npm/slidafaction/dist/index.global.js"></script>
<script>
  Slidafaction.createStoryFlow({ items, target: '#digest', mode: 'inline' });
</script>
```

## What is in the box

| | |
| --- | --- |
| **Items** | `StoryItem` (cover, title, spot, category, date, CTA) and `CustomItem` — interstitials are placed by an `insert` rule: `every`, `at`, `limit`, `notFirst`, `notLast` |
| **Picker** | “Last 6 hours · Business” before the flow opens; counts, multi-select, and persistence in `localStorage`/`sessionStorage` with version and max-age checks |
| **Launcher** | `bar`, `card`, `button`, `ring`, `floating`, plus a live preview built from the stories' own covers (`marquee`, `crossfade`, `stack`, `ticker`) |
| **Overlay** | Grows out of the launcher's rectangle; closes on Escape, pull-down or backdrop; scroll lock and focus trap included |
| **Effects** | Cover parallax, text parallax, ken burns, `slide`/`fade`/`stack` transitions, and `prefers-reduced-motion` support |
| **Events** | `enter`, `exit`, `progress`, `viewable` (ratio + dwell), `ctaClick`, `skip`, `complete`, `pickerSubmit`, `open`, `close` … all typed |
| **Shadow DOM** | `shadow: true` mounts the flow in its own shadow root: the page's CSS cannot reach in, and the engine's cannot leak out |
| **Hint** | A one-off nudge telling first-time viewers the flow scrolls; it leaves on the first move |

## Instance API

```ts
flow.next(); flow.prev(); flow.goTo(3);
flow.pause(); flow.resume();
flow.open('api'); flow.close('button');
flow.openPicker(); flow.closePicker();
flow.setItems(nextItems);
flow.setOptions({ progress: 'line', snap: 'proximity' });

const off = flow.on('enter', ({ index, id }) => {});
flow.onAny((name, payload) => console.debug(name, payload));
off();

flow.items;            // the slides currently in the flow
flow.currentSelection; // { range, categories }
flow.storyEngine;      // the lower-level engine
flow.destroy();
```

If you would rather produce the markup yourself, drive `StoryEngine` directly: it recognises slides through data attributes (`data-sf-slide`, `data-sf-cta`, `data-sf-skip`) and leaves the DOM to you.

## Theming

Every rule is wrapped in `:where()`, so a single class of your own overrides it without `!important`. Colours and metrics are `--sf-*` custom properties:

```css
.sf-shell, .sf-launcher, .sf-overlay {
  --sf-bg: #0b0b0c;
  --sf-fg: #fafafa;
  --sf-accent: #0066ff;
  --sf-pad: 22px;
  --sf-radius-lg: 18px;
  --sf-title-size: clamp(22px, 5.4vw, 30px);
  --sf-max-width: 460px;   /* phone-like frame width on desktop */
}
```

Built-in labels are English by default; `locale: 'tr…'` switches them to Turkish, and `labels` / `pickerLabels` override any of them.

## Framework bindings

| Package | |
| --- | --- |
| [`@slidafaction/react`](https://www.npmjs.com/package/@slidafaction/react) | `<SlidaFaction>` component + `useSlidaFaction` hook (React 18/19, Next 15/16) |
| [`@slidafaction/vue`](https://www.npmjs.com/package/@slidafaction/vue) | `<SlidaFaction>` component + `useSlidaFaction` composable (Vue 3, Nuxt) |

The engine is a **peer** dependency of both, so a page only ever loads one copy of it.

Documentation and a live playground: [umutyaldiz.com/slidafaction](https://www.umutyaldiz.com/slidafaction)

## License

MIT · [Umut Yaldız](https://www.umutyaldiz.com)
