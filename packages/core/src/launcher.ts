import { ARROW_SVG, el, escapeHtml, resolveTarget } from './dom.js';
import { readingSeconds } from './time.js';
import type {
  CoverSpec,
  FlowItem,
  LauncherContext,
  LauncherOptions,
  LauncherPreviewOptions,
  Selection,
  StoryItem,
} from './types.js';
import { isCustom } from './types.js';

export interface LauncherState {
  count: number;
  readSeconds: number;
  seen: boolean;
  selection: Selection | null;
}

export interface LauncherHandle {
  readonly element: HTMLElement;
  /** Refresh counts, subtitle and preview covers. */
  update(items: FlowItem[], state: LauncherState): void;
  setSeen(seen: boolean): void;
  destroy(): void;
}

const DEFAULT_PREVIEW: Required<Omit<LauncherPreviewOptions, 'mode'>> & {
  mode: NonNullable<LauncherPreviewOptions['mode']>;
} = {
  mode: 'marquee',
  blur: 3,
  speed: 28,
  limit: 8,
  showTitles: false,
  pauseOnHover: true,
  scrim: 0.52,
};

function coversOf(items: FlowItem[], limit: number): CoverSpec[] {
  const covers: CoverSpec[] = [];
  for (const item of items) {
    if (isCustom(item)) continue;
    const cover = (item as StoryItem).cover;
    if (cover && (cover.src || cover.background || cover.placeholder)) covers.push(cover);
    if (covers.length >= limit) break;
  }
  return covers;
}

function titlesOf(items: FlowItem[], limit: number): string[] {
  const titles: string[] = [];
  for (const item of items) {
    if (isCustom(item)) continue;
    titles.push((item as StoryItem).title);
    if (titles.length >= limit) break;
  }
  return titles;
}

function tileBackground(cover: CoverSpec): string {
  if (cover.src) return `center / cover no-repeat url("${cover.src}")`;
  return cover.background ?? cover.placeholder ?? '#141b23';
}

function buildPreview(
  items: FlowItem[],
  preview: typeof DEFAULT_PREVIEW,
): HTMLElement | null {
  if (preview.mode === 'off') return null;
  const covers = coversOf(items, preview.limit);
  const titles = preview.showTitles || preview.mode === 'ticker' ? titlesOf(items, preview.limit) : [];
  if (!covers.length && !titles.length) return null;

  const wrap = el('div', 'sf-lp');
  wrap.dataset.sfMode = preview.mode;
  wrap.style.setProperty('--sf-lp-blur', `${preview.blur}px`);
  wrap.style.setProperty('--sf-lp-speed', `${preview.speed}s`);
  wrap.style.setProperty('--sf-lp-scrim', `${preview.scrim}`);
  wrap.style.setProperty('--sf-lp-count', `${Math.max(1, covers.length)}`);
  wrap.setAttribute('aria-hidden', 'true');

  if (covers.length) {
    const track = el('div', 'sf-lp-track');
    // The marquee loops by translating -50%, so the tiles are listed twice.
    const sequence = preview.mode === 'marquee' ? [...covers, ...covers] : covers;
    sequence.forEach((cover, index) => {
      const tile = el('div', 'sf-lp-tile');
      tile.style.background = tileBackground(cover);
      tile.style.setProperty('--sf-i', `${index % covers.length}`);
      track.appendChild(tile);
    });
    wrap.appendChild(track);
  }

  if (titles.length) {
    const ticker = el('div', 'sf-lp-titles');
    const list = el('ul');
    [...titles, ...titles].forEach((title) => {
      list.appendChild(el('li', undefined, escapeHtml(title)));
    });
    ticker.appendChild(list);
    wrap.appendChild(ticker);
  }
  return wrap;
}

export interface CreateLauncherOptions extends LauncherOptions {
  items: FlowItem[];
  state: LauncherState;
  onOpen: () => void;
  /** Used when `subtitle` is not supplied. */
  subtitleFallback?: (state: LauncherState) => string;
}

/**
 * The banner, button or ring that opens the flow. Its preview layer is built
 * from the stories' own covers, so it stays in sync with the content.
 */
