import { createEffect, onCleanup, type Accessor } from 'solid-js';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { anchorType } from './model';
import { contentLength } from '../../block-tree/inline-sequence';
import { observeFontLayout } from '../../rendering/font-layout';
import { checkedRange, properties, type NoteOccurrence } from './anchors';

/** Apply spacing to the existing editable rows. Normal flow resolves collisions
 * and retains the same editor mounts, native selections and keyboard order. */
export function marginalLayout(editor: ReactiveEditor, body: HTMLElement, scale: Accessor<number>,
  anchors: Accessor<ReadonlyMap<HTMLElement, NoteOccurrence>>) {
  const doc = body.ownerDocument, visible = new Set<Element>();
  let frame = 0;
  const schedule = () => { if (!frame) frame = requestAnimationFrame(layout); };
  const intersection = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(entries => {
    for (const e of entries) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); }
    schedule();
  });
  const boxes = new Map<Element, string>();
  const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(entries => {
    for (const e of entries) { const key = boxes.get(e.target); if (key) editor.measurements.invalidateRanges(key); }
    schedule();
  });
  const observe = () => {
    const next = new Map<Element, string>();
    for (const [, p] of anchors()) {
      const m = editor.mounts.get(p.source);
      if (m) next.set(m.focusElement, p.source);
    }
    for (const [el, key] of boxes) if (!next.has(el)) {
      intersection?.unobserve(el); resize?.unobserve(el); visible.delete(el); boxes.delete(el); editor.measurements.invalidateRanges(key);
    }
    for (const [el, key] of next) if (!boxes.has(el)) {
      boxes.set(el, key); intersection?.observe(el); resize?.observe(el); if (!intersection) visible.add(el);
    }
    schedule();
  };
  const rows = new Set<HTMLElement>();
  createEffect(() => {
    const next = anchors();
    for (const row of rows) if (!next.has(row)) { row.style.removeProperty('margin-block-start'); resize?.unobserve(row); rows.delete(row); }
    for (const row of next.keys()) if (!rows.has(row)) { rows.add(row); resize?.observe(row); }
    observe();
  });
  createEffect(() => { scale(); schedule(); });
  const keys = new Set<string>();
  const contents = new Set<string>();
  createEffect(() => {
    keys.clear(); contents.clear();
    for (const p of anchors().values()) {
      keys.add(p.source);
      const n = editor.node(p.source);
      if (n) contents.add(n.contentKey);
    }
  });
  const stopMount = editor.mounts.subscribe(key => { if (keys.has(key)) observe(); });
  const stopChanges = editor.repository.subscribeChanges(change => {
    if (change.inlineOwner ? contents.has(change.inlineOwner) : [...change.previousContents.keys()].some(key => contents.has(key))) schedule();
  });
  const ranges = new WeakMap<Element, { revision: number; segments: Map<string, {note: string; start: number; end: number}> }>();
  function rangeFor(el: Element, p: NoteOccurrence) {
    const node = editor.node(p.source);
    if (!node) return;
    const record = editor.repository.readState().contents[node.contentKey];
    let cached = ranges.get(el);
    if (!cached || cached.revision !== record.revision) {
      cached = {revision: record.revision, segments: new Map()};
      const length = contentLength(record);
      for (const prop of properties(editor, node)) {
        if (prop.type !== anchorType || prop.isDeleted || typeof prop.id !== 'string' || typeof prop.value !== 'string') continue;
        const range = checkedRange(prop, length);
        if (range) cached.segments.set(prop.id, {...range, note:prop.value});
      }
      ranges.set(el,cached);
    }
    const found = cached.segments.get(p.segment);
    return found?.note === p.note ? found : undefined;
  }
  function layout(stamp: number) {
    frame = 0;
    for (const [el, key] of boxes) if (!el.isConnected) { intersection?.unobserve(el); resize?.unobserve(el); visible.delete(el); boxes.delete(el); editor.measurements.invalidateRanges(key); }
    if (!body.isConnected || !body.getClientRects().length) return;
    const zoom = scale() || 1, scroll = body.scrollTop, limit = body.clientHeight;
    const origins = new Map<Element, DOMRect>(), margins = new Map<HTMLElement, number>();
    let shift = 0;
    for (const [row, p] of anchors()) {
      const mount = editor.mounts.get(p.source), old = parseFloat(row.style.marginBlockStart) || 0;
      let margin = 0;
      if (mount && visible.has(mount.focusElement)) {
        const a = rangeFor(mount.focusElement, p);
        if (a) {
          let origin = origins.get(mount.focusElement);
          if (!origin) origins.set(mount.focusElement, origin = mount.focusElement.getBoundingClientRect());
          const {start, end} = a;
          const revision = editor.repository.readState().contents[editor.node(p.source)!.contentKey].revision;
          const rect = editor.measurements.retainedRangeRects(p.source, start, end, revision, origin, zoom, stamp)[0];
          if (rect) margin = Math.max(0, Math.min(limit, old + (rect.top - row.getBoundingClientRect().top) / zoom - scroll - shift));
        }
      }
      margin = Math.round(margin);
      if (margin !== old) margins.set(row, margin);
      shift += margin - old;
    }
    for (const [row, margin] of margins) row.style.marginBlockStart = margin + 'px';
  }
  const invalidate = () => { for (const key of boxes.values()) editor.measurements.invalidateRanges(key); schedule(); };
  const font = observeFontLayout(body, invalidate);
  const principal = body.closest('.liminal-frame')?.querySelector(':scope > .liminal-principal');
  if (principal) resize?.observe(principal);
  resize?.observe(body);
  doc.fonts?.addEventListener('loadingdone', invalidate);
  doc.addEventListener('scroll', schedule, {capture:true, passive:true});
  onCleanup(() => {
    if (frame) cancelAnimationFrame(frame);
    doc.fonts?.removeEventListener('loadingdone', invalidate);
    font(); stopMount(); stopChanges(); intersection?.disconnect(); resize?.disconnect(); doc.removeEventListener('scroll', schedule, true);
    for (const key of boxes.values()) editor.measurements.invalidateRanges(key);
    for (const row of rows) row.style.removeProperty('margin-block-start');
  });
}
