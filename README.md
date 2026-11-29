# slidafaction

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
