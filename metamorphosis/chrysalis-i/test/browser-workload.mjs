/** Measure committed edits through the bundled public editor in Chromium with one and two
 * mounted occurrences. Burst samples time synchronous dispatch; paced samples include the
 * wait for a requested frame. Counter deltas cover the burst only, including queued
 * projection work drained before sampling. */

/**
 * Glossary
 * Occurrence — One mounted view of the shared trial editor.
 * Burst — Repeated synchronous insert/delete cycles without waiting between calls.
 * Paced frame — Elapsed time from dispatch until the next animation-frame callback.
 * Delivery — A committed notification passed to a subscriber.
 */

/** Create and dispose one trial per size/mark-count pair. Return a row per occurrence count
 * with latency in milliseconds and cumulative-work differences. The page must already
 * serve the bundled editor. */
export async function browserWorkload() {
  const { start } = await import('/prototypes/i1.js');
  const nextFrame = () => new Promise(requestAnimationFrame);
  const rows = [];
  for (const [size, count] of [
    [1000, 8],
    [10000, 64],
  ]) {
    const host = document.createElement('section');
    document.body.append(host);
    const trial = start(host);
    const editor = trial.editor;
    const dispatch = (cmd) => editor.dispatch(cmd, editor.revision);
    for (const m of editor.marks()) dispatch({ kind: 'remove', id: m.id });
    dispatch({
      kind: 'replace',
      start: 0,
      end: editor.scalarAt(editor.read().length),
      text: 'word '.repeat(size / 5),
    });
    for (let i = 0; i < count; i++) {
      const start = Math.floor((i * (size - 25)) / count);
      dispatch({ kind: 'annotate', start, end: start + 25, type: 'trial/red@1' });
    }
    const peer = document.createElement('div');
    document.body.append(peer);
    for (const clients of [1, 2]) {
      const mountStart = performance.now();
      if (clients === 2) trial.mount(peer);
      await nextFrame();
      const readyFrameMs = performance.now() - mountStart;
      const syncInsertSamples = [];
      const workBeforeBurst = trial.runtime.work();
      for (let i = 0; i < 50; i++) {
        const start = Math.floor(size / 2);
        const insertStart = performance.now();
        dispatch({ kind: 'replace', start, end: start, text: 'x' });
        const inserted = performance.now() - insertStart;
        dispatch({ kind: 'replace', start, end: start + 1, text: '' });
        if (i >= 10) syncInsertSamples.push(inserted);
      }
      await nextFrame(); // include all queued projection work in locality counters
      const workAfterBurst = trial.runtime.work();
      /** Pace the second trial at frame boundaries so its samples include scheduling and
       * rendering opportunity. These elapsed times are separate from dispatch cost. */
      const pacedFrameSamples = [];
      for (let i = 0; i < 12; i++) {
        const start = Math.floor(size / 2);
        const insertStart = performance.now();
        dispatch({ kind: 'replace', start, end: start, text: 'x' });
        await nextFrame();
        pacedFrameSamples.push(performance.now() - insertStart);
        dispatch({ kind: 'replace', start, end: start + 1, text: '' });
        await nextFrame();
      }
      pacedFrameSamples.sort((a, b) => a - b);
      syncInsertSamples.sort((a, b) => a - b);
      rows.push({
        size,
        count,
        clients,
        readyFrameMs: readyFrameMs,
        pacedFrameMedianMs: pacedFrameSamples[5],
        pacedFrameMaxMs: pacedFrameSamples[11],
        medianMs: syncInsertSamples[19],
        p95Ms: syncInsertSamples[37],
        maxMs: syncInsertSamples.at(-1),
        segmentVisits: workAfterBurst.segmentVisits - workBeforeBurst.segmentVisits,
        deliveries: workAfterBurst.deliveries - workBeforeBurst.deliveries,
        fullTextReads: workAfterBurst.textReads - workBeforeBurst.textReads,
        fullMarkReads: workAfterBurst.markReads - workBeforeBurst.markReads,
      });
    }
    trial.dispose();
    host.remove();
    peer.remove();
  }
  return rows;
}
