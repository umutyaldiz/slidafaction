import { compose, type ComposeOptions } from './compose.js';
import {
  DEFAULT_RENDER_LABELS,
  TR_RENDER_LABELS,
  el,
  renderHint,
  renderHud,
  renderSlides,
  resolveTarget,
  setHudPillText,
  type RenderLabels,
  type RenderOptions,
} from './dom.js';
import { StoryEngine } from './engine.js';
import { createLauncher, launcherStateOf, type LauncherHandle } from './launcher.js';
import { createOverlay, type OverlayHandle } from './overlay.js';
import {
  DEFAULT_PICKER_LABELS,
  TR_PICKER_LABELS,
  TR_RANGE_LABELS,
  canPick,
  categoriesOf,
  createSelectionStore,
  filterItems,
  normalizeSelection,
  rangeById,
  resolveRanges,
  summaryFor,
  type SelectionStore,
} from './picker.js';
import { createPicker, type PickerHandle } from './picker-ui.js';
import {
  createShadowHost,
  shadowOptionsOf,
  type ShadowHostHandle,
  type ShadowMode,
  type ShadowOptions,
} from './shadow.js';
import { createStore } from './storage.js';
import { formatDuration } from './time.js';
import type {
  AutoplayOptions,
  CloseReason,
  EffectOptions,
  FlowEventHandler,
  FlowEventName,
  FlowItem,
  HintOptions,
  LauncherOptions,
  OpenSource,
  OverlayOptions,
  PickerLabels,
  PickerOptions,
  ProgressMode,
  Selection,
  SnapMode,
  ViewabilityOptions,
} from './types.js';
import { warn } from './utils.js';

export interface StoryFlowOptions {
  items: FlowItem[];
  /**
   * `'inline'` mounts the flow inside `target`.
   * `'overlay'` keeps it in a full-screen layer opened by the launcher.
   * Defaults to `'overlay'` when a launcher is configured, else `'inline'`.
   */
  mode?: 'inline' | 'overlay';
  /** Required for `'inline'`; also used as the launcher's default target. */
  target?: HTMLElement | string;
  launcher?: LauncherOptions | false;
  overlay?: OverlayOptions;
  picker?: PickerOptions | false;
  /**
   * Mount the flow inside a shadow root, so the host page's CSS cannot reach
   * it and the flow's CSS cannot leak out. The bundled stylesheet is injected
   * into the root, which makes `slidafaction/styles.css` unnecessary.
   *
   * Theme it with the `--sf-*` custom properties (they inherit through the
   * boundary) or `::part()` on the `[data-sf-shadow]` wrapper. Note that your
   * own `renderCustom` markup is inside the root too, so its styles have to
   * come along — inline styles, or `shadow.extraStyles`.
   *
   * Default: `false`.
   */
  shadow?: ShadowMode;
  effects?: Partial<EffectOptions>;
  autoplay?: AutoplayOptions | false;
  snap?: SnapMode;
  /** Top progress indicator. Default: `'off'`. */
  progress?: ProgressMode;
  /**
   * A short nudge at the bottom telling a first-time viewer that the flow
   * scrolls. It disappears on the first scroll, swipe, arrow key or tap, and
   * after `timeout` ms anyway. Default: on.
   */
  hint?: boolean | HintOptions;
  viewability?: ViewabilityOptions;
  keyboard?: boolean;
  reducedMotion?: 'auto' | 'ignore';
  nativeTimeline?: boolean;
  /** BCP-47 locale. `'tr…'` also switches the built-in labels to Turkish. */
  locale?: string;
  labels?: Partial<RenderLabels>;
  pickerLabels?: Partial<PickerLabels>;
  render?: RenderOptions;
  composeOptions?: ComposeOptions;
  /** Remember that the viewer finished the flow. `false` disables it. */
  seenKey?: string | false;
  /** Injectable clock, for tests. */
  now?: () => number;
  /** Shorthand for `flow.on(name, handler)`. */
  on?: { [K in FlowEventName]?: FlowEventHandler<K> };
}

export class StoryFlow {
  private opts: StoryFlowOptions;
  private mode: 'inline' | 'overlay';
  private shell: HTMLElement;
  private flowEl: HTMLElement;
  private hudEl: HTMLElement | null = null;
  private engine: StoryEngine;
  private launcher: LauncherHandle | null = null;
  private overlay: OverlayHandle | null = null;
  private picker: PickerHandle | null = null;
  private selectionStore: SelectionStore;
  private renderLabels: RenderLabels;
  private pickerLabels: PickerLabels;
  private source: FlowItem[];
  private composed: FlowItem[] = [];
  private selection: Selection;
  private pickerEnabled: boolean;
  private seen = false;
  private skipTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;
  private hintEl: HTMLElement | null = null;
  private hintTimer: ReturnType<typeof setTimeout> | null = null;
  private hintTimeout = 5000;
  private hintDone = false;
  private pickerOpen = false;
  private dismissHint: (() => void) | null = null;
  private shadowOpts: ShadowOptions | undefined;
  private shadowHostHandles: ShadowHostHandle[] = [];

