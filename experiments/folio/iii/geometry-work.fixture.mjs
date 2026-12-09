/**
 * Give the Chrome journey a direct work witness for a decorated Folio frame.
 * A Solid owner mounts the actual geometry service on one live span. A counted
 * slice accessor distinguishes work per mounted frame from work per decoration.
 *
 * Glossary
 * [Fragment](../../../metamorphosis/ontology/glossary.md#term-fragment) — A rectangle emitted by the browser for part of a text range in this frame.
 * [Scalar gap](../../../metamorphosis/ontology/glossary.md#term-text-gap) — A boundary in the canonical block, counted in Unicode scalars from its start.
 * [Bounded-work check](../../../metamorphosis/ontology/glossary.md#term-bounded-work) — A comparison of counted work at different input sizes.
 */
import { createRoot, createSignal, onCleanup } from 'solid-js';
import { spatialGeometry as createMountedFrameGeometry } from './geometry.jsx';

/**
 * Return one row of actual slice accessor and DOM range reads for each density.
 * Mount, resize and initial effects settle before counting. Each replacement
 * dirties the same frame. Teardown releases its DOM, observers and queued work
 * even if a measurement fails. The caller compares counts against its oracle.
 */
export async function measureDecoratedFrameReads() {
  const frame = document.createElement('div');
  frame.innerHTML = '<span class="folio-ink"><span>abc</span></span>';
  document.body.append(frame);
  let sliceReads = 0;
  const instrument = { rangeReads: 0 };
  const slice = { start: 0, end: 3 };
  const afterFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  let disposeRoot;
  try {
    const setDecorations = createRoot((dispose) => {
      disposeRoot = dispose;
      const [decorations, setDecorations] = createSignal([]);
      // Only the decoration membership for this mounted node is reactive.
      const editor = {
        decorations: {
          nodes: {
            get occurrence() {
              return decorations();
            },
          },
        },
      };
      const nodeKeys = new Map([['block', 'occurrence']]);
      // Unit zoom and disabled Threads isolate fragment measurement from stage placement.
      const geometry = createMountedFrameGeometry(
        editor,
        () => nodeKeys,
        () => 1,
        () => false,
        () => '',
        instrument,
      );
      const content = { revision: 0, payload: { id: 'block' } };
      const readSlice = () => {
        sliceReads++;
        return slice;
      };
      onCleanup(geometry.mount(frame, content, { id: 'block' }, readSlice));
      const overlay = geometry.overlay(content, readSlice);
      overlay.style.position = 'absolute';
      frame.append(overlay);
      return setDecorations;
    });
    await afterFrame();
    await afterFrame();
    // Alternate two distinct start gaps in the last case to catch caches that
    // remember only the immediately preceding range.
    const results = [];
    for (const [count, distinctIntervals] of [
      [0, 0],
      [1, 1],
      [128, 1],
      [128, 2],
    ]) {
      sliceReads = 0;
      instrument.rangeReads = 0;
      const decorations = Array.from({ length: count }, (_, index) => ({
        range: { start: index % distinctIntervals, end: 3 },
        fill: index % 2 ? 'blue' : 'red',
        runtimeKey: String(index),
      }));
      setDecorations(decorations);
      await afterFrame();

      // Region emits one path per fragment. Our three-character span fits on
      // one line, so every decoration must keep its own keyed and coloured path.
      const paths = [...frame.querySelectorAll('svg path')];
      const shapesByStart = new Map();
      for (const [index, decoration] of decorations.entries()) {
        const path = paths[index];
        const shape = path?.getAttribute('d');
        const previous = shapesByStart.get(decoration.range.start);
        if (
          !shape ||
          (previous && previous !== shape) ||
          path.getAttribute('data-decoration-key') !== decoration.runtimeKey + ':0' ||
          path.getAttribute('fill') !== decoration.fill
        ) {
          throw Error('Decoration identity, geometry or style changed at index ' + index);
        }
        shapesByStart.set(decoration.range.start, shape);
      }
      if (paths.length !== count || new Set(shapesByStart.values()).size !== distinctIntervals) {
        throw Error('Distinct decoration intervals lost their rendered paths');
      }
      results.push({
        decorations: count,
        distinctIntervals,
        sliceReads,
        rangeReads: instrument.rangeReads,
      });
    }
    return results;
  } finally {
    disposeRoot?.();
    frame.remove();
  }
}
