/**
 * Public types for slidafaction.
 *
 * The core is framework agnostic: it drives a DOM subtree that follows the
 * `data-sf-*` contract. React, Vue or plain HTML can produce that subtree.
 */

export type Millis = number;

/* ------------------------------------------------------------------ items */

export interface Category {
  id: string;
  label: string;
}

export interface CoverSpec {
  /** Image URL. Optional: a cover may be a CSS background or a canvas. */
  src?: string;
  /** Low quality placeholder: data URI, blurhash or plain CSS color. */
  placeholder?: string;
  /** `object-position` value, e.g. `'60% 35%'`. */
  focus?: string;
  /** Alt text. An empty string marks the image as decorative. */
  alt?: string;
  /** CSS background used when `src` is absent. */
  background?: string;
  width?: number;
  height?: number;
}

export interface StoryItem {
  kind?: 'story';
  id: string;
  title: string;
  /** Short lead sentence shown above the description. */
  spot?: string;
  description?: string;
  category?: Category | string;
  /** ISO string, epoch millis or Date. Required for time range filtering. */
  publishedAt?: string | number | Date;
  cover?: CoverSpec;
  /** Target of the call to action. */
  href?: string;
  /** Call to action label; falls back to `labels.readMore`. */
  cta?: string;
  /** Overrides the estimated reading time. */
  readSeconds?: number;
  /** Free-form payload passed back to every callback. */
  meta?: Record<string, unknown>;
}

/** Where a custom screen is injected when it is not placed explicitly. */
export interface InsertRule {
  /** Insert after every N stories. */
  every?: number;
  /** Insert at an absolute index instead. */
  at?: number;
  /** Never let it become the last slide. Default: true. */
  notLast?: boolean;
  /** Never let it become the first slide. Default: true. */
  notFirst?: boolean;
  /** Maximum number of injected copies. Default: Infinity. */
  limit?: number;
}

/** An interstitial screen: ad, poll, subscription prompt, anything. */
export interface CustomItem {
  kind: 'custom';
  id: string;
  /** Human readable name used in logs and the flow list. */
  label?: string;
  insert?: InsertRule;
  /** Allow skipping after N ms (renderer draws the control). */
  skippable?: { after: Millis };
  /** Excluded from reading-time totals by default. */
  countsAsReading?: boolean;
  meta?: Record<string, unknown>;
}

export type FlowItem = StoryItem | CustomItem;

export function isCustom(item: FlowItem): item is CustomItem {
  return item.kind === 'custom';
}
export function isStory(item: FlowItem): item is StoryItem {
  return item.kind !== 'custom';
}

/* ---------------------------------------------------------------- effects */

export type ParallaxStrength = 'off' | 'subtle' | 'medium' | 'strong';
export type TransitionMode = 'slide' | 'fade' | 'stack';
export type SnapMode = 'mandatory' | 'proximity' | 'off';
export type ProgressMode = 'off' | 'segments' | 'line';

export interface EffectOptions {
  /** Cover shift in px, or a named strength. */
  coverParallax: ParallaxStrength | number;
  /** Move title/spot/description at their own speed. */
  textParallax: boolean;
  /** Slow zoom on the active cover. */
  kenBurns: boolean;
  transition: TransitionMode;
}

export interface AutoplayOptions {
  enabled?: boolean;
  /** Time per slide. */
  duration?: Millis;
  /** Pause while the pointer is held down. Default: true. */
  pauseOnHold?: boolean;
  /** Pause when the tab is hidden. Default: true. */
  pauseOnHidden?: boolean;
  /** Restart from the first slide after the last one. Default: false. */
  loop?: boolean;
  /** Per-item duration override. */
  durationFor?: (item: FlowItem, index: number) => Millis | undefined;
}

export interface HintOptions {
  /**
   * Hide the hint after this long, even if the viewer does nothing.
   * `0` keeps it until they move. Default: 5000.
   */
  timeout?: Millis;
  /** Replaces the built-in label. */
  label?: string;
}

export interface ViewabilityOptions {
  /** Visible area ratio that counts as seen. Default: 0.5 (IAB-like). */
  ratio?: number;
  /** How long that ratio must hold. Default: 1000ms. */
  duration?: Millis;
  /** Fire at most once per item per flow. Default: true. */
  once?: boolean;
}

