/** Measure committed edits through the bundled public editor in Chromium with one and two
 * mounted occurrences. Burst samples time synchronous dispatch; paced samples include the
 * wait for a requested frame. Counter deltas cover the burst only, including queued
 * projection work drained before sampling. */

/**
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One mounted view of the shared trial editor.
 * [Burst](../../ontology/glossary.md#term-burst) — Repeated synchronous insert/delete cycles without waiting between calls.
 * [Paced frame](../../ontology/glossary.md#term-paced-frame) — Elapsed time from dispatch until the next animation-frame callback.
 * [Delivery](../../ontology/glossary.md#term-delivery) — A committed notification passed to a subscriber.
 */

/** Create and dispose one trial per size/mark-count pair. Return a row per occurrence count
 * with latency in milliseconds and cumulative-work differences. The page must already
 * serve the bundled editor. */
export async function browserWorkload() {
  const { start } = await import('/prototypes/i1.js');
  const waitForNextFrame = () => new Promise(requestAnimationFrame);
  const rows = [];
  for (const [size, count] of [
    [1000, 8],
    [10000, 64],
  ]) {
    const host = document.createElement('section');
    document.body.append(host);
    const trial = start(host);
    const editor = trial.editor;
    const dispatchAtCurrentRevision = (command) => editor.dispatch(command, editor.revision);
    for (const m of editor.marks()) dispatchAtCurrentRevision({ kind: 'remove', id: m.id });
    dispatchAtCurrentRevision({
      kind: 'replace',
      start: 0,
      end: editor.scalarAt(editor.read().length),
      text: 'word '.repeat(size / 5),
    });
    for (let i = 0; i < count; i++) {
      const start = Math.floor((i * (size - 25)) / count);
      dispatchAtCurrentRevision({ kind: 'annotate', start, end: start + 25, type: 'trial/red@1' });
    }
    const peerHost = document.createElement('div');
    document.body.append(peerHost);
    for (const clients of [1, 2]) {
      const mountStart = performance.now();
      if (clients === 2) trial.mount(peerHost);
      await waitForNextFrame();
      const readyFrameMs = performance.now() - mountStart;
      const syncInsertSamples = [];
      const workBeforeBurst = trial.runtime.work();
      for (let i = 0; i < 50; i++) {
        const start = Math.floor(size / 2);
        const insertStart = performance.now();
        dispatchAtCurrentRevision({ kind: 'replace', start, end: start, text: 'x' });
        const inserted = performance.now() - insertStart;
        dispatchAtCurrentRevision({ kind: 'replace', start, end: start + 1, text: '' });
        if (i >= 10) syncInsertSamples.push(inserted);
      }
      await waitForNextFrame(); // include all queued projection work in locality counters
      const workAfterBurst = trial.runtime.work();
      /** Pace the second trial at frame boundaries so its samples include scheduling and
       * rendering opportunity. These elapsed times are separate from dispatch cost. */
      const pacedFrameSamples = [];
      for (let i = 0; i < 12; i++) {
        const start = Math.floor(size / 2);
        const insertStart = performance.now();
        dispatchAtCurrentRevision({ kind: 'replace', start, end: start, text: 'x' });
        await waitForNextFrame();
        pacedFrameSamples.push(performance.now() - insertStart);
        dispatchAtCurrentRevision({ kind: 'replace', start, end: start + 1, text: '' });
        await waitForNextFrame();
      }
      pacedFrameSamples.sort((a, b) => a - b);
      syncInsertSamples.sort((a, b) => a - b);
      rows.push({
        /** Number of Unicode scalars in the fixture before the measured edits. */
        size,
        /** Number of 25-scalar Properties created before mounting the peer. */
        count,
        /** Number of simultaneously mounted occurrences of the shared editor. */
        clients,
        /** Milliseconds from the start of this occurrence configuration until the first frame, including peer mount when clients is two. */
        readyFrameMs: readyFrameMs,
        /** Sixth of twelve sorted insertion-to-next-frame measurements, in milliseconds. */
        pacedFrameMedianMs: pacedFrameSamples[5],
        /** Longest of twelve insertion-to-next-frame measurements, in milliseconds. */
        pacedFrameMaxMs: pacedFrameSamples[11],
        /** Twentieth of forty sorted synchronous insertion measurements retained after warmup, in milliseconds. */
        medianMs: syncInsertSamples[19],
        /** Thirty-eighth of forty sorted synchronous insertion measurements retained after warmup, in milliseconds. */
        p95Ms: syncInsertSamples[37],
        /** Longest retained synchronous insertion time across the forty post-warmup samples, in milliseconds. */
        maxMs: syncInsertSamples.at(-1),
        /** Property segment visits during all fifty burst pairs and their final frame. */
        segmentVisits: workAfterBurst.segmentVisits - workBeforeBurst.segmentVisits,
        /** Committed delta deliveries to Block subscribers across all fifty burst pairs and their final frame. */
        deliveries: workAfterBurst.deliveries - workBeforeBurst.deliveries,
        /** Whole-text reads across all fifty burst pairs and their final frame. */
        fullTextReads: workAfterBurst.textReads - workBeforeBurst.textReads,
        /** Whole-Property-inventory reads across all fifty burst pairs and their final frame. */
        fullMarkReads: workAfterBurst.markReads - workBeforeBurst.markReads,
      });
    }
    trial.dispose();
    host.remove();
    peerHost.remove();
  }
  return rows;
}
