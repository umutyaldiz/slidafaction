import type { CSSProperties, HTMLAttributes, ReactNode, RefObject } from 'react';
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

/**
 * One prop per core event: `enter` -> `onEnter`, `ctaClick` -> `onCtaClick`.
 * Payloads stay exactly the ones in `FlowEvents`.
 */
export type FlowEventProps = {
  [K in FlowEventName as `on${Capitalize<K>}`]?: (payload: FlowEvents[K]) => void;
};

export interface UseSlidaFactionOptions
  extends Omit<StoryFlowOptions, 'target' | 'render' | 'on'>,
    FlowEventProps {
  /** Renderer settings. `renderCustom` lives one level up, as a React prop. */
  render?: Omit<RenderOptions, 'renderCustom'>;
  /**
   * Draws the body of a custom (interstitial) screen with React. The node is
   * portalled into the real slide, so hooks, context and state all work.
   */
  renderCustom?: (ctx: CustomRenderContext) => ReactNode;
}

/** Live, re-rendering view of the flow. */
export interface SlidaFactionState {
  /** True once the core flow exists in the DOM. */
  ready: boolean;
  /** Active slide index, `-1` before the first slide is resolved. */
  index: number;
  /** Number of slides currently in the flow (stories + injected screens). */
  count: number;
  /** The active item, or `null`. */
  item: FlowItem | null;
  /** Inline flows are always open; overlay flows follow the overlay. */
  isOpen: boolean;
  isPaused: boolean;
  /** Current picker selection, or `null` when the picker is off. */
  selection: Selection | null;
  /** True once the viewer reached the last slide. */
  completed: boolean;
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
  /** Escape hatch: the core instance, or `null` before mount / after unmount. */
  flow: CoreStoryFlow | null;
}

export interface UseSlidaFactionResult<T extends HTMLElement = HTMLDivElement>
  extends SlidaFactionState,
    SlidaFactionControls {
  /** Attach to the element the flow mounts into (inline) or the launcher host. */
  containerRef: RefObject<T | null>;
  /** Render this anywhere: the portals for `renderCustom` screens. */
  customSlides: ReactNode;
}

/** What the `<SlidaFaction>` render prop and its imperative handle receive. */
export type SlidaFactionApi = SlidaFactionState & SlidaFactionControls;

export interface SlidaFactionHandle extends SlidaFactionControls {
  /** Current state snapshot; prefer the render prop for reactive reads. */
  getState: () => SlidaFactionState;
}

export interface SlidaFactionProps extends UseSlidaFactionOptions {
  className?: string;
  style?: CSSProperties;
  id?: string;
  /** Anything else for the container element (`aria-*`, `data-*`, …). */
  containerProps?: Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'id' | 'children'>;
  /**
   * Rendered as a sibling of the flow container — the place for your own
   * launcher or controls. As a function it receives the live state.
   */
  children?: ReactNode | ((api: SlidaFactionApi) => ReactNode);
}
