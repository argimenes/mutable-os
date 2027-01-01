/** Edition owns one Concertina claim. The Window borrows row handles only.
 * A live shared group supplies identity. Page placement and input stay private.
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) is one mounted Edition.
 * [Segment](../../ontology/glossary.md#term-segment) identifies a single placement.
 */
import { inkBlocks } from './ink-repertoire.mts';
import { composite } from './topology.ts';
import { types } from './foundation.ts';
import { entityReferenceKey } from '../media/knowledge-reference.mjs';
import { createConcertinaPage } from './concertina-page.mjs';

/** Bind the mount hooks once. Allocate membership-dependent work only while
 * the instrument is borrowed. Closing another Window cannot end this claim. */
export function createConcertina(view, ports) {
  const { lease, scroll } = view;
  // Only actual mounted hosts, removed synchronously on occurrence withdrawal.
  const hosts = new Map();
  let claim;
  function mountedBlock(host, occurrence, ref) {
    const set = hosts.get(ref.id) ?? new Set();
    hosts.set(ref.id, set);
    set.add(host);
    return () => {
      set.delete(host);
      if (!set.size) hosts.delete(ref.id);
      claim?.depart(host);
    };
  }
  function uniqueHost(id) {
    const set = hosts.get(id);
    if (set?.size === 1) return set.values().next().value;
  }

  /** Follow ownership, never screen coordinates. A Note inside a Page does
   * not license a fold of that Page's ordinary content. */
  function invokingPage() {
    const surface = ports.selected();
    if (!surface || surface.signal.aborted) return;
    let ref = surface.editor.target;
    if (lease.type(ref) !== types.text) return;
    let edge = lease.parent(ref);
    while (edge?.role === 'content' && lease.type(edge.parent) === composite.container)
      edge = lease.parent(edge.parent);
    if (edge?.role !== 'content' || lease.type(edge.parent) !== inkBlocks.page) return;
    const page = edge.parent;
    let root = page;
    const parent = lease.parent(page);
    if (parent?.role === 'content' && lease.type(parent.parent) === inkBlocks.tab) {
      const row = lease.parent(parent.parent);
      if (row?.role !== 'content' || lease.type(row.parent) !== inkBlocks.tabRow) return;
      root = row.parent;
    }
    const owner = lease.parent(root);
    const host = uniqueHost(page.id);
    if (owner?.role === 'content' && owner.parent.id === lease.root.id && host?.contains(surface.element))
      return { page, root, host };
  }

  /** Borrow a single live reader. Pseudocode: pin publication, mint row
   * identities, pass only selected groups to the Page, withdraw on abort.
   * Example: selecting B adds its placements without changing A's handle. */
  function borrow(publication, signal, report, raise) {
    signal.throwIfAborted();
    if (claim) {
      claim.raise();
      return;
    }
    let invocation = invokingPage();
    let presentation;
    const rows = new Map(); // one opaque capability per uninterrupted row
    const selected = new Set(); // exact keys, independent of current Page coverage
    const groups = () => view.mentions.groups;
    function row(key) {
      if (signal.aborted || !groups()?.has(key)) return;
      if (!rows.has(key)) rows.set(key, Object.freeze({ key }));
      return rows.get(key);
    }

    /** Publish detached scalar data only, including the empty selection and
     * outside-only cases. An unsupported Page must leave every row usable. */
    function publish() {
      if (signal.aborted) return;
      const state = presentation?.status() ?? { locations: 0, ordinal: 0, outside: 0 };
      const message = !selected.size
        ? 'No Entities selected'
        : !presentation
          ? 'Ordinary view · Choose text on a supported Page'
          : state.message;
      report({ ...state, selected: [...selected], message });
    }
    function withdraw() {
      const old = presentation;
      presentation = undefined;
      invocation = undefined;
      old?.close();
      publish();
    }
    function full() {
      if (signal.aborted) return;
      selected.clear();
      const old = presentation;
      presentation = undefined;
      old?.close(true);
      publish();
    }
    function membership(keys) {
      for (const key of keys) {
        if (!groups()?.has(key)) {
          rows.delete(key);
          selected.delete(key);
        }
        presentation?.updateKey(key);
      }
      if (!selected.size && presentation) full();
      else publish();
    }

    /** Forward live group members with verified native anchors. The group
     * owns nomination. Recheck the joined header on every actual resolution. */
    function resolve(key, property, segment) {
      const hit = lease.semantics.segment(segment);
      if (
        hit?.header.id !== property ||
        !groups()?.get(key)?.has(property) ||
        entityReferenceKey(hit.header.value, view.mentions.cabinet) !== key
      )
        return;
      const { block, anchor } = hit.segment;
      return { key, property, segment, block, anchor };
    }
    function toggle(handle) {
      if (signal.aborted || !handle || rows.get(handle.key) !== handle || !groups()?.has(handle.key))
        return false;
      const { key } = handle;
      if (selected.has(key)) selected.delete(key);
      else selected.add(key);
      if (!selected.size) full();
      else {
        if (!presentation) {
          invocation = invokingPage() ?? invocation;
          if (invocation?.host.isConnected) {
            presentation = createConcertinaPage(view, ports, invocation, {
              selected,
              groups,
              resolve,
              keyFor: (header) => entityReferenceKey(header.value, view.mentions.cabinet),
              uniqueHost,
              publish,
              withdraw,
            });
            presentation.start();
          }
        } else presentation.updateKey(key);
        publish();
      }
      return true;
    }
    claim = {
      publication,
      raise,
      membership,
      placement: (delta) => presentation?.placement(delta),
      layout: () => presentation?.layout(),
      depart: (host) => {
        if (host === invocation?.host) withdraw();
      },
      reveal: (id) => presentation?.reveal(id),
      offset: () => presentation?.offset(),
    };
    signal.addEventListener(
      'abort',
      () => {
        claim = undefined;
        presentation?.close();
        presentation = undefined;
        rows.clear();
        selected.clear();
      },
      { once: true },
    );
    return {
      row,
      toggle,
      full,
      step(direction) {
        if (!signal.aborted && (direction === 1 || direction === -1)) presentation?.step(direction);
      },
    };
  }
  return {
    borrow,
    mountedBlock,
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
    ordinaryScroll: () => claim?.offset() ?? scroll.scrollTop,
  };
}
