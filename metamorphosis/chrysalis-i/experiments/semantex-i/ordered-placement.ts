/** Own the children of one ordered collection. Producers supply exact keyed
 * operations or a declared snapshot. The renderer never reconciles a list array.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) owns
 * the independent collection and revision sequence for this mount.
 */
import { createOrderedIndex, type OrderedIndexWork } from './ordered-index.ts';

export interface PlacementRow<Value, Rank> {
  /** Qualified identity, unique for this collection lifetime. */ readonly key: string;
  /** Detached comparison tuple that stays fixed through its installed interval. */ readonly rank: Rank;
  /** Domain row state given to the independently mounted presenter. */ readonly value: Value;
  /** Filter eligibility. Hiding retains its mounted root, if any. */ readonly shown: boolean;
}

export type PlacementEdit<Value, Rank> =
  /** Insert, update, hide or reveal one surviving identity. */
  | { kind: 'upsert'; row: PlacementRow<Value, Rank> }
  /** Retire the exact key and dispose its mounted root. */
  | { kind: 'remove'; key: string };

export interface PlacementWork extends OrderedIndexWork {
  /** Cumulative input identities and retirement checks traversed by replace(). */ bulkRows: number;
  /** Cumulative local edit records submitted at the next ordinal, including refusals during key validation. */ localRows: number;
  /** Cumulative full-order rank comparisons including changed-key sorting. */ comparisons: number;
  /** Cumulative row roots returned by the presenter, including roots retired during admission. */ mounts: number;
  /** Cumulative actual root disposals, including owner retirement. */ disposals: number;
  /** Cumulative insertions from outside the container. */ inserts: number;
  /** Cumulative actual attached row relocations inside the container. */ moves: number;
  /** Cumulative explicit detachments for hiding, removal and owner retirement. */ removals: number;
}

export function newPlacementWork(): PlacementWork {
  return { bulkRows: 0, localRows: 0, comparisons: 0, indexVisits: 0, indexRotations: 0,
    indexAllocations: 0, mounts: 0, disposals: 0, inserts: 0, moves: 0, removals: 0 };
}

interface MountedRow<Value> {
  /** Single DOM element whose placement belongs exclusively to this collection. */ node: HTMLElement;
  /** Update the existing content root after new data arrives for its key. */ update(value: Value): void;
  /** Release this exact root independently of the instrument. */ dispose(): void;
}

interface Entry<Value, Rank> {
  /** Most recent received presentation data. Does not own domain mutations. */ row: PlacementRow<Value, Rank>;
  /** Value currently installed in the visible index, if any. */ ordered?: PlacementRow<Value, Rank>;
  /** Stable presentation across moves and hiding. Absent before first reveal. */ mounted?: MountedRow<Value>;
  /** Last installed content for the mounted root. */ presented?: Value;
}

/** Keep one mount's presentation at the last installed producer ordinal.
 * LER assigns ordinals immediately before each synchronous call. A future
 * delta throws before inspecting edits and leaves the installed ordinal
 * intact. Its exact successor is still admissible. An explicit newer snapshot
 * can also establish a later state. The owner stores no refused edits.
 * Snapshot enumeration is guarded with admission so caller code can retire
 * the mount but cannot deliver a nested update. A failure after admission
 * retires the mount. */
