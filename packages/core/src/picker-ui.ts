import { el, escapeHtml } from './dom.js';
import { matchesSelection, summaryFor } from './picker.js';
import type { Category, FlowItem, PickerLabels, RangeOption, Selection } from './types.js';
import { isCustom } from './types.js';

export interface PickerHandle {
  readonly element: HTMLElement;
  readonly isOpen: boolean;
  readonly remember: boolean;
  open(): void;
  close(): void;
  /** Re-renders chips and the summary against the current selection. */
  render(): void;
  getSelection(): Selection;
  setSelection(selection: Selection): void;
  setItems(items: FlowItem[]): void;
  destroy(): void;
}

export interface CreatePickerOptions {
  items: FlowItem[];
  ranges: RangeOption[];
  categories: (Category & { count: number })[];
  labels: PickerLabels;
  selection: Selection;
  multiCategory?: boolean;
  counts?: boolean;
  /** Show the "remember my choice" switch. */
  canRemember?: boolean;
  remember?: boolean;
  now?: () => number;
  background?: string;
  onSubmit: (selection: Selection, remember: boolean) => void;
  onChange?: (selection: Selection) => void;
  onRememberChange?: (remember: boolean) => void;
}

/** The opening screen: time range and category chips with live counts. */
export function createPicker(opts: CreatePickerOptions): PickerHandle {
  const labels = opts.labels;
  const showCounts = opts.counts ?? true;
  const multi = opts.multiCategory ?? true;
  let items = opts.items;
  let selection: Selection = { range: opts.selection.range, categories: [...opts.selection.categories] };
  let remember = opts.remember ?? true;
  let open = false;

  const now = () => opts.now?.() ?? Date.now();
  const ctx = () => ({ ranges: opts.ranges, now: now() });

  const root = el('div', 'sf-picker');
  root.setAttribute('part', 'picker');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', labels.heading);
  root.hidden = true;

  const background = el('div', 'sf-picker-bg');
  if (opts.background) background.style.background = opts.background;
  root.appendChild(background);
  root.appendChild(el('div', 'sf-picker-scrim'));

  const inner = el('div', 'sf-picker-inner');
  const head = el('div', 'sf-picker-head');
  head.appendChild(el('h2', undefined, escapeHtml(labels.heading)));
  if (labels.subheading) head.appendChild(el('p', undefined, escapeHtml(labels.subheading)));
  inner.appendChild(head);

  const rangeGroup = el('div', 'sf-group');
  rangeGroup.appendChild(el('span', 'sf-label', escapeHtml(labels.rangeLabel)));
  const rangeChips = el('div', 'sf-chips');
  rangeChips.setAttribute('role', 'group');
  rangeChips.setAttribute('aria-label', labels.rangeLabel);
  rangeGroup.appendChild(rangeChips);
  inner.appendChild(rangeGroup);

  const catGroup = el('div', 'sf-group');
  catGroup.appendChild(el('span', 'sf-label', escapeHtml(labels.categoryLabel)));
  const catChips = el('div', 'sf-chips');
  catChips.setAttribute('role', 'group');
  catChips.setAttribute('aria-label', labels.categoryLabel);
  catGroup.appendChild(catChips);
  if (opts.categories.length) inner.appendChild(catGroup);

  const foot = el('div', 'sf-picker-foot');
  const rememberBtn = el('button', 'sf-remember', `<i></i><span>${escapeHtml(labels.remember)}</span>`);
  rememberBtn.type = 'button';
  rememberBtn.setAttribute('role', 'switch');
  rememberBtn.setAttribute('aria-checked', remember ? 'true' : 'false');
  if (opts.canRemember ?? true) foot.appendChild(rememberBtn);

  const start = el('button', 'sf-start', `<b>${escapeHtml(labels.start)}</b><span></span>`);
  start.type = 'button';
  foot.appendChild(start);
  inner.appendChild(foot);
  root.appendChild(inner);

  const summaryEl = start.querySelector('span') as HTMLElement;

  let chipIndex = 0;
  const chip = (text: string, count: number | null, pressed: boolean): HTMLButtonElement => {
    const node = el(
      'button',
      'sf-chip',
      `<span>${escapeHtml(text)}</span>${count === null || !showCounts ? '' : `<b>${count}</b>`}`,
    );
    node.type = 'button';
    node.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    node.style.setProperty('--sf-i', `${chipIndex++}`);
    if (count === 0) node.dataset.sfEmpty = '1';
    return node;
  };

  const countWithRange = (rangeId: string): number =>
    items.filter(
      (item) =>
        !isCustom(item) &&
        matchesSelection(item, { range: rangeId, categories: selection.categories }, ctx()),
    ).length;

  const countWithCategory = (categoryId: string): number =>
    items.filter(
      (item) =>
        !isCustom(item) && matchesSelection(item, { range: selection.range, categories: [categoryId] }, ctx()),
    ).length;

  const render = (): void => {
    chipIndex = 0;
    rangeChips.textContent = '';
    for (const range of opts.ranges) {
      const node = chip(range.label, countWithRange(range.id), selection.range === range.id);
      node.addEventListener('click', () => {
        selection = { ...selection, range: range.id };
        opts.onChange?.(selection);
        render();
      });
      rangeChips.appendChild(node);
    }

    catChips.textContent = '';
    if (opts.categories.length) {
      const all = chip(labels.allCategories, countWithRange(selection.range), selection.categories.length === 0);
      all.addEventListener('click', () => {
        selection = { ...selection, categories: [] };
        opts.onChange?.(selection);
        render();
      });
      catChips.appendChild(all);

      for (const category of opts.categories) {
        const active = selection.categories.includes(category.id);
        const node = chip(category.label, countWithCategory(category.id), active);
        node.addEventListener('click', () => {
          const next = new Set(selection.categories);
          if (!multi) {
            selection = { ...selection, categories: active ? [] : [category.id] };
          } else {
            if (next.has(category.id)) next.delete(category.id);
            else next.add(category.id);
            selection = { ...selection, categories: [...next] };
          }
          opts.onChange?.(selection);
          render();
        });
        catChips.appendChild(node);
      }
    }

    const summary = summaryFor(items, selection, ctx());
    if (summary.count > 0) {
      start.disabled = false;
      summaryEl.textContent = labels.summary(summary.count, summary.readSeconds);
    } else {
      start.disabled = true;
      summaryEl.textContent = labels.empty;
    }
    rememberBtn.setAttribute('aria-checked', remember ? 'true' : 'false');
  };

  rememberBtn.addEventListener('click', () => {
    remember = !remember;
    rememberBtn.setAttribute('aria-checked', remember ? 'true' : 'false');
    opts.onRememberChange?.(remember);
  });

  start.addEventListener('click', () => {
    if (start.disabled) return;
    opts.onSubmit(selection, remember);
  });

  render();

  return {
    element: root,
    get isOpen() {
      return open;
    },
    get remember() {
      return remember;
    },
    open() {
      if (open) return;
      open = true;
      root.hidden = false;
      render();
      requestAnimationFrame(() => {
        root.dataset.sfOpen = '1';
      });
    },
    close() {
      if (!open) return;
      open = false;
      delete root.dataset.sfOpen;
      setTimeout(() => {
        if (!open) root.hidden = true;
      }, 280);
    },
    render,
    getSelection: () => ({ range: selection.range, categories: [...selection.categories] }),
    setSelection(next) {
      selection = { range: next.range, categories: [...next.categories] };
      render();
    },
    setItems(next) {
      items = next;
      render();
    },
    destroy() {
      root.remove();
    },
  };
}
