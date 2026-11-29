import type { StoreKind } from './types.js';
import { isBrowser } from './utils.js';

export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  /** False when the backing store refused to work (private mode, blocked). */
  readonly available: boolean;
  readonly kind: StoreKind;
}

function memoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    kind: 'memory',
    available: true,
    get: (key) => (map.has(key) ? (map.get(key) as string) : null),
    set: (key, value) => void map.set(key, value),
    remove: (key) => void map.delete(key),
  };
}

/**
 * Wraps `localStorage`/`sessionStorage` so that a blocked or full store never
 * throws into the flow; it degrades to an in-memory store instead.
 */
export function createStore(kind: StoreKind = 'local'): KeyValueStore {
  if (kind === 'memory' || !isBrowser()) return memoryStore();

  let backing: Storage | null = null;
  try {
    backing = kind === 'session' ? window.sessionStorage : window.localStorage;
    const probe = '__sf_probe__';
    backing.setItem(probe, '1');
    backing.removeItem(probe);
  } catch {
    return { ...memoryStore(), available: false, kind };
  }
  const store = backing;

  return {
    kind,
    available: true,
    get(key) {
      try {
        return store.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        store.setItem(key, value);
      } catch {
        /* quota or privacy mode — selection simply is not remembered */
      }
    },
    remove(key) {
      try {
        store.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

export interface StoredEnvelope<T> {
  v: number;
  t: number;
  data: T;
}

export function readJson<T>(
  store: KeyValueStore,
  key: string,
  opts: { version?: number; maxAge?: number } = {},
): T | null {
  const raw = store.get(key);
  if (!raw) return null;
  let parsed: StoredEnvelope<T>;
  try {
    parsed = JSON.parse(raw) as StoredEnvelope<T>;
  } catch {
    store.remove(key);
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || !('data' in parsed)) {
    store.remove(key);
    return null;
  }
  if (opts.version !== undefined && parsed.v !== opts.version) {
    store.remove(key);
    return null;
  }
  if (opts.maxAge !== undefined && Number.isFinite(parsed.t) && Date.now() - parsed.t > opts.maxAge) {
    store.remove(key);
    return null;
  }
  return parsed.data;
}

export function writeJson<T>(
  store: KeyValueStore,
  key: string,
  data: T,
  opts: { version?: number } = {},
): void {
  const envelope: StoredEnvelope<T> = { v: opts.version ?? 1, t: Date.now(), data };
  store.set(key, JSON.stringify(envelope));
}
