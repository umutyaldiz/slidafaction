# slidafaction

[![CI](https://github.com/umutyaldiz/slidafaction/actions/workflows/ci.yml/badge.svg)](https://github.com/umutyaldiz/slidafaction/actions/workflows/ci.yml)

[![npm slidafaction](https://img.shields.io/npm/v/slidafaction.svg?label=slidafaction)](https://www.npmjs.com/package/slidafaction)
[![npm @slidafaction/react](https://img.shields.io/npm/v/%40slidafaction%2Freact.svg?label=%40slidafaction%2Freact)](https://www.npmjs.com/package/@slidafaction/react)
[![npm @slidafaction/vue](https://img.shields.io/npm/v/%40slidafaction%2Fvue.svg?label=%40slidafaction%2Fvue)](https://www.npmjs.com/package/@slidafaction/vue)
[![npm downloads](https://img.shields.io/npm/dm/slidafaction.svg)](https://www.npmjs.com/package/slidafaction)
[![jsDelivr](https://img.shields.io/jsdelivr/npm/hm/slidafaction.svg)](https://www.jsdelivr.com/package/npm/slidafaction)

[![TypeScript types](https://img.shields.io/npm/types/slidafaction.svg)](./packages/core/src/types.ts)
[![runtime dependencies](https://img.shields.io/badge/runtime%20deps-0-brightgreen.svg)](./packages/core/package.json)
[![core size](https://img.shields.io/badge/core-27.6%20kB%20gzip-brightgreen.svg)](./packages/core)
[![React](https://img.shields.io/npm/dependency-version/%40slidafaction%2Freact/peer/react.svg?label=React)](./packages/react)
[![Vue](https://img.shields.io/npm/dependency-version/%40slidafaction%2Fvue/peer/vue.svg?label=Vue)](./packages/vue)
[![scroll-snap](https://img.shields.io/badge/scroll--snap-native-29abe2.svg)](https://developer.mozilla.org/docs/Web/CSS/CSS_scroll_snap)
[![scroll-driven animations](https://img.shields.io/badge/parallax-animation--timeline%3A%20view()-29abe2.svg)](https://developer.mozilla.org/docs/Web/CSS/animation-timeline)
[![Shadow DOM](https://img.shields.io/badge/Shadow%20DOM-optional-29abe2.svg)](https://developer.mozilla.org/docs/Web/API/Web_components/Using_shadow_DOM)
[![motion](https://img.shields.io/badge/motion-prefers--reduced--motion-blue.svg)](https://developer.mozilla.org/docs/Web/CSS/@media/prefers-reduced-motion)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

A vertical, Instagram-style story flow engine: **native scroll-snap**, optional parallax, interstitial screens, a time/category picker and typed events. A framework-agnostic core with thin React and Vue bindings.

```bash
npm i slidafaction                    # the engine
npm i @slidafaction/react             # React 18/19 · Next 15/16
npm i @slidafaction/vue               # Vue 3 · Nuxt
```

```tsx
<SlidaFaction
  items={items}
  launcher={{ variant: 'card', title: 'Daily digest', preview: { mode: 'marquee' } }}
  picker={{ ranges: ['6h', '24h', '7d'], persist: { key: 'digest' } }}
  onCtaClick={({ href }) => href && router.push(href)}
/>
```

Documentation and a live playground: **[umutyaldiz.com/slidafaction](https://www.umutyaldiz.com/slidafaction)**

## Packages

| Package | What it is |
| --- | --- |
| [`packages/core`](packages/core) — `slidafaction` | The engine: DOM, scroll-snap, effects, picker, launcher, overlay, events. No runtime dependencies; ships ESM, CJS and an IIFE build for a plain `<script>`. |
| [`packages/react`](packages/react) — `@slidafaction/react` | The `<SlidaFaction>` component and the `useSlidaFaction` headless hook. Published with `"use client"`. |
| [`packages/vue`](packages/vue) — `@slidafaction/vue` | The `<SlidaFaction>` component, the `useSlidaFaction` composable and the `SlidaFactionVue` plugin. |

The engine is a **peer** dependency of both bindings, so a page only ever loads one copy of it.

## Development

```bash
npm install            # links the workspaces

npm test               # core + react + vue (vitest, happy-dom)
npm run typecheck      # every workspace
npm run build          # core → react → vue (tsup: esm, cjs, d.ts)
npm run clean          # dist/
```

Node 20.11+ is required.

The core stylesheet ships twice: as `dist/styles.css` for the light DOM, and as a string inside the bundle (`CORE_CSS`) for shadow roots. `npm run gen:css` keeps the two in sync, and `build`, `test` and `typecheck` run it for you — so edit `packages/core/src/styles.css`, never `src/styles.generated.ts`.

## Testing a change

Every package has its own suite:

```bash
npm run test --workspace slidafaction
npm run test --workspace @slidafaction/react
npm run test --workspace @slidafaction/vue
```

The DOM tests run against [happy-dom](https://github.com/capricorn86/happy-dom), so they cover the real markup the engine produces: slide contracts, picker filtering, launcher and overlay behaviour, shadow DOM mounting, and the React portal / Vue teleport paths used by custom screens.

## License

MIT · [Umut Yaldız](https://www.umutyaldiz.com)
