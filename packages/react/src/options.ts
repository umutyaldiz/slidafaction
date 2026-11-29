import type { StoryFlowOptions } from 'slidafaction';

/** Options the core reads once, when the flow is built. */
export type CoreOptionKey = keyof Omit<StoryFlowOptions, 'items' | 'target' | 'render' | 'on'>;

/** Options the core flow can patch at runtime, through `setOptions()`. */
export type PatchOptionKey = 'effects' | 'autoplay' | 'snap' | 'progress' | 'viewability' | 'keyboard';

const CORE_OPTIONS: Record<CoreOptionKey, true> = {
  mode: true,
  launcher: true,
  overlay: true,
  picker: true,
  shadow: true,
  effects: true,
  autoplay: true,
  snap: true,
  progress: true,
  hint: true,
  viewability: true,
  keyboard: true,
  reducedMotion: true,
  nativeTimeline: true,
  locale: true,
  labels: true,
  pickerLabels: true,
  composeOptions: true,
  seenKey: true,
  now: true,
};

export const CORE_OPTION_KEYS = Object.keys(CORE_OPTIONS) as CoreOptionKey[];

export const PATCH_OPTION_KEYS: PatchOptionKey[] = [
  'effects',
  'autoplay',
  'snap',
  'progress',
  'viewability',
  'keyboard',
];

/** Copies the keys the core knows about, leaving the binding's own props out. */
export function pickCoreOptions(source: Record<string, unknown>): Partial<StoryFlowOptions> {
  const out: Record<string, unknown> = {};
  for (const key of CORE_OPTION_KEYS) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out as Partial<StoryFlowOptions>;
}

/**
 * A cheap structural signature, so inline object literals (`effects={{…}}`)
 * do not patch — and rebuild — the flow on every single render.
 */
export function signature(value: unknown): string {
  if (value === undefined) return '\u0000undefined';
  if (value === null) return '\u0000null';
  if (typeof value === 'function') return '\u0000fn';
  if (typeof value !== 'object') return `${typeof value}:${String(value)}`;
  try {
    return JSON.stringify(value, (_key, nested) =>
      typeof nested === 'function' ? '\u0000fn' : nested,
    ) as string;
  } catch {
    return '\u0000unserializable';
  }
}

/** The slot a framework component renders its own markup into. */
export function createSlotElement(): HTMLElement {
  const slot = document.createElement('div');
  slot.className = 'sf-slot';
  // Fill the slide, but stay under the ad tag (z-index 5) and skip button (6).
  slot.style.cssText =
    'position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;min-height:0';
  return slot;
}
