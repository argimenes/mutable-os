/** Maintain mention membership for one edition while a consumer needs it.
 * Rebase text offsets in the writer. The projection tracks stable Property and
 * Segment handles and resolves scalar gaps only when a consumer navigates.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted reading or editing presentation.
 * [Segment](../../ontology/glossary.md#term-segment) — identified local mention extent.
 */
import { isNominated } from '../media/entity-qualification.mjs';
import { editionProperties, readableTypes } from '../media/vocabulary.mjs';
import { entityReferenceKey } from '../media/knowledge-reference.mjs';
export const entityTypes = readableTypes(editionProperties.entityReference);

/** Exclude alternate judgements from ordinary Edition demand. */
function ordinaryMention(property,cabinet) {
  if (isNominated(property)) return {key:entityReferenceKey(property.value,cabinet),judgement:''};
}

/** Start one Cabinet-qualified membership projection for the edition. A
 * committed edit examines only affected headers. A viewport uses native Text
 * subscriptions while explicitly demanded so scrolling cannot change membership. */
export function observeMentions(view, changed, cabinet, groups = new Map(), classify = ordinaryMention) {
  const { lease } = view;
  // A Property id owns the previous group key and Segment ids, including when
  // a committed edit has already removed those handles from the writer.
  const byHeader = new Map();
  const segmentHeader = new Map();
  // Active mounted peers per Text Block and the lease's one delta registration.
  const observed = new Map();
  // Whole-edition consumers borrow native Text and topology subscriptions
  // only for the lifetime of their existing mention demand.
  const logicalText = new Map(), logicalParents = new Map();
  // Share the ordered subscription pass. Include independent resident
  // Gloss roots once, without following their individual uses.
  const readTree = () => view.concertina?.readTree() ?? view.readLogicalTextTree?.();
  const initialTree = readTree();
  const hasLogicalText = !!initialTree;

  function replaceProperty(id, affected) {
    const old = byHeader.get(id),
      property = lease.semantics.property(id);
    // A demanding inspector can retain alternate headers under a separate
    // policy. Edition consumers still receive ordinary membership only.
    const state = property && entityTypes.includes(property.type) ? classify(property,cabinet) : undefined;
    const key = state?.key;
    const next =
      key !== undefined
        ? { entity: key, judgement: state.judgement, segments: property.segments.map((s) => s.id) }
        : undefined;
    if (old?.entity === next?.entity && old?.judgement === next?.judgement && old?.segments.join() === next?.segments.join())
      return;
    if (old) {
      affected?.add(old.entity);
      for (const segment of old.segments) segmentHeader.delete(segment);
      const group = groups.get(old.entity);
      group.delete(id);
      if (!group.size) groups.delete(old.entity);
      byHeader.delete(id);
    }
    if (next) {
      affected?.add(next.entity);
      for (const segment of next.segments) segmentHeader.set(segment, id);
      byHeader.set(id, next);
      const group = groups.get(next.entity) ?? new Map();
      groups.set(next.entity, group);
      group.set(id, next.segments);
    }
  }
  /* <site id="mentions.observe-header-membership" contributes="assertion:MentionProjectionConsumerIndependence"/> */
  function updateFromTextBlock(delta) {
    const ids = new Set(delta.headers ?? []);
    for (const change of delta.properties) {
      if (change.kind === 'created' && entityTypes.includes(change.after.type))
        ids.add(lease.semantics.segment(change.after.segment)?.header.id);
      if (change.kind === 'retired') ids.add(segmentHeader.get(change.before.segment));
    }
    if (ids.size) {
      const affected = new Set();
      for (const id of ids) if (Number.isInteger(id)) replaceProperty(id, affected);
      if (affected.size) changed([...affected]);
    }
    // Demand may lose a cut even when membership survives. Deliver only
    // after retiring removed handles from this same installed revision.
    view.onPlacementDelta?.(delta);
  }

  /** Subscribe to a mounted surface's Text Block through the edition lease.
   * Its mounted siblings can maintain membership when this surface retires. */
  function observeSurface(surface) {
    if (hasLogicalText) return;
    const target = surface.editor.target;
    let block = observed.get(target.id);
    if (!block) {
      block = { peers: new Map(), release: lease.editor(target).subscribe(updateFromTextBlock) };
      observed.set(target.id, block);
    }
    if (block.peers.has(surface)) return;
    const peer = block;
    const forget = () => {
      peer.peers.delete(surface);
      if (peer.peers.size) return;
      observed.delete(target.id);
      peer.release();
    };
    peer.peers.set(surface, forget);
    surface.signal.addEventListener('abort', forget, { once: true });
  }

  /** Reconcile logical subscriptions on an authored structural change. Plain
   * text delivery continues to use each Block's changed header identifiers. */
  function updateLogicalSubscriptionDirectory(tree = readTree()) {
    if (!tree) return;
    reconcileNativeReaders(logicalText, tree.text, ref => lease.editor(ref).subscribe(updateFromTextBlock));
    reconcileNativeReaders(logicalParents, tree.parents, ref =>
      lease.subscribeStructure(ref, event => {
        if (event.phase === 'release') return;
        updateLogicalSubscriptionDirectory();
        const affected = new Set(), headers = new Set(byHeader.keys());
        for (const type of entityTypes)
          for (const header of lease.semantics.headers(type)) headers.add(header.id);
        for (const id of headers) replaceProperty(id, affected);
        if (affected.size) changed([...affected]);
      }));
  }
  /** Add or retire the native observers associated with exact logical IDs. */
  function reconcileNativeReaders(readers, refs, observe) {
    const next = new Set(refs.map(ref => ref.id));
    for (const [id, release] of readers) {
      if (next.has(id)) continue;
      release();
      readers.delete(id);
    }
    for (const ref of refs)
      if (!readers.has(ref.id)) readers.set(ref.id, observe(ref));
  }

  for (const type of entityTypes)
    for (const h of lease.semantics.headers(type)) replaceProperty(h.id);
  if (hasLogicalText) updateLogicalSubscriptionDirectory(initialTree);
  else for (const surface of view.mentionSurfaces?.() ?? view.surfaces.values()) observeSurface(surface);

  return {
    groups,
    observeSurface,
    close() {
      view.concertina?.forgetTree();
      for (const block of observed.values()) {
        for (const [surface, forget] of block.peers) surface.signal.removeEventListener('abort', forget);
        block.release();
      }
      observed.clear();
      for (const directory of [logicalText, logicalParents]) {
        for (const release of directory.values()) release();
        directory.clear();
      }
    },
  };
}