/* ----------------------------------------------------------------- picker */

export interface RangeOption {
  id: string;
  label: string;
  minutes: number;
}

export type RangePreset = '1h' | '3h' | '6h' | '12h' | '24h' | '48h' | '7d' | '30d' | 'all';

export interface Selection {
  /** Range id, e.g. `'6h'`. */
  range: string;
  /** Selected category ids. Empty array means "all categories". */
  categories: string[];
}

export type StoreKind = 'local' | 'session' | 'memory';

export interface PersistOptions {
  key: string;
  store?: StoreKind;
  /** Bump to invalidate selections saved by an older build. */
  version?: number;
  /** Drop the saved selection after N ms. */
  maxAge?: Millis;
}

export interface PickerLabels {
  heading: string;
  subheading: string;
  rangeLabel: string;
  categoryLabel: string;
  allCategories: string;
  remember: string;
  start: string;
  empty: string;
  reopen: string;
  summary: (count: number, readSeconds: number) => string;
}

export interface PickerOptions {
  /** `'auto'` shows the picker only when items carry dates or categories. */
  enabled?: boolean | 'auto';
  ranges?: (RangeOption | RangePreset)[];
  categories?: 'auto' | Category[];
  /** Show item counts on the chips. Default: true. */
  counts?: boolean;
  /** Allow selecting more than one category. Default: true. */
  multiCategory?: boolean;
  /** Persist the selection; `false` disables storage entirely. */
  persist?: false | PersistOptions;
  /** Render the control that reopens the picker from inside the flow. */
  reopenButton?: boolean;
  defaultSelection?: Partial<Selection>;
  labels?: Partial<PickerLabels>;
}

/* --------------------------------------------------- launcher & overlay */

export type LauncherVariant = 'bar' | 'card' | 'button' | 'ring' | 'floating';

export interface LauncherContext {
  /** Story count behind the launcher (after the saved selection, if any). */
  count: number;
  readSeconds: number;
  /** True once the viewer finished the flow at least once. */
  seen: boolean;
  selection: Selection | null;
  open: () => void;
}

/** Live preview inside the launcher: covers of the stories behind it. */
export interface LauncherPreviewOptions {
  /**
   * `marquee`   covers slide past in a blurred strip
   * `crossfade` covers fade into each other with a slow zoom
   * `stack`     covers sit as a shuffled card stack
   * `ticker`    covers stay still, headlines scroll vertically
   */
  mode?: 'off' | 'marquee' | 'crossfade' | 'stack' | 'ticker';
  /** Blur radius in px. Default: 3 — enough to soften, not to hide. */
  blur?: number;
  /** Seconds per full cycle. Default: 28. */
  speed?: number;
  /** How many covers to use. Default: 8. */
  limit?: number;
  /** Scroll the headlines as well. Default: true for `ticker`. */
  showTitles?: boolean;
  /** Freeze the animation while hovered. Default: true. */
  pauseOnHover?: boolean;
  /** Dark overlay strength over the covers, 0–1. Default: 0.52. */
  scrim?: number;
}

export interface LauncherOptions {
  /** Where to mount the launcher. Omit to render it yourself. */
  target?: HTMLElement | string;
  variant?: LauncherVariant;
  title?: string;
  /** Second line; receives live counts. */
  subtitle?: string | ((ctx: LauncherContext) => string);
  /** Thumbnail for the `card` and `ring` variants. */
  cover?: CoverSpec;
  /** Animated preview built from the stories' own covers. */
  preview?: LauncherPreviewOptions;
  /** Small badge, e.g. `'YENİ'`. */
  badge?: string;
  /** Show the item count next to the title. Default: true. */
  showCount?: boolean;
  /** Attention animation. Default: `'subtle'`. */
  attention?: 'off' | 'subtle' | 'pulse';
  /** Dim the ring / drop the badge once the flow is completed. Default: true. */
  seenState?: boolean;
  /** Extra class names on the root element. */
  className?: string;
  ariaLabel?: string;
  /** Replace the built-in markup entirely. */
  render?: (ctx: LauncherContext) => HTMLElement;
}

export type BackdropStyle = 'dark' | 'blur' | 'none';

