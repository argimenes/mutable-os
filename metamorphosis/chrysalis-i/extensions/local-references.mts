/** One ephemeral projection per requested Local References panel. Retain
 * IDs and admitted triples, never a second authored graph or caption corpus.
 * Glossary. [Document](../../ontology/glossary.md#concept-document) owns the population.
 * [Role](../../ontology/glossary.md#term-role) names a membership sequence. */
import type { InstalledVocabulary, Ref } from '../sdk.ts';
import type { Resource } from '../application/resource-contracts.mts';
import { gloss, inspectGloss } from './gloss.mts';
import { readRelation, relation, type Triple } from './gloss-relations.mts';

export type Direction = 'Incoming' | 'Outgoing' | 'Both';
export type LocalEdge = Triple & { /** Authored leaf identity. */ id: string };

/** Read only the two requested membership sequences on entry. Later, queue
 * changed roles or leaf IDs until release and mount have both published.
 * A Text splice can invalidate its own caption, never the adjacency inventory. */
export function observeLocalReferences(
  lease: Resource,
  registry: InstalledVocabulary,
  notify: (changed: Set<string>) => void,
  failed: (reason: unknown) => void,
) {
  const nodes = new Map<string, Ref>();
  const edges = new Map<string, LocalEdge>();
  const incoming = new Map<string, Set<string>>(),
    outgoing = new Map<string, Set<string>>();
  const rank = new Map<string, number>();
  const edgeSubscriptions = new Map<string, () => void>();
  const captions = new Map<string, (() => void)[]>();
  const roles = new Set<string>(),
    pending = new Set<string>(),
    wording = new Set<string>();
  let queued = false,
    closed = false;
  function dropEdge(id: string) {
    const old = edges.get(id);
    if (!old) return;
    for (const [map, end] of [
      [incoming, old.target],
      [outgoing, old.source],
    ] as const) {
      const set = map.get(end)!;
      set.delete(id);
      if (!set.size) map.delete(end);
    }
    edges.delete(id);
  }
  function readEdge(id: string) {
    const ref = { owner: lease.owner, id };
    const { value } = readRelation(lease, ref);
    if (!nodes.has(value.source) || !nodes.has(value.target))
      throw Error('Incomplete relationship endpoints');
    dropEdge(id);
    edges.set(id, { id, ...value });
    for (const [map, end] of [
      [incoming, value.target],
      [outgoing, value.source],
    ] as const) {
      const set = map.get(end) ?? new Set<string>();
      set.add(id);
      map.set(end, set);
    }
  }
  function releaseCaption(id: string) {
    captions.get(id)?.forEach((stop) => stop());
    captions.delete(id);
  }
  /** Keep membership order separately from values. Retargeting reads one
   * leaf. A changed role rereads siblings but reuses surviving observers. */
  function readReferenceInventory(changed: Set<string>) {
    if (roles.has(gloss.role)) {
      nodes.clear();
      for (const g of lease.targets(lease.root, gloss.role)) nodes.set(g.id, g);
      for (const id of captions.keys()) if (!nodes.has(id)) releaseCaption(id);
    }
    if (roles.has(relation.role)) {
      rank.clear();
      for (const ref of lease.targets(lease.root, relation.role)) {
        const id = ref.id;
        rank.set(id, rank.size);
        if (edgeSubscriptions.has(id)) continue;
        pending.add(id);
        edgeSubscriptions.set(
          id,
          lease.subscribeBlockProperties(
            ref,
            () => {
              pending.add(id);
              schedule();
            },
            failed,
          ),
        );
      }
      for (const [id, stop] of edgeSubscriptions)
        if (!rank.has(id)) {
          changed.add(id);
          stop();
          edgeSubscriptions.delete(id);
          dropEdge(id);
        }
    }
    roles.clear();
  }
  function schedule() {
    if (queued || closed) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (closed) return;
      try {
        const changed = new Set<string>();
        if (roles.size) readReferenceInventory(changed);
        for (const id of pending)
          if (rank.has(id)) {
            readEdge(id);
            changed.add(id);
          }
        pending.clear();
        for (const id of wording) releaseCaption(id);
        wording.clear();
        notify(changed);
      } catch (error) {
        failed(error);
      }
    });
  }
  const stop = lease.subscribeStructure(
    lease.root,
    (event) => {
      for (const role of event.phase ? event.roles : [event.from.role, event.to.role])
        if (role === gloss.role || role === relation.role) roles.add(role);
      if (roles.size) schedule();
    },
    failed,
  );
  function close() {
    closed = true;
    stop();
    for (const off of edgeSubscriptions.values()) off();
    for (const id of captions.keys()) releaseCaption(id);
    edgeSubscriptions.clear();
    nodes.clear();
    edges.clear();
    rank.clear();
    incoming.clear();
    outgoing.clear();
  }
  try {
    roles.add(gloss.role);
    roles.add(relation.role);
    readReferenceInventory(new Set());
    for (const id of pending) readEdge(id);
    pending.clear();
  } catch (error) {
    close();
    throw error;
  }

  /** Watch only requested wording and its child structure. Release demand
   * when the next page no longer reads the thought. */
  const demand = new Set<string>();
  function caption(id: string) {
    const g = nodes.get(id);
    if (!g) throw Error('Gloss unavailable');
    const thought = inspectGloss(lease, registry, g);
    demand.add(id);
    if (!captions.has(id)) {
      const invalidate = () => {
        wording.add(id);
        schedule();
      };
      const stops = [lease.subscribeBlockProperties(g, invalidate, failed)];
      captions.set(id, stops);
      for (const row of thought.records) {
        stops.push(lease.subscribeStructure(row.ref, invalidate, failed));
        if (row.text !== undefined)
          stops.push(
            lease.editor(row.ref).subscribe(
              (delta) => {
                if (delta.splice || delta.splices) invalidate();
              },
              undefined,
              failed,
            ),
          );
      }
    }
    return [thought.type, ...thought.records.map((r) => r.text)].filter((s): s is string => !!s);
  }
  function finishPage() {
    for (const id of captions.keys()) if (!demand.has(id)) releaseCaption(id);
    demand.clear();
  }
  /** Preserve membership order across both directions and show a loop once. */
  function adjacent(id: string, direction: Direction) {
    const ids = new Set<string>();
    if (direction !== 'Outgoing') for (const key of incoming.get(id) ?? []) ids.add(key);
    if (direction !== 'Incoming') for (const key of outgoing.get(id) ?? []) ids.add(key);
    return [...ids].sort((a, b) => rank.get(a)! - rank.get(b)!).map((key) => edges.get(key)!);
  }
  return {
    nodes,
    edges,
    caption,
    close,
    finishPage,
    adjacent,
    ordered: () => Array.from(rank.keys(), (id) => edges.get(id)!),
  };
}
