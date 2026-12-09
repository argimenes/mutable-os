/** Independently display the source revision and newest observed geometry generation.
 * Source and geometry have separate publication lifetimes. Their notifications merely
 * accumulate facts. One occurrence-owned paint key publishes the current readout.
 *
 * Glossary
 * [Publication](../../../ontology/glossary.md#term-publication) — notification of one completed semantic or geometry revision.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the presentation supplying measured generation numbers.
 */
export function mountSourceReadout(presentation, editor, output) {
  const frame = presentation.frame.reactions();
  const paintKey = {};
  // An optional inspection pins a selected source interval. It shares the proof
  // renderer’s rectangles without contributing a stroke or keeping the source alive.
  let passage;
  const damaged = new Set();
  let revision = editor.revision,
    generation = 0,
    paints = 0,
    sourceEvents = 0,
    geometryEvents = 0;
  function paintReadout() {
    for (const id of damaged)
      generation = Math.max(generation, presentation.slice(id)?.generation ?? 0);
    damaged.clear();
    paints++;
    const image = passage?.read();
    output.textContent =
      `Source revision ${revision} · measured generation ${generation}` +
      (image?.status === 'exact' ? ` · passage fragments ${image.fragments.length}` : '');
  }
  frame.own(
    editor.subscribeOwner('revision', (state) => {
      revision = state.revision;
      sourceEvents++;
      frame.enqueue('paint', paintKey, paintReadout);
    }),
  );
  presentation.observeCurrent(frame, (notice) => {
    for (const row of notice.rows) damaged.add(row.id);
    geometryEvents++;
    frame.enqueue('paint', paintKey, paintReadout);
  });
  frame.own(() => {
    damaged.clear();
    output.textContent = '';
  });
  frame.enqueue('paint', paintKey, paintReadout);
  return {
    /** Pin or move an explicitly inspected passage in Block-local scalar gaps. */
    inspectPassage(interval) {
      if (passage) passage.update(interval);
      else passage = presentation.requestFragments(frame, interval, paintReadout);
    },
    /** Count received source/geometry publications and executed keyed readout reactions. */
    work: () => ({ sourceEvents, geometryEvents, paints, revision, generation }),
    dispose: frame.dispose,
  };
}
