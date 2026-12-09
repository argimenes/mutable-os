/** Run the representative I5-C exercise inside the existing desktop server. Two editable
 * native occurrences share one leased Document. The search excerpt owns only an immutable
 * index reader and its registered presentation. The in-memory exercise does not open files
 * from the user's Workspace. Public exports also support repeatable Chrome qualification.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one independent mount, with its own width, overrides and geometry.
 * [Edition](../../ontology/glossary.md#term-checkpoint) — captured source bytes used for one immutable index build.
 */
import {
  createRegistry,
  resolveBlockProperties,
  selectInheritableBlockProperties,
} from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
import {
  commandRegistry,
  createResolver,
  indexSavedTextBlocks,
  installCommands,
  memoryStorage,
  retrieveAnnotatedBlock,
} from '@metamorphosis/chrysalis-i1/application';
import { mountAnnotationMinimap } from '../qualification/i5c/minimap.mjs';
import { mountSourceReadout } from '../qualification/i5c/source-readout.mjs';
import { installProofBracket, proofBracket } from '../qualification/i5c/proof-bracket.mjs';
import { clip, makeProofEdition, passageRef, peerRef } from '../qualification/i5c/passage.mjs';

const element = (id) => document.getElementById(id);
/** Create the demo and bind user controls. Dispose reverses each mount and releases
 * the sole live source. The saved fragment has its own explicit refresh operation. */
