// Executed in Chromium by browser.mjs. All setup, intended layout reads and
// results collection are outside the per-edit timing interval.
export async function browserWorkload() {
  const { start } = await import('/prototypes/i1.js');
  const frame = () => new Promise(requestAnimationFrame),
    rows = [];
  for (const [size, count] of [
    [1000, 8],
    [10000, 64],
  ]) {
    const host = document.createElement('section');
    document.body.append(host);
    const trial = start(host),
      editor = trial.editor;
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
      const begin = performance.now();
      if (clients === 2) trial.mount(peer);
      await frame();
      const ready = performance.now() - begin,
        samples = [];
      const work = trial.runtime.work();
      for (let i = 0; i < 50; i++) {
        const start = Math.floor(size / 2),
          t = performance.now();
        dispatch({ kind: 'replace', start, end: start, text: 'x' });
        const inserted = performance.now() - t;
        dispatch({ kind: 'replace', start, end: start + 1, text: '' });
        if (i >= 10) samples.push(inserted);
      }
      await frame(); // include all queued projection work in locality counters
      const end = trial.runtime.work();
      const paced = [];
      for (let i = 0; i < 12; i++) {
        const start = Math.floor(size / 2),
          t = performance.now();
        dispatch({ kind: 'replace', start, end: start, text: 'x' });
        await frame();
        paced.push(performance.now() - t);
        dispatch({ kind: 'replace', start, end: start + 1, text: '' });
        await frame();
      }
      paced.sort((a, b) => a - b);
      samples.sort((a, b) => a - b);
      rows.push({
        size,
        count,
        clients,
        readyFrameMs: ready,
        pacedFrameMedianMs: paced[5],
        pacedFrameMaxMs: paced[11],
        medianMs: samples[19],
        p95Ms: samples[37],
        maxMs: samples.at(-1),
        segmentVisits: end.segmentVisits - work.segmentVisits,
        deliveries: end.deliveries - work.deliveries,
        fullTextReads: end.textReads - work.textReads,
        fullMarkReads: end.markReads - work.markReads,
      });
    }
    trial.dispose();
    host.remove();
    peer.remove();
  }
  return rows;
}
