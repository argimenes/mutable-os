/** Own the graph vocabulary for resource participation in a Workspace. The Workspace
 * writer validates and commits each returned candidate. A participant is an Application
 * Block. Each resource route is its own opens edge to an external Document; zero Windows
 * and zero placements are required. Historical Window records preserve their own IDs.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — enduring owner of its resource references.
 * [Reference edge](../../ontology/glossary.md#term-reference-edge) — identifies one route to a separate Document.
 */
import type { WorkspaceFile } from './wire.mts';
import type { WorkspaceRoute, WindowRecord, Resource } from './resource-contracts.mts';
import { indexBy, makeBlock, relation, requireValue } from './profile.mts';

export interface ParticipantIdentity {
  /** Enduring Desktop instance identity; distinct from a transient resource session. */ id: string;
  /** Provider entitled to interpret the instance's state. */ definition: string;
}
/** Index admitted routes by enduring ID for addressed acquisition. Legacy bounds are historical
 * evidence of an actual Window graph; newly added resource references carry no coordinates. */
export function projectResourceRoutes(
  file: WorkspaceFile,
  windows: readonly WindowRecord[],
): Map<string, WorkspaceRoute> {
  const blocks = new Map(file.blocks.map((b) => [b.id, b]));
  const locations = new Map(file.locations.map((l) => [l.owner, l.path]));
  const participants = file.blocks.filter(
    (b) => b.type === 'core/application@1' && b.data.participation === 'route-owner@1',
  );
  indexBy(participants, (p) => p.data.instance);
  const routes: WorkspaceRoute[] = windows.map((w) => {
    const data = blocks.get(w.id)?.data;
    const owner =
      data?.participation === 'route-owner@1' && file.schema === 2 ? data.instance : undefined;
    requireValue(
      owner === undefined || (typeof owner === 'string' && owner.length > 0),
      'Invalid historic Window owner',
    );
    return {
      id: w.id,
      definition: w.definition,
      document: w.document,
      key: w.key,
      bounds: w.bounds,
      instanceId: owner,
      legacy: true,
    };
  });
  for (const e of file.relations) {
    const participant = blocks.get(e.subject);
    if (
      e.role !== 'core/opens@1' ||
      participant?.data.participation !== 'route-owner@1' ||
      file.schema !== 2
    )
      continue;
    const { instance, definition } = participant.data;
    requireValue(
      file.schema === 2 &&
        typeof instance === 'string' &&
        instance.length &&
        typeof definition === 'string' &&
        definition.length,
      'Invalid Workspace participant',
    );
    routes.push({
      id: e.id,
      instanceId: instance,
      definition,
      key: locations.get(e.object.owner),
      document: e.object,
    });
  }
  return indexBy(routes, (r) => r.id);
}
/** Return a Workspace image containing exactly one additional resource link. Further
 * acquisitions by the same instance share its Application Block, even for other Documents. */
export function attachResourceRoute(
  file: WorkspaceFile,
  owner: ParticipantIdentity,
  lease: Resource,
  id: string,
): WorkspaceFile {
  let app = file.blocks.find(
    (b) =>
      b.type === 'core/application@1' &&
      b.data.participation === 'route-owner@1' &&
      b.data.instance === owner.id,
  );
  requireValue(!app || app.data.definition === owner.definition, 'Participant definition changed');
  const next = {
    ...file,
    schema: 2 as const,
    blocks: [...file.blocks],
    relations: [...file.relations],
    locations: [...file.locations],
  };
  if (!app) {
    app = makeBlock(crypto.randomUUID(), 'core/application@1', {
      participation: 'route-owner@1',
      instance: owner.id,
      definition: owner.definition,
    });
    next.blocks.push(app);
    const siblings = next.relations.filter(
      (e) => e.subject === file.root && e.role === 'core/application@1',
    );
    next.relations.push(
      relation(
        crypto.randomUUID(),
        'owned',
        'application',
        file.root,
        file.owner,
        app.id,
        siblings.reduce((n, e) => Math.max(n, e.order), -1) + 1,
      ),
    );
  }
  const opens = next.relations.filter((e) => e.subject === app.id && e.role === 'core/opens@1');
  next.relations.push(
    relation(
      id,
      'reference',
      'opens',
      app.id,
      lease.root.owner,
      lease.root.id,
      opens.reduce((n, e) => Math.max(n, e.order), -1) + 1,
    ),
  );
  const location = file.locations.find((l) => l.owner === lease.owner);
  requireValue(!location || location.path === lease.key, 'Workspace Document binding changed');
  if (!location) next.locations.push({ owner: lease.owner, path: lease.key });
  return next;
}
/** Remove only this resource reference. Retire the participant Block or filename hint
 * only when no surviving reference needs it. Historical Window graphs use their I2 removal. */
export function detachResourceRoute(file: WorkspaceFile, id: string): WorkspaceFile {
  const edge = file.relations.find((e) => e.id === id && e.role === 'core/opens@1');
  requireValue(edge, 'Missing Workspace resource edge');
  const retained = file.relations.filter((e) => e !== edge);
  const last = !retained.some((e) => e.subject === edge.subject && e.role === edge.role);
  const unreferenced = !retained.some(
    (e) => e.role === edge.role && e.object.owner === edge.object.owner,
  );
  return {
    ...file,
    blocks: last ? file.blocks.filter((b) => b.id !== edge.subject) : file.blocks,
    relations: last
      ? retained.filter((e) => e.object.owner !== file.owner || e.object.id !== edge.subject)
      : retained,
    locations: unreferenced
      ? file.locations.filter((l) => l.owner !== edge.object.owner)
      : file.locations,
  };
}