  constructor(options: StoryFlowOptions) {
    this.opts = options;
    this.source = options.items;
    this.shadowOpts = shadowOptionsOf(options.shadow);
    this.mode = options.mode ?? (options.launcher === false || !options.launcher ? 'inline' : 'overlay');

    const turkish = (options.locale ?? '').toLowerCase().startsWith('tr');
    this.renderLabels = {
      ...(turkish ? TR_RENDER_LABELS : DEFAULT_RENDER_LABELS),
      ...(options.labels ?? {}),
    };
    this.pickerLabels = {
      ...(turkish ? TR_PICKER_LABELS : DEFAULT_PICKER_LABELS),
      ...(options.pickerLabels ?? {}),
    };

    const pickerOpts = options.picker === false ? undefined : options.picker ?? {};
    const ranges = resolveRanges(pickerOpts?.ranges, turkish ? TR_RANGE_LABELS : undefined);
    const categories =
      pickerOpts?.categories && pickerOpts.categories !== 'auto'
        ? pickerOpts.categories.map((category) => ({ ...category, count: 0 }))
        : categoriesOf(this.source);

    this.selectionStore = createSelectionStore(pickerOpts?.persist ?? false);
    const stored = this.selectionStore.load();
    this.selection = normalizeSelection(stored ?? pickerOpts?.defaultSelection, ranges, categories);

    const wanted = pickerOpts?.enabled ?? 'auto';
    this.pickerEnabled =
      options.picker === false ? false : wanted === 'auto' ? canPick(this.source) : Boolean(wanted);

    /* ----- shell ----- */
    this.shell = el('div', 'sf-shell');
    this.shell.setAttribute('data-sf-shell', '');
    this.shell.setAttribute('part', 'shell');
    this.flowEl = el('div', 'sf-flow');
    this.flowEl.setAttribute('part', 'flow');
    this.flowEl.tabIndex = 0;
    this.flowEl.setAttribute('role', 'region');
    this.flowEl.setAttribute('aria-roledescription', 'story flow');
    this.shell.appendChild(this.flowEl);

    this.engine = new StoryEngine({
      root: this.flowEl,
      items: [],
      effects: options.effects,
      autoplay: options.autoplay,
      snap: options.snap,
      viewability: options.viewability,
      keyboard: options.keyboard,
      reducedMotion: options.reducedMotion,
      nativeTimeline: options.nativeTimeline,
      onPickerRequest: () => this.openPicker('flow-button'),
    });

    if (options.on) {
      for (const [name, handler] of Object.entries(options.on)) {
        if (handler) this.engine.on(name as FlowEventName, handler as FlowEventHandler<FlowEventName>);
      }
    }

    const hintOpts: HintOptions | null =
      options.hint === false ? null : options.hint === true || options.hint === undefined ? {} : options.hint;
    if (hintOpts) {
      this.hintEl = renderHint(hintOpts.label ?? this.renderLabels.hint);
      this.hintTimeout = hintOpts.timeout ?? 5000;
      this.shell.appendChild(this.hintEl);
    }

    this.seen = this.readSeen();
    this.bindEngine();
    this.ranges = ranges;
    this.categories = categories;

    /* ----- picker ----- */
    if (this.pickerEnabled) {
      this.picker = createPicker({
        items: this.source,
        ranges,
        categories,
        labels: this.pickerLabels,
        selection: this.selection,
        multiCategory: pickerOpts?.multiCategory ?? true,
        counts: pickerOpts?.counts ?? true,
        canRemember: Boolean(pickerOpts?.persist),
        remember: Boolean(pickerOpts?.persist),
        now: options.now,
        onSubmit: (selection, remember) => this.submitPicker(selection, remember),
      });
      this.shell.appendChild(this.picker.element);
    }

    /* ----- placement ----- */
    if (this.mode === 'overlay') {
      const overlayParent = options.overlay?.container
        ? resolveTarget(options.overlay.container, 'overlay container')
        : document.body;
      this.overlay = createOverlay({
        ...(options.overlay ?? {}),
        container: this.mountPoint(overlayParent),
        closeLabel: this.renderLabels.close,
        ariaLabel: options.overlay?.ariaLabel ?? this.pickerLabels.heading,
        onClose: (reason) => this.handleOverlayClose(reason),
        onOpened: () => this.engine.resume('api'),
      });
      this.overlay.content.appendChild(this.shell);
    } else {
      const target = resolveTarget(options.target, 'flow');
      this.mountPoint(target).appendChild(this.shell);
    }

    this.rebuild({ keepIndex: false });
    this.engine.mount();

    if (this.mode === 'inline' && this.pickerEnabled && !stored) this.openPicker('initial');
    if (this.mode === 'inline') this.maybeShowHint();
    if (stored) this.engine.emit('selectionRestored', { selection: this.selection });

    /* ----- launcher ----- */
    if (options.launcher) {
      const launcherOpts = options.launcher;
      const launcherTarget = launcherOpts.target ?? options.target;
      this.launcher = createLauncher({
        ...launcherOpts,
        target: launcherTarget
          ? this.mountPoint(resolveTarget(launcherTarget, 'launcher'))
          : undefined,
        items: this.storiesForLauncher(),
        state: launcherStateOf(this.storiesForLauncher(), this.seen, this.selection),
        subtitleFallback: (state) =>
          this.pickerLabels.summary(state.count, state.readSeconds) +
          (this.pickerEnabled ? ` · ${rangeById(this.ranges, this.selection.range).label}` : ''),
        onOpen: () => this.open('launcher'),
      });
    }

    if (this.mode === 'overlay') this.engine.pause('api');
  }