export function createLauncher(opts: CreateLauncherOptions): LauncherHandle {
  const variant = opts.variant ?? 'bar';
  const preview = { ...DEFAULT_PREVIEW, ...(opts.preview ?? {}) };
  if (opts.preview?.mode === 'ticker' && opts.preview.showTitles === undefined) {
    preview.showTitles = true;
  }

  const state: LauncherState = { ...opts.state };
  let items = opts.items;
  const cleanups: (() => void)[] = [];

  const context = (): LauncherContext => ({
    count: state.count,
    readSeconds: state.readSeconds,
    seen: state.seen,
    selection: state.selection,
    open: opts.onOpen,
  });

  const subtitleText = (): string => {
    if (typeof opts.subtitle === 'function') return opts.subtitle(context());
    if (typeof opts.subtitle === 'string') return opts.subtitle;
    return opts.subtitleFallback?.(state) ?? '';
  };

  /* ----- custom renderer: the caller owns the markup ----- */
  if (opts.render) {
    const custom = opts.render(context());
    custom.addEventListener('click', opts.onOpen);
    cleanups.push(() => custom.removeEventListener('click', opts.onOpen));
    if (opts.target) resolveTarget(opts.target, 'launcher').appendChild(custom);
    return {
      element: custom,
      update(nextItems, nextState) {
        items = nextItems;
        Object.assign(state, nextState);
      },
      setSeen(seen) {
        state.seen = seen;
        custom.dataset.sfSeen = seen ? '1' : '0';
      },
      destroy() {
        for (const cleanup of cleanups.splice(0)) cleanup();
        custom.remove();
      },
    };
  }

  /* ----- built-in markup ----- */
  const root = el('button', `sf-launcher${opts.className ? ` ${opts.className}` : ''}`);
  root.setAttribute('part', 'launcher');
  root.type = 'button';
  root.dataset.sfVariant = variant;
  root.dataset.sfAttention = opts.attention ?? 'subtle';
  root.dataset.sfSeen = state.seen ? '1' : '0';
  if (preview.pauseOnHover) root.dataset.sfPauseHover = '1';
  root.setAttribute('aria-label', opts.ariaLabel ?? opts.title ?? 'Open stories');
  root.setAttribute('aria-haspopup', 'dialog');

  let previewEl = buildPreview(items, preview);
  if (previewEl) root.appendChild(previewEl);

  const inner = el('div', 'sf-launcher-inner');

  const thumb = opts.cover ?? coversOf(items, 1)[0];
  if ((variant === 'ring' || variant === 'bar' || variant === 'card') && thumb) {
    const ring = el('div', 'sf-ring');
    const ringInner = el('div', 'sf-ring-inner');
    if (thumb.src) {
      const img = el('img');
      img.src = thumb.src;
      img.alt = '';
      img.decoding = 'async';
      img.loading = 'lazy';
      ringInner.appendChild(img);
    } else if (thumb.background || thumb.placeholder) {
      ringInner.style.background = thumb.background ?? thumb.placeholder ?? '';
    }
    ring.appendChild(ringInner);
    inner.appendChild(ring);
  }

  const text = el('div', 'sf-launcher-text');
  const title = el('span', 'sf-launcher-title');
  const titleLabel = el('span', undefined, escapeHtml(opts.title ?? 'Stories'));
  title.appendChild(titleLabel);
  if (opts.badge) title.appendChild(el('span', 'sf-launcher-badge', escapeHtml(opts.badge)));
  text.appendChild(title);

  const sub = el('span', 'sf-launcher-sub', escapeHtml(subtitleText()));
  if (!sub.textContent) sub.hidden = true;
  text.appendChild(sub);
  inner.appendChild(text);

  if (variant !== 'ring') inner.appendChild(el('span', 'sf-launcher-go', ARROW_SVG));
  root.appendChild(inner);

  const onClick = (event: Event) => {
    event.preventDefault();
    opts.onOpen();
  };
  root.addEventListener('click', onClick);
  cleanups.push(() => root.removeEventListener('click', onClick));

  if (opts.target) resolveTarget(opts.target, 'launcher').appendChild(root);

  return {
    element: root,
    update(nextItems, nextState) {
      items = nextItems;
      Object.assign(state, nextState);
      const nextSub = subtitleText();
      sub.textContent = nextSub;
      sub.hidden = !nextSub;
      root.dataset.sfSeen = state.seen ? '1' : '0';

      const rebuilt = buildPreview(items, preview);
      if (previewEl && rebuilt) {
        root.replaceChild(rebuilt, previewEl);
        previewEl = rebuilt;
      } else if (rebuilt) {
        root.insertBefore(rebuilt, root.firstChild);
        previewEl = rebuilt;
      } else if (previewEl) {
        previewEl.remove();
        previewEl = null;
      }
    },
    setSeen(seen) {
      state.seen = seen;
      root.dataset.sfSeen = seen ? '1' : '0';
    },
    destroy() {
      for (const cleanup of cleanups.splice(0)) cleanup();
      root.remove();
    },
  };
}

/** Count + reading time of the stories behind a launcher. */
export function launcherStateOf(items: FlowItem[], seen: boolean, selection: Selection | null): LauncherState {
  const stories = items.filter((item) => !isCustom(item));
  return {
    count: stories.length,
    readSeconds: stories.reduce((sum, item) => sum + readingSeconds(item), 0),
    seen,
    selection,
  };
}
