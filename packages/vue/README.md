# @slidafaction/vue

[![npm](https://img.shields.io/npm/v/%40slidafaction%2Fvue.svg)](https://www.npmjs.com/package/@slidafaction/vue)
[![npm downloads](https://img.shields.io/npm/dm/%40slidafaction%2Fvue.svg)](https://www.npmjs.com/package/@slidafaction/vue)
[![Vue](https://img.shields.io/npm/dependency-version/%40slidafaction%2Fvue/peer/vue.svg?label=Vue)](https://vuejs.org)
[![TypeScript types](https://img.shields.io/npm/types/%40slidafaction%2Fvue.svg)](https://github.com/umutyaldiz/slidafaction/tree/main/packages/vue)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/umutyaldiz/slidafaction/blob/main/LICENSE)

Vue 3 bindings for the [slidafaction](https://www.npmjs.com/package/slidafaction) story engine: the `<SlidaFaction>` component and the `useSlidaFaction` composable.

- Vue 3.4+, Vite and Nuxt 3/4
- SSR safe: the DOM is only touched inside `onMounted`
- The engine is a peer dependency — one engine instance, whatever bundler or framework loads this

```bash
npm i slidafaction @slidafaction/vue
```

## Quick start

```vue
<script setup lang="ts">
import { SlidaFaction } from '@slidafaction/vue';
import 'slidafaction/styles.css';
import type { FlowItem } from '@slidafaction/vue';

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
</script>

<template>
  <SlidaFaction
    :items="items"
    progress="segments"
    :launcher="{ variant: 'card', title: 'Daily digest', preview: { mode: 'marquee' } }"
    :picker="{ ranges: ['6h', '24h', '7d'], persist: { key: 'digest' } }"
    @cta-click="({ href }) => href && $router.push(href)"
  />
</template>
```

With a `launcher`, the mode defaults to `overlay`: the flow opens in a full-screen layer and only the launcher card sits on the page. For a flow embedded in the page:

```vue
<SlidaFaction :items="items" mode="inline" style="height: 100dvh" />
```

> In inline mode the container needs a **definite height** (`height: 100dvh`, an `aspect-ratio`, a grid cell…). The engine works off `height: 100%`.

Register it globally if you prefer:

```ts
import { SlidaFactionVue } from '@slidafaction/vue';

app.use(SlidaFactionVue);                      // <SlidaFaction> everywhere
app.use(SlidaFactionVue, { name: 'SfFlow' });  // under another name
```

## The component contract

```vue
<SlidaFaction ref="flow" :items="items" class="digest" style="height: 100dvh">
  <template #default="{ count, open }">
    <button @click="open()">{{ count }} stories</button>
  </template>

  <template #custom="{ item }">
    <SubscribeCard :slot-id="item.id" />
  </template>
</SlidaFaction>
```

- **The container belongs to the engine.** Vue renders nothing inside it; `class`, `style` and any other attributes land on it.
- The **default slot** renders as the container's **sibling** — that is where your own launcher or controls go — and receives the live state: `ready, index, count, item, isOpen, isPaused, selection, completed, flow` plus `open, close, next, prev, goTo, pause, resume, openPicker, closePicker`.
- The **`custom` slot** draws the body of `kind: 'custom'` screens; the content is moved into the real slide with `<Teleport>`, so components, stores and `provide/inject` all work. The target is the `.sf-slot` div covering the slide, under the screen's badge and the “Skip” button.
- A **template ref** exposes the same controls and the state values: `flow.value.open()`, `flow.value.count`.
- Every core option in `StoryFlowOptions` is a prop: `mode, launcher, overlay, picker, shadow, effects, autoplay, snap, progress, hint, viewability, keyboard, reducedMotion, nativeTimeline, locale, labels, pickerLabels, render, composeOptions, seenKey, now`.

### Events

Every core event is an emit: `@enter`, `@cta-click`, `@picker-submit` … with exactly the payloads from `FlowEvents`, typed in templates.

```vue
<SlidaFaction
  :items="items"
  @enter="({ index, item }) => track('story_view', { index, id: item.id })"
  @viewable="({ id, elapsed }) => track('story_viewable', { id, elapsed })"
  @complete="() => track('digest_complete')"
  @error="({ error, where }) => console.error(where, error)"
/>
```

The full list: `mount, refresh, destroy, enter, exit, progress, viewable, complete, cta-click, skip, pause, resume, picker-open, picker-submit, selection-restored, open, close, seen, config-change, error`. `progress` fires on every frame and is deliberately kept out of the reactive state — it is only emitted.

### Which props update a live flow?

| Prop | Behaviour |
| --- | --- |
| `items` | A new array identity calls `setItems()` — the slides are rebuilt, the flow stays alive |
| `effects`, `autoplay`, `snap`, `progress`, `viewability`, `keyboard` | Patched onto the live flow with `setOptions()` |
| `mode`, `launcher`, `overlay`, `picker`, `shadow`, `locale`, `labels`, `seenKey`, … | Read once when the flow is built — change them behind a `key` |

Object literals written in a template (`:effects="{ kenBurns: false }"`) produce a new reference on every render; the binding compares a structural signature, so nothing is patched unless the contents actually changed.

## Headless composable

```vue
<script setup lang="ts">
import { useSlidaFaction } from '@slidafaction/vue';
import 'slidafaction/styles.css';
import type { FlowItem } from '@slidafaction/vue';

const props = defineProps<{ items: FlowItem[] }>();

const { container, index, count, isPaused, next, prev, pause, resume } = useSlidaFaction({
  items: () => props.items,          // array, ref or getter
  mode: 'inline',
  picker: false,
  autoplay: { enabled: true },
  on: { complete: () => console.log('done') },
});
</script>

<template>
  <div class="grid">
    <div ref="container" style="height: 100dvh" />
    <footer>
      <button @click="prev">Back</button>
      <span>{{ index + 1 }} / {{ count }}</span>
      <button @click="next">Next</button>
      <button @click="isPaused ? resume() : pause()">{{ isPaused ? 'Play' : 'Pause' }}</button>
    </footer>
  </div>
</template>
```

- `items` may be an array, a `ref` or a getter; a getter is the safest for live updates.
- Read anything that should update live from a reactive source: component `props`, a `reactive()` object, or getters.
- With `customSlots: true`, the returned `customSlots` ref gives you a Teleport target per interstitial screen:
  `<Teleport v-for="slot in customSlots" :key="slot.key" :to="slot.container"><MyAd :ctx="slot.ctx" /></Teleport>`
- Called outside a component, you must pass `target` and call `destroy()` yourself.

## Nuxt notes

- The component only touches the DOM after `onMounted`, so SSR is fine; `<ClientOnly>` simply keeps the first paint tidier.
- Import the CSS once: `css: ['slidafaction/styles.css']` in `nuxt.config.ts`.
- `overlay.container` defaults to `document.body`, which also works with `nuxi generate`.

## Shadow DOM

Embedding into a page you do not control? `shadow` moves the flow into its own shadow root, so the page's reset, Tailwind preflight or `img { max-width }` cannot reach it, and the engine's CSS cannot leak out.

```vue
<SlidaFaction :items="items" shadow />
<SlidaFaction :items="items" :shadow="{ mode: 'closed', extraStyles: MY_THEME }" />
```

- The core stylesheet is injected into the root from JS, so `slidafaction/styles.css` is not needed.
- Theme through the `--sf-*` custom properties (they inherit across the boundary) or `::part()` selectors such as `[data-sf-shadow]::part(cta)`.
- The `#custom` slot renders inside the root as well, so global page styles will not reach it. Scoped styles still work; otherwise use inline styles or `extraStyles`.
- It is a structural option: read once at build time, so change it behind a `key`.

## License

MIT · [Umut Yaldız](https://www.umutyaldiz.com/slidafaction)
