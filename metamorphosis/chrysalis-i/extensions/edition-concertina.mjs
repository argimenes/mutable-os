/** Edition owns the logical reader for one borrowed Window. Row residency
 * and the native editing selection are deliberately independent of this claim.
 * Glossary. [Occurrence](../../ontology/glossary.md#term-occurrence) is one
 * mounted Edition. [Segment](../../ontology/glossary.md#term-segment) identifies
 * a live reference within its owner's epoch. */
import { createReadingUnion, readConcertinaTree } from './concertina-order.mjs';
import { createConcertinaPage } from './concertina-page.mjs';
import { gloss } from './gloss.mts';

/** Bind native hosts to this view. Never resolve a Document through the
 * active Flint tab. The provider may mount different faces at different times. */
export function createConcertina(view, ports) {
  const { lease, scroll } = view;
  const hosts = new Map(),
    switches = new Map();
  let claim, tree;
  function mountedBlock(host, occurrence, ref) {
    const set = hosts.get(ref.id) ?? new Set();
    hosts.set(ref.id, set);
    set.add(host);
    claim?.arrival(ref.id);
    return () => {
      set.delete(host);
      if (!set.size) hosts.delete(ref.id);
      claim?.depart(ref.id, host);
    };
  }
  function uniqueHost(id) {
    const set = hosts.get(id);
    if (set?.size === 1) return set.values().next().value;
  }
  /** Reuse the subscribed logical tree. Structure may be published before
   * all updated native hosts exist, so presentation follows installation. */
  function readTree() {
    if (!ports.documentRoot) return;
    tree = readConcertinaTree(lease, ports);
    claim?.structure();
    return tree;
  }
  function registerSwitch(ref, show) {
    switches.set(ref.id, show);
    return () => {
      if (switches.get(ref.id) === show) switches.delete(ref.id);
    };
  }
  /** Lend one Window the Document of this exact live publication.
   * Row handles have meaning only here. Closing drops all presentation
   * demand without dispatching an authoring transaction. */
  function borrow(publication, signal, report, raise) {
    signal.throwIfAborted();
    if (claim) {
      claim.raise();
      return;
    }
    const epoch = lease.epoch,
      owner = lease.owner;
    const rows = new Map(),
      selected = new Set(),
      union = createReadingUnion(view, selected);
    let deferred, failed, pending;
    let structureQueued = false;
    const damaged = new Set(); // affected Text IDs until native revision publication
    const live = () =>
      !signal.aborted &&
      !publication.aborted &&
      !view.signal.aborted &&
      !lease.closed &&
      lease.owner === owner &&
      lease.epoch === epoch &&
      claim === session;
    const session = {
      publication,
      raise,
      structure,
      placement,
      membership,
      manualPage: (id) => projection.manualPage(id),
      omitted: (id) => projection.omitted(id),
      arrival: (id) => projection.arrival(id),
      depart: (id, host) => projection.depart(id, host),
      reveal: (id) => projection.reveal(id),
      layout: () => projection.layout(),
      offset: () => projection.offset(),
    };
    claim = session;
    const projection = createConcertinaPage(view, ports, {
      signal,
      union,
      uniqueHost,
      get tree() {
        return tree;
      },
      live,
      publish,
      cancel() {
        if (pending || deferred || failed) {
          pending = deferred = failed = undefined;
          publish();
        }
      },
    });
    function row(key) {
      if (!live() || !view.mentions.groups?.has(key)) return;
      if (!rows.has(key)) rows.set(key, Object.freeze({ key }));
      return rows.get(key);
    }
    function publish() {
      if (!live()) return;
      const current = union.current;
      const waiting = deferred ?? failed ?? pending;
      const index = waiting ? union.index(waiting) : 0;
      const note = deferred
        ? ' · Finish input to reach ' + index
        : failed
          ? ' · Unavailable ' + index
          : pending
            ? ' · Showing ' + index + '…'
            : '';
      const point = current?.anchor.kind === 'point' ? ' · point at gap ' + current.anchor.at : '';
      const message = !selected.size
        ? 'No Entities selected'
        : !union.size
          ? 'No supported locations in this Document'
          : union.ordinal + ' of ' + union.size + point + note + projection.status();
      const hit = current && {
        key: current.key,
        property: current.property,
        segment: current.segment,
        block: current.block,
        anchor: { ...current.anchor },
      };
      report({
        selected: [...selected],
        current: hit,
        ordinal: union.ordinal,
        locations: union.size,
        message: message + (union.unsupported ? ' · ' + union.unsupported + ' unavailable' : ''),
        deferred: !!deferred,
        hasPages: !!tree?.pages.length,
        hideUnmatched: projection.hide,
      });
    }
    function full() {
      if (!live()) return;
      selected.clear();
      union.clear();
      pending = deferred = failed = undefined;
      projection.reset();
      publish();
    }
    /** Mount only the requested native path. A Tab selection bookmark is
     * never a veto. Actual in-progress composition or drag can defer a switch. */
    function navigate(hit) {
      if (!live() || !hit || union.bySegment.get(hit.segment) !== hit) return;
      const old = union.current;
      const node = hit.node;
      pending = hit;
      deferred = failed = undefined;
      publish();
      const path = [];
      for (let child = node; child?.parent; child = child.parent) path.unshift(child);
      if (
        [node.root, ...path].some((n) => ports.pageTabs?.busy(n.ref.id)) ||
        path.some(
          (child) =>
            switches.has(child.parent.ref.id) &&
            !uniqueHost(child.ref.id) &&
            projection.conflict(child.parent),
        )
      ) {
        pending = undefined;
        deferred = hit;
        publish();
        return;
      }
      // A role may have been republished by an outer provider. Recheck
      // the precise route before entering each generated group.
      function selectPage(ref) {
        if (!live() || pending !== hit) return false;
        const result = ports.pageTabs?.enter(ref) ?? 'applied';
        if (result === 'applied') return true;
        pending = undefined;
        if (result === 'busy') deferred = hit;
        else failed = hit;
        publish();
        return false;
      }
      if (node.root.type === gloss.container) {
        if (!projection.openGloss(node.root)) {
          failed = hit;
          pending = undefined;
          publish();
          return;
        }
      } else {
        if (!selectPage(node.root.ref)) return;
        ports.viewport()?.reveal(node.root.ref);
      }
      for (const child of path) {
        if (!selectPage(child.ref)) return;
        const show = switches.get(child.parent.ref.id);
        if (show && !uniqueHost(child.ref.id)) {
          if (projection.conflict(child.parent)) {
            deferred = hit;
            pending = undefined;
            publish();
            return;
          }
          show(child.ref);
        }
      }
      const host = uniqueHost(node.ref.id);
      if (!live() || pending !== hit) return;
      // Commit only the actual mounted native destination. Fine positioning
      // can still await its first fragment and reports that state separately.
      const surface = view.surfaces.get(hit.block);
      if (
        !host?.isConnected ||
        !scroll.contains(host) ||
        !surface ||
        !host.contains(surface.element) ||
        surface.signal.aborted ||
        ports.surfacePeers.get(hit.block)?.size !== 1
      ) {
        failed = hit;
        pending = undefined;
        publish();
        return;
      }
      union.commit(hit);
      pending = undefined;
      projection.direct(hit, old);
      publish();
    }
    /** Replace only changed Entity contributions. A new hit from an
     * edit never requests a scroll or moves the native editing selection. */
    function reconcile(keys, user = false, structural = false) {
      if (!tree || !live()) return;
      const old = union.current;
      const before = union.size;
      const roots = union.update(keys, tree);
      if (old) roots.add(old.node.root);
      deferred = union.bySegment.get(deferred?.segment);
      failed = union.bySegment.get(failed?.segment);
      if (!union.size) projection.reset();
      else {
        projection.refresh(!before || structural ? undefined : roots);
        if (user && !union.current) navigate(union.step(1));
      }
      publish();
    }
    function toggle(handle) {
      if (!live() || !handle || rows.get(handle.key) !== handle || !view.mentions.groups?.has(handle.key))
        return false;
      const { key } = handle;
      if (selected.has(key)) selected.delete(key);
      else selected.add(key);
      if (!selected.size) full();
      else reconcile([key], true);
      return true;
    }
    function membership(keys) {
      const affected = [];
      for (const key of keys) {
        if (selected.has(key)) affected.push(key);
        if (!view.mentions.groups?.has(key)) {
          rows.delete(key);
          selected.delete(key);
        }
      }
      if (!affected.length) return;
      if (!selected.size) full();
      else reconcile(affected);
    }
    function structure() {
      if (structureQueued) return;
      structureQueued = true;
      queueMicrotask(() => {
        structureQueued = false;
        if (!live() || !tree) return;
        projection.recheckStructure();
        if (selected.size) reconcile(selected, false, true);
        else publish();
      });
    }
    /** Queue exact Text damage until the owner's committed revision.
     * Rebased anchors change placement, never row membership or names. */
    function placement(delta) {
      if (!live() || !union.size) return;
      const node = tree.nodes.get(delta.target.id);
      if (!node) return;
      projection.invalidate(node.root);
      if (union.count(node)) damaged.add(node.ref.id);
      for (const change of delta.properties) {
        if (change.kind === 'retired') continue;
        const prior = union.bySegment.get(change.after.segment);
        if (prior && prior.block !== node.ref.id) damaged.add(prior.block);
      }
    }
    const off = lease.subscribeOwner('revision', () => {
      if (!live() || !tree) return;
      for (const id of damaged) {
        const moved = union.rebase(id, tree);
        if (moved) projection.refresh(moved);
        else projection.rebase(id);
      }
      if (damaged.size) publish();
      damaged.clear();
      projection.resume();
    });
    signal.addEventListener(
      'abort',
      () => {
        off();
        if (claim === session) claim = undefined;
        if (!view.mentions.groups) tree = undefined;
        projection.close();
        selected.clear();
        rows.clear();
        union.clear();
      },
      { once: true },
    );
    queueMicrotask(publish);
    return {
      row,
      toggle,
      full,
      setHideUnmatchedPages(hide) {
        if (live()) {
          projection.preference(!!hide);
          publish();
        }
      },
      retry() {
        if (deferred) navigate(deferred);
      },
      step(direction) {
        if (live() && (direction === 1 || direction === -1) && union.size)
          navigate(union.step(direction, pending ?? deferred ?? failed));
      },
    };
  }
  return {
    borrow,
    mountedBlock,
    readTree,
    registerSwitch,
    forgetTree() {
      if (!claim) tree = undefined;
    },
    membership(publication, keys) {
      if (claim?.publication === publication) claim.membership(keys);
    },
    placement(delta) {
      claim?.placement(delta);
    },
    layout() {
      claim?.layout();
    },
    reveal(id) {
      claim?.reveal(id);
    },
    omitted: (id) => claim?.omitted(id),
    manualPage: (id) => claim?.manualPage(id),
    ordinaryScroll: () => claim?.offset() ?? scroll.scrollTop,
  };
}
