import { CLOSE_SVG, el, resolveTarget } from './dom.js';
import type { CloseReason, OverlayOptions } from './types.js';
import { clamp, deepActiveElement, nextFrame, prefersReducedMotion } from './utils.js';

export interface OverlayHandle {
  readonly element: HTMLElement;
  /** The frame the flow shell lives in. */
  readonly content: HTMLElement;
  readonly isOpen: boolean;
  open(origin?: HTMLElement | null): void;
  close(reason: CloseReason): void;
  destroy(): void;
}

export interface CreateOverlayOptions extends OverlayOptions {
  onClose: (reason: CloseReason) => void;
  onOpened?: () => void;
  closeLabel?: string;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * Full-screen presentation for the flow: backdrop, phone-like frame, close
 * button, scroll lock, focus trap, Escape, pull-to-close and an opening
 * animation that grows out of the launcher's rectangle.
 */
export function createOverlay(opts: CreateOverlayOptions): OverlayHandle {
  const container = opts.container ? resolveTarget(opts.container, 'overlay container') : document.body;
  const root = el('div', 'sf-overlay');
  root.setAttribute('part', 'overlay');
  root.dataset.sfBackdrop = opts.backdrop ?? 'dark';
  root.dataset.sfState = 'closed';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  if (opts.ariaLabel) root.setAttribute('aria-label', opts.ariaLabel);
  root.hidden = true;
  root.style.setProperty('--sf-max-width', `${opts.maxWidth ?? 460}px`);

  const backdrop = el('div', 'sf-backdrop');
  const frame = el('div', 'sf-frame');
  frame.setAttribute('part', 'frame');
  root.appendChild(backdrop);
  root.appendChild(frame);

  if (opts.closeButton ?? true) {
    // The HUD uses this to keep its own controls out from under the button.
    root.dataset.sfClose = '1';
    const close = el('button', 'sf-close', CLOSE_SVG);
    close.setAttribute('part', 'close');
    close.type = 'button';
    close.setAttribute('aria-label', opts.closeLabel ?? 'Close');
    close.addEventListener('click', () => handle.close('button'));
    frame.appendChild(close);
  }

  let open = false;
  let lastFocus: Element | null = null;
  let pullStartY: number | null = null;
  const cleanups: (() => void)[] = [];

  /**
   * The `.sf-scroll-locked` class lives in the light-DOM stylesheet, which a
   * shadow-mounted flow does not ship, so the lock is also written inline —
   * and the page's own inline values are put back on release.
   */
  let savedScroll: { overflow: string; priority: string; touchAction: string } | null = null;

  const lockScroll = (locked: boolean) => {
    if (!(opts.lockScroll ?? true)) return;
    const html = document.documentElement;
    html.classList.toggle('sf-scroll-locked', locked);
    if (locked) {
      if (!savedScroll) {
        savedScroll = {
          overflow: html.style.getPropertyValue('overflow'),
          priority: html.style.getPropertyPriority('overflow'),
          touchAction: html.style.getPropertyValue('touch-action'),
        };
      }
      html.style.setProperty('overflow', 'hidden', 'important');
      html.style.setProperty('touch-action', 'none', 'important');
    } else if (savedScroll) {
      const previous = savedScroll;
      savedScroll = null;
      html.style.removeProperty('overflow');
      html.style.removeProperty('touch-action');
      if (previous.overflow) html.style.setProperty('overflow', previous.overflow, previous.priority);
      if (previous.touchAction) html.style.setProperty('touch-action', previous.touchAction);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) return;
    if (event.key === 'Escape' && (opts.closeOnEscape ?? true)) {
      event.preventDefault();
      handle.close('escape');
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(frame.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (node) => !node.hidden && node.offsetParent !== null,
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && deepActiveElement() === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && deepActiveElement() === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const onBackdrop = () => {
    if (opts.closeOnBackdrop ?? true) handle.close('backdrop');
  };
  backdrop.addEventListener('click', onBackdrop);
  cleanups.push(() => backdrop.removeEventListener('click', onBackdrop));

  /* ----- pull down to close ----- */
  if (opts.closeOnPullDown ?? true) {
    const scrollerOf = (): HTMLElement | null => frame.querySelector<HTMLElement>('[data-sf-root]');

    const onPointerDown = (event: PointerEvent) => {
      const scroller = scrollerOf();
      if (!scroller || scroller.scrollTop > 2 || event.pointerType === 'mouse') return;
      pullStartY = event.clientY;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (pullStartY === null) return;
      const delta = event.clientY - pullStartY;
      if (delta <= 0) {
        frame.style.transform = '';
        return;
      }
      const eased = clamp(delta, 0, 240);
      frame.style.transition = 'none';
      frame.style.transform = `translateY(${eased * 0.6}px) scale(${1 - eased / 2600})`;
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pullStartY === null) return;
      const delta = event.clientY - pullStartY;
      pullStartY = null;
      frame.style.transition = '';
      frame.style.transform = '';
      if (delta > 110) handle.close('pull');
    };
    frame.addEventListener('pointerdown', onPointerDown, { passive: true });
    frame.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    cleanups.push(() => {
      frame.removeEventListener('pointerdown', onPointerDown);
      frame.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    });
  }

  /** Grows the frame out of the launcher's rectangle (FLIP). */
  const animateFromOrigin = (origin: HTMLElement) => {
    if (!(opts.originAnimation ?? true) || prefersReducedMotion()) return;
    const from = origin.getBoundingClientRect();
    const to = frame.getBoundingClientRect();
    if (!from.width || !to.width) return;
    const scaleX = from.width / to.width;
    const scaleY = from.height / to.height;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    frame.style.transition = 'none';
    frame.style.transformOrigin = 'center';
    frame.style.transform = `translate(${dx}px, ${dy}px) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
    frame.style.opacity = '0.6';
    nextFrame(() => {
      frame.style.transition = '';
      frame.style.transform = '';
      frame.style.opacity = '';
    });
  };

  const handle: OverlayHandle = {
    element: root,
    content: frame,
    get isOpen() {
      return open;
    },
    open(origin) {
      if (open) return;
      open = true;
      lastFocus = deepActiveElement();
      if (!root.isConnected) container.appendChild(root);
      root.hidden = false;
      lockScroll(true);
      document.addEventListener('keydown', onKeyDown);
      nextFrame(() => {
        root.dataset.sfState = 'open';
        root.dataset.sfOpen = '1';
        if (origin) animateFromOrigin(origin);
        const focusTarget =
          frame.querySelector<HTMLElement>('[data-sf-root]') ??
          frame.querySelector<HTMLElement>(FOCUSABLE);
        focusTarget?.focus({ preventScroll: true });
        opts.onOpened?.();
      });
    },
    close(reason) {
      if (!open) return;
      open = false;
      root.dataset.sfState = 'closed';
      delete root.dataset.sfOpen;
      document.removeEventListener('keydown', onKeyDown);
      lockScroll(false);
      const finish = () => {
        if (!open) root.hidden = true;
      };
      if (prefersReducedMotion()) finish();
      else setTimeout(finish, 260);
      if (lastFocus instanceof HTMLElement) lastFocus.focus({ preventScroll: true });
      opts.onClose(reason);
    },
    destroy() {
      document.removeEventListener('keydown', onKeyDown);
      lockScroll(false);
      for (const cleanup of cleanups.splice(0)) cleanup();
      root.remove();
    },
  };

  return handle;
}
