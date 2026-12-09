/**
 * Own the persisted Workspace shell. Blocks and relations describe Windows and
 * Applications, while placements identify particular presentations. Rebuild the derived
 * Window records when shell state changes. Document content and Document saves belong to
 * separately acquired resources.
 *
 * Glossary
 * [Shell](../../ontology/glossary.md#term-shell) — Window and Application graph around Documents.
 * [Placement](../../ontology/glossary.md#term-placement) — presentation instance identified by a client ID and the relation it follows.
 * [Location](../../ontology/glossary.md#term-location) — association of a semantic Document owner with a storage filename.
 * [Bounds](../../ontology/glossary.md#term-bounds) — CSS-pixel rectangle plus stacking order.
 */
import type { Bounds, StorageProvider, WindowRecord, Workspace } from './resource-contracts.mts';
import type { WireRelation, WirePlacement, WorkspaceFile } from './wire.mts';
import {
  parseFile,
  makeBlock,
  relation,
  indexBy as indexUniqueRecords,
  requireValue,
} from './profile.mts';
import {
  fileKey as validateStorageKey,
  boundFile as bindFileForConditionalSave,
} from './storage.mjs';

/** Seed one Workspace root with empty shell relationships and no Window placements. Persistence
 * occurs on explicit save. */
function newWorkspaceFile(): WorkspaceFile {
  return {
    format: 'mutable.chrysalis',
    schema: 1,
    kind: 'workspace',
    owner: crypto.randomUUID(),
    root: 'ws',
    rev: 0,
    blocks: [makeBlock('ws', 'core/workspace@1')],
    relations: [],
    locations: [],
    placements: [],
  };
}
/** Validate shell ownership, application references, presentation paths and unique z
 * positions. Return records rooted in complete Window → Application → Document placement
 * chains. Reject unused placements. */
function deriveAndValidateWindowRecords(file: WorkspaceFile): WindowRecord[] {
  const { owner, root } = file;
  const blocks = indexUniqueRecords(file.blocks, (block) => block.id);
  const edges = indexUniqueRecords(file.relations, (edge) => edge.id);
  const placements = indexUniqueRecords(file.placements, (placement) => placement.client);
  const locations = indexUniqueRecords(file.locations, (locationRecord) => locationRecord.owner);
  indexUniqueRecords(file.locations, (locationRecord) => validateStorageKey(locationRecord.path));
  const owned = indexUniqueRecords(
    file.relations.filter((edge) => edge.kind === 'owned'),
    (edge) => edge.object.id,
  );
  const openEdgeByApp = new Map<string, WireRelation>();
  const presentationByWindow = new Map<string, WireRelation>();
  for (const edge of edges.values()) {
    const type = blocks.get(edge.subject)!.type;
    if (edge.kind === 'owned') {
      const child = blocks.get(edge.object.id)!.type;
      requireValue(
        edge.subject === root &&
          ['core/window@1', 'core/application@1'].includes(child) &&
          child === edge.role,
        'Invalid shell containment',
      );
    } else if (edge.role === 'core/opens@1' && type === 'core/application@1') {
      requireValue(
        edge.object.owner !== owner && !openEdgeByApp.has(edge.subject),
        'Invalid application target',
      );
      openEdgeByApp.set(edge.subject, edge);
    } else {
      requireValue(
        type === 'core/window@1' &&
          edge.role === 'core/presents@1' &&
          edge.object.owner === owner &&
          blocks.get(edge.object.id)?.type === 'core/application@1' &&
          !presentationByWindow.has(edge.subject),
        'Invalid Window presentation',
      );
      presentationByWindow.set(edge.subject, edge);
    }
  }
  for (const block of blocks.values()) {
    if (block.type === 'core/window@1') {
      requireValue(presentationByWindow.has(block.id), 'Window lacks application');
    }
    if (block.type === 'core/application@1') {
      requireValue(
        typeof block.data.definition === 'string' && block.data.definition.trim(),
        'Missing Application definition',
      );
      requireValue(openEdgeByApp.has(block.id), 'Application lacks Document');
    }
  }
  const windows: WindowRecord[] = [];
  const placementsByParent = new Map<string | null, WirePlacement[]>();
  for (const placement of file.placements) {
    const children = placementsByParent.get(placement.parent) ?? [];
    children.push(placement);
    placementsByParent.set(placement.parent, children);
  }
  const visited = new Set<string>();
  for (const placement of file.placements.filter((placement) => placement.parent === null)) {
    const windowId = placement.target.id;
    const presentation = presentationByWindow.get(windowId);
    const app = presentation?.object.id;
    requireValue(app, 'Invalid Window route');
    const open = openEdgeByApp.get(app);
    requireValue(
      placement.target.owner === owner &&
        owned.get(windowId)?.id === placement.via &&
        presentation &&
        open &&
        placement.bounds,
      'Invalid Window route',
    );
    const [applicationPlacement] = placementsByParent.get(placement.client) ?? [];
    const [documentPlacement] = placementsByParent.get(applicationPlacement?.client) ?? [];
    requireValue(
      applicationPlacement?.via === presentation.id &&
        applicationPlacement.target.owner === owner &&
        applicationPlacement.target.id === app &&
        documentPlacement?.via === open.id &&
        documentPlacement.target.owner === open.object.owner &&
        documentPlacement.target.id === open.object.id,
      'Invalid Document route',
    );
    for (const item of [placement, applicationPlacement, documentPlacement]) {
      visited.add(item.client);
    }
    const surfaces = placementsByParent.get(documentPlacement.client) ?? [];
    for (const surface of surfaces) {
      requireValue(surface.target.owner === open.object.owner, 'Invalid source placement');
      visited.add(surface.client);
    }
    const definition = blocks.get(app)?.data.definition;
    requireValue(typeof definition === 'string', 'Missing Application definition');
    windows.push({
      surfaces: surfaces.map((surface) => ({ ...surface, parent: documentPlacement.client })),
      id: windowId,
      client: placement.client,
      application: app,
      definition,
      document: open.object,
      key: locations.get(open.object.owner)?.path,
      bounds: { ...placement.bounds },
    });
  }
  requireValue(visited.size === placements.size, 'Additional placement route requires recovery');
  requireValue(windows.length === presentationByWindow.size, 'Unplaced Window');
  indexUniqueRecords(windows, (windowRecord) => windowRecord.id);
  indexUniqueRecords(windows, (windowRecord) => windowRecord.bounds.z);
  return windows;
}
/** Read a persisted shell or create a new empty one for an absent filename. Retain the
 * storage token so manual saves can detect concurrent replacement. */
