import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useSlidaFaction } from './useSlidaFaction.js';
import type { SlidaFactionApi, SlidaFactionHandle, SlidaFactionProps, SlidaFactionState } from './types.js';

function stateOf(api: SlidaFactionApi): SlidaFactionState {
  return {
    ready: api.ready,
    index: api.index,
    count: api.count,
    item: api.item,
    isOpen: api.isOpen,
    isPaused: api.isPaused,
    selection: api.selection,
    completed: api.completed,
  };
}

/**
 * Mounts a slidafaction flow.
 *
 * ```tsx
 * 'use client';
 * import { SlidaFaction } from '@slidafaction/react';
 * import 'slidafaction/styles.css';
 *
 * <SlidaFaction
 *   items={items}
 *   locale="tr"
 *   launcher={{ variant: 'card', title: 'Günün özeti' }}
 *   onCtaClick={({ href }) => router.push(href!)}
 * />
 * ```
 *
 * The container element belongs to the core: it is left empty for React, and
 * `children` render as its sibling — which is where your own launcher or
 * controls go. As a function, `children` receives the live state and controls.
 *
 * Structural options (`mode`, `launcher`, `overlay`, `picker`, `locale`, …)
 * are read when the flow is built. Change them behind a `key` to rebuild.
 * `items` and `effects` / `autoplay` / `snap` / `progress` / `viewability` /
 * `keyboard` are applied to the live flow as they change.
 */
export const SlidaFaction = forwardRef<SlidaFactionHandle, SlidaFactionProps>(function SlidaFaction(
  { className, style, id, containerProps, children, ...options },
  ref,
) {
  const { containerRef, customSlides, ...api } = useSlidaFaction<HTMLDivElement>(options);
  const apiRef = useRef(api);

  useEffect(() => {
    apiRef.current = api;
  });

  useImperativeHandle(
    ref,
    (): SlidaFactionHandle => ({
      open: (from) => apiRef.current.open(from),
      close: (reason) => apiRef.current.close(reason),
      next: () => apiRef.current.next(),
      prev: () => apiRef.current.prev(),
      goTo: (index) => apiRef.current.goTo(index),
      pause: () => apiRef.current.pause(),
      resume: () => apiRef.current.resume(),
      openPicker: (reason) => apiRef.current.openPicker(reason),
      closePicker: () => apiRef.current.closePicker(),
      get flow() {
        return apiRef.current.flow;
      },
      getState: () => stateOf(apiRef.current),
    }),
    [],
  );

  return (
    <>
      <div
        {...containerProps}
        ref={containerRef}
        className={className}
        style={style}
        id={id}
        data-sf-host=""
      />
      {typeof children === 'function' ? children(api) : children}
      {customSlides}
    </>
  );
});
