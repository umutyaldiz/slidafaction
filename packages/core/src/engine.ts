import { Emitter } from './emitter.js';
import {
  applyRootAttributes,
  clearSlideVars,
  resolveEffects,
  writeSlideVars,
  type ResolvedEffects,
} from './effects.js';
import type {
  AutoplayOptions,
  EffectOptions,
  EngineOptions,
  FlowEventHandler,
  FlowEventName,
  FlowEvents,
  FlowItem,
  PauseReason,
  SnapMode,
  ViewabilityOptions,
} from './types.js';
import { DEFAULT_AUTOPLAY, DEFAULT_VIEWABILITY } from './types.js';
import {
  cancelFrame,
  clamp,
  fallbackId,
  nextFrame,
  prefersReducedMotion,
  round,
  supportsViewTimeline,
  warn,
  watchReducedMotion,
} from './utils.js';

export interface GoToOptions {
  smooth?: boolean;
  /** Recorded in the event payload; useful for analytics. */
  source?: string;
}

export interface EnginePatch {
  items?: FlowItem[];
  effects?: Partial<EffectOptions>;
  autoplay?: AutoplayOptions | false;
  snap?: SnapMode;
  viewability?: ViewabilityOptions;
  keyboard?: boolean;
}

type ResolvedAutoplay = Required<Omit<AutoplayOptions, 'durationFor'>> &
  Pick<AutoplayOptions, 'durationFor'>;

const SLIDE_SELECTOR = '[data-sf-slide]';

/**
 * Keys typed into a form control belong to that control, not to the flow.
 * Custom screens (ads, polls, subscription forms) live inside the scroll
 * container, so the delegated handler has to step aside for them.
 */
function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/** Space activates a focused button or link; it must not also scroll. */
function isActivatableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'BUTTON' || tag === 'A' || target.getAttribute('role') === 'button';
}

/**
 * Drives a vertical story flow that already exists in the DOM.
 *
 * The engine never creates slides: it reads `[data-sf-slide]` children of the
 * scroll container, so React, Vue or hand-written HTML can own the markup.
 * Scrolling stays native (CSS scroll-snap); the engine only reads the scroll
 * position once per frame and writes custom properties the CSS consumes.
 */
export class StoryEngine {
  private emitter = new Emitter();
  private root: HTMLElement;
  private progressHost: HTMLElement;
  private slides: HTMLElement[] = [];
  private segments: HTMLElement[] = [];
  private items: FlowItem[];

  private effectsInput: Partial<EffectOptions> | undefined;
  private effects: ResolvedEffects;
  private snapMode: SnapMode;
  private autoplayOpts: ResolvedAutoplay;
  private viewability: Required<ViewabilityOptions>;
  private keyboardEnabled: boolean;
  private reducedMode: 'auto' | 'ignore';
  private nativeTimelineWanted: boolean;
  private usingTimeline = false;

  private activeIdx = -1;
  private startIndex: number;
  private mounted = false;
  private destroyed = false;

  private rafId: number | null = null;
  private scrollDirty = true;
  private settleFrames = 0;

  private autoAnchor = 0;
  private autoElapsed = 0;
  private pauseReasons = new Set<PauseReason>();
  private completedOnce = false;

  private io: IntersectionObserver | null = null;
  private ratios = new Map<number, number>();
  private viewTimer: ReturnType<typeof setTimeout> | null = null;
  private viewableSeen = new Set<string>();
  private progressMark = -1;

  private cleanups: (() => void)[] = [];
  private onPickerRequest: (() => void) | undefined;

  constructor(options: EngineOptions) {
    this.root = options.root;
    this.progressHost = options.root.parentElement ?? options.root;
    this.items = options.items ?? [];
    this.effectsInput = options.effects;
    this.reducedMode = options.reducedMotion ?? 'auto';
    this.effects = resolveEffects(options.effects, this.shouldReduce());
    this.snapMode = options.snap ?? 'mandatory';
    this.autoplayOpts = this.resolveAutoplay(options.autoplay);
    this.viewability = { ...DEFAULT_VIEWABILITY, ...(options.viewability ?? {}) };
    this.keyboardEnabled = options.keyboard ?? true;
    this.nativeTimelineWanted = options.nativeTimeline ?? true;
    this.startIndex = options.startIndex ?? 0;
    this.onPickerRequest = options.onPickerRequest;
  }