export function createOrderedPlacement<Value, Rank>(config: {
  /** Empty container whose children are solely owned by this placement. */ container: HTMLElement;
  /** Pure effective rank comparison. Exact key comparison breaks rank ties. */ compareRank(left: Rank, right: Rank): number;
  /** Mount a row with independent cleanup under the calling Solid owner. */ mount(value: Value): MountedRow<Value>;
  /** The independently admitted collection lifetime. */ lifetime: AbortSignal;
  /** Optional qualification sink, never used to determine placement. */ work?: PlacementWork;
}) {
  const { container, compareRank, mount, lifetime, work } = config;
  const entries = new Map<string, Entry<Value, Rank>>();
  // Sequence numbers belong to this lifetime. Reentrancy may retire this
  // owner but cannot publish while its previous delivery is settling.
  let sequence = 0;
  let settling = false;
  let disposed = false;
  function compare(a: PlacementRow<Value, Rank>, b: PlacementRow<Value, Rank>) {
    if (work) work.comparisons++;
    return compareRank(a.rank, b.rank) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  }
  const order = createOrderedIndex(compare, work);

  function detach(entry: Entry<Value, Rank>) {
    const node = entry.mounted?.node;
    if (node?.parentElement !== container) return;
    node.remove();
    if (work) work.removals++;
  }
  function retire(entry: Entry<Value, Rank>) {
    detach(entry);
    const previous = entry.mounted;
    entry.mounted = undefined;
    if (!previous) return;
    if (work) work.disposals++;
    previous.dispose();
  }
  /** Release all designated roots even if a presenter fails during disposal. */
  function retireRows(rows: Iterable<Entry<Value, Rank>>) {
    let failures: unknown[] | undefined;
    for (const entry of rows) {
      try { retire(entry); }
      catch (error) { (failures ??= []).push(error); }
    }
    if (failures) throw new AggregateError(failures, 'Ordered placement row release failed');
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    lifetime.removeEventListener('abort', dispose);
    order.clear();
    try { retireRows(entries.values()); }
    finally { entries.clear(); }
  }
  if (lifetime.aborted) dispose();
  else lifetime.addEventListener('abort', dispose, { once: true });

  function updateIndex(entry: Entry<Value, Rank>, next: PlacementRow<Value, Rank>) {
    const old = entry.ordered;
    entry.row = next;
    if (old && next.shown && compare(old, next) === 0) return false;
    if (!old && !next.shown) return false;
    if (old) order.remove(old);
    entry.ordered = next.shown ? next : undefined;
    if (entry.ordered) order.insert(entry.ordered);
    return true;
  }
  /** Admit content and place only changed keys against the final index. Updates
   * run from right to left so an affected successor is already attached. */
  /* <site id="semantex.place-affected-collection-rows" contributes="assertion:QualifiedChangeGranularity assertion:SurvivingIdentityIndependentLifetime"/> */
  function publishChangedEntries(changed: { entry: Entry<Value, Rank>; placement: boolean }[]) {
    const focused = container.ownerDocument.activeElement as HTMLElement | null;
    // Detach hidden keys first. A row whose final visible neighbour is
    // unchanged must stay put even if a hidden row was between them.
    for (const { entry } of changed) if (!entry.row.shown) detach(entry);
    changed.sort((a, b) => compare(b.entry.row, a.entry.row));
    for (const { entry, placement } of changed) {
      if (disposed) return;
      if (!entry.row.shown) continue;
      if (!entry.mounted) {
        const replacement = mount(entry.row.value);
        if (work) work.mounts++;
        if (disposed) {
          replacement.dispose();
          if (work) work.disposals++;
          return;
        }
        entry.mounted = replacement;
        entry.presented = entry.row.value;
      } else if (!Object.is(entry.presented, entry.row.value)) {
        entry.mounted.update(entry.row.value);
        entry.presented = entry.row.value;
      }
      if (disposed) return;
      if (!placement) continue;
      const node = entry.mounted.node;
      const following = order.successor(entry.ordered!);
      const next = following ? entries.get(following.key)?.mounted?.node : undefined;
      if (following && (!next || next.parentElement !== container))
        throw Error('Ordered placement successor is not mounted');
      const attached = node.parentElement === container;
      if (attached && node.nextElementSibling === (next ?? null)) continue;
      container.insertBefore(node, next ?? null);
      if (work) {
        if (attached) work.moves++;
        else work.inserts++;
      }
    }
    if (!disposed && focused?.isConnected && container.contains(focused) &&
        container.ownerDocument.activeElement === container.ownerDocument.body)
      focused.focus({ preventScroll: true });
  }
  /** Apply the final index changes before making any structural DOM placement. */
  function installAdmittedEdits(sequenceNumber: number, edits: readonly PlacementEdit<Value, Rank>[]) {
    if (disposed) return false;
    const removed: Entry<Value, Rank>[] = [];
    try {
      const changed: { entry: Entry<Value, Rank>; placement: boolean }[] = [];
      for (const edit of edits) {
        const key = edit.kind === 'upsert' ? edit.row.key : edit.key;
        const current = entries.get(key);
        if (edit.kind === 'remove') {
          if (!current) continue;
          if (current.ordered) order.remove(current.ordered);
          entries.delete(key);
          removed.push(current);
          continue;
        }
        const entry = current ?? { row: edit.row };
        entries.set(key, entry);
        const placement = updateIndex(entry, edit.row);
        if (placement || (edit.row.shown && !Object.is(entry.presented, edit.row.value)))
          changed.push({ entry, placement });
      }
      sequence = sequenceNumber;
      retireRows(removed);
      if (changed.length) publishChangedEntries(changed);
      return !disposed;
    } catch (error) {
      try {
        try { retireRows(removed); }
        finally { dispose(); }
      } catch (cleanup) {
        throw new AggregateError([error, cleanup], 'Ordered placement publication and release failed');
      }
      throw error;
    }
  }
  return {
    /** Install the next delta. Ignore older or duplicate ordinals, refuse a
     * gap without staging edits, and examine only the submitted keys. */
    apply(next: number, edits: readonly PlacementEdit<Value, Rank>[]) {
      if (disposed || next <= sequence) return false;
      if (settling) throw Error('Reentrant ordered collection publication');
      if (next !== sequence + 1) throw Error('Ordered placement sequence gap');
      settling = true;
      try {
        if (work) work.localRows += edits.length;
        const keys = new Set<string>();
        for (const edit of edits) {
          const key = edit.kind === 'upsert' ? edit.row.key : edit.key;
          if (keys.has(key)) throw Error('Duplicate key in ordered placement publication');
          keys.add(key);
        }
        return installAdmittedEdits(next, edits);
      } finally { settling = false; }
    },
    /** Install an explicit complete projection. A newer snapshot supersedes
     * the old ordinal even across a gap. Traversal is collection-sized. */
    replace(next: number, rows: Iterable<PlacementRow<Value, Rank>>) {
      if (disposed || next <= sequence) return false;
      if (settling) throw Error('Reentrant ordered collection publication');
      settling = true;
      try {
        const incoming = new Map<string, PlacementRow<Value, Rank>>();
        for (const row of rows) {
          if (disposed) return false;
          if (work) work.bulkRows++;
          if (incoming.has(row.key)) throw Error('Duplicate key in ordered placement snapshot');
          incoming.set(row.key, row);
        }
        if (disposed) return false;
        const edits: PlacementEdit<Value, Rank>[] = [];
        for (const key of entries.keys()) {
          if (work) work.bulkRows++;
          if (!incoming.has(key)) edits.push({ kind: 'remove', key });
        }
        for (const row of incoming.values()) edits.push({ kind: 'upsert', row });
        return installAdmittedEdits(next, edits);
      } finally { settling = false; }
    },
    dispose,
  };
}
