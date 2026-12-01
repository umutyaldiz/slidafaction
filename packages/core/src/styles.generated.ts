/**
 * GENERATED FILE - do not edit.
 * Run `npm run gen:css` after changing src/styles.css.
 */

/** The core stylesheet, verbatim, for injection into a shadow root. */
export const CORE_CSS = `/*!
 * slidafaction — core styles
 *
 * Everything is wrapped in :where() so a single Tailwind class or your own CSS
 * overrides it without !important. Theme by redefining the --sf-* tokens on
 * .sf-shell, .sf-launcher or any ancestor.
 */

/*
 * The engine's own box model, so padded elements never outgrow their box on a
 * page without a CSS reset — and inside a shadow root, where the page's reset
 * cannot reach at all.
 */
.sf-shell,
.sf-launcher,
.sf-overlay,
:where(.sf-shell, .sf-launcher, .sf-overlay) *,
:where(.sf-shell, .sf-launcher, .sf-overlay) *::before,
:where(.sf-shell, .sf-launcher, .sf-overlay) *::after {
  box-sizing: border-box;
}

.sf-shell,
.sf-launcher,
.sf-overlay {
  --sf-bg: #07090b;
  --sf-fg: #f4f6f8;
  --sf-fg-soft: #b9c2cc;
  --sf-accent: #d13c26;
  --sf-accent-fg: #ffffff;
  --sf-surface: rgba(255, 255, 255, 0.1);
  --sf-surface-strong: rgba(255, 255, 255, 0.2);
  --sf-border: rgba(255, 255, 255, 0.22);
  --sf-pad: 20px;
  --sf-radius: 0px;
  --sf-radius-lg: 18px;
  --sf-title-size: clamp(22px, 5.4vw, 30px);
  --sf-spot-size: 15px;
  --sf-desc-size: 13.5px;
  --sf-meta-size: 11px;
  --sf-font: inherit;
  --sf-font-mono: ui-monospace, "SF Mono", Menlo, monospace;
  --sf-cover-shift: 58px;
  --sf-ease: cubic-bezier(0.22, 0.61, 0.36, 1);
  --sf-z: 9999;
  --sf-max-width: 460px;
}

/* ------------------------------------------------------------------ shell */

:where(.sf-shell) {
  position: relative;
  overflow: hidden;
  background: var(--sf-bg);
  color: var(--sf-fg);
  font-family: var(--sf-font);
  border-radius: var(--sf-radius);
  isolation: isolate;
  height: 100%;
}

:where(.sf-flow) {
  height: 100%;
  overflow-y: scroll;
  overscroll-behavior-y: contain;
  -webkit-overflow-scrolling: touch;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
  -ms-overflow-style: none;
  outline: none;
}
:where(.sf-flow)::-webkit-scrollbar {
  display: none;
}
:where(.sf-flow[data-sf-snap="proximity"]) {
  scroll-snap-type: y proximity;
}
:where(.sf-flow[data-sf-snap="off"]) {
  scroll-snap-type: none;
}
:where(.sf-flow[data-sf-locked="1"]) {
  overflow: hidden;
}

:where(.sf-slide) {
  position: relative;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  scroll-snap-align: start;
  scroll-snap-stop: always;
  backface-visibility: hidden;
  contain: layout paint;
}

/* ------------------------------------------------------------------ cover */

:where(.sf-cover) {
  position: absolute;
  inset: -16% 0;
  z-index: 0;
  will-change: transform;
}
:where(.sf-cover-media) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--sf-focus, 50% 50%);
  transform-origin: 52% 46%;
}
:where(.sf-cover-fallback) {
  width: 100%;
  height: 100%;
  background: var(--sf-cover-bg, linear-gradient(160deg, #1b2733, #0a1016));
}
:where(.sf-scrim) {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    linear-gradient(to bottom, rgba(6, 8, 11, 0.72) 0%, rgba(6, 8, 11, 0.1) 26%, rgba(6, 8, 11, 0) 42%),
    linear-gradient(to top, rgba(6, 8, 11, 0.93) 0%, rgba(6, 8, 11, 0.76) 26%, rgba(6, 8, 11, 0.16) 58%, rgba(6, 8, 11, 0) 76%);
}

/* --------------------------------------------------------------- content */

:where(.sf-body) {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 0 var(--sf-pad) calc(var(--sf-pad) + env(safe-area-inset-bottom, 0px));
}
:where(.sf-meta) {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
:where(.sf-cat) {
  font-family: var(--sf-font-mono);
  font-size: 10.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  background: var(--sf-accent);
  color: var(--sf-accent-fg);
  padding: 3.5px 7px;
  border-radius: 5px;
}
:where(.sf-time) {
  font-family: var(--sf-font-mono);
  font-size: var(--sf-meta-size);
  color: var(--sf-fg-soft);
}
:where(.sf-title) {
  margin: 0;
  font-size: var(--sf-title-size);
  font-weight: 700;
  line-height: 1.1;
  text-wrap: balance;
  text-shadow: 0 1px 20px rgba(0, 0, 0, 0.45);
}
:where(.sf-spot) {
  margin: 0;
  font-size: var(--sf-spot-size);
  font-weight: 600;
  line-height: 1.35;
}
:where(.sf-desc) {
  margin: 0;
  font-size: var(--sf-desc-size);
  line-height: 1.5;
  color: var(--sf-fg-soft);
}
:where(.sf-foot) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 3px;
}
:where(.sf-cta) {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid var(--sf-border);
  background: var(--sf-surface);
  backdrop-filter: blur(6px);
  color: var(--sf-fg);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  padding: 8px 13px;
  border-radius: 999px;
  cursor: pointer;
  text-decoration: none;
  transition: background 0.16s, border-color 0.16s;
}
:where(.sf-cta:hover) {
  background: var(--sf-surface-strong);
}
/*
 * The inline icons carry a viewBox only, so without an explicit size they fall
 * back to their intrinsic 300x150 box, blow the control up and push its label
 * onto a second line. Size them here, and keep every pill on one line.
 */
:where(.sf-cta),
:where(.sf-skip),
:where(.sf-pill) {
  line-height: 1.15;
}
/* short, fixed labels: keep them beside the icon, never under it */
:where(.sf-skip),
:where(.sf-pill) {
  white-space: nowrap;
}
:where(.sf-cta svg),
:where(.sf-skip svg),
:where(.sf-pill svg) {
  flex: none;
  width: 14px;
  height: 14px;
}
:where(.sf-pill svg) {
  width: 13px;
  height: 13px;
}
:where(.sf-read) {
  font-family: var(--sf-font-mono);
  font-size: var(--sf-meta-size);
  color: var(--sf-fg-soft);
}

/* ------------------------------------------------------------------- hud */

:where(.sf-hud) {
  position: absolute;
  inset: 0 0 auto;
  z-index: 6;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 14px 0;
  pointer-events: none;
}
:where(.sf-pbar) {
  display: flex;
  gap: 4px;
}
:where(.sf-seg) {
  flex: 1;
  height: 2.5px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.26);
  overflow: hidden;
}
:where(.sf-seg)::after {
  content: "";
  display: block;
  height: 100%;
  width: 0;
  background: var(--sf-fg);
  border-radius: 2px;
}
:where(.sf-seg[data-sf-state="done"])::after {
  width: 100%;
}
:where(.sf-seg[data-sf-state="active"])::after {
  width: calc(var(--sf-progress, 0) * 100%);
}
:where(.sf-pbar[data-sf-progress="line"]) {
  gap: 0;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
}
:where(.sf-pbar[data-sf-progress="off"]) {
  display: none;
}
:where(.sf-hudrow) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 11px;
}
:where(.sf-pill) {
  pointer-events: auto;
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 74%;
  border: 1px solid var(--sf-border);
  background: rgba(10, 13, 18, 0.46);
  backdrop-filter: blur(8px);
  color: var(--sf-fg);
  font: inherit;
  font-size: 11.5px;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
}
:where(.sf-pill:hover) {
  background: rgba(10, 13, 18, 0.72);
}
:where(.sf-pill > span) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
:where(.sf-adtag) {
  position: absolute;
  top: calc(46px + env(safe-area-inset-top, 0px));
  right: 14px;
  z-index: 5;
  font-family: var(--sf-font-mono);
  font-size: 9.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.8);
  border: 1px solid var(--sf-border);
  border-radius: 5px;
  padding: 3px 6px;
  background: rgba(0, 0, 0, 0.3);
}

/*
 * Top-right corner, from the top down: the progress bar (full width), then
 * the HUD row together with the overlay's close button, then the ad tag. The
 * tag only needs the lower slot when a HUD is actually drawn.
 */
:where([data-sf-shell][data-sf-hud="1"]) :where(.sf-adtag) {
  top: calc(70px + env(safe-area-inset-top, 0px));
}
:where(.sf-skip) {
  position: absolute;
  bottom: calc(var(--sf-pad) + env(safe-area-inset-bottom, 0px));
  right: var(--sf-pad);
  z-index: 6;
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--sf-border);
  background: rgba(10, 13, 18, 0.5);
  color: var(--sf-fg);
  font: inherit;
  font-size: 12px;
  padding: 6px 11px;
  border-radius: 999px;
  cursor: pointer;
}

/* ------------------------------------------------------------------ hint */

/*
 * First-run nudge: the flow scrolls, and on a phone that is not always
 * obvious. It sits between the CTA and the reading time, never takes a
 * pointer event, and the shell toggles it with data-sf-hint.
 */
:where(.sf-hint) {
  position: absolute;
  left: 50%;
  bottom: calc(var(--sf-pad) + env(safe-area-inset-bottom, 0px));
  z-index: 7;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px 5px 9px;
  border-radius: 999px;
  border: 1px solid var(--sf-border);
  background: rgba(10, 13, 18, 0.58);
  backdrop-filter: blur(8px);
  color: var(--sf-fg);
  font-family: var(--sf-font);
  font-size: 11.5px;
  line-height: 1.15;
  white-space: nowrap;
  opacity: 0;
  transform: translate(-50%, 6px);
  transition: opacity 0.3s var(--sf-ease), transform 0.3s var(--sf-ease);
}
:where([data-sf-shell][data-sf-hint="1"]) :where(.sf-hint) {
  opacity: 1;
  transform: translate(-50%, 0);
}
:where(.sf-hint svg) {
  width: 13px;
  height: 13px;
  flex: none;
  animation: sf-hint-nudge 1.7s var(--sf-ease) infinite;
}
@keyframes sf-hint-nudge {
  0%,
  100% {
    transform: translateY(-2px);
    opacity: 0.6;
  }
  50% {
    transform: translateY(2px);
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  :where(.sf-hint svg) {
    animation: none;
  }
  :where(.sf-hint) {
    transition: none;
  }
}

/* ------------------------------------------------- parallax: JS variables */

:where(.sf-flow[data-sf-timeline="0"]) :where(.sf-cover) {
  transform: translate3d(0, calc(var(--sf-r, 0) * var(--sf-cover-shift, 0px)), 0);
}
:where(.sf-flow[data-sf-timeline="0"][data-sf-textpx="1"]) :where(.sf-px) {
  transform: translate3d(0, calc(var(--sf-r, 0) * var(--sf-tp, 0px)), 0);
  opacity: calc(1 - var(--sf-a, 0) * 1.25);
}
:where(.sf-title.sf-px) {
  --sf-tp: -34px;
}
:where(.sf-spot.sf-px) {
  --sf-tp: -22px;
}
:where(.sf-desc.sf-px) {
  --sf-tp: -13px;
}
:where(.sf-meta.sf-px) {
  --sf-tp: -42px;
}
:where(.sf-foot.sf-px) {
  --sf-tp: -7px;
}

:where(.sf-flow[data-sf-transition="fade"][data-sf-timeline="0"]) :where(.sf-slide) {
  opacity: calc(1 - var(--sf-a, 0) * 1.45);
  transform: scale(calc(1 - var(--sf-a, 0) * 0.07));
}
:where(.sf-flow[data-sf-transition="stack"]) :where(.sf-slide) {
  transform: translate3d(0, calc(var(--sf-rn, 0) * -46%), 0) scale(calc(1 + var(--sf-rn, 0) * 0.14));
  filter: brightness(calc(1 + var(--sf-rn, 0) * 0.45));
  border-radius: calc(var(--sf-an, 0) * 26px);
}

/* ------------------------------------- parallax: scroll-driven animations */

@supports (animation-timeline: view()) {
  /*
   * The slide publishes its own progress as a named timeline. The text has to
   * ride on that, not on \`view()\` of itself: the title sits near the bottom of
   * the slide, so its own cover range is only ~20% through when the slide is
   * snapped — which left every headline parked mid-fade.
   */
  :where(.sf-flow[data-sf-timeline="1"]) :where(.sf-slide) {
    view-timeline: --sf-slide block;
  }
  :where(.sf-flow[data-sf-timeline="1"]) :where(.sf-cover) {
    animation: sf-cover-parallax linear both;
    animation-timeline: view(block);
    animation-range: cover 0% cover 100%;
  }
  @keyframes sf-cover-parallax {
    from {
      transform: translate3d(0, var(--sf-cover-shift, 0px), 0);
    }
    to {
      transform: translate3d(0, calc(-1 * var(--sf-cover-shift, 0px)), 0);
    }
  }

  :where(.sf-flow[data-sf-timeline="1"][data-sf-textpx="1"]) :where(.sf-px) {
    animation: sf-text-parallax linear both;
    animation-timeline: --sf-slide;
    animation-range: cover 0% cover 100%;
  }
  @keyframes sf-text-parallax {
    from {
      transform: translate3d(0, var(--sf-tp, 0px), 0);
      opacity: 0.25;
    }
    50% {
      transform: translate3d(0, 0, 0);
      opacity: 1;
    }
    to {
      transform: translate3d(0, calc(-1 * var(--sf-tp, 0px)), 0);
      opacity: 0.25;
    }
  }

  :where(.sf-flow[data-sf-timeline="1"][data-sf-transition="fade"]) :where(.sf-slide) {
    animation: sf-slide-fade linear both;
    animation-timeline: view(block);
    animation-range: cover 0% cover 100%;
  }
  @keyframes sf-slide-fade {
    0% {
      opacity: 0;
      transform: scale(0.93);
    }
    50% {
      opacity: 1;
      transform: none;
    }
    100% {
      opacity: 0;
      transform: scale(0.93);
    }
  }
}

/* --------------------------------------------------------------- effects */

:where(.sf-slide[data-sf-active][data-sf-kb="1"]) :where(.sf-cover-media, .sf-cover-fallback) {
  animation: sf-kenburns 16s var(--sf-ease) forwards;
}
@keyframes sf-kenburns {
  from {
    transform: scale(1.005);
  }
  to {
    transform: scale(1.13);
  }
}

:where(.sf-flow[data-sf-reduce="1"]) :where(.sf-slide) {
  opacity: 1 !important;
  transform: none !important;
  filter: none !important;
  border-radius: 0 !important;
}
:where(.sf-flow[data-sf-reduce="1"]) :where(.sf-cover, .sf-px) {
  animation: none !important;
  transform: none !important;
  opacity: 1 !important;
}
:where(.sf-flow[data-sf-reduce="1"]) :where(.sf-cover-media, .sf-cover-fallback) {
  animation: none !important;
}

/* --------------------------------------------------------------- picker */

:where(.sf-picker) {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  opacity: 0;
  transform: translateY(10px) scale(0.985);
  transition: opacity 0.26s ease, transform 0.3s var(--sf-ease);
}
:where(.sf-picker[data-sf-open="1"]) {
  opacity: 1;
  transform: none;
}
:where(.sf-picker-bg) {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: var(--sf-picker-bg, radial-gradient(120% 80% at 20% 0%, #1d2a38, #080b0f 70%));
}
:where(.sf-picker-scrim) {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: linear-gradient(to bottom, rgba(6, 8, 11, 0.55), rgba(6, 8, 11, 0.9) 60%);
}
:where(.sf-picker-inner) {
  position: relative;
  z-index: 2;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: calc(16px + env(safe-area-inset-top, 0px)) var(--sf-pad)
    calc(22px + env(safe-area-inset-bottom, 0px));
}
:where(.sf-picker-head h2) {
  margin: 0;
  font-size: clamp(24px, 6vw, 32px);
  font-weight: 800;
  line-height: 1.05;
  text-wrap: balance;
}
:where(.sf-picker-head p) {
  margin: 6px 0 0;
  font-size: 13.5px;
  color: var(--sf-fg-soft);
  max-width: 32ch;
}
:where(.sf-group) {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
:where(.sf-label) {
  font-family: var(--sf-font-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.52);
}
:where(.sf-chips) {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
:where(.sf-chip) {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid var(--sf-border);
  background: rgba(255, 255, 255, 0.09);
  color: var(--sf-fg);
  font: inherit;
  font-size: 12.5px;
  padding: 7px 12px;
  border-radius: 999px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}
:where(.sf-chip:hover) {
  background: rgba(255, 255, 255, 0.17);
}
:where(.sf-chip b) {
  font-family: var(--sf-font-mono);
  font-size: 10.5px;
  font-weight: 500;
  opacity: 0.62;
  font-variant-numeric: tabular-nums;
}
:where(.sf-chip[aria-pressed="true"]) {
  background: var(--sf-fg);
  border-color: var(--sf-fg);
  color: #0a0d12;
  font-weight: 600;
}
:where(.sf-chip[data-sf-empty="1"]) {
  opacity: 0.38;
}
:where(.sf-picker[data-sf-open="1"]) :where(.sf-chip) {
  animation: sf-chip-in 0.42s var(--sf-ease) both;
  animation-delay: calc(var(--sf-i, 0) * 0.028s + 0.06s);
}
@keyframes sf-chip-in {
  from {
    opacity: 0;
    transform: translateY(7px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
:where(.sf-picker-foot) {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 4px;
}
:where(.sf-remember) {
  appearance: none;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
  font: inherit;
  font-size: 12.5px;
  color: var(--sf-fg-soft);
  display: flex;
  align-items: center;
  gap: 9px;
  text-align: left;
}
:where(.sf-remember i) {
  width: 34px;
  height: 20px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid var(--sf-border);
  position: relative;
  flex: none;
  transition: background 0.18s, border-color 0.18s;
}
:where(.sf-remember i)::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.7);
  transition: transform 0.18s;
}
:where(.sf-remember[aria-checked="true"] i) {
  background: var(--sf-accent);
  border-color: var(--sf-accent);
}
:where(.sf-remember[aria-checked="true"] i)::after {
  transform: translateX(14px);
  background: #fff;
}
:where(.sf-start) {
  appearance: none;
  border: 0;
  cursor: pointer;
  font: inherit;
  width: 100%;
  border-radius: 16px;
  padding: 13px 16px;
  background: var(--sf-fg);
  color: #0a0d12;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  transition: transform 0.14s, opacity 0.14s;
}
:where(.sf-start b) {
  font-size: 16px;
  font-weight: 700;
}
:where(.sf-start span) {
  font-family: var(--sf-font-mono);
  font-size: 10.5px;
  color: #4a5560;
}
:where(.sf-start:hover) {
  transform: translateY(-1px);
}
:where(.sf-start:disabled) {
  opacity: 0.42;
  cursor: not-allowed;
  transform: none;
}

/* -------------------------------------------------------------- overlay */

:where(.sf-overlay) {
  position: fixed;
  inset: 0;
  z-index: var(--sf-z);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s ease;
}
:where(.sf-overlay[data-sf-open="1"]) {
  opacity: 1;
}
:where(.sf-backdrop) {
  position: absolute;
  inset: 0;
  background: rgba(4, 6, 9, 0.76);
}
:where(.sf-overlay[data-sf-backdrop="blur"]) :where(.sf-backdrop) {
  background: rgba(4, 6, 9, 0.5);
  backdrop-filter: blur(16px) saturate(120%);
}
:where(.sf-overlay[data-sf-backdrop="none"]) :where(.sf-backdrop) {
  background: transparent;
}
:where(.sf-frame) {
  position: relative;
  width: 100%;
  max-width: var(--sf-max-width);
  height: 100%;
  overflow: hidden;
  background: var(--sf-bg);
  transform-origin: center;
  transition: transform 0.34s var(--sf-ease), opacity 0.24s ease;
}
@media (min-width: 560px) {
  :where(.sf-frame) {
    height: min(92dvh, 920px);
    border-radius: 24px;
    box-shadow: 0 30px 70px -30px rgba(0, 0, 0, 0.7);
  }
}
:where(.sf-overlay[data-sf-state="closed"]) :where(.sf-frame) {
  transform: scale(0.94) translateY(12px);
  opacity: 0;
}
:where(.sf-close) {
  position: absolute;
  top: calc(12px + env(safe-area-inset-top, 0px));
  right: 12px;
  z-index: 20;
  appearance: none;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--sf-border);
  background: rgba(10, 13, 18, 0.52);
  backdrop-filter: blur(8px);
  color: var(--sf-fg);
  cursor: pointer;
  display: grid;
  place-items: center;
  line-height: 0;
}
:where(.sf-close:hover) {
  background: rgba(10, 13, 18, 0.8);
}
:where(.sf-close svg) {
  width: 15px;
  height: 15px;
}
/*
 * The close button and the HUD share the top-right corner. When a HUD is
 * present the button drops to the HUD row's line — the progress bar keeps the
 * full width above it — and the row reserves room so the reading time never
 * ends up underneath the button.
 */
:where(.sf-overlay[data-sf-hud="1"]) :where(.sf-close) {
  top: calc(26px + env(safe-area-inset-top, 0px));
}
:where(.sf-overlay[data-sf-close="1"]) :where(.sf-hudrow) {
  padding-right: 44px;
}
.sf-scroll-locked {
  overflow: hidden !important;
  touch-action: none;
}

/* ------------------------------------------------------------- launcher */

:where(.sf-launcher) {
  position: relative;
  appearance: none;
  border: 0;
  padding: 0;
  margin: 0;
  cursor: pointer;
  overflow: hidden;
  color: var(--sf-fg);
  background: #0e1319;
  font: inherit;
  text-align: left;
  display: flex;
  isolation: isolate;
  border-radius: var(--sf-radius-lg);
  -webkit-tap-highlight-color: transparent;
}
:where(.sf-launcher:focus-visible) {
  outline: 2px solid var(--sf-accent);
  outline-offset: 3px;
}
:where(.sf-launcher-inner) {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 13px;
  width: 100%;
  padding: 13px 15px;
}
:where(.sf-launcher-text) {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
:where(.sf-launcher-title) {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.2;
  display: flex;
  align-items: center;
  gap: 8px;
}
:where(.sf-launcher-sub) {
  font-size: 12px;
  color: var(--sf-fg-soft);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
:where(.sf-launcher-badge) {
  font-family: var(--sf-font-mono);
  font-size: 9.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  background: var(--sf-accent);
  color: var(--sf-accent-fg);
  padding: 2.5px 6px;
  border-radius: 4px;
  flex: none;
}
:where(.sf-launcher-go) {
  margin-left: auto;
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--sf-surface);
  border: 1px solid var(--sf-border);
  line-height: 0;
}
:where(.sf-launcher-go svg) {
  width: 13px;
  height: 13px;
}
:where(.sf-launcher[data-sf-seen="1"]) :where(.sf-launcher-badge) {
  display: none;
}

/* ring thumbnail (Instagram-like) */
:where(.sf-ring) {
  position: relative;
  flex: none;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  padding: 2.5px;
  background: conic-gradient(from 160deg, var(--sf-accent), #e8a13c, #7a5cff, var(--sf-accent));
}
:where(.sf-launcher[data-sf-seen="1"]) :where(.sf-ring) {
  background: rgba(255, 255, 255, 0.26);
}
:where(.sf-ring-inner) {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  overflow: hidden;
  background: #0b1016;
  border: 2px solid #0e1319;
}
:where(.sf-ring-inner img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* variants */
:where(.sf-launcher[data-sf-variant="bar"]) {
  width: 100%;
  min-height: 78px;
}
:where(.sf-launcher[data-sf-variant="card"]) {
  width: 100%;
  aspect-ratio: 4 / 5;
  max-width: 320px;
}
:where(.sf-launcher[data-sf-variant="card"]) :where(.sf-launcher-inner) {
  align-items: flex-end;
  padding: 18px;
}
:where(.sf-launcher[data-sf-variant="card"]) :where(.sf-launcher-go) {
  position: absolute;
  top: 16px;
  right: 16px;
  margin: 0;
}
:where(.sf-launcher[data-sf-variant="button"]) {
  border-radius: 999px;
  min-height: 44px;
}
:where(.sf-launcher[data-sf-variant="button"]) :where(.sf-launcher-inner) {
  padding: 9px 16px 9px 12px;
  gap: 10px;
}
:where(.sf-launcher[data-sf-variant="ring"]) {
  background: transparent;
  border-radius: 14px;
}
:where(.sf-launcher[data-sf-variant="ring"]) :where(.sf-launcher-inner) {
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 4px;
  width: auto;
}
:where(.sf-launcher[data-sf-variant="ring"]) :where(.sf-launcher-title) {
  font-size: 11.5px;
  font-weight: 500;
  max-width: 78px;
  justify-content: center;
}
:where(.sf-launcher[data-sf-variant="ring"]) :where(.sf-launcher-sub),
:where(.sf-launcher[data-sf-variant="ring"]) :where(.sf-launcher-go) {
  display: none;
}
:where(.sf-launcher[data-sf-variant="floating"]) {
  position: fixed;
  right: max(16px, env(safe-area-inset-right, 0px));
  bottom: max(16px, env(safe-area-inset-bottom, 0px));
  z-index: calc(var(--sf-z) - 10);
  border-radius: 999px;
  box-shadow: 0 16px 34px -16px rgba(0, 0, 0, 0.7);
  max-width: min(320px, calc(100vw - 32px));
}

/* attention */
:where(.sf-launcher[data-sf-attention="pulse"])::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 3;
  border-radius: inherit;
  box-shadow: 0 0 0 0 color-mix(in srgb, var(--sf-accent) 60%, transparent);
  animation: sf-pulse 2.6s ease-out infinite;
  pointer-events: none;
}
@keyframes sf-pulse {
  0% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--sf-accent) 55%, transparent);
  }
  70% {
    box-shadow: 0 0 0 14px rgba(0, 0, 0, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(0, 0, 0, 0);
  }
}
:where(.sf-launcher[data-sf-attention="subtle"]) :where(.sf-launcher-go) {
  animation: sf-nudge 2.8s ease-in-out infinite;
}
@keyframes sf-nudge {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-2px);
  }
}

/* ------------------------------------------------- launcher live preview */

:where(.sf-lp) {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  --sf-lp-blur: 3px;
  --sf-lp-speed: 28s;
  --sf-lp-scrim: 0.52;
}
:where(.sf-lp)::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 2;
  background: linear-gradient(
    to right,
    rgba(8, 11, 15, calc(var(--sf-lp-scrim) + 0.3)),
    rgba(8, 11, 15, var(--sf-lp-scrim))
  );
}
:where(.sf-launcher[data-sf-variant="card"]) :where(.sf-lp)::after {
  background: linear-gradient(
    to top,
    rgba(8, 11, 15, calc(var(--sf-lp-scrim) + 0.42)),
    rgba(8, 11, 15, calc(var(--sf-lp-scrim) - 0.18))
  );
}
:where(.sf-lp-track) {
  position: absolute;
  inset: -12% 0;
  display: flex;
  gap: 8px;
  width: max-content;
  will-change: transform;
}
:where(.sf-lp-tile) {
  width: 116px;
  height: 100%;
  flex: none;
  background-size: cover;
  background-position: center;
  background-color: #141b23;
  filter: blur(var(--sf-lp-blur)) saturate(118%);
  transform: scale(1.06);
}
/*
 * \`crossfade\` and \`stack\` take their tiles out of flow, which leaves the
 * max-content track with nothing to measure — it collapses to zero width and
 * the tiles, sized against it, disappear. Those two modes get a track that
 * simply fills the preview box.
 */
:where(.sf-lp[data-sf-mode="crossfade"]) :where(.sf-lp-track),
:where(.sf-lp[data-sf-mode="stack"]) :where(.sf-lp-track) {
  display: block;
  inset: 0;
  width: 100%;
}
:where(.sf-lp[data-sf-mode="marquee"]) :where(.sf-lp-track) {
  animation: sf-marquee var(--sf-lp-speed) linear infinite;
}
@keyframes sf-marquee {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-50%, 0, 0);
  }
}
:where(.sf-lp[data-sf-mode="crossfade"]) :where(.sf-lp-tile) {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  animation: sf-crossfade var(--sf-lp-speed) ease-in-out infinite;
  animation-delay: calc(var(--sf-i, 0) * (var(--sf-lp-speed) / var(--sf-lp-count, 4)) * -1);
}
@keyframes sf-crossfade {
  0%,
  100% {
    opacity: 0;
    transform: scale(1.02);
  }
  8%,
  22% {
    opacity: 1;
    transform: scale(1.12);
  }
  30% {
    opacity: 0;
    transform: scale(1.14);
  }
}
:where(.sf-lp[data-sf-mode="stack"]) :where(.sf-lp-tile) {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 54%;
  height: 72%;
  border-radius: 10px;
  filter: blur(calc(var(--sf-lp-blur) * 0.25));
  transform: translate(-50%, -50%) rotate(calc((var(--sf-i, 0) - 1.5) * 7deg)) scale(0.96);
  box-shadow: 0 10px 24px -12px rgba(0, 0, 0, 0.8);
  animation: sf-shuffle calc(var(--sf-lp-speed) * 0.5) ease-in-out infinite;
  animation-delay: calc(var(--sf-i, 0) * 0.5s);
}
@keyframes sf-shuffle {
  0%,
  100% {
    transform: translate(-50%, -50%) rotate(calc((var(--sf-i, 0) - 1.5) * 7deg)) scale(0.96);
  }
  50% {
    transform: translate(-50%, -52%) rotate(calc((var(--sf-i, 0) - 1.5) * 5deg)) scale(1);
  }
}
:where(.sf-lp-titles) {
  position: absolute;
  inset: 0;
  z-index: 3;
  overflow: hidden;
  mask-image: linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent);
  pointer-events: none;
}
:where(.sf-lp-titles ul) {
  margin: 0;
  padding: 0;
  list-style: none;
  animation: sf-ticker calc(var(--sf-lp-speed) * 0.6) linear infinite;
}
:where(.sf-lp-titles li) {
  padding: 6px 15px;
  font-size: 12.5px;
  line-height: 1.3;
  color: rgba(255, 255, 255, 0.86);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@keyframes sf-ticker {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(0, -50%, 0);
  }
}
:where(.sf-launcher[data-sf-pause-hover="1"]:hover) :where(.sf-lp-track, .sf-lp-tile, .sf-lp-titles ul) {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  :where(.sf-lp-track),
  :where(.sf-lp-tile),
  :where(.sf-lp-titles ul),
  :where(.sf-launcher)::after,
  :where(.sf-launcher-go) {
    animation: none !important;
  }
  :where(.sf-lp[data-sf-mode="crossfade"]) :where(.sf-lp-tile:first-child) {
    opacity: 1;
  }
  :where(.sf-frame),
  :where(.sf-picker),
  :where(.sf-overlay) {
    transition: none !important;
  }
}
`;
