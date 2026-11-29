export const isBrowser = (): boolean =>
  typeof window !== 'undefined' && typeof document !== 'undefined';

export const clamp = (value: number, min: number, max: number): number =>
  value < min ? min : value > max ? max : value;

/** Cheap, stable rounding for values written into CSS custom properties. */
export const round = (value: number, digits = 4): number => {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
};

export function prefersReducedMotion(): boolean {
  if (!isBrowser() || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Watches the reduced-motion preference and reports changes. */
export function watchReducedMotion(onChange: (reduced: boolean) => void): () => void {
  if (!isBrowser() || typeof window.matchMedia !== 'function') return () => {};
  let mq: MediaQueryList;
  try {
    mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  } catch {
    return () => {};
  }
  const handler = (event: MediaQueryListEvent) => onChange(event.matches);
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }
  // Safari < 14
  mq.addListener(handler);
  return () => mq.removeListener(handler);
}

/**
 * True when the browser can run scroll-driven animations, which lets the
 * parallax layer run on the compositor with no JavaScript per frame.
 */
export function supportsViewTimeline(): boolean {
  if (!isBrowser() || typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  try {
    return CSS.supports('animation-timeline', 'view()');
  } catch {
    return false;
  }
}

export function supportsSmoothScroll(): boolean {
  if (!isBrowser() || typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  try {
    return CSS.supports('scroll-behavior', 'smooth');
  } catch {
    return false;
  }
}

export const nextFrame = (fn: FrameRequestCallback): number =>
  isBrowser() && typeof requestAnimationFrame === 'function'
    ? requestAnimationFrame(fn)
    : (setTimeout(() => fn(Date.now()), 16) as unknown as number);

export const cancelFrame = (handle: number): void => {
  if (isBrowser() && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(handle);
  else clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
};

/** Stable id for items that arrive without one. */
export function fallbackId(index: number, prefix = 'slide'): string {
  return `${prefix}-${index}`;
}

export function warn(message: string, ...rest: unknown[]): void {
  if (typeof console !== 'undefined') console.warn(`[slidafaction] ${message}`, ...rest);
}

/**
 * `document.activeElement` stops at a shadow host, so focus checks inside a
 * shadow root need to walk the chain of roots down to the real element.
 */
export function deepActiveElement(): Element | null {
  if (typeof document === 'undefined') return null;
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}
