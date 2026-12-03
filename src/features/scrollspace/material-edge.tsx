import { createMemo, createSignal, For, onCleanup, Show } from 'solid-js';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { BlockOutlet } from '../../rendering/block-outlet';
import { RetainedDocumentHost } from '../../rendering/retained-document-view';
import type { Waypoint } from './research/model';
import type { SpaceSurface } from './manifest';
import { exposeTo, type SurfaceExposure } from '../material/exposure';

export const exteriorHeight = 48;
export const exposureState = (surface: SpaceSurface) => surface.exposure?.furled ? 'furled' :
  surface.exposure?.open.extent !== undefined ? 'partial' : 'full';

export function RolledEdge(p: {
  state(): SurfaceExposure;
  capacity(): number;
  extent(): number;
  scale(): number;
  allowed(): boolean;
  preview(extent?: number): void;
  commit(state: SurfaceExposure): void;
  label: string;
}) {
  let start: { id: number; y: number; extent: number; capacity: number; scale: number; state: SurfaceExposure } | undefined;
  let next = 0, frame = 0, moved = false;
  function cancel() {
    start = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    p.preview();
  }
  onCleanup(cancel);
  function toggle() {
    if (p.allowed()) p.commit({ ...p.state(), furled: !p.state().furled });
  }
  return <button type="button" class="material-roll" aria-label={'Rolled edge of ' + p.label}
    title="Pull to expose · Push to furl · Arrow keys adjust · Enter to furl or restore"
    onPointerDown={e => {
      if (e.button !== 0) return;
      if (!p.allowed()) { e.preventDefault(); return; }
      const state = p.state();
      start = { id:e.pointerId, y:e.clientY, extent:p.extent(), capacity:p.capacity(), scale:p.scale(), state };
      next = start.extent; moved = false;
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={e => {
      if (!start || e.pointerId !== start.id) return;
      const delta = e.clientY - start.y;
      if (!moved && Math.abs(delta) < 2) return;
      moved = true;
      next = Math.max(0, Math.min(start.capacity, start.extent + delta / start.scale));
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; p.preview(next); });
    }}
    onPointerUp={e => {
      if (!start || start.id !== e.pointerId) return;
      const drag = start;
      if (moved && p.allowed()) p.commit(exposeTo(next, drag.capacity, drag.state.open));
      cancel();
    }}
    onLostPointerCapture={() => { if (start) { moved = true; cancel(); } }}
    onPointerCancel={() => { moved = true; cancel(); }}
    onClick={e => { if (!e.detail || !moved) toggle(); }}
    onKeyDown={e => {
      if (e.key === 'Escape' && start) { e.stopPropagation(); e.preventDefault(); moved = true; cancel(); return; }
      if (!['ArrowUp','ArrowDown','Home','End'].includes(e.key) || e.isComposing || !p.allowed()) return;
      e.preventDefault(); e.stopPropagation();
      const capacity = p.capacity(), step = e.shiftKey ? 128 : 16;
      const extent = e.key === 'Home' ? 0 : e.key === 'End' ? capacity : p.extent() + (e.key === 'ArrowUp' ? -step : step);
      p.commit(exposeTo(extent, capacity, p.state().open));
    }}><span aria-hidden="true"/></button>;
}

export function MaterialTabs(p: {
  editor: ReactiveEditor; root?: string; owner: string; occurrence: string; source: string;
  readOnly: boolean; active: boolean; openTabs: Map<string,string>; blocked(): boolean;
}) {
  const st = p.editor.repository.state;
  const tabs = createMemo(() => {
    const root = p.root && st.placements[p.root];
    if (!root) return [];
    const doc = st.contents[root.contentKey];
    return (doc?.children ?? []).flatMap(pk => {
      const row = st.contents[st.placements[pk]?.contentKey];
      return row?.viewType === 'sticky-tab-row-block' ? row.children : [];
    });
  });
  const [open, select] = createSignal(p.openTabs.get(p.occurrence) ?? '');
  let strip!: HTMLDivElement;
  const metadata = (pk: string) => st.contents[st.placements[pk]?.contentKey]?.payload.metadata as
    { text?:string; name?:string; backgroundColor?:string } | undefined;
  const label = (pk: string) => metadata(pk)?.text || metadata(pk)?.name || 'Document tab';
  function toggle(pk: string) {
    if (p.blocked()) return;
    if (open() === pk) {
      select('');
      p.openTabs.delete(p.occurrence);
      strip.querySelector<HTMLButtonElement>('[data-edge-tab="'+CSS.escape(pk)+'"]')?.focus({preventScroll:true});
    } else {
      select(pk);
      p.openTabs.set(p.occurrence,pk);
    }
  }
  return <Show when={tabs().length}><div ref={strip} role="group" class="material-tabs" aria-label="Document edge tabs">
    <For each={tabs().slice(0, 2)}>{pk => <button data-edge-tab={pk} class="material-tab" title={label(pk)}
      style={{'border-color':metadata(pk)?.backgroundColor}} aria-expanded={open() === pk}
      onClick={() => toggle(pk)}>{label(pk)}</button>}</For>
    <Show when={tabs().length > 2}><details><summary>More tabs</summary><For each={tabs().slice(2)}>
      {pk => <button data-edge-tab={pk} aria-expanded={open() === pk} onClick={() => toggle(pk)}>{label(pk)}</button>}</For></details></Show>
    <Show when={tabs().includes(open()) && open()} keyed>{pk =>
      <section class="material-tab-panel" aria-label={label(pk)}>
        <button aria-label="Close document tab" onClick={() => toggle(pk)}>×</button>
        <RetainedDocumentHost kind="scrollspace" ownerKey={p.owner} slotKey={p.occurrence + '/tab/' + pk}
          placement={pk} selected active={p.active} sourceDocumentId={p.source} documentChrome={false}
          passive={p.readOnly} render={se => <BlockOutlet nodeKey={se.rootKey}/>}/>
      </section>}</Show>
  </div></Show>;
}

export function MaterialRibbons(p: { points: Waypoint[]; follow(w: Waypoint): void; back?: () => void }) {
  const ribbon = (w: Waypoint) => <button class="material-ribbon" title={'Follow ribbon · ' + w.title}
    aria-label={'Follow ribbon · ' + w.title} onClick={() => p.follow(w)}>{w.title}</button>;
  return <div role="group" class="material-ribbons" aria-label="Passage ribbons">
    <For each={p.points.slice(0,2)}>{ribbon}</For>
    <Show when={p.points.length > 2}><details><summary>More ribbons</summary>
      <For each={p.points.slice(2)}>{ribbon}</For></details></Show>
    <Show when={p.back}>{back => <button title="Return to preceding reading" aria-label="Return to preceding reading"
      onClick={() => back()()}>↶</button>}</Show>
  </div>;
}
