import { categoryOf } from './picker.js';
import { clockTime, formatDuration, readingSeconds, relativeTime } from './time.js';
import type { CoverSpec, CustomItem, FlowItem, ProgressMode, StoryItem } from './types.js';
import { isCustom } from './types.js';

export interface RenderLabels {
  readMore: string;
  /** Short nudge telling the viewer the flow scrolls. */
  hint: string;
  minute: string;
  second: string;
  ad: string;
  skip: string;
  reopen: string;
  close: string;
}

export const DEFAULT_RENDER_LABELS: RenderLabels = {
  readMore: 'Read the full story',
  hint: 'Scroll to continue',
  minute: 'min',
  second: 'sec',
  ad: 'Ad',
  skip: 'Skip',
  reopen: 'Change selection',
  close: 'Close',
};

export const TR_RENDER_LABELS: RenderLabels = {
  readMore: 'Haberin tamamı',
  hint: 'Kaydırarak ilerle',
  minute: 'dk',
  second: 'sn',
  ad: 'Reklam',
  skip: 'Atla',
  reopen: 'Seçimi değiştir',
  close: 'Kapat',
};

export interface CustomRenderContext {
  index: number;
  item: CustomItem;
  /** The slide element, so a renderer can attach its own listeners. */
  slide: HTMLElement;
}

export interface RenderOptions {
  labels?: Partial<RenderLabels>;
  locale?: string;
  /** Fixed clock for tests and SSR snapshots. */
  now?: number;
  /** Show the relative publish time. Default: true. */
  showTime?: boolean;
  /** Show the clock time next to it. Default: true. */
  showClock?: boolean;
  /** Show the estimated reading time. Default: true. */
  showReadTime?: boolean;
  /** Draw the "Ad" marker on custom screens. Default: true. */
  showAdLabel?: boolean;
  /** Render the body of a custom screen. Return an element or an HTML string. */
  renderCustom?: (ctx: CustomRenderContext) => HTMLElement | string | void;
  /** Extra class names for every slide. */
  slideClass?: string;
}

export const ARROW_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7"/></svg>';

export const CHEVRON_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7l5 5 5-5M7 13l5 5 5-5"/></svg>';

export const CLOSE_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

export const FILTER_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  html?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