export interface OverlayOptions {
  /** Animate out of the launcher's rectangle. Default: true. */
  originAnimation?: boolean;
  /** Close on Escape. Default: true. */
  closeOnEscape?: boolean;
  /** Close when the backdrop beside the frame is clicked. Default: true. */
  closeOnBackdrop?: boolean;
  /** Draw the close button. Default: true. */
  closeButton?: boolean;
  /** Pulling down past the first slide closes the overlay. Default: true. */
  closeOnPullDown?: boolean;
  /** Close automatically when the last slide is finished. Default: false. */
  closeOnComplete?: boolean;
  /** Lock page scroll while open. Default: true. */
  lockScroll?: boolean;
  /** Portal parent. Default: `document.body`. */
  container?: HTMLElement | string;
  /** Phone-like frame width on desktop, in px. Default: 460. */
  maxWidth?: number;
  backdrop?: BackdropStyle;
  /** Reflect the open state in `location.hash`. Default: false. */
  hash?: string | false;
  ariaLabel?: string;
}

export type OpenSource = 'launcher' | 'api' | 'hash' | 'autoplay';
export type CloseReason = 'button' | 'escape' | 'pull' | 'backdrop' | 'api' | 'complete' | 'hash';

/* ----------------------------------------------------------------- events */

export interface SlideEventPayload {
  index: number;
  id: string;
  item: FlowItem;
}

export type PauseReason = 'hold' | 'hidden' | 'api' | 'picker' | 'lock';

export interface FlowEvents {
  mount: { count: number };
  refresh: { count: number };
  destroy: { reason: string };
  enter: SlideEventPayload;
  exit: SlideEventPayload;
  progress: SlideEventPayload & { ratio: number };
  viewable: SlideEventPayload & { ratio: number; elapsed: Millis };
  complete: { index: number; id: string };
  ctaClick: SlideEventPayload & { href?: string };
  skip: SlideEventPayload;
  pause: { reason: PauseReason };
  resume: { reason: PauseReason };
  pickerOpen: { reason: string };
  pickerSubmit: { selection: Selection; count: number };
  selectionRestored: { selection: Selection };
  open: { from: OpenSource; index: number };
  close: { reason: CloseReason; index: number };
  seen: { count: number };
  configChange: { patch: Record<string, unknown> };
  error: { error: unknown; where: string };
}

export type FlowEventName = keyof FlowEvents;
export type FlowEventHandler<K extends FlowEventName> = (payload: FlowEvents[K]) => void;

/* ---------------------------------------------------------------- options */

export interface EngineOptions {
  /** The scroll container. Its children must carry `data-sf-slide`. */
  root: HTMLElement;
  /** Item metadata, in the same order as the slides in the DOM. */
  items?: FlowItem[];
  effects?: Partial<EffectOptions>;
  autoplay?: AutoplayOptions | false;
  snap?: SnapMode;
  viewability?: ViewabilityOptions;
  /** Arrow keys, page keys, space, Home/End. Default: true. */
  keyboard?: boolean;
  /** `'auto'` honours `prefers-reduced-motion`. Default: `'auto'`. */
  reducedMotion?: 'auto' | 'ignore';
  /**
   * Use CSS scroll-driven animations (`animation-timeline: view()`) for
   * parallax where the browser supports them, which keeps the work off the
   * main thread. Falls back to a single rAF loop. Default: true.
   */
  nativeTimeline?: boolean;
  startIndex?: number;
  /**
   * Called when the viewer clicks a `[data-sf-picker-open]` control inside the
   * flow. The layer above decides what to do; the engine does not emit
   * `pickerOpen` itself, so that opening the picker from code and from a click
   * both go through one path.
   */
  onPickerRequest?: () => void;
}

export const PARALLAX_PX: Record<ParallaxStrength, number> = {
  off: 0,
  subtle: 28,
  medium: 58,
  strong: 92,
};

export const DEFAULT_EFFECTS: EffectOptions = {
  coverParallax: 'medium',
  textParallax: true,
  kenBurns: true,
  transition: 'slide',
};

export const DEFAULT_AUTOPLAY: Required<Omit<AutoplayOptions, 'durationFor'>> = {
  enabled: false,
  duration: 6000,
  pauseOnHold: true,
  pauseOnHidden: true,
  loop: false,
};

export const DEFAULT_VIEWABILITY: Required<ViewabilityOptions> = {
  ratio: 0.5,
  duration: 1000,
  once: true,
};
