/** Reconcile opaque instance records with the canonical Workspace routes on every open.
 * This also recovers the interval between the two conditional writes. Foreign provider
 * state remains opaque even when its code is unavailable.
 *
 * Glossary
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — stored arrangement and routes.
 */
import type { Arrangement, SavedInstance } from './contracts.mts';
import type { WorkspaceRoute } from '../application/resource-contracts.mts';
/** Verify host-owned wire fields before retiring the outgoing Cabinet. Invalid input
 * must leave it live. A provider's state field belongs exclusively to its own codec. */
export function validateArrangement(layout: Arrangement) {
  if (layout?.schema !== 2 || !Array.isArray(layout.instances))
    throw Error('Unsupported Desktop arrangement');
  const seen = new Set<string>();
  for (const record of layout.instances) {
    if (
      typeof record?.id !== 'string' ||
      !record.id ||
      typeof record.definition !== 'string' ||
      !record.definition ||
      seen.has(record.id)
    )
      throw Error('Invalid saved Application identity');
    if ('argument' in record) throw Error('A transient launch argument cannot be restored');
    seen.add(record.id);
    if (
      record.routes !== undefined &&
      (!Array.isArray(record.routes) || record.routes.some((id) => typeof id !== 'string' || !id))
    )
      throw Error('Invalid saved resource routes');
    if (record.sourceId !== undefined && typeof record.sourceId !== 'string')
      throw Error('Invalid saved contextual source');
    if (record.sourceExpired !== undefined && typeof record.sourceExpired !== 'boolean')
      throw Error('Invalid saved source lifetime');
    const bounds = record.bounds;
    if (
      bounds !== undefined &&
      (!bounds ||
        ![bounds.x, bounds.y, bounds.width, bounds.height, bounds.z].every(Number.isFinite) ||
        bounds.width <= 0 ||
        bounds.height <= 0 ||
        !Number.isInteger(bounds.z) ||
        bounds.z < 0)
    )
      throw Error('Invalid saved Window bounds');
  }
  for (const id of [layout.active, layout.focused, layout.sourceId])
    if (id !== undefined && typeof id !== 'string') throw Error('Invalid saved Desktop focus');
}
/** Attach every unclaimed canonical route to a recoverable provider instance. Only a matching
 * definition may claim a route. Missing route references cannot recreate deleted Documents. */
export function reconcileArrangement(
  layout: Arrangement,
  routes: readonly WorkspaceRoute[],
): Arrangement {
  validateArrangement(layout);
  const available = new Map(routes.map((r) => [r.id, r])),
    ids = new Set(routes.flatMap(route=>route.instanceId?[route.instanceId]:[]));
  const instances = layout.instances.map((record) => {
    ids.add(record.id);
    const assigned = (record.routes ?? []).filter((id) => {
      const route = available.get(id);
      if (
        !route ||
        route.definition !== record.definition ||
        (route.instanceId && route.instanceId !== record.id)
      )
        return false;
      available.delete(id);
      return true;
    });
    return { ...record, routes: assigned };
  });
  const byOwner=new Map(instances.map(row=>[row.id,row]));
  for (const route of available.values()) {
    if (route.instanceId) {
      let owner = byOwner.get(route.instanceId);
      if (owner && owner.definition !== route.definition)
        throw Error('Conflicting persisted Application definition');
      if (!owner) {
        owner = { id: route.instanceId, definition: route.definition, routes: [] };
        instances.push(owner);
        byOwner.set(owner.id,owner);
      }
      owner.routes.push(route.id);
      continue;
    }
    let id = 'recovered/' + route.id;
    while (ids.has(id)) id += '/';
    ids.add(id);
    instances.push({ id, definition: route.definition, routes: [route.id], bounds: route.bounds });
  }
  return { ...layout, instances };
}

/** Retain opaque state across absent providers and failed starts. The host delegates
 * record storage and recovery ordering here; only the host can actually start an
 * instance, grant access or install focus. Persistence work occurs on lifecycle edges. */
export function createArrangementStore() {
  const records = new Map<string, SavedInstance>();
  function stage(layout: Arrangement, isLive: (id: string) => boolean) {
    validateArrangement(layout);
    const incoming = structuredClone(layout.instances);
    for (const record of incoming) {
      if (records.has(record.id) || isLive(record.id))
        throw Error('Invalid saved Application identity');
    }
    for (const record of incoming) records.set(record.id, record);
    return incoming;
  }
  /** Provide a dependency-ordered restoration pass. Failed and unavailable instances
   * keep their original bytes. Another transition may remove a record while awaiting a starter. */
  async function retry(
    start: (record: SavedInstance) => Promise<string | undefined>,
    report: (reason: unknown) => void,
  ) {
    const pending = new Map(records);
    const started: string[] = [];
    while (pending.size) {
      const ready = [...pending.values()].filter(
        (record) => !record.sourceId || record.sourceExpired || !pending.has(record.sourceId),
      );
      if (!ready.length) {
        report(Error('Circular saved Application sources'));
        break;
      }
      for (const record of ready) {
        pending.delete(record.id);
        if (records.get(record.id) !== record) continue;
        try {
          const id = await start(structuredClone(record));
          if (id) started.push(id);
        } catch (error) {
          report(error);
        }
      }
    }
    return started;
  }
  return {
    stage,
    retry,
    claim(id: string, definition: string) {
      const record = records.get(id);
      if (record && record.definition !== definition) throw Error('Reserved Application identity');
      return record && structuredClone(record);
    },
    retain(record: SavedInstance) {
      records.set(record.id, structuredClone(record));
    },
    /** Look up a dormant owner only at an explicit close boundary. */
    retained: (id: string) => records.get(id),
    forget: (id: string) => records.delete(id),
    clear: () => records.clear(),
    snapshot(live: Iterable<SavedInstance>) {
      const combined = new Map(records);
      for (const record of live) combined.set(record.id, record);
      return structuredClone([...combined.values()]);
    },
  };
}