export function escapeHtml(value: unknown): string {
  return String(value).replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

function labelsOf(opts: RenderOptions): RenderLabels {
  return { ...DEFAULT_RENDER_LABELS, ...(opts.labels ?? {}) };
}

/* -------------------------------------------------------------- cover */

export function renderCover(cover: CoverSpec | undefined): HTMLElement {
  const wrap = el('div', 'sf-cover');
  wrap.setAttribute('part', 'cover');
  if (cover?.src) {
    const img = el('img', 'sf-cover-media');
    img.decoding = 'async';
    img.loading = 'lazy';
    img.src = cover.src;
    img.alt = cover.alt ?? '';
    if (cover.alt === undefined || cover.alt === '') img.setAttribute('role', 'presentation');
    if (cover.width) img.width = cover.width;
    if (cover.height) img.height = cover.height;
    if (cover.focus) wrap.style.setProperty('--sf-focus', cover.focus);
    if (cover.placeholder) {
      img.style.background = cover.placeholder.startsWith('data:')
        ? `center / cover no-repeat url("${cover.placeholder}")`
        : cover.placeholder;
    }
    wrap.appendChild(img);
    return wrap;
  }
  const fallback = el('div', 'sf-cover-fallback');
  if (cover?.background) fallback.style.setProperty('--sf-cover-bg', cover.background);
  else if (cover?.placeholder) fallback.style.setProperty('--sf-cover-bg', cover.placeholder);
  wrap.appendChild(fallback);
  return wrap;
}

/* -------------------------------------------------------------- slides */

export function renderStorySlide(item: StoryItem, index: number, opts: RenderOptions = {}): HTMLElement {
  const labels = labelsOf(opts);
  const slide = el('article', `sf-slide${opts.slideClass ? ` ${opts.slideClass}` : ''}`);
  slide.setAttribute('data-sf-slide', '');
  slide.setAttribute('part', 'slide');
  slide.dataset.sfIndex = `${index}`;
  slide.dataset.sfId = item.id;
  slide.dataset.sfKind = 'story';
  slide.setAttribute('aria-roledescription', 'story');
  slide.setAttribute('aria-label', item.title);

  slide.appendChild(renderCover(item.cover));
  slide.appendChild(el('div', 'sf-scrim'));

  const body = el('div', 'sf-body');

  const category = categoryOf(item);
  const timeParts: string[] = [];
  if ((opts.showTime ?? true) && item.publishedAt !== undefined) {
    timeParts.push(relativeTime(item.publishedAt, { now: opts.now, locale: opts.locale }));
  }
  if ((opts.showClock ?? true) && item.publishedAt !== undefined) {
    timeParts.push(clockTime(item.publishedAt, { locale: opts.locale }));
  }
  if (category || timeParts.length) {
    const meta = el('div', 'sf-meta sf-px');
    if (category) meta.appendChild(el('span', 'sf-cat', escapeHtml(category.label)));
    if (timeParts.length) {
      const time = el('time', 'sf-time', escapeHtml(timeParts.filter(Boolean).join(' · ')));
      const date = item.publishedAt ? new Date(item.publishedAt) : null;
      if (date && !Number.isNaN(date.getTime())) time.dateTime = date.toISOString();
      meta.appendChild(time);
    }
    body.appendChild(meta);
  }

  body.appendChild(el('h2', 'sf-title sf-px', escapeHtml(item.title)));
  if (item.spot) body.appendChild(el('p', 'sf-spot sf-px', escapeHtml(item.spot)));
  if (item.description) body.appendChild(el('p', 'sf-desc sf-px', escapeHtml(item.description)));

  const foot = el('div', 'sf-foot sf-px');
  if (item.href || item.cta !== '') {
    const ctaLabel = escapeHtml(item.cta ?? labels.readMore);
    if (item.href) {
      const anchor = el('a', 'sf-cta', `${ctaLabel}${ARROW_SVG}`);
      anchor.href = item.href;
      anchor.setAttribute('data-sf-cta', '');
      anchor.setAttribute('part', 'cta');
      foot.appendChild(anchor);
    } else {
      const button = el('button', 'sf-cta', `${ctaLabel}${ARROW_SVG}`);
      button.type = 'button';
      button.setAttribute('data-sf-cta', '');
      button.setAttribute('part', 'cta');
      foot.appendChild(button);
    }
  }
  if (opts.showReadTime ?? true) {
    const seconds = readingSeconds(item);
    if (seconds > 0) {
      foot.appendChild(
        el(
          'span',
          'sf-read',
          escapeHtml(formatDuration(seconds, { minute: labels.minute, second: labels.second })),
        ),
      );
    }
  }
  if (foot.childElementCount) body.appendChild(foot);

  slide.appendChild(body);
  return slide;
}

export function renderCustomSlide(
  item: CustomItem,
  index: number,
  opts: RenderOptions = {},
): HTMLElement {
  const labels = labelsOf(opts);
  const slide = el('section', `sf-slide${opts.slideClass ? ` ${opts.slideClass}` : ''}`);
  slide.setAttribute('data-sf-slide', '');
  slide.setAttribute('part', 'slide');
  slide.dataset.sfIndex = `${index}`;
  slide.dataset.sfId = item.id;
  slide.dataset.sfKind = 'custom';
  slide.setAttribute('aria-label', item.label ?? item.id);

  const produced = opts.renderCustom?.({ index, item, slide });
  if (typeof produced === 'string') slide.insertAdjacentHTML('afterbegin', produced);
  else if (produced) slide.appendChild(produced);

  if (opts.showAdLabel ?? true) {
    // The screen's own label wins: a subscription or membership screen must
    // not be badged "Ad". Without one, the ad marker is the honest default.
    slide.appendChild(el('span', 'sf-adtag', escapeHtml(item.label ?? labels.ad)));
  }
  if (item.skippable) {
    const skip = el('button', 'sf-skip', `${escapeHtml(labels.skip)} ${ARROW_SVG}`);
    skip.type = 'button';
    skip.setAttribute('data-sf-skip', '');
    skip.setAttribute('part', 'skip');
    skip.hidden = true;
    slide.appendChild(skip);
    const after = item.skippable.after;
    slide.dataset.sfSkipAfter = `${after}`;
  }
  return slide;
}

export function renderSlide(item: FlowItem, index: number, opts: RenderOptions = {}): HTMLElement {
  return isCustom(item)
    ? renderCustomSlide(item, index, opts)
    : renderStorySlide(item as StoryItem, index, opts);
}

export function renderSlides(items: FlowItem[], opts: RenderOptions = {}): DocumentFragment {
  const fragment = document.createDocumentFragment();
  items.forEach((item, index) => fragment.appendChild(renderSlide(item, index, opts)));
  return fragment;
}

/* ----------------------------------------------------------------- hud */

export interface HudOptions {
  count: number;
  progress?: ProgressMode;
  /** Text of the pill that reopens the picker. */
  reopenLabel?: string;
  /** Right-hand side text, e.g. a brand or clock. */
  note?: string;
  showReopen?: boolean;
}

export function renderHud(opts: HudOptions): HTMLElement {
  const hud = el('div', 'sf-hud');
  hud.setAttribute('part', 'hud');
  const mode = opts.progress ?? 'off';
  const bar = el('div', 'sf-pbar');
  bar.dataset.sfProgress = mode;
  if (mode === 'segments') {
    for (let index = 0; index < opts.count; index += 1) {
      const segment = el('i', 'sf-seg');
      segment.setAttribute('data-sf-seg', '');
      bar.appendChild(segment);
    }
  } else if (mode === 'line') {
    const segment = el('i', 'sf-seg');
    segment.setAttribute('data-sf-seg', '');
    segment.dataset.sfState = 'active';
    bar.appendChild(segment);
  }
  hud.appendChild(bar);

  if (opts.showReopen || opts.note) {
    const row = el('div', 'sf-hudrow');
    if (opts.showReopen) {
      const pill = el(
        'button',
        'sf-pill',
        `${FILTER_SVG}<span>${escapeHtml(opts.reopenLabel ?? '')}</span>`,
      );
      pill.type = 'button';
      pill.setAttribute('data-sf-picker-open', '');
      pill.setAttribute('part', 'pill');
      row.appendChild(pill);
    }
    if (opts.note) row.appendChild(el('span', 'sf-read', escapeHtml(opts.note)));
    hud.appendChild(row);
  }
  return hud;
}

/**
 * The nudge that tells a first-time viewer the flow scrolls. It is decorative
 * (the scroll affordance itself is native), so screen readers skip it.
 */
export function renderHint(label: string): HTMLElement {
  const hint = el('div', 'sf-hint', `${CHEVRON_SVG}<span>${escapeHtml(label)}</span>`);
  hint.setAttribute('data-sf-hint-el', '');
  hint.setAttribute('part', 'hint');
  hint.setAttribute('aria-hidden', 'true');
  return hint;
}

/** Updates the reopen pill's text without rebuilding the HUD. */
export function setHudPillText(hud: HTMLElement, text: string): void {
  const span = hud.querySelector('[data-sf-picker-open] span');
  if (span) span.textContent = text;
}

export function resolveTarget(target: HTMLElement | string | undefined, what: string): HTMLElement {
  if (!target) throw new Error(`[slidafaction] ${what} target is required`);
  if (typeof target !== 'string') return target;
  const found = document.querySelector<HTMLElement>(target);
  if (!found) throw new Error(`[slidafaction] ${what} target not found: ${target}`);
  return found;
}
