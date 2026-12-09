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
    output.textContent = `Source revision ${revision} · measured generation ${generation}`;
  }
  const stopSource = editor.subscribeOwner('revision', (state) => {
    revision = state.revision;
    sourceEvents++;
    frame.enqueue('paint', paintKey, paintReadout);
  });
  const stopGeometry = presentation.observeGeometry((ids) => {
    for (const id of ids) damaged.add(id);
    geometryEvents++;
    frame.enqueue('paint', paintKey, paintReadout);
  });
  frame.enqueue('paint', paintKey, paintReadout);
  return {
    /** Count received source/geometry publications and executed keyed readout reactions. */
    work: () => ({ sourceEvents, geometryEvents, paints, revision, generation }),
    dispose() {
      stopSource();
      stopGeometry();
      frame.dispose();
      damaged.clear();
      output.textContent = '';
    },
  };
}
