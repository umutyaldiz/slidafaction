# Changelog

All notable changes to the published packages. The versions follow [semver](https://semver.org); the three packages are released together only when they actually change.

## slidafaction 1.0.2 — 2026-12-01

### Fixed

- **The `crossfade` and `stack` launcher previews render again.** Both modes take their tiles out of flow, which left the `max-content` preview track with nothing to measure: it collapsed to zero width and the tiles, sized against it, were invisible. Those two modes now get a track that fills the preview box. `marquee` and `ticker` keep their tiles in flow and were never affected, which is why this went unnoticed.

## slidafaction 1.0.1 — 2026-11-30

### Fixed

- **The engine now sets its own box model.** Every element under `.sf-shell`, `.sf-launcher` and `.sf-overlay` is `box-sizing: border-box`. Padded elements could outgrow their box on a page without a CSS reset — and inside a shadow root, where the page's reset never reaches, this was always the case.

Neither release changes the API; `@slidafaction/react` and `@slidafaction/vue` 1.0.0 work with both unchanged.

## 1.0.0 — 2026-11-29

First release of `slidafaction`, `@slidafaction/react` and `@slidafaction/vue`.

- **Engine** — vertical flow on native scroll-snap, with cover/text parallax, ken burns and `slide` / `fade` / `stack` transitions. Parallax runs as a scroll-driven animation (`animation-timeline: view()`) where the browser supports it, and falls back to a single rAF loop.
- **Items** — `StoryItem` (cover, title, spot, category, date, CTA) and `CustomItem`, placed by an `insert` rule (`every`, `at`, `limit`, `notFirst`, `notLast`). The body of an interstitial screen is yours to draw.
- **Picker** — time range and category selection before the flow opens, with counts and persistence.
- **Launcher and overlay** — five launcher variants with a live preview built from the stories' own covers; the overlay grows out of the launcher's rectangle, with scroll lock, focus trap and pull-to-close.
- **Shadow DOM** — `shadow: true` mounts the flow in its own root and injects the stylesheet there; theming through `--sf-*` tokens and `::part()`.
- **Hint** — a one-off “scroll to continue” nudge that leaves on the first move.
- **Events** — twenty typed events, including IAB-style `viewable`.
- **React** — `<SlidaFaction>` and `useSlidaFaction`, published with `"use client"`, custom screens portalled into the real slide.
- **Vue** — `<SlidaFaction>`, `useSlidaFaction` and the `SlidaFactionVue` plugin, custom screens teleported into the real slide.