  private ranges: ReturnType<typeof resolveRanges>;
  private categories: (ReturnType<typeof categoriesOf>[number])[];

  /* ----------------------------------------------------------- lifecycle */

  /**
   * Returns where a piece of the flow should be mounted: the parent itself, or
   * a fresh shadow root inside it when `shadow` is on. Each piece (flow,
   * launcher, overlay) gets its own root; they share one stylesheet instance.
   */
  private mountPoint(parent: HTMLElement): HTMLElement {
    if (!this.shadowOpts) return parent;
    const handle = createShadowHost(parent, this.shadowOpts);
    this.shadowHostHandles.push(handle);
    return handle.mount;
  }

  private bindEngine(): void {
    this.engine.on('enter', ({ index, item }) => {
      this.armSkip(index, item);
      if (index > 0) this.hideHint();
    });
    this.engine.on('complete', () => {
      if (!this.seen) {
        this.seen = true;
        this.writeSeen(true);
        this.launcher?.setSeen(true);
      }
      if (this.mode === 'overlay' && this.opts.overlay?.closeOnComplete) {
        this.overlay?.close('complete');
      }
    });
  }

  private armSkip(index: number, item: FlowItem): void {
    if (this.skipTimer !== null) {
      clearTimeout(this.skipTimer);
      this.skipTimer = null;
    }
    if (item.kind !== 'custom' || !item.skippable) return;
    const slide = this.flowEl.querySelector<HTMLElement>(`[data-sf-slide][data-sf-index="${index}"]`);
    const button = slide?.querySelector<HTMLElement>('.sf-skip');
    if (!button) return;
    button.hidden = true;
    this.skipTimer = setTimeout(() => {
      this.skipTimer = null;
      if (this.engine.activeIndex === index) button.hidden = false;
    }, item.skippable.after);
  }

  /* ---------------------------------------------------------------- hint */

  /** Shows the nudge once the flow is actually interactive. */
  private maybeShowHint(): void {
    if (!this.hintEl || this.hintDone || this.pickerOpen || this.destroyed) return;
    if (this.engine.count < 2) return;
    this.shell.dataset.sfHint = '1';

    if (!this.dismissHint) {
      const dismiss = () => this.hideHint();
      this.dismissHint = dismiss;
      for (const type of ['pointerdown', 'wheel', 'keydown'] as const) {
        this.flowEl.addEventListener(type, dismiss, { passive: true, once: true });
      }
    }
    if (this.hintTimeout > 0 && this.hintTimer === null) {
      this.hintTimer = setTimeout(() => this.hideHint(), this.hintTimeout);
    }
  }

  private hideHint(): void {
    if (this.hintDone) return;
    this.hintDone = true;
    if (this.hintTimer !== null) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
    delete this.shell.dataset.sfHint;
    if (this.dismissHint) {
      for (const type of ['pointerdown', 'wheel', 'keydown'] as const) {
        this.flowEl.removeEventListener(type, this.dismissHint);
      }
      this.dismissHint = null;
    }
  }

