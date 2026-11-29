// @vitest-environment happy-dom
import { StrictMode, act, createRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SlidaFaction } from '../src/SlidaFaction.js';
import { useSlidaFaction } from '../src/useSlidaFaction.js';
import type { SlidaFactionHandle } from '../src/types.js';
import type { CustomItem, FlowItem, ProgressMode, StoryItem } from 'slidafaction';

const NOW = Date.UTC(2026, 10, 29, 18, 0, 0);
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

const stories: FlowItem[] = [
  {
    id: 'a',
    title: 'Bütçe görüşmeleri',
    category: { id: 'gundem', label: 'Gündem' },
    publishedAt: ago(18),
    href: '/a',
  } satisfies StoryItem,
  {
    id: 'b',
    title: 'Enflasyon anketi',
    category: { id: 'ekonomi', label: 'Ekonomi' },
    publishedAt: ago(41),
  } satisfies StoryItem,
];

const ad: CustomItem = { kind: 'custom', id: 'ad', label: 'Reklam', insert: { at: 1 } };

let host: HTMLElement;
let root: Root;

beforeEach(() => {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  document.body.innerHTML = '<div id="host"></div>';
  host = document.getElementById('host') as HTMLElement;
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  window.localStorage.clear();
});

describe('<SlidaFaction>', () => {
  it('mounts the core flow into its container and reports the first slide', async () => {
    const onEnter = vi.fn();
    const onMount = vi.fn();

    await act(async () => {
      root.render(
        <SlidaFaction
          items={stories}
          mode="inline"
          picker={false}
          locale="tr"
          now={() => NOW}
          className="demo"
          onEnter={onEnter}
          onMount={onMount}
        />,
      );
    });

    const container = host.querySelector('[data-sf-host]') as HTMLElement;
    expect(container.className).toBe('demo');
    expect(container.querySelectorAll('[data-sf-slide]').length).toBe(2);
    expect(container.querySelector('.sf-title')?.textContent).toBe('Bütçe görüşmeleri');
    expect(onMount).toHaveBeenCalledWith({ count: 2 });
    expect(onEnter.mock.calls[0]?.[0]).toMatchObject({ index: 0, id: 'a' });
  });

  it('exposes live state to the render prop and controls through the ref', async () => {
    const ref = createRef<SlidaFactionHandle>();
    const seen: number[] = [];

    await act(async () => {
      root.render(
        <SlidaFaction ref={ref} items={stories} mode="inline" picker={false} now={() => NOW}>
          {({ count, index }) => {
            seen.push(count);
            return <p data-testid="hud">{`${index + 1}/${count}`}</p>;
          }}
        </SlidaFaction>,
      );
    });

    expect(host.querySelector('[data-testid="hud"]')?.textContent).toBe('1/2');
    expect(seen.at(-1)).toBe(2);
    expect(ref.current?.flow).not.toBeNull();
    expect(ref.current?.getState().count).toBe(2);

    await act(async () => {
      ref.current?.goTo(1);
    });
    expect(ref.current?.getState().ready).toBe(true);
  });

  it('portals renderCustom output into the custom slide', async () => {
    await act(async () => {
      root.render(
        <SlidaFaction
          items={[...stories, ad]}
          mode="inline"
          picker={false}
          now={() => NOW}
          renderCustom={({ item }) => <button type="button">{`abone ol: ${item.id}`}</button>}
        />,
      );
    });

    const custom = host.querySelector('[data-sf-kind="custom"]') as HTMLElement;
    expect(custom).not.toBeNull();
    const slot = custom.querySelector('.sf-slot') as HTMLElement;
    expect(slot).not.toBeNull();
    expect(slot.querySelector('button')?.textContent).toBe('abone ol: ad');
  });

  it('rebuilds the slides when the items prop changes', async () => {
    function Host() {
      const [items, setItems] = useState<FlowItem[]>(stories);
      return (
        <>
          <button type="button" onClick={() => setItems([stories[0] as FlowItem])}>
            trim
          </button>
          <SlidaFaction items={items} mode="inline" picker={false} now={() => NOW} />
        </>
      );
    }

    await act(async () => {
      root.render(<Host />);
    });
    expect(host.querySelectorAll('[data-sf-slide]').length).toBe(2);

    await act(async () => {
      (host.querySelector('button') as HTMLElement).click();
    });
    expect(host.querySelectorAll('[data-sf-slide]').length).toBe(1);
  });

  it('builds a launcher in overlay mode and opens the overlay from the ref', async () => {
    const ref = createRef<SlidaFactionHandle>();
    const onOpen = vi.fn();

    await act(async () => {
      root.render(
        <SlidaFaction
          ref={ref}
          items={stories}
          picker={false}
          locale="tr"
          now={() => NOW}
          launcher={{ variant: 'bar', title: 'Günün özeti' }}
          onOpen={onOpen}
        />,
      );
    });

    expect(host.querySelector('.sf-launcher')).not.toBeNull();
    expect(document.querySelector('.sf-overlay')).toBeNull();

    await act(async () => {
      ref.current?.open();
    });
    expect(document.querySelector('.sf-overlay')).not.toBeNull();
    expect(onOpen.mock.calls[0]?.[0]).toMatchObject({ from: 'api' });
    expect(ref.current?.getState().isOpen).toBe(true);
  });

  it('tears the flow down on unmount', async () => {
    await act(async () => {
      root.render(<SlidaFaction items={stories} mode="inline" picker={false} now={() => NOW} />);
    });
    expect(host.querySelector('[data-sf-slide]')).not.toBeNull();

    await act(async () => {
      root.unmount();
    });
    expect(host.querySelector('[data-sf-slide]')).toBeNull();
    expect(host.querySelector('.sf-shell')).toBeNull();
  });
});

