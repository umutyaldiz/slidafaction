import type { FlowEventHandler, FlowEventName, FlowEvents } from './types.js';

type HandlerSet = Set<(payload: unknown) => void>;

/**
 * Tiny typed event emitter. Handlers never throw into the engine: a failing
 * listener is reported through the `error` event instead.
 */
export class Emitter {
  private map = new Map<FlowEventName, HandlerSet>();
  private anyHandlers = new Set<(name: FlowEventName, payload: unknown) => void>();

  on<K extends FlowEventName>(name: K, handler: FlowEventHandler<K>): () => void {
    let set = this.map.get(name);
    if (!set) {
      set = new Set();
      this.map.set(name, set);
    }
    set.add(handler as (payload: unknown) => void);
    return () => this.off(name, handler);
  }

  once<K extends FlowEventName>(name: K, handler: FlowEventHandler<K>): () => void {
    const off = this.on(name, ((payload: FlowEvents[K]) => {
      off();
      handler(payload);
    }) as FlowEventHandler<K>);
    return off;
  }

  off<K extends FlowEventName>(name: K, handler: FlowEventHandler<K>): void {
    this.map.get(name)?.delete(handler as (payload: unknown) => void);
  }

  /** Listen to every event. Useful for logging and analytics bridges. */
  onAny(handler: (name: FlowEventName, payload: unknown) => void): () => void {
    this.anyHandlers.add(handler);
    return () => {
      this.anyHandlers.delete(handler);
    };
  }

  emit<K extends FlowEventName>(name: K, payload: FlowEvents[K]): void {
    const set = this.map.get(name);
    if (set) {
      for (const handler of [...set]) {
        try {
          handler(payload);
        } catch (error) {
          this.reportListenerError(name, error);
        }
      }
    }
    for (const handler of [...this.anyHandlers]) {
      try {
        handler(name, payload);
      } catch (error) {
        this.reportListenerError(name, error);
      }
    }
  }

  clear(): void {
    this.map.clear();
    this.anyHandlers.clear();
  }

  private reportListenerError(name: FlowEventName, error: unknown): void {
    if (name === 'error') {
      // Avoid recursion when the error handler itself throws.
      if (typeof console !== 'undefined') console.error('[slidafaction] error handler threw', error);
      return;
    }
    // A listener that nobody watches must not fail silently: without this, a
    // bug inside a handler (or a recursive emit) disappears into the catch.
    if (!this.map.get('error')?.size && typeof console !== 'undefined') {
      console.error(`[slidafaction] listener for "${name}" threw`, error);
    }
    this.emit('error', { error, where: `listener:${name}` });
  }
}
