/** Exercise public renderer failure and withdrawal from the laboratory's browser page.
 * A provider owns only one acquired render pass. Saved callbacks, closed occurrences and
 * subtrees whose underlying source remains valid must obey independent lifetimes.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounting of a semantic Block.
 * [Publication](../../ontology/glossary.md#term-publication) — first observation of the established semantic or presentation generation.
 */
export async function exerciseRendererLifetimes() {
  const lab = await (await import('/geometry-lab.js')).laboratory;
  const { resource, registry, views } = lab;
  const ref = resource.first;
  const assert = (condition, message) => {
    if (!condition) throw Error(message);
  };
  async function settle() {
    let previous = '',
      stable = 0;
    for (let i = 0; i < 30; i++) {
      await new Promise(requestAnimationFrame);
      const state = JSON.stringify([...lab.ports].map(([id, port]) => [id, port.metrics()]));
      stable = state === previous ? stable + 1 : 0;
      if (stable === 3) return;
      previous = state;
    }
    throw Error('Renderer lifecycle work did not settle');
  }
  function register(type, render) {
    registry.install({
      annotations: [{ key: type, label: type, includeStart: false, includeEnd: false }],
    });
    return views.registerStandoffRenderer(type, { render });
  }
  function author(type, at, target = ref.id) {
    return resource.semantics.dispatch(
      {
        kind: 'createProperty',
        owner: { kind: 'document' },
        type,
        value: true,
        segments: [{ block: target, anchor: { kind: 'range', start: at, end: at + 2 } }],
      },
      resource.revision,
    );
  }
  const active = lab.ports.get('second');
  const peer = lab.ports.get('other');
  const sharedBefore = peer.metrics();
  const duplicateDraw = (slice, drawing) => {
    const fragment = slice.fragments[0];
    if (fragment) drawing.path('shared-span', `M ${fragment.x} ${fragment.laneY} h 2`, '#444444');
  };
  register('witness/shared-a@1', duplicateDraw);
  register('witness/shared-b@1', duplicateDraw);
  author('witness/shared-a@1', 0, 'other');
  author('witness/shared-b@1', 0, 'other');
  await settle();
  const sharedAfter = peer.metrics();
  const shared = {
    measurementPasses: sharedAfter.measurementPasses - sharedBefore.measurementPasses,
    misses: sharedAfter.cacheMisses - sharedBefore.cacheMisses,
    hits: sharedAfter.cacheHits - sharedBefore.cacheHits,
    rendererUpdates: sharedAfter.rendererUpdates - sharedBefore.rendererUpdates,
  };
  assert(
    shared.measurementPasses === 1 &&
      shared.misses === 1 &&
      shared.hits >= 1 &&
      shared.rendererUpdates === 2,
    'Distinct registered renderers did not share one native measurement ' + JSON.stringify(shared),
  );

  const segment = resource.semantics.property(8).segments[0];
  const selector = '#first g[data-segment="' + segment.id + '"]';
  assert(document.querySelector(selector), 'Missing discontinuous segment before retirement');
  resource.semantics.dispatch(
    { kind: 'removeSegment', property: 8, segment: segment.id },
    resource.revision,
  );
  await settle();
  assert(!document.querySelector(selector), 'Retired Segment retained a drawing');
  assert(
    resource.semantics.property(8).segments.length === 2,
    'Retiring one Segment changed its siblings',
  );
  resource.editor(ref).dispatch({ kind: 'undo' }, resource.revision);
  await settle();
  assert(document.querySelector(selector), 'Undo did not restore the identified drawing');
  const before = active.metrics();
  const releaseFailure = register('witness/failure@1', (slice, drawing) => {
    const f = slice.fragments[0];
    if (!f) return;
    drawing.path('partial', `M ${f.x} ${f.laneY} h 2`, '#555555');
    throw Error('Deliberate independent renderer failure');
  });
  const bad = author('witness/failure@1', 0);
  await settle();
  assert(resource.semantics.property(bad.property), 'A broken renderer corrupted authored state');
  assert(
    active.metrics().rendererFailures > before.rendererFailures,
    'Failure did not reach its occurrence counter',
  );
  assert(
    !document.querySelector('g[data-renderer="witness/failure@1"]'),
    'Partial failed drawing leaked',
  );
  assert(
    document.querySelector('#second g[data-renderer="scholar/proof-bracket@1"]'),
    'Failure withdrew an unrelated provider',
  );
  releaseFailure();

  // A saved drawing capability may be used only during its acquiring callback.
  let retained,
    callbacks = 0,
    requested = false,
    withdrawLater;
  const type = 'witness/lifetime@1';
  const withdraw = register(type, (slice, drawing) => {
    const f = slice.fragments[0];
    if (!f) return;
    callbacks++;
    drawing.path('line', `M ${f.x} ${f.laneY} h 2`, '#444444');
    retained = drawing;
    if (!requested) {
      requested = true;
      active.invalidateLayout();
    }
    withdrawLater?.();
  });
  const good = author(type, 0);
  await settle();
  let refused = false;
  try {
    retained.path('expired', 'M 0 0 h 5', '#111111');
  } catch {
    refused = true;
  }
  assert(refused, 'A retained drawing capability accepted stale work');
  const hits = resource.semantics.property(good.property).segments;
  assert(
    active.slice(hits[0].id)?.status === 'exact',
    'Invalidation during publication lost the final exact result',
  );
  const old = active.slice(hits[0].id);
  const oldJSON = JSON.stringify(old);
  active.invalidateLayout();
  assert(!active.slice(hits[0].id), 'A pending layout exposed its prior slice as current');
  await settle();
  assert(
    oldJSON === JSON.stringify(old) && Object.isFrozen(old),
    'A stale slice was mutated in place',
  );
  // Close the first occurrence while its own metrics are dirty. No scheduled frame may re-enter it.
  const first = lab.ports.get('first');
  first.invalidateLayout();
  const firstBefore = first.metrics();
  lab.closeOccurrence('first');
  await settle();
  assert(
    first.metrics().framesFlushed === firstBefore.framesFlushed,
    'Frame delivered after disposal',
  );
  assert(!document.querySelector('#first svg'), 'Closed occurrence retained its SVG surface');
  assert(document.querySelector('#second svg'), 'Independent occurrence lost its SVG surface');

  // A registered renderer may withdraw itself and close its mount synchronously.
  withdrawLater = () => {
    withdraw();
    lab.closeOccurrence('second');
  };
  resource.semantics.dispatch(
    { kind: 'updateProperty', property: good.property, meta: { revision: 'withdraw' } },
    resource.revision,
  );
  await settle();
  assert(!document.querySelector('#second svg'), 'Publication-time disposal retained its host');
  assert(
    !document.querySelector('g[data-renderer="witness/lifetime@1"]'),
    'Withdrawn provider left drawings',
  );
  assert(document.querySelector('#excerpt svg'), 'Independent saved excerpt lost its drawings');
  assert(resource.semantics.property(good.property), 'Source was retired with its view');
  return {
    rendererFailures: active.metrics().rendererFailures - before.rendererFailures,
    callbacks,
    shared,
    retiredSegmentRestored: true,
    staleDrawingRefused: refused,
    queuedFrameCancelled: true,
    closedDuringPublication: true,
    otherSavedOccurrenceRetained: true,
  };
}
