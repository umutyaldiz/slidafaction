import {
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  toValue,
  watch,
} from 'vue';
import { createStoryFlow } from 'slidafaction';
import type {
  CloseReason,
  CustomRenderContext,
  FlowEventName,
  FlowEvents,
  FlowItem,
  OpenSource,
  Selection,
  SlideEventPayload,
  StoryFlow as CoreStoryFlow,
  StoryFlowOptions,
} from 'slidafaction';
import { FLOW_EVENT_NAMES } from './events.js';
import {
  PATCH_OPTION_KEYS,
  createSlotElement,
  pickCoreOptions,
  signature,
  type PatchOptionKey,
} from './options.js';
import type { CustomSlot, UseSlidaFactionOptions, UseSlidaFactionReturn } from './types.js';

/**
 * Headless binding. Write the markup yourself, bind `container` to the element
 * the flow should live in, and read the refs.
 *
 * ```vue
 * <script setup lang="ts">
 * import { useSlidaFaction } from '@slidafaction/vue';
 * import 'slidafaction/styles.css';
 *
 * const { container, index, count, next } = useSlidaFaction({ items, picker: false });
 * </script>
 *
 * <template><div ref="container" style="height: 100dvh" /></template>
 * ```
 *
 * Structural options (`mode`, `launcher`, `overlay`, `picker`, `locale`, …) are
 * read when the flow is built; `items` and the `effects` / `autoplay` / `snap` /
 * `progress` / `viewability` / `keyboard` group are applied as they change, as
 * long as the options object is reactive (component `props`, `reactive()`, or
 * refs and getters for `items`).
 */
export function useSlidaFaction(options: UseSlidaFactionOptions): UseSlidaFactionReturn {
  const container = shallowRef<HTMLElement | null>(null);
  const flow = shallowRef<CoreStoryFlow | null>(null);
  const ready = ref(false);
  const index = ref(-1);
  const count = ref(0);
  const item = shallowRef<FlowItem | null>(null);
  const isOpen = ref(false);
  const isPaused = ref(false);
  const selection = shallowRef<Selection | null>(null);
  const completed = ref(false);
  const customSlots = shallowRef<CustomSlot[]>([]);

  let pending: CustomSlot[] = [];
  let itemsSynced: FlowItem[] | null = null;
  let patchSigs: Partial<Record<PatchOptionKey, string>> = {};
  let stops: (() => void)[] = [];
  let seq = 0;

  /**
   * The core renders every slide in one pass and only then emits `mount` /
   * `refresh`, so the slots collected during that pass are published as one
   * batch; the detached ones from the previous pass simply fall away.
   */
  function flush(): void {
    customSlots.value = pending;
    pending = [];
  }

  function apply(name: FlowEventName, payload: unknown): void {
    switch (name) {
      case 'mount':
      case 'refresh':
        ready.value = true;
        count.value = (payload as FlowEvents['mount']).count;
        break;
      case 'enter': {
        const event = payload as SlideEventPayload;
        index.value = event.index;
        item.value = event.item;
        break;
      }
      case 'open':
        isOpen.value = true;
        break;
      case 'close':
        isOpen.value = false;
        break;
      case 'pause':
        isPaused.value = true;
        break;
      case 'resume':
        isPaused.value = false;
        break;
      case 'complete':
        completed.value = true;
        break;
      case 'pickerSubmit':
      case 'selectionRestored':
        selection.value = (payload as { selection: Selection }).selection;
        break;
      default:
        // `progress` and friends fire on every frame: nothing reactive here.
        break;
    }
  }

  function start(): void {
    if (flow.value) return;
    const items = toValue(options.items);
    const target = toValue(options.target) ?? container.value ?? undefined;

    const on: Record<string, (payload: unknown) => void> = {};
    for (const name of FLOW_EVENT_NAMES) {
      on[name] = (payload: unknown) => {
        if (name === 'mount' || name === 'refresh') flush();
        apply(name, payload);
        const handler = options.on?.[name] as ((value: unknown) => void) | undefined;
        handler?.(payload);
      };
    }

    const renderCustom = (ctx: CustomRenderContext): HTMLElement | void => {
      if (!options.customSlots) return;
      const slot = createSlotElement();
      seq += 1;
      pending.push({ key: `${ctx.item.id}:${ctx.index}:${seq}`, container: slot, ctx });
      return slot;
    };

    const created = createStoryFlow({
      ...pickCoreOptions(options as unknown as Record<string, unknown>),
      items,
      ...(target ? { target } : {}),
      render: { ...(options.render ?? {}), renderCustom },
      on: on as unknown as StoryFlowOptions['on'],
    });

    flow.value = created;
    itemsSynced = items;
    patchSigs = {};
    for (const key of PATCH_OPTION_KEYS) patchSigs[key] = signature(options[key]);

    ready.value = true;
    index.value = created.storyEngine.activeIndex;
    count.value = created.items.length;
    item.value = created.storyEngine.currentItem() ?? null;
    isOpen.value = created.isOverlayOpen;
    isPaused.value = created.storyEngine.isPaused;
    selection.value = created.currentSelection;

    stops.push(
      watch(
        () => toValue(options.items),
        (next) => {
          if (!flow.value || next === itemsSynced) return;
          itemsSynced = next;
          flow.value.setItems(next);
        },
      ),
      watch(
        () => PATCH_OPTION_KEYS.map((key) => signature(options[key])).join('\u0000'),
        () => {
          if (!flow.value) return;
          const patch: Record<string, unknown> = {};
          for (const key of PATCH_OPTION_KEYS) {
            const sig = signature(options[key]);
            if (patchSigs[key] === sig) continue;
            patchSigs[key] = sig;
            patch[key] = options[key];
          }
          if (Object.keys(patch).length > 0) {
            flow.value.setOptions(patch as Parameters<CoreStoryFlow['setOptions']>[0]);
          }
        },
      ),
    );
  }

  function destroy(): void {
    for (const stop of stops.splice(0)) stop();
    const current = flow.value;
    flow.value = null;
    pending = [];
    itemsSynced = null;
    customSlots.value = [];
    ready.value = false;
    current?.destroy();
  }

  if (getCurrentInstance()) {
    onMounted(start);
    onBeforeUnmount(destroy);
  } else {
    // Used outside a component: nothing will mount the container for us, so
    // the caller has to pass `target` and call `destroy()` when done.
    start();
  }

  return {
    container,
    flow,
    ready,
    index,
    count,
    item,
    isOpen,
    isPaused,
    selection,
    completed,
    customSlots,
    destroy,
    open: (from?: OpenSource) => flow.value?.open(from),
    close: (reason?: CloseReason) => flow.value?.close(reason),
    next: () => flow.value?.next(),
    prev: () => flow.value?.prev(),
    goTo: (target: number) => flow.value?.goTo(target),
    pause: () => flow.value?.pause(),
    resume: () => flow.value?.resume(),
    openPicker: (reason?: string) => flow.value?.openPicker(reason),
    closePicker: () => flow.value?.closePicker(),
  };
}
