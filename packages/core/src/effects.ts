import type { EffectOptions, SnapMode } from './types.js';
import { DEFAULT_EFFECTS, PARALLAX_PX } from './types.js';
import { round } from './utils.js';

export interface ResolvedEffects extends EffectOptions {
  /** Cover shift in px, after resolving the named strength. */
  coverShift: number;
  /** True when motion is suppressed for this viewer. */
  reduced: boolean;
}

export function resolveEffects(
  partial: Partial<EffectOptions> | undefined,
  reduced: boolean,
): ResolvedEffects {
  const merged: EffectOptions = { ...DEFAULT_EFFECTS, ...(partial ?? {}) };
  const shift =
    typeof merged.coverParallax === 'number'
      ? merged.coverParallax
      : (PARALLAX_PX[merged.coverParallax] ?? 0);

  if (reduced) {
    return {
      ...merged,
      coverParallax: 'off',
      textParallax: false,
      kenBurns: false,
      coverShift: 0,
      reduced: true,
    };
  }
  return { ...merged, coverShift: shift, reduced: false };
}

export interface RootAttributeState {
  effects: ResolvedEffects;
  snap: SnapMode;
  nativeTimeline: boolean;
}

/**
 * Everything the CSS needs lives in data attributes and custom properties on
 * the scroll container, so changing an option never re-renders the slides.
 */
export function applyRootAttributes(root: HTMLElement, state: RootAttributeState): void {
  const { effects, snap, nativeTimeline } = state;
  root.setAttribute('data-sf-root', '');
  root.dataset.sfTransition = effects.transition;
  root.dataset.sfSnap = snap;
  root.dataset.sfTextpx = effects.textParallax ? '1' : '0';
  root.dataset.sfKenburns = effects.kenBurns ? '1' : '0';
  root.dataset.sfReduce = effects.reduced ? '1' : '0';
  root.dataset.sfTimeline = nativeTimeline ? '1' : '0';
  root.style.setProperty('--sf-cover-shift', `${round(effects.coverShift, 2)}px`);
}

/**
 * Per-slide scroll position, written once per frame:
 * `--sf-r`  signed offset from the viewport centre, in screens (-1 … 1)
 * `--sf-a`  its absolute value
 * `--sf-rn` the negative part only (slides already passed)
 * `--sf-an` clamped absolute value
 */
export function writeSlideVars(el: HTMLElement, rel: number): void {
  const abs = Math.abs(rel);
  el.style.setProperty('--sf-r', `${round(rel)}`);
  el.style.setProperty('--sf-a', `${round(abs)}`);
  el.style.setProperty('--sf-rn', `${round(Math.min(rel, 0))}`);
  el.style.setProperty('--sf-an', `${round(Math.min(abs, 1))}`);
}

export function clearSlideVars(el: HTMLElement): void {
  el.style.removeProperty('--sf-r');
  el.style.removeProperty('--sf-a');
  el.style.removeProperty('--sf-rn');
  el.style.removeProperty('--sf-an');
}
