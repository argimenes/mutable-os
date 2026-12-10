/** A self-contained replay for the illustration in episode 017. The controller
 * owns every state transition. A single synchronous call decides and publishes
 * a completion, so no other transition can interleave between guard and write.
 * Workers can deliver late and release only the resource captured by their own
 * task. The two replay observations cover precisely this ordering of events.
 * Glossary: a witness is an observation with a stated scope.
 * ../../../metamorphosis/ontology/glossary.md#term-witness
 */
type ExportId = 'A' | 'B';

/** Evaluate the illustrated overlap once, before any frame is rendered. The
 * replay returns two observations for the evidence marks at the end of scene 6. */
export function replayOverlappingExports() {
  // Each export has a distinct identity and owns its resource until cleanup.
  const liveResources = new Set<ExportId>();
  // The controller decides which task may publish. The worker keeps its own id.
  let current: ExportId | undefined;
  // This is publication eligibility, independent of the worker's physical exit.
  let running = false;
  // The publication slot belongs to the current generation and starts empty.
  let published: ExportId | undefined;

  function startExport(id: ExportId) {
    current = id;
    running = true;
    liveResources.add(id);
    published = undefined;
  }
  function requestCancellation(id: ExportId) {
    if (current === id) running = false;
  }
  function acceptResult(id: ExportId) {
    if (current !== id || !running) return false;
    published = id;
    return true;
  }
  startExport('A');
  requestCancellation('A');
  startExport('B');
  const acceptedLateResult = acceptResult('A');
  liveResources.delete('A');
  return {
    // A's queued delivery reached the gate and left the publication slot empty.
    rejectedLateResult: !acceptedLateResult && published === undefined,
    // Cleanup retired A's own resource while B kept its identity and resource.
    preservedCurrentExport: current === 'B' && running && liveResources.has('B') && !liveResources.has('A'),
  };
}