/** Share one edition-local index between the pointer and instrument observers.
 * First demand builds it; last withdrawal releases it. An established Cabinet
 * is retained as interpretation metadata and confers no Knowledge acquisition. */
export function createMentionProjection(view, report = console.error) {
  // The Map object remains stable for observers through the one possible rekey.
  const groups = new Map();
  const observers = new Set();
  let index;
  let cabinet;
  let resonance = false;

  function publishMembership(keys) {
    for (const observer of [...observers]) {
      if (!observers.has(observer)) continue;
      try { observer.changed(keys); }
      catch (error) { observer.stop(); report(error); }
    }
  }
  function reconcileDemand() {
    if (!view.signal.aborted && (resonance || observers.size)) {
      index ??= observeMentions(view, publishMembership, cabinet, groups);
    } else {
      index?.close();
      index = undefined;
      groups.clear();
    }
  }

  /** Establish the meaning of legacy scalar UUIDs. Replace a lexical index
   * once, preserving the Map handed to previously admitted observers. */
  function establishCabinet(scope) {
    if (!scope || scope === cabinet) return;
    if (cabinet) throw Error('Reference reader belongs to a different Cabinet');
    cabinet = scope;
    if (!index) return;
    const changed = new Set(groups.keys());
    index.close();
    groups.clear();
    index = observeMentions(view, publishMembership, cabinet, groups);
    for (const key of groups.keys()) changed.add(key);
    if (changed.size) publishMembership([...changed]);
  }

  view.signal.addEventListener('abort', reconcileDemand, { once: true });
  return {
    get cabinet() { return cabinet; },
    get groups() { return index?.groups; },
    observeSurface(surface) { index?.observeSurface(surface); },
    establishCabinet,
    setResonance(enabled) {
      resonance = enabled;
      reconcileDemand();
    },
    /** Return the edition's membership to one eligible demand. Cabinet
     * establishment may publish to existing observers and retire this demand
     * synchronously. Admit it only after that publication. */
    observe(changed, signal, scope) {
      const demand = AbortSignal.any([view.signal, signal]);
      demand.throwIfAborted();
      establishCabinet(scope);
      /* <site id="edition.admit-mention-observer" contributes="assertion:MentionProjectionConsumerIndependence"/> */
      demand.throwIfAborted();
      const observer = { changed, stop() {
        demand.removeEventListener('abort', observer.stop);
        observers.delete(observer);
        reconcileDemand();
      } };
      observers.add(observer);
      demand.addEventListener('abort', observer.stop, { once: true });
      reconcileDemand();
      return groups;
    },
  };
}
