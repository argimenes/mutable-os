/** Maintain the current Page's projection while its Edition owns the claim.
 * Only selected locations are resident here. The shared mention observer owns
 * Document membership. Native edits are never dispatched by this module.
 * Glossary
 * [Segment](../../ontology/glossary.md#term-segment) identifies one placement.
 * [Gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars.
 */
import { types } from './foundation.ts';
import { composite } from './topology.ts';
import { mountConcertinaBands } from './concertina-bands.mjs';

const start = (hit) => hit.anchor.start ?? hit.anchor.at;
const end = (hit) => hit.anchor.end ?? hit.anchor.at;

/** Reduce one supported subtree. Keep opaque branches visible and fold only
 * maximal unmatched roots. A local edit repairs its leaf and affected ancestors.
 * All DOM references expire on Page loss, even if the same Block returns. */
export function createConcertinaPage(view, ports, scope, owner) {
  const { lease, scroll } = view;
  const life = new AbortController();
  const { signal } = life;
  const nodes = new Map(); // supported Page paths and opaque boundary hosts
  const contributions = new Map(); // selected key → current Segment placements
  const damaged = new Set(); // placement changes awaiting the owner publication
  const touched = new Set(); // leaves needing a representative or path repair
  const held = new Set(); // native input paths kept open until transfer settles
  // Only the union is ordered. Block-local rebases repair a contiguous slice.
  let ordered = [],
    position = -1,
    current,
    clearPreview,
    previewKey;
  let outside = 0,
    unsupported = 0,
    folded = 0;
  let extent,
    ordinary,
    changed = false,
    suspended = false;
  let structurePending = false;
  // An active pointer freezes its own native clip until browser placement.
  // Work for other branches is postponed when it could displace a drag.
  let deferredRepair = false;
  const bands = mountConcertinaBands(scroll, signal, owner.publish);
  const isCurrent = () => !signal.aborted && scope.host.isConnected;

  /** Each node points at its owning sibling sequence. Subscribe only to
   * supported parents. A topology change never needs the Document root. */
  function mountPath(ref, parent) {
    const host = owner.uniqueHost(ref.id);
    const type = lease.type(ref);
    const container = !parent || type === composite.container;
    const text = type === types.text;
    const surface =
      text && ports.surfacePeers.get(ref.id)?.size === 1 ? view.surfaces.get(ref.id) : undefined;
    const inspection = surface && ports.geometryBySurface.get(surface.element);
    const opaque = !host || !scope.host.contains(host) || (!container && !inspection);
    // One projected branch. The ref and parent encode authoritative order.
    // host belongs to this mount, opaque branches never lend editing surfaces.
    // hits contains only selected Segments in this leaf. visible is the
    // bottom-up summary before folding, independent of ancestor visibility.
    const node = {
      ref,
      parent,
      host,
      opaque,
      surface,
      inspection,
      children: [],
      hits: new Map(),
      visible: true,
    };
    node.offProperties = lease.subscribeBlockProperties?.(ref, () => {
      changed = true;
      extent?.invalidateOrdinary?.();
      if (node.surface) bands.invalidate(node);
      else bands.layout();
    });
    nodes.set(ref.id, node);
    if (container && !opaque) {
      node.stop = lease.subscribeStructure(ref, (event) => {
        if (event.phase !== 'release') queueStructure(node);
      });
      node.children = lease.targets(ref, 'content').map((child) => mountPath(child, node));
    }
    return node;
  }
  const tree = mountPath(scope.page);
  let rank = 0;
  function rankPath(node) {
    node.order = rank++;
    node.children.forEach(rankPath);
  }
  rankPath(tree);
  function compare(x, y) {
    return (
      nodes.get(x.block).order - nodes.get(y.block).order ||
      start(x) - start(y) ||
      end(x) - end(y) ||
      x.property - y.property ||
      x.segment - y.segment
    );
  }

  /** A selected Segment can move between Texts without changing its header.
   * Charge exclusions once per identity. Preserve equal-coordinate members. */
  function place(hit, adding) {
    const node = nodes.get(hit.block);
    if (node?.surface && !node.opaque) {
      if (adding) node.hits.set(hit.segment, hit);
      else node.hits.delete(hit.segment);
      touched.add(node);
    } else {
      if (adding) {
        let ref = { owner: lease.owner, id: hit.block };
        while (ref && ref.id !== scope.page.id) ref = lease.parent(ref)?.parent;
        hit.excluded = ref ? 'unsupported' : 'outside';
      }
      if (hit.excluded === 'unsupported') unsupported += adding ? 1 : -1;
      else outside += adding ? 1 : -1;
    }
  }
  function collectKey(key) {
    const old = contributions.get(key) ?? new Map();
    const next = new Map();
    if (owner.selected.has(key)) {
      for (const [property, ids] of owner.groups()?.get(key) ?? []) {
        for (const id of ids) {
          const hit = owner.resolve(key, property, id);
          if (!hit) continue;
          const prior = old.get(id);
          if (
            prior &&
            prior.block === hit.block &&
            prior.property === property &&
            start(prior) === start(hit) &&
            end(prior) === end(hit)
          ) {
            next.set(id, prior);
            old.delete(id);
          } else next.set(id, hit);
        }
      }
    }
    for (const hit of old.values()) place(hit, false);
    for (const hit of next.values())
      if (!hit.excluded && nodes.get(hit.block)?.hits.get(hit.segment) !== hit) place(hit, true);
    if (next.size) contributions.set(key, next);
    else contributions.delete(key);
  }

  /** Collapse branches in situ. A surviving ancestor can lose several
   * consecutive children. Mark only the start of each omitted sibling run. */
  function fold(node, value) {
    if (!node.host || node.folded === value) return;
    if (value) folded++;
    else if (node.folded) folded--;
    node.folded = value;
    node.host.toggleAttribute('data-concertina-fold', value);
    if (!value) node.host.removeAttribute('data-concertina-cue');
  }
  function reconcileChildren(node) {
    let first,
      count = 0;
    for (const child of node.children) {
      const hide = !!extent && node.visible && !child.visible;
      fold(child, hide);
      if (hide) {
        if (!first) first = child;
        else child.host.removeAttribute('data-concertina-cue');
        first.host.dataset.concertinaCue = '… ' + ++count + ' folded …';
      } else {
        first = undefined;
        count = 0;
      }
    }
  }
  function reduce(node) {
    node.visible =
      node === tree ||
      node.opaque ||
      held.has(node) ||
      node.hits.size > 0 ||
      node.children.some((child) => child.visible);
  }
  function initialise(node) {
    node.children.forEach(initialise);
    reduce(node);
    reconcileChildren(node);
  }
  function repairPath(node) {
    for (let item = node; item; item = item.parent) {
      const old = item.visible;
      reduce(item);
      if (old === item.visible) break;
      reconcileChildren(item);
      if (item.parent) reconcileChildren(item.parent);
    }
  }

  /** Open only a demanded representative. A focused Text stays whole,
   * including the interval between deleting its last link and moving away. */
  function present(node) {
    if (!node.surface) return;
    if (!extent || !node.hits.size || held.has(node)) return bands.clear(node);
    const representative = node.hits.get(current?.segment) ?? [...node.hits.values()].sort(compare)[0];
    bands.show(node, representative);
  }
  function preview() {
    const key = current && [current.block, current.segment, start(current), end(current)].join(':');
    if (key === previewKey) return;
    clearPreview?.();
    previewKey = key;
    clearPreview = undefined;
    if (current?.anchor.kind === 'range')
      clearPreview = nodes.get(current.block).surface.preview([current.anchor]);
  }
  /** Keep the same reference through a membership update. If lost, advance
   * to the next surviving location at that boundary. Empty means natural flow. */
  function reconcileLocations(navigate = false) {
    if (!isCurrent()) return;
    if (drag || composing) {
      deferredRepair = true;
      return;
    }
    deferredRepair = false;
    const previous = current;
    // Seek just the changed leaf. An ordinary prefix insertion in A's Text
    // leaves the other Texts and the active ordinal outside this slice alone.
    for (const node of touched) {
      let low = 0,
        high = ordered.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (nodes.get(ordered[mid].block).order < node.order) low = mid + 1;
        else high = mid;
      }
      let right = low;
      while (right < ordered.length && ordered[right].block === node.ref.id) right++;
      const local = [...node.hits.values()].sort(compare);
      if (position >= right) position += local.length - (right - low);
      else if (position >= low) {
        const index = local.findIndex((hit) => hit.segment === previous?.segment && hit.key === previous.key);
        if (index >= 0) position = low + index;
      }
      if (right - low === local.length)
        local.forEach((hit, i) => {
          ordered[low + i] = hit;
        });
      else ordered = ordered.slice(0, low).concat(local, ordered.slice(right));
    }
    if (previous && ordered[position]?.segment !== previous.segment) {
      const moved = ordered.findIndex((hit) => hit.segment === previous.segment && hit.key === previous.key);
      if (moved >= 0) position = moved;
    }
    position = Math.min(Math.max(position, 0), ordered.length - 1);
    current = ordered[position];
    if (previous !== current) {
      if (previous && nodes.has(previous.block)) touched.add(nodes.get(previous.block));
      if (current) touched.add(nodes.get(current.block));
    }
    if (!current) {
      restoreFlow();
    } else if (!extent) {
      ordinary = scroll.scrollTop;
      const viewport = ports.viewport();
      extent = viewport ? viewport.beginTransientExtent(scope.root, owner.withdraw) : {};
      suspended = !extent;
      if (extent) {
        initialise(tree);
        for (const node of nodes.values()) if (node.hits.size) present(node);
      }
    } else {
      for (const node of touched) {
        repairPath(node);
        present(node);
      }
    }
    touched.clear();
    preview();
    if (navigate && current && extent) bands.navigate(nodes.get(current.block), current);
  }

  /** Real placement deltas include ordinary splices even when no membership
   * changes. Resolve only selected handles on damaged Text, after publication. */
  function placement(delta) {
    if (signal.aborted || !owner.selected.size) return;
    const node = nodes.get(delta.target.id);
    if (!node && !scope.host.contains(view.surfaces.get(delta.target.id)?.element ?? null)) {
      // Hidden Tab children and unmounted secondary roles can affect this root
      // row. Check the changed path only, never enumerate neighbouring Blocks.
      let cursor = { owner: lease.owner, id: delta.target.id };
      try {
        while (cursor && cursor.id !== scope.root.id) cursor = lease.parent(cursor)?.parent;
        if (!cursor) return;
      } catch {
        /* A retiring path no longer proves its ordinary estimate. */
      }
    }
    changed = true;
    extent?.invalidateOrdinary?.();
    if (node?.hits.size) damaged.add(node);
    // A move from outside the Page can enter a previously empty leaf
    // without changing group membership. Resolve explicit incoming handles.
    for (const change of delta.properties) {
      if (change.kind === 'retired') continue;
      const id = change.after.segment;
      const hit = lease.semantics.segment(id);
      if (!hit || hit.segment.block !== delta.target.id) continue;
      const key = owner.keyFor(hit.header);
      const prior = contributions.get(key)?.get(id);
      if (prior && prior.block !== hit.segment.block) collectKey(key);
    }
  }
  function installed() {
    if (!isCurrent()) return;
    for (const node of damaged) {
      for (const hit of [...node.hits.values()]) {
        const after = owner.resolve(hit.key, hit.property, hit.segment);
        place(hit, false);
        const group = contributions.get(hit.key);
        if (after) {
          group?.set(hit.segment, after);
          place(after, true);
        } else group?.delete(hit.segment);
      }
    }
    damaged.clear();
    if (touched.size) {
      reconcileLocations();
      owner.publish();
    }
    bands.resumePending();
  }

  // Re-read changed sibling roles only. Reindex Page order once after the
  // host has finished moving mounts. No structural work runs on a splice.
  const parents = new Set();
  function queueStructure(node) {
    parents.add(node);
    changed = true;
    extent?.invalidateOrdinary?.();
    if (structurePending) return;
    structurePending = true;
    queueMicrotask(() => {
      structurePending = false;
      if (!isCurrent()) return;
      const changedParents = new Set();
      const arrivals = new Set();
      for (const parent of parents) {
        if (nodes.get(parent.ref.id) !== parent) continue;
        changedParents.add(parent);
        const retained = new Map(parent.children.map((child) => [child.ref.id, child]));
        const children = lease.targets(parent.ref, 'content');
        for (const child of children)
          if (retained.get(child.id)?.host !== owner.uniqueHost(child.id)) {
            const old = retained.get(child.id);
            if (old) releasePath(old);
            retained.delete(child.id);
          }
        const keep = new Set(children.map((ref) => ref.id));
        for (const child of retained.values()) if (!keep.has(child.ref.id)) releasePath(child);
        parent.children = children.map((child) => {
          const existing = retained.get(child.id);
          if (existing) return existing;
          const added = mountPath(child, parent);
          arrivals.add(added);
          return added;
        });
      }
      parents.clear();
      // Re-rank retained paths without re-reading the Document. Reclassify
      // selected locations crossing this boundary, including a returning
      // outside-only Segment. Keep unaffected fragment demands installed.
      rank = 0;
      rankPath(tree);
      touched.clear();
      ordered = [];
      position = -1;
      outside = unsupported = 0;
      for (const group of contributions.values()) {
        for (const hit of group.values()) {
          const leaf = nodes.get(hit.block);
          if (!leaf?.hits.has(hit.segment)) {
            delete hit.excluded;
            place(hit, true);
          }
          if (!hit.excluded) ordered.push(hit);
        }
      }
      ordered.sort(compare);
      if (current) position = ordered.findIndex((hit) => hit.segment === current.segment);
      for (const node of arrivals) initialise(node);
      for (const parent of changedParents) {
        repairPath(parent);
        reconcileChildren(parent);
      }
      if (current && !nodes.get(current.block)?.hits.has(current.segment)) {
        clearPreview?.();
        clearPreview = previewKey = undefined;
      }
      reconcileInput();
      reconcileLocations();
      owner.publish();
    });
  }
  function releasePath(node) {
    node.children.forEach(releasePath);
    fold(node, false);
    node.stop?.();
    node.offProperties?.();
    held.delete(node);
    damaged.delete(node);
    touched.delete(node);
    if (editing === node) editing = undefined;
    if (drag === node) drag = undefined;
    if (composing === node) composing = undefined;
    if (node.hits.has(current?.segment)) {
      clearPreview?.();
      clearPreview = previewKey = undefined;
    }
    bands.clear(node);
    if (nodes.get(node.ref.id) === node) nodes.delete(node.ref.id);
  }
  /** Keep browser input on its native path. Pointer down freezes the band
   * until Chrome places the caret. No event is consumed or dispatched again. */
  const doc = scroll.ownerDocument;
  let drag, composing, editing;
  const at = (target) => {
    const element = target?.nodeType === 1 ? target : target?.parentElement;
    if (!scope.host.contains(element ?? null)) return;
    return nodes.get(element?.closest('[data-block]')?.dataset.block);
  };
  function hold(node) {
    if (!node || held.has(node)) return;
    held.add(node);
    repairPath(node);
    if (node !== drag) bands.clear(node, true);
  }
  function reconcileInput() {
    if (!isCurrent()) return;
    const selection = doc.getSelection();
    const focus = at(doc.activeElement);
    const next = new Set([focus, drag, composing]);
    // A transfer to an annotation control preserves the last editing path.
    if (focus?.surface) editing = focus;
    else if (!selection?.isCollapsed || !editing?.surface?.element.contains(selection?.focusNode ?? null))
      editing = undefined;
    if (editing) next.add(editing);
    if (selection && !selection.isCollapsed && selection.rangeCount) {
      const from = at(selection.anchorNode),
        to = at(selection.focusNode);
      // Only crossing an actual boundary calls for protecting intervening leaves.
      if (from && to && from !== to) {
        const low = Math.min(from.order, to.order),
          high = Math.max(from.order, to.order);
        for (const node of nodes.values()) if (node.order >= low && node.order <= high) next.add(node);
      }
    }
    if (selection && (!selection.isCollapsed || focus || drag)) {
      next.add(at(selection.anchorNode));
      next.add(at(selection.focusNode));
    }
    for (const node of next) hold(node);
    for (const node of held)
      if (!next.has(node)) {
        held.delete(node);
        repairPath(node);
        present(node);
      }
  }
  const listen = (target, name, handler) => target.addEventListener(name, handler, { signal, capture: true });
  listen(scroll, 'pointerdown', (event) => {
    drag = at(event.target);
    if (drag) {
      changed = true;
      bands.cancelMovement();
      hold(drag);
    }
  });
  function finishPointer() {
    if (!drag) return;
    const target = drag;
    drag = undefined;
    bands.clear(target, true);
    reconcileInput();
    if (deferredRepair) {
      reconcileLocations();
      owner.publish();
    }
  }
  listen(doc, 'pointerup', finishPointer);
  listen(doc, 'pointercancel', finishPointer);
  listen(doc, 'focusin', (event) => {
    // Entering a different Page is a deliberate departure even if both Pages
    // are still on screen. Let normal browser navigation retain its target.
    if (
      scroll.contains(event.target) &&
      !scope.host.contains(event.target) &&
      event.target.closest('[data-viewport-row]')
    )
      owner.withdraw();
    else reconcileInput();
  });
  listen(scroll, 'pointermove', (event) => {
    if (!drag || !event.buttons) return;
    // Native selection has begun. Let it extend beyond the original excerpt.
    bands.clear(drag, true);
    hold(at(event.target));
  });
  listen(doc, 'selectionchange', reconcileInput);
  listen(scroll, 'compositionstart', (event) => {
    composing = at(event.target);
    hold(composing);
  });
  listen(scroll, 'compositionend', () => {
    composing = undefined;
    queueMicrotask(() => {
      if (!isCurrent()) return;
      reconcileInput();
      if (deferredRepair) {
        reconcileLocations();
        owner.publish();
      }
    });
  });
  for (const event of ['beforeinput', 'keydown'])
    listen(scroll, event, (e) => {
      changed = true;
      bands.cancelMovement();
      hold(at(e.target));
    });
  listen(scroll, 'wheel', () => {
    changed = true;
    bands.cancelMovement();
  });
  // An input pin can keep a Page mounted far outside the viewport.
  const visibility =
    globalThis.IntersectionObserver &&
    new IntersectionObserver(
      (entries) => {
        if (!isCurrent() || !extent) return;
        if (!entries.at(-1).isIntersecting) owner.withdraw();
      },
      { root: scroll },
    );
  visibility?.observe(scope.host);
  function layout() {
    changed = true;
    extent?.invalidateOrdinary?.();
    bands.layout();
  }
  const resize = new ResizeObserver(() => {
    if (width !== scroll.clientWidth) {
      width = scroll.clientWidth;
      layout();
    }
  });
  let width = scroll.clientWidth;
  resize.observe(scroll);
  if (doc.fonts) listen(doc.fonts, 'loadingdone', layout);
  const off = lease.subscribeOwner('revision', installed);
  function restoreFlow() {
    clearPreview?.();
    clearPreview = previewKey = undefined;
    bands.reset();
    if (extent) {
      for (const node of nodes.values()) fold(node, false);
      extent.release?.();
      extent = undefined;
    }
  }
  return {
    start() {
      reconcileInput();
      owner.selected.forEach(collectKey);
      reconcileLocations(true);
    },
    updateKey(key) {
      if (!owner.selected.has(key) && !contributions.has(key)) return;
      collectKey(key);
      reconcileLocations(!current);
    },
    status() {
      const ordinal = position + 1;
      const point =
        current?.anchor.kind === 'point' ? ' · point at gap ' + start(current) + ' in ' + current.block : '';
      const location = current ? ordinal + ' of ' + ordered.length + point : 'No locations on this Page';
      const note = suspended ? ' · ordinary view' : bands.status();
      return {
        locations: ordered.length,
        ordinal,
        outside,
        current: current && structuredClone(current),
        message:
          location +
          ' · ' +
          outside +
          ' outside · ' +
          unsupported +
          ' unsupported · ' +
          folded +
          ' folded' +
          note,
      };
    },
    step(direction) {
      const next = ordered[position + direction];
      if (!next || !isCurrent()) return;
      const old = current;
      position += direction;
      current = next;
      if (old.block !== current.block) present(nodes.get(old.block));
      present(nodes.get(current.block));
      preview();
      bands.navigate(nodes.get(current.block), current);
      owner.publish();
    },
    reveal(id) {
      hold(nodes.get(id));
    },
    layout,
    placement,
    offset: () => (extent ? ordinary : undefined),
    close(voluntary = false) {
      const restore = voluntary && extent && !changed;
      life.abort();
      off();
      visibility?.disconnect();
      resize.disconnect();
      restoreFlow();
      releasePath(tree);
      if (restore && scroll.isConnected) scroll.scrollTop = ordinary;
    },
  };
}
