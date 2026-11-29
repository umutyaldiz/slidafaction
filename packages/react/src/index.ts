/**
 * @slidafaction/react — React bindings for the slidafaction story engine.
 *
 * ```tsx
 * import { SlidaFaction, useSlidaFaction } from '@slidafaction/react';
 * import 'slidafaction/styles.css';
 * ```
 *
 * `slidafaction`, `react` and `react-dom` are peers: the engine stays a single
 * instance, whichever bundler or framework loads this package.
 */

export const VERSION = '1.0.0';

export { SlidaFaction } from './SlidaFaction.js';
export { useSlidaFaction } from './useSlidaFaction.js';
export { FLOW_EVENT_NAMES, eventProp } from './events.js';

export type {
  FlowEventProps,
  SlidaFactionApi,
  SlidaFactionControls,
  SlidaFactionHandle,
  SlidaFactionProps,
  SlidaFactionState,
  UseSlidaFactionOptions,
  UseSlidaFactionResult,
} from './types.js';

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