async function openPresentationLaboratory() {
  const url = new URL(location.href);
  const extra = Number(url.searchParams.get('unrelated') ?? 0);
  if (!Number.isSafeInteger(extra) || extra < 0 || extra > 2000)
    throw Error('Expected 0–2000 controls');
  const config = await (await fetch('/config')).json();
  const registry = createRegistry();
  installFoundation(registry);
  const views = createViews(undefined, undefined, {
    semanticPresentation: config.semanticPresentation !== false,
  });
  const ports = new Map();
  const deferredConsumers = new Map();
  installFoundationViews(views, registry, {
    showOwnerStatus: false,
    presentation(port) {
      const id = port.surface.closest('.mount')?.id;
      if (id) ports.set(id, port);
      if (id === 'first') {
        deferredConsumers.set('minimap', mountAnnotationMinimap(port, element('minimap')));
        deferredConsumers.set(
          'readout',
          mountSourceReadout(port, resource.editor(passageRef), element('readout')),
        );
      }
    },
  });
  installProofBracket(registry, views);
  const commands = commandRegistry();
  installCommands(commands);
  const storage = memoryStorage();
  const resource = await createResolver({ registry, commands, storage }).create('proof.ink', {
    seed: makeProofEdition(extra),
  });
  const overrideListeners = new Set();
  let fontSize = 18;
  const context = {
    occurrence: {
      id: 'first-view',
      properties: () => [{ id: 'local-size', type: types.fontSize, value: fontSize }],
      subscribe(receive) {
        overrideListeners.add(receive);
        return () => overrideListeners.delete(receive);
      },
    },
  };
  const releases = new Map();
  releases.set('first', views.mount(resource, passageRef, element('first'), context));
  releases.set('second', views.mount(resource, passageRef, element('second')));
  releases.set('other', views.mount(resource, peerRef, element('other')));
  releases.set(
    'empty',
    views.mount(resource, { owner: passageRef.owner, id: 'empty' }, element('empty')),
  );
  let editionRevision = -1;
  let excerpt;
  let sourceRowsRead = 0;
  let refreshEpoch = 0;
  /** Capture and index on explicit request. A superseded or closed result cannot replace
   * the currently visible saved occurrence. The reader never acquires an editable port. */
  async function refreshExcerpt() {
    const epoch = ++refreshEpoch;
    // Capture the requested interval against the same live revision as this explicit
    // save. A short edited Block can yield an empty saved excerpt at its final gap.
    const length = resource.editor(passageRef).length;
    const interval = { start: Math.min(length, clip.start), end: Math.min(length, clip.end) };
    await resource.save();
    const { bytes } = await storage.read('proof.ink');
    const rows = new Map();
    await indexSavedTextBlocks(bytes, registry, {
      write: async (key, data) => rows.set(key, data),
    });
    let reads = 0;
    const snapshot = await retrieveAnnotatedBlock(
      {
        read: async (key) => {
          reads++;
          return rows.get(key);
        },
      },
      passageRef,
      { interval },
    );
    if (epoch !== refreshEpoch) return;
    releases.get('excerpt')?.();
    releases.set('excerpt', views.mountRetrieved(snapshot, element('excerpt')));
    excerpt = snapshot;
    editionRevision = snapshot.revision;
    sourceRowsRead = reads;
    element('edition').textContent =
      `Saved revision ${editionRevision} · source gaps ${interval.start}–${interval.end} · ${reads} keyed reads`;
  }
  const events = new AbortController();
  function listen(id, event, action) {
    element(id).addEventListener(
      event,
      () =>
        Promise.resolve()
          .then(action)
          .catch((error) => {
            element('status').textContent = String(error);
          }),
      { signal: events.signal },
    );
  }
  function setSize(value) {
    fontSize = value;
    element('size-value').value = value + ' px';
    for (const change of overrideListeners) change();
  }
  /** Inspect this lab placement's current semantic winner without sampling a DOM style.
   * The source has one authored parent. Resolve that parent's contributions first. */
  function effectiveFirstSize() {
    const parent = resource.parent(passageRef).parent;
    const parentWinners = resolveBlockProperties(registry, {
      target: parent,
      blockType: resource.type(parent),
      entity: resource.blockProperties(parent),
    });
    const winners = resolveBlockProperties(registry, {
      target: passageRef,
      blockType: types.text,
      entity: resource.blockProperties(passageRef),
      inherited: selectInheritableBlockProperties(registry, parentWinners),
      occurrence: { id: context.occurrence.id, properties: context.occurrence.properties() },
    });
    return winners.find((winner) => winner.type === types.fontSize);
  }
  function setWidth(value) {
    element('first').style.width = value + 'px';
    element('width-value').value = value + ' px';
  }
  function setStroke(value) {
    resource.semantics.dispatch({ kind: 'updateProperty', property: 5, value }, resource.revision);
  }
  function showCounters() {
    for (const id of ['first', 'second']) {
      const port = ports.get(id);
      if (!port) continue;
      const work = port.metrics();
      const overflow = port.overflowSegments();
      const generation = port.slice(5)?.generation;
      element(id + '-counts').textContent = [
        generation === undefined ? 'No active proof mark' : 'Proof generation ' + generation,
        work.measurementPasses + ' measurement passes',
        work.layoutReads + ' layout reads',
        work.rendererUpdates + ' renderer updates',
        'Overflow Segments: ' + (overflow.length ? overflow.join(', ') : 'none'),
      ].join(' · ');
    }
  }
  listen('size', 'input', () => setSize(Number(element('size').value)));
  listen('width', 'input', () => setWidth(Number(element('width').value)));
  listen('ink', 'input', () => setStroke(element('ink').value));
  for (const direction of ['undo', 'redo'])
    listen(direction, 'click', () =>
      resource.editor(passageRef).dispatch({ kind: direction }, resource.revision),
    );
  listen('refresh', 'click', refreshExcerpt);
  listen('inspect', 'click', showCounters);
  listen('retire', 'click', () =>
    resource.semantics.dispatch({ kind: 'removeProperty', property: 5 }, resource.revision),
  );
  await refreshExcerpt();
  let closed = false;
  function closeOccurrence(id) {
    const release = releases.get(id);
    if (!release) return;
    releases.delete(id);
    if (id === 'first') {
      for (const consumer of deferredConsumers.values()) consumer.dispose();
      deferredConsumers.clear();
    }
    release();
    ports.delete(id);
  }
  function dispose() {
    if (closed) return;
    closed = true;
    refreshEpoch++;
    events.abort();
    for (const id of [...releases.keys()].reverse()) closeOccurrence(id);
    resource.close({ discard: true });
  }
  window.addEventListener(
    'pagehide',
    (event) => {
      if (!event.persisted) dispose();
    },
    { signal: events.signal },
  );
  element('status').textContent =
    'Live views are editable. The excerpt changes when you save and refresh it.';
  return {
    registry,
    views,
    resource,
    ports,
    deferredConsumers,
    proofBracket,
    closeOccurrence,
    setSize,
    effectiveFirstSize,
    setWidth,
    setStroke,
    refreshExcerpt,
    dispose,
    showCounters,
    get excerpt() {
      return excerpt;
    },
    get editionRevision() {
      return editionRevision;
    },
    get sourceRowsRead() {
      return sourceRowsRead;
    },
  };
}
/** Running isolated lab session. A failed setup is visible on the page and rejects the
 * readiness promise, so automated qualification cannot mistake an empty page for success. */
export const laboratory = openPresentationLaboratory().catch((error) => {
  element('status').textContent = String(error);
  throw error;
});