  /** Rebuilds the slides after the selection, items or ad settings changed. */
  private rebuild(opts: { keepIndex: boolean }): void {
    const ctx = { ranges: this.ranges, now: this.opts.now?.() ?? Date.now() };
    const stories = this.pickerEnabled
      ? filterItems(this.source, this.selection, ctx)
      : this.source.filter((item) => item.kind !== 'custom');
    const customs = this.source.filter((item) => item.kind === 'custom');
    this.composed = compose([...stories, ...customs], this.opts.composeOptions);

    const renderOptions: RenderOptions = {
      locale: this.opts.locale,
      labels: this.renderLabels,
      ...(this.opts.now ? { now: this.opts.now() } : {}),
      ...(this.opts.render ?? {}),
    };

    this.flowEl.textContent = '';
    this.flowEl.appendChild(renderSlides(this.composed, renderOptions));

    const progress = this.opts.progress ?? 'off';
    const summary = summaryFor(this.source, this.selection, ctx);
    const pillText = this.pickerEnabled
      ? `${rangeById(this.ranges, this.selection.range).label} · ${
          this.selection.categories.length
            ? this.selection.categories
                .map((id) => this.categories.find((category) => category.id === id)?.label ?? id)
                .join(', ')
            : this.pickerLabels.allCategories
        }`
      : '';

    if (this.hudEl) this.hudEl.remove();
    const showReopen =
      this.pickerEnabled && (this.opts.picker === false ? false : this.opts.picker?.reopenButton ?? true);
    if (progress !== 'off' || showReopen) {
      this.hudEl = renderHud({
        count: this.composed.length,
        progress,
        showReopen,
        reopenLabel: pillText || this.pickerLabels.reopen,
        note:
          progress === 'off' && !showReopen
            ? undefined
            : formatDuration(summary.readSeconds, {
                minute: this.renderLabels.minute,
                second: this.renderLabels.second,
              }),
      });
      this.shell.insertBefore(this.hudEl, this.flowEl.nextSibling);
      // The HUD sits beside the scroll container, so its controls never reach
      // the engine's delegated click handler.
      this.hudEl
        .querySelector('[data-sf-picker-open]')
        ?.addEventListener('click', () => this.openPicker('flow-button'));
    } else {
      this.hudEl = null;
    }

    // Tells the chrome above and inside the slides how much room the top of
    // the flow takes: the overlay moves its close button, the slides push
    // their ad tag below the HUD.
    this.shell.dataset.sfHud = this.hudEl ? '1' : '0';
    if (this.overlay) this.overlay.element.dataset.sfHud = this.hudEl ? '1' : '0';

    if (!this.composed.length) warn('no slides to show for the current selection');

    this.engine.refresh(this.composed);
    if (!opts.keepIndex) this.engine.goTo(0, { smooth: false, source: 'rebuild' });

    this.launcher?.update(this.storiesForLauncher(), launcherStateOf(this.storiesForLauncher(), this.seen, this.selection));
  }

  private storiesForLauncher(): FlowItem[] {
    const ctx = { ranges: this.ranges, now: this.opts.now?.() ?? Date.now() };
    return this.pickerEnabled
      ? filterItems(this.source, this.selection, ctx)
      : this.source.filter((item) => item.kind !== 'custom');
  }

  /* --------------------------------------------------------------- seen */

  private seenStoreKey(): string | null {
    if (this.opts.seenKey === false) return null;
    const key = this.opts.seenKey ?? (this.opts.picker !== false ? this.opts.picker?.persist : undefined);
    const resolved = typeof key === 'string' ? key : key ? key.key : undefined;
    return resolved ? `slidafaction:seen:${resolved}` : null;
  }

  private readSeen(): boolean {
    const key = this.seenStoreKey();
    if (!key) return false;
    return createStore('local').get(key) === '1';
  }

  private writeSeen(value: boolean): void {
    const key = this.seenStoreKey();
    if (!key) return;
    const store = createStore('local');
    if (value) store.set(key, '1');
    else store.remove(key);
  }

  /* ------------------------------------------------------------- picker */

  private submitPicker(selection: Selection, remember: boolean): void {
    this.selection = selection;
    if (remember) this.selectionStore.save(selection);
    else this.selectionStore.clear();
    this.rebuild({ keepIndex: false });
    this.picker?.close();
    this.pickerOpen = false;
    this.engine.resume('picker');
    this.maybeShowHint();
    const count = this.composed.filter((item) => item.kind !== 'custom').length;
    this.engine.emit('pickerSubmit', { selection, count });
    this.flowEl.focus({ preventScroll: true });
  }

