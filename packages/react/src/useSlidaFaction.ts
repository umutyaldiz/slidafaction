import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createStoryFlow } from 'slidafaction';
import type {
  CloseReason,
  CustomRenderContext,
  FlowEventName,
  FlowEvents,
  FlowItem,
  OpenSource,
  SlideEventPayload,
  StoryFlow as CoreStoryFlow,
  StoryFlowOptions,
} from 'slidafaction';
import { FLOW_EVENT_NAMES, eventProp } from './events.js';
import {
  PATCH_OPTION_KEYS,
  createSlotElement,
  pickCoreOptions,
  signature,
  type PatchOptionKey,
} from './options.js';
import type {
  SlidaFactionState,
  UseSlidaFactionOptions,
  UseSlidaFactionResult,
} from './types.js';

const INITIAL_STATE: SlidaFactionState = {
  ready: false,
  index: -1,
  count: 0,
  item: null,
  isOpen: false,
  isPaused: false,
  selection: null,
  completed: false,
};

interface SlotPortal {
  key: string;
  container: HTMLElement;
  ctx: CustomRenderContext;
}

function reduce(prev: SlidaFactionState, name: FlowEventName, payload: unknown): SlidaFactionState {
  switch (name) {
    case 'mount':
    case 'refresh':
      return { ...prev, ready: true, count: (payload as FlowEvents['mount']).count };
    case 'enter': {
      const { index, item } = payload as SlideEventPayload;
      return prev.index === index && prev.item === item ? prev : { ...prev, index, item };
    }
    case 'open':
      return prev.isOpen ? prev : { ...prev, isOpen: true };
    case 'close':
      return prev.isOpen ? { ...prev, isOpen: false } : prev;
    case 'pause':
      return prev.isPaused ? prev : { ...prev, isPaused: true };
    case 'resume':
      return prev.isPaused ? { ...prev, isPaused: false } : prev;
    case 'complete':
      return prev.completed ? prev : { ...prev, completed: true };
    case 'pickerSubmit':
    case 'selectionRestored':
      return { ...prev, selection: (payload as { selection: FlowEvents['selectionRestored']['selection'] }).selection };
    case 'destroy':
      return INITIAL_STATE;
    default:
      // `progress` and friends fire many times per scroll: no state, no renders.
      return prev;
  }
}

/**
 * Headless binding. Build the markup yourself and hand the container element
 * to `containerRef`; everything else — events, state, controls — comes back
 * from here.
 *
 * ```tsx
 * const { containerRef, index, count, next } = useSlidaFaction({ items, picker: false });
 * return <div ref={containerRef} style={{ height: '100dvh' }} />;
 * ```
 */
export function useSlidaFaction<T extends HTMLElement = HTMLDivElement>(
  options: UseSlidaFactionOptions,
): UseSlidaFactionResult<T> {
  const containerRef = useRef<T | null>(null);
  const flowRef = useRef<CoreStoryFlow | null>(null);
  const latest = useRef(options);
  const pending = useRef<SlotPortal[]>([]);
  const itemsSynced = useRef<FlowItem[] | null>(null);
  const patchSigs = useRef<Partial<Record<PatchOptionKey, string>>>({});
  const seq = useRef(0);

  const [state, setState] = useState<SlidaFactionState>(INITIAL_STATE);
  const [portals, setPortals] = useState<SlotPortal[]>([]);

  // Declared first, so the effects below always read this render's props.
  useEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    const opts = latest.current;
    const container = containerRef.current;

    /**
     * The core renders all slides in one go and only then emits `mount` /
     * `refresh`, so the slots collected during that pass are published as a
     * single batch — detached slots from the previous pass simply drop out.
     */
    const flush = (): void => {
      const next = pending.current;
      pending.current = [];
      setPortals(next);
    };

    const on: Record<string, (payload: unknown) => void> = {};
    for (const name of FLOW_EVENT_NAMES) {
      on[name] = (payload: unknown) => {
        if (name === 'mount' || name === 'refresh') flush();
        setState((prev) => reduce(prev, name, payload));
        const handler = latest.current[eventProp(name)] as unknown as
          | ((value: unknown) => void)
          | undefined;
        handler?.(payload);
      };
    }

    const renderCustom = (ctx: CustomRenderContext): HTMLElement | void => {
      if (!latest.current.renderCustom) return;
      const slot = createSlotElement();
      seq.current += 1;
      pending.current.push({ key: `${ctx.item.id}:${ctx.index}:${seq.current}`, container: slot, ctx });
      return slot;
    };

    const flow = createStoryFlow({
      ...pickCoreOptions(opts as unknown as Record<string, unknown>),
      items: opts.items,
      ...(container ? { target: container } : {}),
      render: { ...(opts.render ?? {}), renderCustom },
      on: on as unknown as StoryFlowOptions['on'],
    });

    flowRef.current = flow;
    itemsSynced.current = opts.items;
    patchSigs.current = {};
    for (const key of PATCH_OPTION_KEYS) patchSigs.current[key] = signature(opts[key]);

    setState((prev) => ({
      ...prev,
      ready: true,
      index: flow.storyEngine.activeIndex,
      count: flow.items.length,
      item: flow.storyEngine.currentItem() ?? null,
      isOpen: flow.isOverlayOpen,
      isPaused: flow.storyEngine.isPaused,
      selection: flow.currentSelection,
    }));

    return () => {
      flowRef.current = null;
      pending.current = [];
      itemsSynced.current = null;
      flow.destroy();
      setPortals([]);
    };
  }, []);

  // New items array -> rebuild the slides, keeping the flow alive.
  useEffect(() => {
    const flow = flowRef.current;
    if (!flow || itemsSynced.current === options.items) return;
    itemsSynced.current = options.items;
    flow.setItems(options.items);
  }, [options.items]);

  // Patchable options -> only the ones that really changed.
  useEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
    const patch: Record<string, unknown> = {};
    for (const key of PATCH_OPTION_KEYS) {
      const sig = signature(options[key]);
      if (patchSigs.current[key] === sig) continue;
      patchSigs.current[key] = sig;
      patch[key] = options[key];
    }
    if (Object.keys(patch).length > 0) {
      flow.setOptions(patch as Parameters<CoreStoryFlow['setOptions']>[0]);
    }
  });

  const open = useCallback((from?: OpenSource) => flowRef.current?.open(from), []);
  const close = useCallback((reason?: CloseReason) => flowRef.current?.close(reason), []);
  const next = useCallback(() => flowRef.current?.next(), []);
  const prev = useCallback(() => flowRef.current?.prev(), []);
  const goTo = useCallback((index: number) => flowRef.current?.goTo(index), []);
  const pause = useCallback(() => flowRef.current?.pause(), []);
  const resume = useCallback(() => flowRef.current?.resume(), []);
  const openPicker = useCallback((reason?: string) => flowRef.current?.openPicker(reason), []);
  const closePicker = useCallback(() => flowRef.current?.closePicker(), []);

  const render = options.renderCustom;
  const customSlides =
    render && portals.length > 0
      ? portals.map((slot) => createPortal(render(slot.ctx), slot.container, slot.key))
      : null;

  return {
    ...state,
    containerRef,
    customSlides,
    flow: flowRef.current,
    open,
    close,
    next,
    prev,
    goTo,
    pause,
    resume,
    openPicker,
    closePicker,
  };
}
