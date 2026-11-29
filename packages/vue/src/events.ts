import type { FlowEventName } from 'slidafaction';

/**
 * The single source of truth for the event list.
 *
 * `Record<FlowEventName, true>` makes the compiler fail here — and only here —
 * when the core gains or renames an event, so the component's `emits` can never
 * drift away from `FlowEvents`.
 */
const FLOW_EVENTS: Record<FlowEventName, true> = {
  mount: true,
  refresh: true,
  destroy: true,
  enter: true,
  exit: true,
  progress: true,
  viewable: true,
  complete: true,
  ctaClick: true,
  skip: true,
  pause: true,
  resume: true,
  pickerOpen: true,
  pickerSubmit: true,
  selectionRestored: true,
  open: true,
  close: true,
  seen: true,
  configChange: true,
  error: true,
};

export const FLOW_EVENT_NAMES = Object.keys(FLOW_EVENTS) as FlowEventName[];
