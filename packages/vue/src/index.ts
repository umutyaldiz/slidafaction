/**
 * @slidafaction/vue — Vue 3 bindings for the slidafaction story engine.
 *
 * ```ts
 * import { SlidaFaction, useSlidaFaction } from '@slidafaction/vue';
 * import 'slidafaction/styles.css';
 * ```
 *
 * `slidafaction` and `vue` are peers: the engine stays a single instance,
 * whichever bundler, Vite app or Nuxt build loads this package.
 */

import type { App, Plugin } from 'vue';
import { SlidaFaction } from './SlidaFaction.js';

export const VERSION = '1.0.0';

export { SlidaFaction, slidaFactionProps, type SlidaFactionEmits } from './SlidaFaction.js';
export { useSlidaFaction } from './useSlidaFaction.js';
export { FLOW_EVENT_NAMES } from './events.js';

export type {
  CustomSlot,
  FlowEventHandlers,
  SlidaFactionControls,
  SlidaFactionSlotApi,
  UseSlidaFactionOptions,
  UseSlidaFactionReturn,
} from './types.js';

/**
 * Registers `<SlidaFaction>` globally: `app.use(SlidaFactionVue)`.
 *
 * Named export only — the CJS build stays unambiguous for `require()`.
 */
export const SlidaFactionVue: Plugin<[{ name?: string }?]> = {
  install(app: App, options?: { name?: string }) {
    app.component(options?.name ?? 'SlidaFaction', SlidaFaction);
  },
};

/* Re-exported so apps need one import for the common types. */
export type {
  AutoplayOptions,
  BackdropStyle,
  Category,
  CloseReason,
  ComposeOptions,
  CoverSpec,
  CustomItem,
  CustomRenderContext,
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
  RenderLabels,
  RenderOptions,
  Selection,
  ShadowMode,
  ShadowOptions,
  SlideEventPayload,
  SnapMode,
  StoreKind,
  StoryFlowOptions,
  StoryItem,
  StoryFlow as StoryFlowInstance,
  TransitionMode,
  ViewabilityOptions,
} from 'slidafaction';
