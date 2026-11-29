import { CORE_CSS } from './styles.generated.js';
import { warn } from './utils.js';

export interface ShadowOptions {
  /** `'closed'` hides the root from `element.shadowRoot`. Default: `'open'`. */
  mode?: 'open' | 'closed';
  /**
   * CSS placed inside the shadow root. Defaults to the bundled core stylesheet,
   * so `slidafaction/styles.css` is not needed at all. `false` injects nothing.
   */
  styles?: string | false;
  /** Your own theme, appended after the core CSS. */
  extraStyles?: string;
}

/** `true` is shorthand for the defaults. */
export type ShadowMode = boolean | ShadowOptions;

export interface ShadowHostHandle {
  /** The wrapper added to the page. Style it, or target `::part()` through it. */
  readonly host: HTMLElement;
  /** `null` only where `attachShadow` is unavailable. */
  readonly root: ShadowRoot | null;
  /** Where the flow, launcher or overlay is mounted. */
  readonly mount: HTMLElement;
  destroy(): void;
}

/**
 * Both wrappers are layout-invisible, so the piece inside is laid out exactly
 * where it would have been without a shadow root — a flow that relies on its
 * target's height keeps working.
 */
const HOST_CSS = ':host{display:contents}.sf-mount{display:contents}';

/** One constructable sheet per unique CSS text, shared by every root. */
const sheets = new Map<string, CSSStyleSheet | null>();

function sheetFor(css: string): CSSStyleSheet | null {
  const cached = sheets.get(css);
  if (cached !== undefined) return cached;
  let sheet: CSSStyleSheet | null = null;
  try {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
  } catch {
    sheet = null; // older engines: a <style> element is used instead
  }
  sheets.set(css, sheet);
  return sheet;
}

/** Adds a stylesheet to a shadow root (or the document), however it can. */
export function injectStyles(root: ShadowRoot | Document, css: string): void {
  const sheet = sheetFor(css);
  if (sheet) {
    try {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return;
    } catch {
      // fall through to a <style> element
    }
  }
  const style = document.createElement('style');
  style.textContent = css;
  (root instanceof Document ? root.head : root).appendChild(style);
}

/**
 * Wraps a piece of the flow in its own shadow root: the page's CSS cannot
 * reach in, and the flow's CSS cannot leak out.
 *
 * Theming still works through the `--sf-*` custom properties, which inherit
 * across the boundary, and through `::part()` on the returned host.
 */
export function createShadowHost(parent: HTMLElement, options: ShadowOptions = {}): ShadowHostHandle {
  const host = document.createElement('div');
  host.setAttribute('data-sf-shadow', '');

  let root: ShadowRoot | null = null;
  try {
    root = host.attachShadow({ mode: options.mode ?? 'open' });
  } catch (error) {
    warn(`shadow root could not be attached, falling back to the light DOM: ${String(error)}`);
  }

  const mount = document.createElement('div');
  mount.className = 'sf-mount';
  mount.setAttribute('data-sf-mount', '');

  if (root) {
    injectStyles(root, HOST_CSS);
    const css = options.styles === false ? '' : options.styles ?? CORE_CSS;
    if (css) injectStyles(root, css);
    if (options.extraStyles) injectStyles(root, options.extraStyles);
    root.appendChild(mount);
  } else {
    mount.style.display = 'contents';
    host.style.display = 'contents';
    host.appendChild(mount);
  }

  parent.appendChild(host);

  return {
    host,
    root,
    mount,
    destroy() {
      host.remove();
    },
  };
}

/** Normalizes the `shadow` option; `undefined` means "light DOM". */
export function shadowOptionsOf(mode: ShadowMode | undefined): ShadowOptions | undefined {
  if (!mode) return undefined;
  return mode === true ? {} : mode;
}
