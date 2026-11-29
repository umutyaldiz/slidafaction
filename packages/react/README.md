# @slidafaction/react

[![npm](https://img.shields.io/npm/v/%40slidafaction%2Freact.svg)](https://www.npmjs.com/package/@slidafaction/react)
[![npm downloads](https://img.shields.io/npm/dm/%40slidafaction%2Freact.svg)](https://www.npmjs.com/package/@slidafaction/react)
[![React](https://img.shields.io/npm/dependency-version/%40slidafaction%2Freact/peer/react.svg?label=React)](https://react.dev)
[![TypeScript types](https://img.shields.io/npm/types/%40slidafaction%2Freact.svg)](https://github.com/umutyaldiz/slidafaction/tree/main/packages/react)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/umutyaldiz/slidafaction/blob/main/LICENSE)

React bindings for the [slidafaction](https://www.npmjs.com/package/slidafaction) story engine: the `<SlidaFaction>` component and the `useSlidaFaction` headless hook.

- React 18.2+ and 19, Next.js 15–16 (App Router and Pages Router)
- SSR safe: the DOM is only touched inside `useEffect`, and the package ships with `"use client"`
- The engine is a peer dependency — one engine instance, whatever bundler or framework loads this

```bash
npm i slidafaction @slidafaction/react
```

## Quick start

```tsx
'use client';

import { useRouter } from 'next/navigation';
import { SlidaFaction } from '@slidafaction/react';
import 'slidafaction/styles.css';
import type { FlowItem } from '@slidafaction/react';

const items: FlowItem[] = [
  {
    id: 'budget',
    title: 'Budget talks enter their second round',
    spot: 'The floor reconvenes this afternoon.',
    category: { id: 'politics', label: 'Politics' },
    publishedAt: '2026-11-29T15:20:00Z',
    cover: { src: '/covers/budget.jpg', focus: '60% 35%' },
    href: '/news/budget-talks',
  },
  { kind: 'custom', id: 'subscribe', insert: { every: 4 }, skippable: { after: 2000 } },
];

export function Digest() {
  const router = useRouter();

  return (
    <SlidaFaction
      items={items}
      progress="segments"
      launcher={{ variant: 'card', title: 'Daily digest', preview: { mode: 'marquee' } }}
      picker={{ ranges: ['6h', '24h', '7d'], persist: { key: 'digest' } }}
      onCtaClick={({ href }) => href && router.push(href)}
    />
  );
}
```

With a `launcher`, the mode defaults to `overlay`: the flow opens in a full-screen layer and only the launcher card sits on the page. For a flow embedded in the page:

```tsx
<SlidaFaction items={items} mode="inline" style={{ height: '100dvh' }} />
```

> In inline mode the container needs a **definite height** (`height: 100dvh`, an `aspect-ratio`, a grid cell…). The engine works off `height: 100%`.

## The component contract

```tsx
<SlidaFaction
  items={items}              // required
  className="…" style={{}} id="…"
  containerProps={{ 'aria-label': '…' }}
  ref={flowRef}              // SlidaFactionHandle
>
  {({ count, index, open }) => <button onClick={open}>{count} stories</button>}
</SlidaFaction>
```

- **The container belongs to the engine.** React renders nothing inside it; `children` render as its **sibling** — that is where your own launcher or controls go.
- As a **function**, `children` receives the live state and controls: `ready, index, count, item, isOpen, isPaused, selection, completed, flow` plus `open, close, next, prev, goTo, pause, resume, openPicker, closePicker`.
- The `ref` exposes the same controls imperatively; `getState()` returns a snapshot and `flow` the core instance.
- Every core option in `StoryFlowOptions` is a prop: `mode, launcher, overlay, picker, shadow, effects, autoplay, snap, progress, hint, viewability, keyboard, reducedMotion, nativeTimeline, locale, labels, pickerLabels, render, composeOptions, seenKey, now`.

### Events

Every core event is a prop: `enter → onEnter`, `ctaClick → onCtaClick`, `pickerSubmit → onPickerSubmit` … with exactly the payloads from `FlowEvents`.

```tsx
<SlidaFaction
  items={items}
  onEnter={({ index, item }) => track('story_view', { index, id: item.id })}
  onViewable={({ id, elapsed }) => track('story_viewable', { id, elapsed })}
  onComplete={() => track('digest_complete')}
  onError={({ error, where }) => console.error(where, error)}
/>
```

The full list: `mount, refresh, destroy, enter, exit, progress, viewable, complete, ctaClick, skip, pause, resume, pickerOpen, pickerSubmit, selectionRestored, open, close, seen, configChange, error`. `progress` fires on every frame and is deliberately kept out of React state — it only reaches the callback.

### Which props update a live flow?

| Prop | Behaviour |
| --- | --- |
| `items` | A new array identity calls `setItems()` — the slides are rebuilt, the flow stays alive |
| `effects`, `autoplay`, `snap`, `progress`, `viewability`, `keyboard` | Patched onto the live flow with `setOptions()` |
| `mode`, `launcher`, `overlay`, `picker`, `shadow`, `locale`, `labels`, `seenKey`, … | Read once when the flow is built — change them behind a `key` |

Inline object literals (`effects={{ kenBurns: false }}`) produce a new reference on every render; the binding compares a structural signature, so nothing is patched — and nothing is rebuilt — unless the contents actually changed.

### Drawing interstitial screens with React

A `kind: 'custom'` item has no story layout at all: no cover, no title, no CTA. You draw the body, and the node is portalled into the real slide, so hooks, context and state all work.

```tsx
<SlidaFaction
  items={items}
  renderCustom={({ item, index }) => {
    const screen = (item.meta?.baseId as string) ?? item.id;   // copies are 'ad#2'
    return screen === 'subscribe' ? <SubscribeCard slot={index} /> : <AdSlot id={item.id} />;
  }}
/>
```

The portal target is the `.sf-slot` div covering the slide; it sits under the screen's badge and the “Skip” button.

## Headless hook

```tsx
'use client';
import { useSlidaFaction } from '@slidafaction/react';
import 'slidafaction/styles.css';

export function Digest({ items }) {
  const { containerRef, index, count, isPaused, next, prev, pause, resume, customSlides } =
    useSlidaFaction({ items, mode: 'inline', picker: false, autoplay: { enabled: true } });

  return (
    <div className="grid">
      <div ref={containerRef} style={{ height: '100dvh' }} />
      <footer>
        <button onClick={prev}>Back</button>
        <span>{index + 1} / {count}</span>
        <button onClick={next}>Next</button>
        <button onClick={isPaused ? resume : pause}>{isPaused ? 'Play' : 'Pause'}</button>
      </footer>
      {customSlides}
    </div>
  );
}
```

`customSlides` is only needed when you use `renderCustom`; render it anywhere in the tree.

## Next.js notes

- The package ships the `"use client"` directive, but putting `'use client'` at the top of your own component is still the cleanest setup.
- Prepare `items` in a server component and pass them down as props.
- Import the CSS once (`app/layout.tsx`, or the client component that uses the flow): `import 'slidafaction/styles.css'`.
- `overlay.container` defaults to `document.body`, which also works with `output: 'export'`.
- In development StrictMode builds the flow twice; the first effect's cleanup tears its own DOM down, leaving exactly one flow (covered by tests).

## Shadow DOM

Embedding into a page you do not control? `shadow` moves the flow into its own shadow root, so the page's reset, Tailwind preflight or `img { max-width }` cannot reach it, and the engine's CSS cannot leak out.

```tsx
<SlidaFaction items={items} shadow />
<SlidaFaction items={items} shadow={{ mode: 'closed', extraStyles: MY_THEME }} />
```

- The core stylesheet is injected into the root from JS, so `slidafaction/styles.css` is not needed.
- Theme through the `--sf-*` custom properties (they inherit across the boundary) or `::part()` selectors such as `[data-sf-shadow]::part(cta)`.
- Your `renderCustom` output lives inside the root too, so page-level utility classes will not apply. Use inline styles, or pass your CSS through `extraStyles`.
- It is a structural option: read once at build time, so change it behind a `key`.

## License

MIT · [Umut Yaldız](https://www.umutyaldiz.com/slidafaction)