describe('useSlidaFaction', () => {
  it('drives a container the caller renders itself', async () => {
    const captured: { api: ReturnType<typeof useSlidaFaction> | null } = { api: null };

    function Headless() {
      const flow = useSlidaFaction({ items: stories, mode: 'inline', picker: false, now: () => NOW });
      captured.api = flow;
      return <div ref={flow.containerRef} />;
    }

    await act(async () => {
      root.render(<Headless />);
    });

    expect(captured.api?.ready).toBe(true);
    expect(captured.api?.count).toBe(2);
    expect(captured.api?.index).toBe(0);
    expect(host.querySelectorAll('[data-sf-slide]').length).toBe(2);
  });
});

describe('React dev-mode behaviour', () => {
  it('survives the StrictMode mount / unmount / remount cycle', async () => {
    await act(async () => {
      root.render(
        <StrictMode>
          <SlidaFaction items={stories} mode="inline" picker={false} now={() => NOW} />
        </StrictMode>,
      );
    });

    // One flow left behind, not two: the first effect's cleanup tore its own down.
    expect(host.querySelectorAll('.sf-shell').length).toBe(1);
    expect(host.querySelectorAll('[data-sf-slide]').length).toBe(2);
  });

  it('patches the flow only when an option really changed', async () => {
    const onRefresh = vi.fn();

    function Host() {
      const [progress, setProgress] = useState<ProgressMode>('segments');
      const [, bump] = useState(0);
      return (
        <>
          <button id="bump" type="button" onClick={() => bump((n) => n + 1)}>
            bump
          </button>
          <button id="line" type="button" onClick={() => setProgress('line')}>
            line
          </button>
          <SlidaFaction
            items={stories}
            mode="inline"
            picker={false}
            now={() => NOW}
            progress={progress}
            effects={{ kenBurns: false }}
            onRefresh={onRefresh}
          />
        </>
      );
    }

    await act(async () => {
      root.render(<Host />);
    });
    expect(host.querySelector('.sf-pbar')).not.toBeNull();
    expect(onRefresh).not.toHaveBeenCalled();

    // A re-render with fresh object literals must not rebuild the slides.
    await act(async () => {
      (host.querySelector('#bump') as HTMLElement).click();
    });
    expect(onRefresh).not.toHaveBeenCalled();

    // A real change does.
    await act(async () => {
      (host.querySelector('#line') as HTMLElement).click();
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect((host.querySelector('.sf-pbar') as HTMLElement).dataset.sfProgress).toBe('line');
  });
});

describe('shadow DOM', () => {
  it('mounts inside a shadow root and keeps React custom screens interactive', async () => {
    const clicks: string[] = [];

    await act(async () => {
      root.render(
        <SlidaFaction
          items={[...stories, ad]}
          mode="inline"
          picker={false}
          shadow
          now={() => NOW}
          renderCustom={({ item }) => (
            <button type="button" onClick={() => clicks.push(item.id)}>
              {`abone ol: ${item.id}`}
            </button>
          )}
        />,
      );
    });

    const shadowHost = host.querySelector('[data-sf-shadow]') as HTMLElement;
    expect(shadowHost).not.toBeNull();
    expect(host.querySelector('[data-sf-slide]')).toBeNull();

    const shadowRoot = shadowHost.shadowRoot as ShadowRoot;
    expect(shadowRoot.querySelectorAll('[data-sf-slide]').length).toBe(3);

    const button = shadowRoot.querySelector('.sf-slot button') as HTMLElement;
    expect(button.textContent).toBe('abone ol: ad');

    // React's portal container listens inside the shadow root, so its events
    // still reach the component tree.
    await act(async () => {
      button.click();
    });
    expect(clicks).toEqual(['ad']);
  });
});
