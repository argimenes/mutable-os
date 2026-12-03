import { createSignal, onCleanup, Show, type JSX } from 'solid-js';
import { Action, type ScrollChrome } from './shell-controls';
import { IconX } from '@tabler/icons-solidjs';
import { preference, prefer } from './material-files';

type PanelPosition = { floating: boolean; right: number; top: number; width: number; height: number };
const defaults: PanelPosition = { floating: false, right: 12, top: 12, width: 310, height: 420 };
export function InspectorFrame(props: { modern: boolean; chrome: ScrollChrome; children: JSX.Element }) {
  const initial = preference<Partial<PanelPosition>>('inspector-position', defaults);
  const [position, set] = createSignal<PanelPosition>({
    ...defaults,
    ...Object.fromEntries(
      Object.entries(initial).filter(([k, v]) =>
        k === 'floating'
          ? typeof v === 'boolean'
          : k in defaults && typeof v === 'number' && Number.isFinite(v),
      ),
    ),
  });
  let panel!: HTMLElement, stop: (() => void) | undefined;
  onCleanup(() => stop?.());
  const persist = () => prefer('inspector-position', position());
  function drag(e: PointerEvent, resize: boolean) {
    if (e.button !== 0 || (!resize && !position().floating)) return;
    e.preventDefault();
    stop?.();
    const handle = e.currentTarget as HTMLElement,
      box = panel.getBoundingClientRect(),
      parent = panel.parentElement!.getBoundingClientRect();
    const initial = position(),
      scale = box.width / panel.offsetWidth || 1;
    const w = box.width / scale,
      h = box.height / scale,
      x = e.clientX,
      y = e.clientY;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const dx = (ev.clientX - x) / scale,
        dy = (ev.clientY - y) / scale;
      if (resize)
        set({
          ...initial,
          width: Math.min(parent.width / scale, Math.max(210, w - dx)),
          height: Math.max(160, Math.min(parent.height / scale, h + dy)),
        });
      else
        set({
          ...initial,
          right: Math.max(
            0,
            Math.min((parent.width - box.width) / scale, (parent.right - box.right) / scale - dx),
          ),
          top: Math.max(
            0,
            Math.min((parent.height - box.height) / scale, (box.top - parent.top) / scale + dy),
          ),
        });
    };
    const end = () => {
      stop?.();
      persist();
    };
    stop = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('lostpointercapture', end);
      stop = undefined;
    };
    handle.setPointerCapture(e.pointerId);
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('lostpointercapture', end);
  }
  function keys(e: KeyboardEvent, resize: boolean) {
    const dx = e.key === 'ArrowLeft' ? -12 : e.key === 'ArrowRight' ? 12 : 0,
      dy = e.key === 'ArrowUp' ? -12 : e.key === 'ArrowDown' ? 12 : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    const p = position();
    set(
      resize
        ? {
            ...p,
            width: Math.max(210, Math.min(850, p.width - dx)),
            height: Math.max(160, Math.min(900, p.height + dy)),
          }
        : { ...p, right: Math.max(0, p.right - dx), top: Math.max(0, p.top + dy) },
    );
    persist();
  }
  const floating = () => props.modern && position().floating;
  return (
    <section
      ref={panel}
      class="scroll-inspector"
      aria-label="Scroll inspector"
      data-floating={floating()}
      style={
        props.modern
          ? {
              width: 'min(' + position().width + 'px, 85%)',
              'flex-basis': floating() ? 'auto' : 'min(' + position().width + 'px, 85%)',
              ...(floating()
                ? {
                    right:
                      'clamp(0px, ' +
                      position().right +
                      'px, max(0px, 100% - min(' +
                      position().width +
                      'px, 85%)))',
                    top:
                      'clamp(0px, ' +
                      position().top +
                      'px, max(0px, 100% - min(' +
                      position().height +
                      'px, 100%)))',
                    height: 'min(' + position().height + 'px, 100%)',
                  }
                : {}),
            }
          : {}
      }
    >
      <header>
        <strong>Inspector</strong>
        <Show when={props.modern}>
          <span class="scroll-header-space" />
          <Show when={floating()}>
            <button
              title="Move Inspector with arrow keys or drag"
              aria-label="Move Inspector"
              onPointerDown={(e) => drag(e, false)}
              onKeyDown={(e) => keys(e, false)}
            >
              ⠿
            </button>
          </Show>
          <button
            onClick={() => {
              set((p) => ({ ...p, floating: !p.floating }));
              persist();
            }}
          >
            {floating() ? 'Dock' : 'Float'}
          </button>
        </Show>
        <Action
          label="Close inspector"
          icon={<IconX />}
          run={() => props.chrome.prefer({ inspector: false })}
        />
      </header>
      {props.children}
      <Show when={props.modern}>
        <button
          class="scroll-panel-resize"
          aria-label="Resize Inspector"
          title="Resize with arrow keys or drag"
          onPointerDown={(e) => drag(e, true)}
          onKeyDown={(e) => keys(e, true)}
        >
          ↔
        </button>
      </Show>
    </section>
  );
}