export async function openWorkspace(storage: StorageProvider, key: string): Promise<Workspace> {
  validateStorageKey(key);
  const record = await storage.read(key);
  let file = record ? parseFile(record.bytes, 'workspace') : newWorkspaceFile();
  let windows = deriveAndValidateWindowRecords(file);
  let savedRevision = file.rev;
  const binding = bindFileForConditionalSave(storage, key, record?.token ?? null);
  /** Derive and validate the candidate Window inventory before replacing either live
   * representation and advancing the shell revision. */
  function validateAndInstallWorkspace(next: WorkspaceFile) {
    const checked = deriveAndValidateWindowRecords(next);
    file = { ...next, rev: file.rev + 1 };
    windows = checked;
  }
  /** Accept finite CSS-pixel bounds and a nonnegative integer z position. An identical
   * rectangle leaves the revision and dirty state unchanged. */
  function updateWindowPlacement(id: string, bounds: Bounds) {
    const boundFields = ['x', 'y', 'width', 'height', 'z'] as const;
    const windowRecord = windows.find((windowRecord) => windowRecord.id === id);
    requireValue(
      windowRecord &&
        boundFields.every((k) => Number.isFinite(bounds[k])) &&
        bounds.width > 0 &&
        bounds.height > 0 &&
        Number.isSafeInteger(bounds.z) &&
        bounds.z >= 0,
      'Invalid Window bounds',
    );
    if (boundFields.every((k) => windowRecord.bounds[k] === bounds[k])) {
      return;
    }
    validateAndInstallWorkspace({
      ...file,
      placements: file.placements.map((placement) =>
        placement.client === windowRecord.client
          ? { ...placement, bounds: { ...bounds } }
          : placement,
      ),
    });
  }
  return {
    get dirty() {
      return savedRevision !== file.rev;
    },
    get windows() {
      return structuredClone(windows);
    },
    /** Add a Window occurrence of a live application. Existing applications retain their
     * identity only when definition and Document match. Build candidate arrays before
     * validating and installing the shell. */
    add(session) {
      const { id: app, definition, resource: lease } = session;
      requireValue(
        typeof app === 'string' &&
          app.trim() &&
          typeof definition === 'string' &&
          definition.trim() &&
          lease &&
          session.closed === false,
        'Workspace requires a live Application session',
      );
      const { owner, root } = file;
      requireValue(lease.key !== key, 'Workspace and Document need distinct bindings');
      const target = lease.root;
      const id = crypto.randomUUID();
      const client = crypto.randomUUID();
      const existing = file.blocks.find((block) => block.id === app);
      let open;
      if (existing) {
        requireValue(
          existing.type === 'core/application@1' && existing.data.definition === definition,
          'Application identity conflicts with its stored definition',
        );
        open = file.relations.find((edge) => edge.subject === app && edge.role === 'core/opens@1');
        requireValue(
          open?.object.owner === target.owner && open.object.id === target.id,
          'Application identity conflicts with its stored Document',
        );
      }
      const next = {
        ...file,
        blocks: [...file.blocks],
        relations: [...file.relations],
        locations: [...file.locations],
        placements: [...file.placements],
      };
      /** Append an owned Window or Application in the candidate shell, following the last
       * authored order number for that root role. */
      function appendOwnedShellBlock(child: string, type: string, data: Record<string, unknown>) {
        next.blocks.push(makeBlock(child, 'core/' + type + '@1', data));
        const orders = next.relations
          .filter((edge) => edge.subject === root && edge.role === 'core/' + type + '@1')
          .map((edge) => edge.order);
        const edge = relation(
          crypto.randomUUID(),
          'owned',
          type,
          root,
          owner,
          child,
          Math.max(-1, ...orders) + 1,
        );
        next.relations.push(edge);
        return edge;
      }
      if (!open) {
        appendOwnedShellBlock(app, 'application', { definition });
        open = relation(crypto.randomUUID(), 'reference', 'opens', app, target.owner, target.id);
        next.relations.push(open);
      }
      const edge = appendOwnedShellBlock(id, 'window', {});
      const presentation = relation(crypto.randomUUID(), 'reference', 'presents', id, owner, app);
      next.relations.push(presentation);
      const highestZ = windows.reduce((z, windowRecord) => Math.max(z, windowRecord.bounds.z), -1);
      // Cascade the first eight new Windows 28 CSS pixels apart, then reuse the starting
      // position. These are initial shell layout defaults; persisted bounds win on reopen.
      const offset = (windows.length % 8) * 28;
      const appClient = crypto.randomUUID();
      next.placements.push(
        {
          client,
          parent: null,
          via: edge.id,
          target: edge.object,
          overrides: [],
          bounds: { x: 16 + offset, y: 16 + offset, width: 600, height: 430, z: highestZ + 1 },
        },
        {
          client: appClient,
          parent: client,
          via: presentation.id,
          target: presentation.object,
          overrides: [],
        },
        {
          client: crypto.randomUUID(),
          parent: appClient,
          via: open.id,
          target: open.object,
          overrides: [],
        },
      );
      const location = next.locations.find(
        (locationRecord) => locationRecord.owner === target.owner,
      );
      if (!location) {
        next.locations.push({ owner: target.owner, path: lease.key });
      } else if (location.path !== lease.key) {
        next.locations = next.locations.map((locationRecord) =>
          locationRecord === location ? { ...locationRecord, path: lease.key } : locationRecord,
        );
      }
      validateAndInstallWorkspace(next);
      return id;
    },
    /** Remove the Window and its occurrence subtree. Explicit discard of the last Window for an
     * unstored application also removes its shell records and unshared location. */
    close(id, { discardUnstored = false } = {}) {
      const windowRecord = windows.find((windowRecord) => windowRecord.id === id);
      if (!windowRecord) {
        return;
      }
      const removedPlacementIds = new Set([windowRecord.client]);
      // From the Window, the admitted route has three further levels: Application,
      // Document and optional source surfaces. Passes also handle unsorted wire placements.
      const descendantLevels = 3;
      for (let level = 0; level < descendantLevels; level++) {
        for (const placement of file.placements) {
          if (placement.parent !== null && removedPlacementIds.has(placement.parent)) {
            removedPlacementIds.add(placement.client);
          }
        }
      }
      const discardedBlockIds = new Set([id]);
      if (
        discardUnstored &&
        !windows.some((other) => other.id !== id && other.application === windowRecord.application)
      ) {
        discardedBlockIds.add(windowRecord.application);
      }
      const forgetDocumentLocation =
        discardedBlockIds.has(windowRecord.application) &&
        !file.relations.some(
          (edge) =>
            edge.role === 'core/opens@1' &&
            !discardedBlockIds.has(edge.subject) &&
            edge.object.owner === windowRecord.document.owner,
        );
      validateAndInstallWorkspace({
        ...file,
        blocks: file.blocks.filter((block) => !discardedBlockIds.has(block.id)),
        locations: forgetDocumentLocation
          ? file.locations.filter((location) => location.owner !== windowRecord.document.owner)
          : file.locations,
        relations: file.relations.filter(
          (edge) =>
            !discardedBlockIds.has(edge.subject) &&
            !(edge.object.owner === file.owner && discardedBlockIds.has(edge.object.id)),
        ),
        placements: file.placements.filter(
          (placement) => !removedPlacementIds.has(placement.client),
        ),
      });
    },
    place: updateWindowPlacement,
    raise(id) {
      const windowRecord = windows.find((windowRecord) => windowRecord.id === id);
      const highestZ = Math.max(...windows.map((windowRecord) => windowRecord.bounds.z));
      if (windowRecord && windowRecord.bounds.z < highestZ) {
        updateWindowPlacement(id, { ...windowRecord.bounds, z: highestZ + 1 });
      }
    },
    /** Repair a Document location only after a live resource matches the stored semantic
     * target. */
    locate(lease) {
      requireValue(lease.key !== key, 'Workspace and Document need distinct bindings');
      requireValue(
        windows.some(
          (windowRecord) =>
            windowRecord.document.owner === lease.owner &&
            windowRecord.document.id === lease.root.id,
        ),
        'Document identity mismatch',
      );
      validateAndInstallWorkspace({
        ...file,
        locations: [
          ...file.locations.filter((locationRecord) => locationRecord.owner !== lease.owner),
          { owner: lease.owner, path: lease.key },
        ],
      });
    },
    /** Capture bytes and revision together. Acknowledging an earlier save leaves later
     * placement edits dirty. */
    save() {
      const bytes = JSON.stringify(file, null, 2) + '\n';
      const revision = file.rev;
      return binding.write(bytes, () => {
        savedRevision = revision;
      });
    },
  };
}
