/**
 * slidafaction — vertical story flow engine.
 *
 * Plain HTML/JS:
 *   import { createStoryFlow } from 'slidafaction';
 *   import 'slidafaction/styles.css';
 *
 * React / Next.js: `@slidafaction/react`
 * Vue 3 / Nuxt:    `@slidafaction/vue`
 */

export const VERSION = '1.0.0';

/* types */
export type {
  AutoplayOptions,
  BackdropStyle,
  Category,
  CloseReason,
  CoverSpec,
  CustomItem,
  EffectOptions,
  EngineOptions,
  FlowEventHandler,
  FlowEventName,
  FlowEvents,
  FlowItem,
  HintOptions,
  InsertRule,
  LauncherContext,
  LauncherOptions,
  LauncherPreviewOptions,
  LauncherVariant,
  Millis,
  OpenSource,
  OverlayOptions,
  ParallaxStrength,
  PauseReason,
  PersistOptions,
  PickerLabels,
  PickerOptions,
  ProgressMode,
  RangeOption,
  RangePreset,
  Selection,
  SlideEventPayload,
  SnapMode,
  StoreKind,
  StoryItem,
  TransitionMode,
  ViewabilityOptions,
} from './types.js';

export {
  DEFAULT_AUTOPLAY,
  DEFAULT_EFFECTS,
  DEFAULT_VIEWABILITY,
  PARALLAX_PX,
  isCustom,
  isStory,
} from './types.js';

/* engine */
export { StoryEngine, createEngine, type EnginePatch, type GoToOptions } from './engine.js';
export { Emitter } from './emitter.js';
export {
  applyRootAttributes,
  clearSlideVars,
  resolveEffects,
  writeSlideVars,
  type ResolvedEffects,
  type RootAttributeState,
} from './effects.js';

/* composition, filtering, time */
export { compose, storiesOf, type ComposeOptions } from './compose.js';
export {
  DEFAULT_PICKER_LABELS,
  RANGE_PRESETS,
  TR_PICKER_LABELS,
  TR_RANGE_LABELS,
  canPick,
  categoriesOf,
  categoryOf,
  countFor,
  createSelectionStore,
  filterItems,
  matchesSelection,
  normalizeSelection,
  rangeById,
  resolveRanges,
  summaryFor,
  type MatchContext,
  type SelectionStore,
} from './picker.js';
export {
  clockTime,
  countWords,
  formatDuration,
  minutesSince,
  readingSeconds,
  relativeTime,
  toDate,
  totalReadingSeconds,
} from './time.js';
export { createStore, readJson, writeJson, type KeyValueStore } from './storage.js';

/* dom helpers (shared by the framework packages) */
export {
  ARROW_SVG,
  CHEVRON_SVG,
  CLOSE_SVG,
  DEFAULT_RENDER_LABELS,
  FILTER_SVG,
  TR_RENDER_LABELS,
  renderCover,
  renderCustomSlide,
  renderHint,
  renderHud,
  renderSlide,
  renderSlides,
  renderStorySlide,
  resolveTarget,
  setHudPillText,
  type CustomRenderContext,
  type HudOptions,
  type RenderLabels,
  type RenderOptions,
} from './dom.js';

/* shadow DOM: isolation for embedding into pages you do not control */
export { CORE_CSS } from './styles.generated.js';
export {
  createShadowHost,
  injectStyles,
  shadowOptionsOf,
  type ShadowHostHandle,
  type ShadowMode,
  type ShadowOptions,
} from './shadow.js';

/* ui pieces */
export { createLauncher, launcherStateOf, type CreateLauncherOptions, type LauncherHandle, type LauncherState } from './launcher.js';
export { createOverlay, type CreateOverlayOptions, type OverlayHandle } from './overlay.js';
export { createPicker, type CreatePickerOptions, type PickerHandle } from './picker-ui.js';

/* the one-call API */
export { StoryFlow, createStoryFlow, type StoryFlowOptions } from './flow.js';

/* utils worth exposing */
export {
  deepActiveElement,
  prefersReducedMotion,
  supportsSmoothScroll,
  supportsViewTimeline,
  watchReducedMotion,
} from './utils.js';
