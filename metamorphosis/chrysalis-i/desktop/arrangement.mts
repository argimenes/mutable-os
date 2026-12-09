/** Reconcile opaque instance records with the canonical Workspace routes on every open.
 * This also recovers the interval between the two conditional writes. Foreign provider
 * state remains opaque even when its code is unavailable.
 *
 * Glossary
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — stored arrangement and routes.
 */
import type { Arrangement, SavedInstance } from './contracts.mts';
import type { WindowRecord } from '../application/resource-contracts.mts';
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
  for (const id of [layout.focused, layout.sourceId])
    if (id !== undefined && typeof id !== 'string') throw Error('Invalid saved Desktop focus');
}
/** Attach every unclaimed canonical route to a recoverable provider instance. Only a matching
 * definition may claim a route. Missing route references cannot recreate deleted Documents. */
export function reconcileArrangement(
  layout: Arrangement,
  routes: readonly WindowRecord[],
): Arrangement {
  validateArrangement(layout);
  const available = new Map(routes.map((r) => [r.id, r])),
    ids = new Set<string>();
  const instances: SavedInstance[] = layout.instances.map((record) => {
    ids.add(record.id);
    const assigned = (record.routes ?? []).filter((id) => {
      if (available.get(id)?.definition !== record.definition) return false;
      available.delete(id);
      return true;
    });
    return { ...record, routes: assigned };
  });
  for (const route of available.values()) {
    let id = 'recovered/' + route.id;
    while (ids.has(id)) id += '/';
    ids.add(id);
    instances.push({ id, definition: route.definition, routes: [route.id], bounds: route.bounds });
  }
  return { ...layout, instances };
}
