import { Teleport, defineComponent, h, mergeProps, type PropType, type VNode } from 'vue';
import type {
  AutoplayOptions,
  ComposeOptions,
  EffectOptions,
  FlowEventName,
  FlowEvents,
  FlowItem,
  HintOptions,
  LauncherOptions,
  OverlayOptions,
  PickerLabels,
  PickerOptions,
  ProgressMode,
  RenderLabels,
  RenderOptions,
  ShadowMode,
  SnapMode,
  ViewabilityOptions,
} from 'slidafaction';
import { FLOW_EVENT_NAMES } from './events.js';
import { CORE_OPTION_KEYS } from './options.js';
import { useSlidaFaction } from './useSlidaFaction.js';
import type { FlowEventHandlers, SlidaFactionSlotApi, UseSlidaFactionOptions } from './types.js';

/** One emit per core event: `@enter`, `@cta-click`, `@picker-submit`, … */
export type SlidaFactionEmits = {
  [K in FlowEventName]: (payload: FlowEvents[K]) => void;
};

export const slidaFactionProps = {
  items: { type: Array as PropType<FlowItem[]>, required: true as const },
  mode: { type: String as PropType<'inline' | 'overlay'>, default: undefined },
  launcher: { type: [Object, Boolean] as PropType<LauncherOptions | false>, default: undefined },
  overlay: { type: Object as PropType<OverlayOptions>, default: undefined },
  picker: { type: [Object, Boolean] as PropType<PickerOptions | false>, default: undefined },
  shadow: { type: [Boolean, Object] as PropType<ShadowMode>, default: undefined },
  effects: { type: Object as PropType<Partial<EffectOptions>>, default: undefined },
  autoplay: { type: [Object, Boolean] as PropType<AutoplayOptions | false>, default: undefined },
  snap: { type: String as PropType<SnapMode>, default: undefined },
  progress: { type: String as PropType<ProgressMode>, default: undefined },
  hint: { type: [Boolean, Object] as PropType<boolean | HintOptions>, default: undefined },
  viewability: { type: Object as PropType<ViewabilityOptions>, default: undefined },
  keyboard: { type: Boolean, default: undefined },
  reducedMotion: { type: String as PropType<'auto' | 'ignore'>, default: undefined },
  nativeTimeline: { type: Boolean, default: undefined },
  locale: { type: String, default: undefined },
  labels: { type: Object as PropType<Partial<RenderLabels>>, default: undefined },
  pickerLabels: { type: Object as PropType<Partial<PickerLabels>>, default: undefined },
  render: { type: Object as PropType<Omit<RenderOptions, 'renderCustom'>>, default: undefined },
  composeOptions: { type: Object as PropType<ComposeOptions>, default: undefined },
  seenKey: { type: [String, Boolean] as PropType<string | false>, default: undefined },
  now: { type: Function as PropType<() => number>, default: undefined },
};

/**
 * Reads every option off `props`, so watchers inside the composable keep
 * tracking them instead of seeing a one-time copy.
 */
function bridgeOptions(
  props: Record<string, unknown>,
  on: FlowEventHandlers,
  hasCustomSlot: () => boolean,
): UseSlidaFactionOptions {
  const options: Record<string, unknown> = {};
  const define = (key: string, get: () => unknown): void => {
    Object.defineProperty(options, key, { get, enumerable: true });
  };
  for (const key of CORE_OPTION_KEYS) define(key, () => props[key]);
  define('items', () => props.items);
  define('render', () => props.render);
  define('customSlots', hasCustomSlot);
  define('on', () => on);
  return options as unknown as UseSlidaFactionOptions;
}

/**
 * Mounts a slidafaction flow.
 *
 * ```vue
 * <SlidaFaction
 *   :items="items"
 *   locale="tr"
 *   :launcher="{ variant: 'card', title: 'Günün özeti' }"
 *   style="height: 100dvh"
 *   @cta-click="({ href }) => router.push(href)"
 * >
 *   <template #custom="{ item }">
 *     <MyAd :slot-id="item.id" />
 *   </template>
 * </SlidaFaction>
 * ```
 *
 * The container element belongs to the core and stays empty for Vue; the
 * default slot renders beside it — the place for your own launcher or controls
 * — and receives the live state. A `custom` slot draws the body of custom
 * (interstitial) screens, teleported into the real slide.
 */
export const SlidaFaction = defineComponent({
  name: 'SlidaFaction',
  inheritAttrs: false,
  props: slidaFactionProps,
  // The runtime value is the plain name list; the cast only gives templates
  // the payload type of every event.
  emits: FLOW_EVENT_NAMES as unknown as SlidaFactionEmits,
  setup(props, { attrs, emit, expose, slots }) {
    const forward = emit as unknown as (name: string, payload: unknown) => void;
    const handlers: FlowEventHandlers = {};
    for (const name of FLOW_EVENT_NAMES) {
      (handlers as Record<string, (payload: unknown) => void>)[name] = (payload: unknown) =>
        forward(name, payload);
    }

    const api = useSlidaFaction(
      bridgeOptions(props as unknown as Record<string, unknown>, handlers, () =>
        Boolean(slots.custom),
      ),
    );

    expose({
      open: api.open,
      close: api.close,
      next: api.next,
      prev: api.prev,
      goTo: api.goTo,
      pause: api.pause,
      resume: api.resume,
      openPicker: api.openPicker,
      closePicker: api.closePicker,
      flow: api.flow,
      ready: api.ready,
      index: api.index,
      count: api.count,
      item: api.item,
      isOpen: api.isOpen,
      isPaused: api.isPaused,
      selection: api.selection,
      completed: api.completed,
    });

    const slotApi = (): SlidaFactionSlotApi => ({
      ready: api.ready.value,
      index: api.index.value,
      count: api.count.value,
      item: api.item.value,
      isOpen: api.isOpen.value,
      isPaused: api.isPaused.value,
      selection: api.selection.value,
      completed: api.completed.value,
      flow: api.flow.value,
      open: api.open,
      close: api.close,
      next: api.next,
      prev: api.prev,
      goTo: api.goTo,
      pause: api.pause,
      resume: api.resume,
      openPicker: api.openPicker,
      closePicker: api.closePicker,
    });

    return () => {
      const nodes: VNode[] = [
        h('div', mergeProps(attrs, { ref: api.container, 'data-sf-host': '' })),
      ];
      if (slots.default) nodes.push(...slots.default(slotApi()));
      if (slots.custom) {
        for (const slot of api.customSlots.value) {
          nodes.push(
            h(Teleport, { to: slot.container, key: slot.key }, slots.custom(slot.ctx)),
          );
        }
      }
      return nodes;
    };
  },
});