  /* --------------------------------------------------------------- events */

  on<K extends FlowEventName>(name: K, handler: FlowEventHandler<K>): () => void {
    return this.emitter.on(name, handler);
  }
  off<K extends FlowEventName>(name: K, handler: FlowEventHandler<K>): void {
    this.emitter.off(name, handler);
  }
  onAny(handler: (name: FlowEventName, payload: unknown) => void): () => void {
    return this.emitter.onAny(handler);
  }

  /**
   * Emits through the engine's emitter. Layers built on top of the engine
   * (the flow facade, your own wrapper) use it so that every event reaches
   * the same handlers.
   */
  emit<K extends FlowEventName>(name: K, payload: FlowEvents[K]): void {
    this.emitter.emit(name, payload);
  }

  /* ------------------------------------------------------------ lifecycle */

  mount(): void {
    if (this.mounted || this.destroyed) return;
    this.mounted = true;

    this.usingTimeline = this.canUseTimeline();
    applyRootAttributes(this.root, {
      effects: this.effects,
      snap: this.snapMode,
      nativeTimeline: this.usingTimeline,
    });

    this.collect();
    this.bind();
    this.scrollDirty = true;

    if (this.startIndex > 0 && this.slides[this.startIndex]) {
      this.goTo(this.startIndex, { smooth: false, source: 'startIndex' });
    }
    this.ensureLoop();
    this.syncActiveFromScroll();
    this.emitter.emit('mount', { count: this.slides.length });
  }

  /** Re-reads the slides after the renderer changed them. */
  refresh(items?: FlowItem[]): void {
    if (items) this.items = items;
    if (!this.mounted) return;
    const keepId = this.currentItem()?.id;
    this.collect();
    this.ratios.clear();
    this.progressMark = -1;
    this.autoElapsed = 0;
    this.autoAnchor = 0;

    // Try to stay on the same item when it survived the update.
    const nextIndex = keepId ? this.items.findIndex((item) => item.id === keepId) : -1;
    if (nextIndex > 0) this.goTo(nextIndex, { smooth: false, source: 'refresh' });
    else this.activeIdx = -1;

    this.scrollDirty = true;
    this.ensureLoop();
    this.syncActiveFromScroll();
    this.emitter.emit('refresh', { count: this.slides.length });
  }