  openPicker(reason = 'api'): void {
    if (!this.picker) return;
    this.picker.setItems(this.source);
    this.picker.setSelection(this.selection);
    this.picker.open();
    this.pickerOpen = true;
    this.engine.pause('picker');
    this.engine.emit('pickerOpen', { reason });
  }

  closePicker(): void {
    this.picker?.close();
    this.pickerOpen = false;
    this.engine.resume('picker');
    this.maybeShowHint();
  }

  /* -------------------------------------------------------- open / close */

  open(from: OpenSource = 'api'): void {
    if (this.destroyed) return;
    if (this.mode === 'overlay') {
      this.overlay?.open(this.launcher?.element ?? null);
    }
    if (this.picker && !this.selectionStore.load() && this.pickerEnabled) this.openPicker('open');
    else this.engine.resume('api');
    this.engine.emit('open', { from, index: this.engine.activeIndex });
    if (this.hudEl) setHudPillText(this.hudEl, this.hudPillText());
    this.maybeShowHint();
  }

  close(reason: CloseReason = 'api'): void {
    if (this.mode === 'overlay') this.overlay?.close(reason);
    else this.handleOverlayClose(reason);
  }

  private handleOverlayClose(reason: CloseReason): void {
    this.engine.pause('api');
    this.engine.emit('close', { reason, index: this.engine.activeIndex });
  }

  private hudPillText(): string {
    if (!this.pickerEnabled) return this.pickerLabels.reopen;
    const categories = this.selection.categories.length
      ? this.selection.categories
          .map((id) => this.categories.find((category) => category.id === id)?.label ?? id)
          .join(', ')
      : this.pickerLabels.allCategories;
    return `${rangeById(this.ranges, this.selection.range).label} · ${categories}`;
  }

  /* ------------------------------------------------------------- facade */

  next(): void {
    this.engine.next();
  }
  prev(): void {
    this.engine.prev();
  }
  goTo(index: number): void {
    this.engine.goTo(index);
  }
  pause(): void {
    this.engine.pause('api');
  }
  resume(): void {
    this.engine.resume('api');
  }
  on<K extends FlowEventName>(name: K, handler: FlowEventHandler<K>): () => void {
    return this.engine.on(name, handler);
  }
  onAny(handler: (name: FlowEventName, payload: unknown) => void): () => void {
    return this.engine.onAny(handler);
  }

  setItems(items: FlowItem[]): void {
    this.source = items;
    this.categories = categoriesOf(items);
    this.picker?.setItems(items);
    this.rebuild({ keepIndex: false });
  }

  setOptions(patch: Partial<Pick<StoryFlowOptions, 'effects' | 'autoplay' | 'snap' | 'progress' | 'viewability' | 'keyboard'>>): void {
    this.opts = { ...this.opts, ...patch };
    this.engine.setOptions({
      ...(patch.effects !== undefined ? { effects: patch.effects } : {}),
      ...(patch.autoplay !== undefined ? { autoplay: patch.autoplay } : {}),
      ...(patch.snap !== undefined ? { snap: patch.snap } : {}),
      ...(patch.viewability !== undefined ? { viewability: patch.viewability } : {}),
      ...(patch.keyboard !== undefined ? { keyboard: patch.keyboard } : {}),
    });
    if (patch.progress !== undefined) this.rebuild({ keepIndex: true });
  }

  get items(): FlowItem[] {
    return this.composed;
  }
  get currentSelection(): Selection {
    return { range: this.selection.range, categories: [...this.selection.categories] };
  }
  get element(): HTMLElement {
    return this.shell;
  }
  get launcherElement(): HTMLElement | null {
    return this.launcher?.element ?? null;
  }
  get storyEngine(): StoryEngine {
    return this.engine;
  }
  get isOverlayOpen(): boolean {
    return this.overlay?.isOpen ?? this.mode === 'inline';
  }
  /**
   * The `[data-sf-shadow]` wrappers created in shadow mode — one per mounted
   * piece. Empty in light-DOM mode. Use them for `::part()` styling.
   */
  get shadowHosts(): HTMLElement[] {
    return this.shadowHostHandles.map((handle) => handle.host);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.skipTimer !== null) clearTimeout(this.skipTimer);
    this.hideHint();
    this.engine.destroy('flow');
    this.picker?.destroy();
    this.launcher?.destroy();
    this.overlay?.destroy();
    this.shell.remove();
    for (const handle of this.shadowHostHandles.splice(0)) handle.destroy();
  }
}

export function createStoryFlow(options: StoryFlowOptions): StoryFlow {
  return new StoryFlow(options);
}
