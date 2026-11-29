import type { BlockTreeProjection } from '../../block-tree/projection';
import { edges, type LiminalEdge } from './model';

interface PanelState {
  open: boolean;
  extent: number;
  scroll: number;
  anchored?: boolean;
  focus?: string;
  revision?: number;
  selection?: {anchor: number; head: number};
}
type Panels = Record<LiminalEdge, PanelState>;
const retained = new WeakMap<BlockTreeProjection, Map<string, Panels>>();
const defaults = (): Panels => Object.fromEntries(edges.map(edge => [edge, {
  open: false, extent: edge === 'east' || edge === 'west' ? 250 : 200, scroll: 0,
}])) as Panels;

export function workingState(projection: BlockTreeProjection, ownerKey: string, resourceId?: string) {
  const ownerId = projection.node(ownerKey)?.payload.id;
  const storageKey = resourceId && typeof ownerId === 'string' ? 'mutable.liminal.v1.' + JSON.stringify([resourceId, ownerId]) : undefined;
  const sessions = retained.get(projection) ?? new Map<string, Panels>();
  retained.set(projection, sessions);
  const initial = sessions.get(ownerKey) ?? defaults();
  if (storageKey && !sessions.has(ownerKey)) {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
      for (const edge of edges) {
        const p = data?.[edge];
        if (!p || typeof p.open !== 'boolean' || !Number.isFinite(p.extent) || !Number.isFinite(p.scroll)) continue;
        initial[edge] = {open:p.open, anchored:p.anchored === true, extent:Math.max(100, Math.min(600, p.extent)), scroll:Math.max(0,p.scroll)};
      }
    } catch { /* Browser presentation storage is optional. */ }
  }
  function save(state: Panels) {
    const value = Object.fromEntries(edges.map(edge => [edge, {...state[edge]}])) as Panels;
    sessions.set(ownerKey, value);
    if (!storageKey) return;
    const portable = Object.fromEntries(edges.map(edge => {
      const {open, anchored, extent, scroll} = value[edge];
      return [edge, {open, anchored, extent, scroll}];
    }));
    try { localStorage.setItem(storageKey, JSON.stringify(portable)); } catch { /* Session state remains available. */ }
  }
  return {initial, save};
}
