import { createEffect, createSignal, onCleanup } from 'solid-js';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { resolveAnchor, type PivotSession, type PivotAnchor } from './model';

interface Geometry {
  passageLeft: number;
  passageTop: number;
  passageWidth: number;
  passageHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
  left: number;
  top: number;
}
export function anchorGeometry(
  host: ReactiveEditor,
  session: PivotSession,
  anchor: PivotAnchor,
  root: () => HTMLElement | undefined,
) {
  const [geometry, setGeometry] = createSignal<Geometry>();
  const invoked = performance.now();
  let firstPlacement = true;
  // Geometry has its own lifetime. The graph loaders observe deployment, never document revisions.
  createEffect(() => {
    if (!session.visible()) return;
    let frame = 0;
    let observer: ResizeObserver | undefined;
    let clipping: Element[] = [];
    const styles =
      typeof MutationObserver === 'undefined'
        ? undefined
        : new MutationObserver(() => {
            setClipping();
            invalidate();
          });
    const setClipping = () => {
      clipping = [];
      styles?.disconnect();
      for (let el = host.mounts.get(anchor.nodeKey)?.focusElement.parentElement; el; el = el.parentElement) {
        styles?.observe(el, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
        const style = getComputedStyle(el);
        if (/auto|scroll|hidden|clip/.test(style.overflowX + ' ' + style.overflowY)) clipping.push(el);
      }
    };
    const measured = () => {
      frame = 0;
      const a = resolveAnchor(host, anchor),
        handle = host.mounts.get(anchor.nodeKey);
      if (!a || !handle?.root.isConnected || !root()?.isConnected) {
        setGeometry(undefined);
        return;
      }
      const flow = handle.focusElement,
        box = flow.getBoundingClientRect(),
        scale = flow.offsetWidth ? box.width / flow.offsetWidth : 1;
      if (!box.width || !box.height) {
        setGeometry(undefined);
        return;
      }
      const revision = host.repository.readState().contents[anchor.contentKey]?.revision ?? 0;
      const rects = host.measurements.retainedRangeRects(
        anchor.nodeKey,
        a.start,
        a.end,
        revision,
        box,
        scale || 1,
      );
      const rect = rects[Math.min(anchor.fragment, rects.length - 1)];
      if (!rect) {
        setGeometry(undefined);
        return;
      }
      const x = rect.left + rect.width / 2,
        y = rect.top + rect.height / 2;
      const windowBox = flow.closest('.reactive-window')?.getBoundingClientRect();
      let left = Math.max(0, windowBox?.left ?? 0),
        top = Math.max(0, windowBox?.top ?? 0);
      let right = Math.min(innerWidth, windowBox?.right ?? innerWidth),
        bottom = Math.min(innerHeight, windowBox?.bottom ?? innerHeight);
      for (const el of clipping) {
        const r = el.getBoundingClientRect();
        if (x < r.left || x > r.right || y < r.top || y > r.bottom) {
          setGeometry(undefined);
          return;
        }
      }
      if (x < left || x > right || y < top || y > bottom) {
        setGeometry(undefined);
        return;
      }
      if (firstPlacement) {
        session.record('invocation', invoked);
        firstPlacement = false;
      }
      // Reuse the measured fragments. DOM ranges may return several rectangles for one line.
      let x0 = rect.left,
        x1 = rect.right,
        y0 = rect.top,
        y1 = rect.bottom;
      for (const piece of rects) {
        x0 = Math.min(x0, piece.left);
        x1 = Math.max(x1, piece.right);
        y0 = Math.min(y0, piece.top);
        y1 = Math.max(y1, piece.bottom);
      }
      x0 = Math.max(left, x0);
      x1 = Math.min(right, x1);
      y0 = Math.max(top, y0);
      y1 = Math.min(bottom, y1);
      const next = {
        passageLeft: x0 - left,
        passageTop: y0 - top,
        passageWidth: x1 - x0,
        passageHeight: y1 - y0,
        x: x - left,
        y: y - top,
        width: right - left,
        height: bottom - top,
        left,
        top,
      };
      setGeometry((prev) =>
        prev && Object.keys(next).every((k) => prev[k as keyof Geometry] === next[k as keyof Geometry])
          ? prev
          : next,
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measured);
    };
    const invalidate = () => {
      host.measurements.invalidateRanges(anchor.nodeKey);
      schedule();
    };
    const attach = () => {
      setClipping();
      observer?.disconnect();
      const h = host.mounts.get(anchor.nodeKey);
      if (h) observer?.observe(h.focusElement);
      schedule();
    };
    if (typeof ResizeObserver !== 'undefined') observer = new ResizeObserver(invalidate);
    const remount = host.mounts.subscribe((key) => {
      if (key === anchor.nodeKey) attach();
    });
    createEffect(() => {
      const n = host.node(anchor.nodeKey);
      if (n) host.repository.state.contents[n.contentKey]?.revision;
      // Also track the shared definition directly, including deletion and rebinding.
      resolveAnchor(host, anchor);
      schedule();
    });
    attach();
    window.addEventListener('resize', invalidate);
    document.addEventListener('scroll', schedule, true);
    const drag = (e: PointerEvent) => {
      if (e.buttons) schedule();
    };
    document.addEventListener('pointermove', drag, true);
    const shifts =
      typeof PerformanceObserver !== 'undefined' &&
      PerformanceObserver.supportedEntryTypes?.includes('layout-shift')
        ? new PerformanceObserver(schedule)
        : undefined;
    shifts?.observe({ type: 'layout-shift' });
    document.fonts?.addEventListener('loadingdone', invalidate);
    onCleanup(() => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      styles?.disconnect();
      shifts?.disconnect();
      remount();
      window.removeEventListener('resize', invalidate);
      document.removeEventListener('scroll', schedule, true);
      document.removeEventListener('pointermove', drag, true);
      document.fonts?.removeEventListener('loadingdone', invalidate);
    });
  });
  return geometry;
}
