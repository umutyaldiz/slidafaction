import type { MaybeRefOrGetter, Ref, ShallowRef } from 'vue';
import type {
  CloseReason,
  CustomRenderContext,
  FlowEventName,
  FlowEvents,
  FlowItem,
  OpenSource,
  RenderOptions,
  Selection,
  StoryFlow as CoreStoryFlow,
  StoryFlowOptions,
} from 'slidafaction';

/** `{ enter: (payload) => …, ctaClick: (payload) => … }` */
export type FlowEventHandlers = {
  [K in FlowEventName]?: (payload: FlowEvents[K]) => void;
};

export interface UseSlidaFactionOptions
  extends Omit<StoryFlowOptions, 'items' | 'target' | 'render' | 'on'> {
  /** A ref, a getter or a plain array. Replacing it rebuilds the slides. */
  items: MaybeRefOrGetter<FlowItem[]>;
  /**
   * Where to mount. Defaults to the element bound to the returned `container`
   * ref, which is what a component template normally does.
   */
  target?: MaybeRefOrGetter<HTMLElement | string | null | undefined>;
  render?: Omit<RenderOptions, 'renderCustom'>;
  /**
   * Collect a Teleport target for every custom (interstitial) screen, so Vue
   * can render its body. `<SlidaFaction>` turns this on when a `custom` slot
   * exists.
   */
  customSlots?: boolean;
  on?: FlowEventHandlers;
}

/** One custom screen waiting for Vue markup. */
export interface CustomSlot {
  key: string;
  /** Teleport target inside the slide. */
  container: HTMLElement;
  ctx: CustomRenderContext;
}

export interface SlidaFactionControls {
  open: (from?: OpenSource) => void;
  close: (reason?: CloseReason) => void;
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
  pause: () => void;
  resume: () => void;
  openPicker: (reason?: string) => void;
  closePicker: () => void;
}

export interface UseSlidaFactionReturn extends SlidaFactionControls {
  /** Bind to the element the flow mounts into (inline) or the launcher host. */
  container: ShallowRef<HTMLElement | null>;
  /** The core instance, or `null` before mount / after unmount. */
  flow: ShallowRef<CoreStoryFlow | null>;
  ready: Ref<boolean>;
  /** Active slide index, `-1` before the first slide is resolved. */
  index: Ref<number>;
  /** Slide count (stories + injected screens). */
  count: Ref<number>;
  item: ShallowRef<FlowItem | null>;
  /** Inline flows are always open; overlay flows follow the overlay. */
  isOpen: Ref<boolean>;
  isPaused: Ref<boolean>;
  selection: ShallowRef<Selection | null>;
  /** True once the viewer reached the last slide. */
  completed: Ref<boolean>;
  customSlots: ShallowRef<CustomSlot[]>;
  /** Tears the flow down. Called for you when the component unmounts. */
  destroy: () => void;
}

/** What the default slot receives, and what a template ref exposes. */
export interface SlidaFactionSlotApi extends SlidaFactionControls {
  ready: boolean;
  index: number;
  count: number;
  item: FlowItem | null;
  isOpen: boolean;
  isPaused: boolean;
  selection: Selection | null;
  completed: boolean;
  flow: CoreStoryFlow | null;
}
