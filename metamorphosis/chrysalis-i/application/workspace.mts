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
import { createRegistry, admitBlockProperties, prepareBlockPropertyChange } from '../index.ts';
import type { Registry } from '../sdk.ts';
import { installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import { createWorkspaceAuthority } from '#workspace-authority';
import { requireResidentEchoAuthority } from './resolver.mts';
import { createResidentTransclusionGateway } from './transclusion.mts';
import type { Resource } from './resource-contracts.mts';
import {
  captureWireBlockProperties,
  registeredWireBlockProperties,
  requireDistinctWirePropertyGroups,
} from './block-property-codec.mts';
import {
  projectResourceRoutes,
  attachResourceRoute,
  detachResourceRoute,
} from './workspace-routes.mts';
import { captureWorkspaceStructure } from './workspace-history.mts';
import type {
  Bounds,
  PlacementSource,
  StorageProvider,
  WindowRecord,
  Workspace,
} from './resource-contracts.mts';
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
        edge.object.owner !== owner &&
          (!openEdgeByApp.has(edge.subject) ||
            (file.schema === 2 &&
              blocks.get(edge.subject)?.data.participation === 'route-owner@1')),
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
      documentClient: documentPlacement.client,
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
export async function openWorkspace(
  storage: StorageProvider,
  key: string,
  options: {
    /** Host registry resolving the actual source type and placement Property definitions. */
    registry?: Registry;
    /** Enable authoring and semantic interpretation of stored overrides. Defaults to true. */
    blockProperties?: boolean;
  } = {},
): Promise<Workspace> {
  validateStorageKey(key);
  const record = await storage.read(key);
  let file = record ? parseFile(record.bytes, 'workspace') : newWorkspaceFile();
  let windows = deriveAndValidateWindowRecords(file);
  // Rebuilt with a structural Workspace revision. Individual restored tabs only read their own detached record.
  let routes = projectResourceRoutes(file, windows);
  const registry = options.registry ?? createRegistry();
  if (!options.registry) installFoundation(registry);
  const enabled = options.blockProperties !== false;
  // The shell knows the actual types of its own Window and Application Blocks.
  // Retain this index alongside placement slots so override edits never scan the shell.
  let localTypes = indexLocalBlockTypes();
  function indexLocalBlockTypes() {
    return new Map(file.blocks.map((block) => [block.id, block.type]));
  }
  // External source Blocks may be offline at open. Validate the stored identity, scope,
  // value and group now. Actual target applicability is checked when the occurrence binds.
  if (enabled) {
    for (const placement of file.placements) {
      indexUniqueRecords(placement.overrides, (property) => property.id);
      const descriptors = registeredWireBlockProperties(registry, placement.overrides);
      if (!descriptors.length) continue;
      const localType =
        placement.target.owner === file.owner && localTypes.get(placement.target.id);
      const capabilities = localType
        ? registry.block(localType).capabilities
        : descriptors.flatMap((property) => registry.blockProperty(property.type)!.appliesTo);
      admitBlockProperties(registry, capabilities, 'occurrence', descriptors);
    }
  }
  const writer = createWorkspaceAuthority(file.owner, registry, file.rev);
  const binding = bindFileForConditionalSave(storage, key, record?.token ?? null);
  const listeners = new Map<string, ReturnType<typeof writer.createPlacementChannel>>();
  // Runtime proof of the exact lease used to admit a route in this Workspace.
  // Persisted routes contain identity and location, not live participation.
  const routesByLease = new WeakMap<Resource, Set<string>>();
  /** Remember actual participation for this lease. A later residency has to
   * enter again through native acquisition even when the route ID survives. */
  function attachLeaseToResourceRoute(lease: Resource, id: string) {
    const live = routesByLease.get(lease) ?? new Set<string>();
    live.add(id);
    routesByLease.set(lease, live);
  }
  const transclusionRouteChanges = writer.createPlacementChannel();
  let placementSlots = indexPlacementSlots();
  let surfaceViews = indexSurfaceViews();
  /** Index current wire array positions by client ID; rebuild only on shell structural edits. */
  function indexPlacementSlots() {
    return new Map(file.placements.map((placement, index) => [placement.client, index]));
  }
  /** Index derived external surface records so one override edit can update its projection directly. */
  function indexSurfaceViews() {
    return new Map(
      windows.flatMap((window) =>
        window.surfaces.map((surface) => [surface.client, surface] as const),
      ),
    );
  }
  /** Borrow one active placement from this shell. Retired client IDs refuse. */
  function requirePlacement(client: string) {
    const slot = placementSlots.get(client);
    requireValue(slot !== undefined, 'Unknown Workspace placement');
    return file.placements[slot];
  }
  /** Verify the current source of an external occurrence without opening its Document. Only
   * an actor reading a live source or holding a retrieved snapshot supplies its Block type. */
  function readPlacementScope(client: string, source: PlacementSource) {
    requireValue(enabled, 'Block Properties disabled');
    const placement = requirePlacement(client);
    let type: string;
    if ('ref' in source) {
      requireValue(
        source.ref.owner === placement.target.owner && source.ref.id === placement.target.id,
        'Wrong source for Workspace placement',
      );
      type = source.type;
    } else {
      type = source.type(Object.freeze({ ...placement.target }));
    }
    if (placement.target.owner === file.owner) {
      const actual = localTypes.get(placement.target.id);
      requireValue(actual === type, 'Source type disagrees with Workspace-owned Block');
      type = actual;
    }
    const capabilities = registry.block(type).capabilities;
    const descriptors = admitBlockProperties(
      registry,
      capabilities,
      'occurrence',
      registeredWireBlockProperties(registry, placement.overrides),
    );
    requireValue(requirePlacement(client) === placement, 'Stale Workspace placement');
    return { placement, capabilities, descriptors };
  }
  /** Install already admitted shell membership, then renew derived Window/slot lookups.
   * A placement-only Property edit bypasses this operation and touches its sole slot. */
  function installShellImage(
    next: WorkspaceFile,
    checked = deriveAndValidateWindowRecords(next),
    checkedRoutes = projectResourceRoutes(next, checked),
  ) {
    file = next;
    windows = checked;
    routes = checkedRoutes;
    localTypes = indexLocalBlockTypes();
    placementSlots = indexPlacementSlots();
    surfaceViews = indexSurfaceViews();
  }
  /** Revoke subscriptions to removed occurrences after the shell writer has published its revision. */
  function closeRemovedPlacementListeners() {
    for (const [client, channel] of listeners) {
      if (placementSlots.has(client)) continue;
      listeners.delete(client);
      channel.close();
    }
  }
  /** Admit a structural shell edit once and give its changed record slices to the ordinary
   * history journal. Redo reconstructs derived routes from the same admitted records. */
  function commitWorkspaceStructure(prepare: () => WorkspaceFile | undefined) {
    writer.commitComponentEdit(writer.revision, () => {
      // Resolve caller-supplied values inside the guard. A getter must not install
      // another placement between reading the source and capturing the history image.
      const next = prepare();
      if (!next) return;
      let checked: WindowRecord[] | undefined = deriveAndValidateWindowRecords(next);
      let checkedRoutes: ReturnType<typeof projectResourceRoutes> | undefined =
        projectResourceRoutes(next, checked);
      const change = captureWorkspaceStructure(file, next);
      return {
        retainedUnits: change.retainedUnits,
        install() {
          installShellImage(change.apply(file, true), checked, checkedRoutes);
          checkedRoutes = undefined;
          checked = undefined;
        },
        restore() {
          installShellImage(change.apply(file, false));
        },
        publish(revision) {
          transclusionRouteChanges.publish(revision);
          closeRemovedPlacementListeners();
        },
      };
    });
  }
  /** Replace one validated placement without visiting its siblings or reconstructing Window
   * routes. The Window projection shares the same override array as the canonical placement. */
  function installPlacementImage(placement: WirePlacement) {
    file.placements[placementSlots.get(placement.client)!] = placement;
    const surface = surfaceViews.get(placement.client);
    if (surface) surface.overrides = placement.overrides;
  }
  /** Accept finite CSS-pixel bounds and a nonnegative integer z position. An identical
   * rectangle leaves the revision and dirty state unchanged. */
  function updateWindowPlacement(id: string, bounds: Bounds) {
    commitWorkspaceStructure(() => {
      const { x, y, width, height, z } = bounds;
      const captured = { x, y, width, height, z };
      const boundFields = ['x', 'y', 'width', 'height', 'z'] as const;
      const windowRecord = windows.find((windowRecord) => windowRecord.id === id);
      requireValue(
        windowRecord &&
          boundFields.every((k) => Number.isFinite(captured[k])) &&
          width > 0 &&
          height > 0 &&
          Number.isSafeInteger(z) &&
          z >= 0,
        'Invalid Window bounds',
      );
      if (boundFields.every((k) => windowRecord.bounds[k] === captured[k])) {
        return;
      }
      return {
        ...file,
        placements: file.placements.map((placement) =>
          placement.client === windowRecord.client ? { ...placement, bounds: captured } : placement,
        ),
      };
    });
  }
  /** Remove the Window and its occurrence subtree. Explicit discard of the last Window for an
   * unstored application also removes its shell records and unshared location. */
  function closeWindowRecord(id: string, options?: Parameters<Workspace['close']>[1]) {
    commitWorkspaceStructure(() => {
      const discardUnstored = options?.discardUnstored ?? false;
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
      return {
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
      };
    });
  }
  return {
    get dirty() {
      return writer.dirty;
    },
    get revision() {
      return writer.revision;
    },
    replay(direction, expectedRevision) {
      return writer.replay(direction, expectedRevision);
    },
    placementProperties(client, source) {
      return readPlacementScope(client, source).descriptors;
    },
    changePlacementProperties(client, source, command, expectedRevision) {
      return writer.commitComponentEdit(expectedRevision, () => {
        const { placement, capabilities, descriptors } = readPlacementScope(client, source);
        const after = prepareBlockPropertyChange(
          registry,
          capabilities,
          'occurrence',
          descriptors,
          command,
        );
        if (after === descriptors) return;
        const overrides = captureWireBlockProperties(
          placement.overrides,
          new Set(descriptors.map((property) => property.id)),
          after,
        );
        // Validation can install a provider for an earlier opaque slot in this same placement.
        requireDistinctWirePropertyGroups(registry, overrides);
        const next = { ...placement, overrides };
        return {
          retainedUnits: JSON.stringify([placement.overrides, overrides]).length,
          install() {
            installPlacementImage(next);
          },
          restore() {
            installPlacementImage(placement);
          },
          publish(revision) {
            listeners.get(client)?.publish(revision);
          },
        };
      });
    },
    subscribePlacementProperties(client, changed, closed) {
      requirePlacement(client);
      let channel = listeners.get(client);
      if (!channel) {
        channel = writer.createPlacementChannel();
        listeners.set(client, channel);
      }
      const withdraw = channel.registerListener(changed, closed);
      return () => {
        withdraw();
        if (!channel.size && listeners.get(client) === channel) listeners.delete(client);
      };
    },
    get routes() {
      return structuredClone([...routes.values()]);
    },
    getResourceRoute(id) {
      return structuredClone(routes.get(id));
    },
    createTransclusionGateway(resolver, options) {
      return createResidentTransclusionGateway({
        ...requireResidentEchoAuthority(resolver),
        hasParticipant(lease, id) {
          const route = routes.get(id);
          return !!route && !!routesByLease.get(lease)?.has(id) && route.key === lease.key &&
            route.document.owner === lease.owner && route.document.id === lease.root.id;
        },
        observeRoutes: receive => transclusionRouteChanges.registerListener(receive),
      }, options);
    },
    /* <site id="workspace.add-route" implements="concept:DurableRouteCreation" contributes="assertion:FirstSaveAdmission assertion:HeadlessNoManufacturedWindow"/> */
    addResourceRoute(owner, lease) {
      requireValue(
        lease.stored && !lease.closed && lease.key !== key,
        'Resource route needs an acknowledged native binding',
      );
      const id = crypto.randomUUID();
      commitWorkspaceStructure(() => attachResourceRoute(file, owner, lease, id));
      attachLeaseToResourceRoute(lease, id);
      return id;
    },
    /** Restore the existing route's live witness after its owning Cabinet has
     * reserved it. This neither installs a new route nor mutates authored bytes. */
    /* <site id="workspace.link-restored-native-lease" contributes="assertion:MountedResidentTextEcho assertion:ResidentEchoConnection"/> */
    admitRestoredResourceRoute(id, owner, lease) {
      const route = routes.get(id);
      requireValue(route && route.definition === owner.definition && route.instanceId === owner.id &&
        lease.stored && !lease.closed && route.key === lease.key &&
        route.document.owner === lease.owner && route.document.id === lease.root.id,
      'The restored route does not identify this active Document lease');
      attachLeaseToResourceRoute(lease, id);
    },
    claimLegacyRoute(id, owner) {
      const route = routes.get(id);
      requireValue(
        route?.legacy &&
          route.definition === owner.definition &&
          (!route.instanceId || route.instanceId === owner.id),
        'Legacy Workspace route ownership mismatch',
      );
      if (!route.instanceId)
        commitWorkspaceStructure(() => ({
          ...file,
          schema: 2,
          blocks: file.blocks.map((b) =>
            b.id === id
              ? { ...b, data: { ...b.data, participation: 'route-owner@1', instance: owner.id } }
              : b,
          ),
        }));
    },
    /* <site id="workspace.remove-route" implements="concept:WorkspaceRouteRemoval" contributes="assertion:WorkspaceRemovalOrder"/> */
    removeResourceRoute(id, owner) {
      const route = routes.get(id);
      requireValue(
        route && route.definition === owner.definition && route.instanceId === owner.id,
        'Workspace route ownership mismatch',
      );
      if (route.legacy) closeWindowRecord(id, { discardUnstored: true });
      else commitWorkspaceStructure(() => detachResourceRoute(file, id));
    },
    get windows() {
      return structuredClone(windows);
    },
    /** Add a Window occurrence of a live application. Existing applications retain their
     * identity only when definition and Document match. Build candidate arrays before
     * validating and installing the shell. */
    add(session) {
      const id = crypto.randomUUID();
      commitWorkspaceStructure(() => {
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
        const filename = lease.key;
        requireValue(filename !== key, 'Workspace and Document need distinct bindings');
        const { owner: targetOwner, id: targetId } = lease.root;
        const target = { owner: targetOwner, id: targetId };
        const client = crypto.randomUUID();
        const existing = file.blocks.find((block) => block.id === app);
        let open;
        if (existing) {
          requireValue(
            existing.type === 'core/application@1' && existing.data.definition === definition,
            'Application identity conflicts with its stored definition',
          );
          open = file.relations.find(
            (edge) => edge.subject === app && edge.role === 'core/opens@1',
          );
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
        const highestZ = windows.reduce(
          (z, windowRecord) => Math.max(z, windowRecord.bounds.z),
          -1,
        );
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
          next.locations.push({ owner: target.owner, path: filename });
        } else if (location.path !== filename) {
          next.locations = next.locations.map((locationRecord) =>
            locationRecord === location ? { ...locationRecord, path: filename } : locationRecord,
          );
        }
        return next;
      });
      return id;
    },
    close: closeWindowRecord,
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
      commitWorkspaceStructure(() => {
        const { key: filename, owner, root } = lease;
        const rootId = root.id;
        requireValue(filename !== key, 'Workspace and Document need distinct bindings');
        requireValue(
          [...routes.values()].some(
            (windowRecord) =>
              windowRecord.document.owner === owner && windowRecord.document.id === rootId,
          ),
          'Document identity mismatch',
        );
        return {
          ...file,
          locations: [
            ...file.locations.filter((locationRecord) => locationRecord.owner !== owner),
            { owner: owner, path: filename },
          ],
        };
      });
    },
    /** Capture bytes and revision together. Acknowledging an earlier save leaves later
     * placement edits dirty. */
    save() {
      // An override may have acquired a competing provider since it was authored.
      // Check the saved shell slots without invoking validators or opening external sources.
      if (enabled) {
        for (const placement of file.placements)
          requireDistinctWirePropertyGroups(registry, placement.overrides);
      }
      const bytes = JSON.stringify({ ...file, rev: writer.revision }, null, 2) + '\n';
      return binding.write(bytes, writer.checkpoint());
    },
  };
}