  destroy(reason = 'api'): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.mounted = false;
    this.stopLoop();
    this.clearViewTimer();
    this.io?.disconnect();
    this.io = null;
    for (const cleanup of this.cleanups.splice(0)) cleanup();
    for (const slide of this.slides) {
      clearSlideVars(slide);
      slide.removeAttribute('data-sf-active');
    }
    this.emitter.emit('destroy', { reason });
    this.emitter.clear();
  }

  /* ------------------------------------------------------------ accessors */

  get count(): number {
    return this.slides.length;
  }
  get activeIndex(): number {
    return this.activeIdx;
  }
  get isPaused(): boolean {
    return this.pauseReasons.size > 0;
  }
  get element(): HTMLElement {
    return this.root;
  }
  get reducedMotion(): boolean {
    return this.effects.reduced;
  }
  get timelineDriven(): boolean {
    return this.usingTimeline;
  }

  itemAt(index: number): FlowItem | undefined {
    return this.items[index];
  }
  currentItem(): FlowItem | undefined {
    return this.activeIdx >= 0 ? this.items[this.activeIdx] : undefined;
  }

  /* ----------------------------------------------------------- navigation */

  goTo(index: number, opts: GoToOptions = {}): void {
    const target = clamp(Math.round(index), 0, Math.max(0, this.slides.length - 1));
    const slide = this.slides[target];
    if (!slide) return;
    const smooth = (opts.smooth ?? true) && !this.effects.reduced;
    try {
      this.root.scrollTo({ top: slide.offsetTop, behavior: smooth ? 'smooth' : 'auto' });
    } catch {
      this.root.scrollTop = slide.offsetTop;
    }
    this.autoElapsed = 0;
    this.autoAnchor = 0;
    this.scrollDirty = true;
    this.ensureLoop();
  }

  next(opts?: GoToOptions): void {
    if (this.activeIdx >= this.slides.length - 1) {
      if (this.autoplayOpts.loop) this.goTo(0, opts);
      return;
    }
    this.goTo(this.activeIdx + 1, opts);
  }

  prev(opts?: GoToOptions): void {
    this.goTo(Math.max(0, this.activeIdx - 1), opts);
  }

  /* ------------------------------------------------------------- playback */

  pause(reason: PauseReason = 'api'): void {
    const wasPaused = this.isPaused;
    this.pauseReasons.add(reason);
    if (this.autoAnchor) {
      this.autoElapsed += performance.now() - this.autoAnchor;
      this.autoAnchor = 0;
    }
    if (!wasPaused) this.emitter.emit('pause', { reason });
  }

  resume(reason: PauseReason = 'api'): void {
    if (!this.pauseReasons.delete(reason)) return;
    if (this.pauseReasons.size === 0) {
      this.autoAnchor = 0;
      this.emitter.emit('resume', { reason });
      this.ensureLoop();
    }
  }

  /** Blocks navigation and autoplay until `unlock()`. */
  lock(): void {
    this.root.dataset.sfLocked = '1';
    this.pause('lock');
  }
  unlock(): void {
    delete this.root.dataset.sfLocked;
    this.resume('lock');
  }

  /* -------------------------------------------------------------- options */

  setOptions(patch: EnginePatch): void {
    if (patch.items) this.items = patch.items;
    if (patch.effects !== undefined) {
      this.effectsInput = { ...(this.effectsInput ?? {}), ...patch.effects };
      this.effects = resolveEffects(this.effectsInput, this.shouldReduce());
    }
    if (patch.snap !== undefined) this.snapMode = patch.snap;
    if (patch.autoplay !== undefined) {
      const wasEnabled = this.autoplayOpts.enabled;
      this.autoplayOpts = this.resolveAutoplay(patch.autoplay);
      if (this.autoplayOpts.enabled !== wasEnabled) {
        this.autoElapsed = 0;
        this.autoAnchor = 0;
        this.progressMark = -1;
        if (!this.autoplayOpts.enabled) this.writeProgress(0);
      }
    }
    if (patch.viewability !== undefined) {
      this.viewability = { ...this.viewability, ...patch.viewability };
    }
    if (patch.keyboard !== undefined) this.keyboardEnabled = patch.keyboard;

    if (this.mounted) {
      this.usingTimeline = this.canUseTimeline();
      applyRootAttributes(this.root, {
        effects: this.effects,
        snap: this.snapMode,
        nativeTimeline: this.usingTimeline,
      });
      this.syncKenBurns();
      this.scrollDirty = true;
      this.ensureLoop();
    }
    this.emitter.emit('configChange', { patch: patch as Record<string, unknown> });
  }

  /* ----------------------------------------------------------- internals */

  private shouldReduce(): boolean {
    return this.reducedMode === 'auto' ? prefersReducedMotion() : false;
  }

  /**
   * Scroll-driven animations cover the parallax and fade transitions. The
   * stack transition needs the signed per-slide offset, so it stays on the
   * rAF path even where `view()` is available.
   */
  private canUseTimeline(): boolean {
    if (!this.nativeTimelineWanted) return false;
    if (this.effects.transition === 'stack') return false;
    return supportsViewTimeline();
  }

  private resolveAutoplay(input: AutoplayOptions | false | undefined): ResolvedAutoplay {
    if (input === false) return { ...DEFAULT_AUTOPLAY, enabled: false };
    const merged = { ...DEFAULT_AUTOPLAY, ...(input ?? {}) };
    // Passing an options object without `enabled` means "turn it on".
    if (input && input.enabled === undefined) merged.enabled = true;
    return merged;
  }

  private collect(): void {
    const found = Array.from(this.root.querySelectorAll<HTMLElement>(SLIDE_SELECTOR)).filter(
      (el) => el.parentElement === this.root,
    );
    this.slides = found;
    found.forEach((slide, index) => {
      slide.dataset.sfIndex = `${index}`;
      const item = this.items[index];
      if (item && !slide.dataset.sfId) slide.dataset.sfId = item.id ?? fallbackId(index);
    });
    if (this.items.length && this.items.length !== found.length) {
      warn(
        `items (${this.items.length}) and slides (${found.length}) do not match; ` +
          'callbacks will carry the item at the slide index.',
      );
    }
    this.segments = Array.from(this.progressHost.querySelectorAll<HTMLElement>('[data-sf-seg]'));
    this.observe();
    this.syncSegments();
  }

  private observe(): void {
    this.io?.disconnect();
    if (typeof IntersectionObserver !== 'function') return;
    const thresholds = Array.from(new Set([0, 0.25, this.viewability.ratio, 0.5, 0.56, 0.8, 1]))
      .filter((value) => value >= 0 && value <= 1)
      .sort((a, b) => a - b);

    this.io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const index = Number((entry.target as HTMLElement).dataset.sfIndex ?? -1);
          if (index >= 0) this.ratios.set(index, entry.intersectionRatio);
        }
        this.pickActive();
      },
      { root: this.root, threshold: thresholds },
    );
    for (const slide of this.slides) this.io.observe(slide);
  }

  private pickActive(): void {
    let best = -1;
    let bestRatio = 0;
    for (const [index, ratio] of this.ratios) {
      if (ratio > bestRatio) {
        bestRatio = ratio;
        best = index;
      }
    }
    if (best >= 0 && bestRatio >= 0.5) this.setActive(best);
  }

  /**
   * Derives the active slide from the scroll position. Used on mount and
   * refresh so the first slide is reported immediately — an observer callback
   * can arrive a frame or more later — and as the fallback in environments
   * without IntersectionObserver.
   */
  private syncActiveFromScroll(): void {
    if (!this.slides.length) return;
    if (this.io && this.activeIdx >= 0) return;
    const height = this.root.clientHeight || 1;
    const index = clamp(Math.round(this.root.scrollTop / height), 0, this.slides.length - 1);
    this.setActive(index);
  }

  private setActive(index: number): void {
    if (index === this.activeIdx || index < 0 || index >= this.slides.length) return;
    const previous = this.activeIdx;
    if (previous >= 0) {
      const prevSlide = this.slides[previous];
      const prevItem = this.items[previous];
      prevSlide?.removeAttribute('data-sf-active');
      if (prevSlide && prevItem) {
        this.emitter.emit('exit', { index: previous, id: prevItem.id, item: prevItem });
      }
    }

    this.activeIdx = index;
    const slide = this.slides[index];
    const item = this.items[index];
    if (!slide) return;
    slide.setAttribute('data-sf-active', 'true');
    this.root.dataset.sfActiveIndex = `${index}`;
    this.syncKenBurns();
    this.syncSegments();
    this.autoElapsed = 0;
    this.autoAnchor = 0;
    this.progressMark = -1;
    this.writeProgress(this.autoplayOpts.enabled ? 0 : 1);

    if (item) this.emitter.emit('enter', { index, id: item.id, item });
    this.armViewability(index);

    if (index === this.slides.length - 1 && !this.completedOnce) {
      this.completedOnce = true;
      this.emitter.emit('complete', { index, id: item?.id ?? fallbackId(index) });
    }
    this.ensureLoop();
  }

  private syncKenBurns(): void {
    const slide = this.slides[this.activeIdx];
    if (!slide) return;
    const item = this.items[this.activeIdx];
    const allowed = this.effects.kenBurns && !this.effects.reduced && item?.kind !== 'custom';
    slide.dataset.sfKb = allowed ? '1' : '0';
  }

  private syncSegments(): void {
    if (!this.segments.length) return;
    this.segments.forEach((segment, index) => {
      const state = index < this.activeIdx ? 'done' : index === this.activeIdx ? 'active' : 'todo';
      segment.dataset.sfState = state;
    });
  }

  private writeProgress(ratio: number): void {
    const value = round(clamp(ratio, 0, 1), 3);
    this.root.style.setProperty('--sf-progress', `${value}`);
    const segment = this.segments[this.activeIdx];
    if (segment) segment.style.setProperty('--sf-progress', `${value}`);
  }

  /* ------------------------------------------------------- viewability */

  private clearViewTimer(): void {
    if (this.viewTimer !== null) {
      clearTimeout(this.viewTimer);
      this.viewTimer = null;
    }
  }

  private armViewability(index: number): void {
    this.clearViewTimer();
    const item = this.items[index];
    if (!item) return;
    if (this.viewability.once && this.viewableSeen.has(item.id)) return;

    this.viewTimer = setTimeout(() => {
      this.viewTimer = null;
      if (this.activeIdx !== index) return;
      const ratio = this.ratios.get(index) ?? 1;
      if (ratio + 0.001 < this.viewability.ratio) return;
      this.viewableSeen.add(item.id);
      this.emitter.emit('viewable', {
        index,
        id: item.id,
        item,
        ratio,
        elapsed: this.viewability.duration,
      });
    }, this.viewability.duration);
  }

  /* --------------------------------------------------------- frame loop */

  private ensureLoop(): void {
    if (this.destroyed || this.rafId !== null) return;
    this.rafId = nextFrame(this.frame);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelFrame(this.rafId);
      this.rafId = null;
    }
  }

  private frame = (now: number): void => {
    this.rafId = null;
    if (this.destroyed) return;
    let busy = false;

    if (this.scrollDirty) {
      this.scrollDirty = false;
      if (!this.usingTimeline) this.updateTransforms();
      this.settleFrames = 2; // keep going briefly so snap settling stays smooth
      busy = true;
    } else if (this.settleFrames > 0) {
      this.settleFrames -= 1;
      if (!this.usingTimeline) this.updateTransforms();
      busy = true;
    }

    if (this.autoplayOpts.enabled && !this.isPaused && this.activeIdx >= 0) {
      this.stepAutoplay(now);
      busy = true;
    }

    if (busy) this.ensureLoop();
  };

  private updateTransforms(): void {
    const scrollTop = this.root.scrollTop;
    const height = this.root.clientHeight || 1;
    for (let index = 0; index < this.slides.length; index += 1) {
      const slide = this.slides[index];
      if (!slide) continue;
      const rel = (slide.offsetTop - scrollTop) / height;
      if (rel > 1.3 || rel < -1.3) {
        if (slide.dataset.sfLit === '1') {
          delete slide.dataset.sfLit;
          clearSlideVars(slide);
        }
        continue;
      }
      slide.dataset.sfLit = '1';
      writeSlideVars(slide, rel);
    }
  }

  private durationFor(index: number): number {
    const item = this.items[index];
    const custom = item ? this.autoplayOpts.durationFor?.(item, index) : undefined;
    return custom ?? this.autoplayOpts.duration;
  }

  private stepAutoplay(now: number): void {
    if (!this.autoAnchor) this.autoAnchor = now;
    const duration = Math.max(250, this.durationFor(this.activeIdx));
    const elapsed = this.autoElapsed + (now - this.autoAnchor);
    const ratio = clamp(elapsed / duration, 0, 1);
    this.writeProgress(ratio);

    const step = 0.25;
    const mark = Math.floor(ratio / step) * step;
    if (mark > 0 && mark > this.progressMark) {
      this.progressMark = mark;
      const item = this.items[this.activeIdx];
      if (item) {
        this.emitter.emit('progress', {
          index: this.activeIdx,
          id: item.id,
          item,
          ratio: mark,
        });
      }
    }

    if (ratio >= 1) {
      this.autoElapsed = 0;
      this.autoAnchor = 0;
      if (this.activeIdx < this.slides.length - 1) {
        this.goTo(this.activeIdx + 1, { source: 'autoplay' });
      } else if (this.autoplayOpts.loop) {
        this.goTo(0, { source: 'autoplay' });
      } else {
        this.autoplayOpts = { ...this.autoplayOpts, enabled: false };
        this.writeProgress(1);
      }
    }
  }

  /* ---------------------------------------------------------- listeners */

  private bind(): void {
    const onScroll = () => {
      this.scrollDirty = true;
      this.ensureLoop();
    };
    this.root.addEventListener('scroll', onScroll, { passive: true });
    this.cleanups.push(() => this.root.removeEventListener('scroll', onScroll));

    const onClick = (event: Event) => this.handleClick(event);
    this.root.addEventListener('click', onClick);
    this.cleanups.push(() => this.root.removeEventListener('click', onClick));

    const onKeyDown = (event: KeyboardEvent) => this.handleKey(event);
    this.root.addEventListener('keydown', onKeyDown);
    this.cleanups.push(() => this.root.removeEventListener('keydown', onKeyDown));

    if (this.autoplayOpts.pauseOnHold) {
      const down = () => this.pause('hold');
      const up = () => this.resume('hold');
      this.root.addEventListener('pointerdown', down, { passive: true });
      window.addEventListener('pointerup', up, { passive: true });
      window.addEventListener('pointercancel', up, { passive: true });
      this.cleanups.push(() => {
        this.root.removeEventListener('pointerdown', down);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
      });
    }

    if (this.autoplayOpts.pauseOnHidden && typeof document !== 'undefined') {
      const onVisibility = () => {
        if (document.hidden) this.pause('hidden');
        else this.resume('hidden');
      };
      document.addEventListener('visibilitychange', onVisibility);
      this.cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));
    }

    if (this.reducedMode === 'auto') {
      this.cleanups.push(
        watchReducedMotion(() => {
          this.effects = resolveEffects(this.effectsInput, this.shouldReduce());
          applyRootAttributes(this.root, {
            effects: this.effects,
            snap: this.snapMode,
            nativeTimeline: this.usingTimeline,
          });
          this.syncKenBurns();
          this.scrollDirty = true;
          this.ensureLoop();
        }),
      );
    }

    const onResize = () => {
      this.scrollDirty = true;
      this.ensureLoop();
    };
    window.addEventListener('resize', onResize, { passive: true });
    this.cleanups.push(() => window.removeEventListener('resize', onResize));
  }

  private handleClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (!target || typeof target.closest !== 'function') return;

    const picker = target.closest('[data-sf-picker-open]');
    if (picker) {
      this.onPickerRequest?.();
      return;
    }

    const slideEl = target.closest<HTMLElement>(SLIDE_SELECTOR);
    const index = slideEl ? Number(slideEl.dataset.sfIndex ?? -1) : this.activeIdx;
    const item = this.items[index];

    const skip = target.closest('[data-sf-skip]');
    if (skip && item) {
      this.emitter.emit('skip', { index, id: item.id, item });
      this.next({ source: 'skip' });
      return;
    }

    const cta = target.closest<HTMLElement>('[data-sf-cta]');
    if (cta && item) {
      const href =
        cta.dataset.sfHref ??
        (cta instanceof HTMLAnchorElement ? cta.getAttribute('href') ?? undefined : undefined) ??
        (item.kind !== 'custom' ? item.href : undefined);
      this.emitter.emit('ctaClick', { index, id: item.id, item, href });
    }
  }

  private handleKey(event: KeyboardEvent): void {
    if (!this.keyboardEnabled || this.root.dataset.sfLocked === '1') return;
    if (isEditableTarget(event.target)) return;
    if (event.key === ' ' && isActivatableTarget(event.target)) return;
    switch (event.key) {
      case 'ArrowDown':
      case 'PageDown':
      case ' ':
        event.preventDefault();
        this.next({ source: 'keyboard' });
        break;
      case 'ArrowUp':
      case 'PageUp':
        event.preventDefault();
        this.prev({ source: 'keyboard' });
        break;
      case 'Home':
        event.preventDefault();
        this.goTo(0, { source: 'keyboard' });
        break;
      case 'End':
        event.preventDefault();
        this.goTo(this.slides.length - 1, { source: 'keyboard' });
        break;
      default:
        break;
    }
  }
}

export function createEngine(options: EngineOptions): StoryEngine {
  const engine = new StoryEngine(options);
  engine.mount();
  return engine;
}
