/**
 * Translate an admitted Mutable Document file into a live runtime and back at explicit
 * save. The runtime owns current text, marks, membership and history. The admitted records
 * retain wire identity, extension payloads and authored ordering for reconstruction. Only
 * capture materialises the complete current Document.
 *
 * Glossary
 * [Wire record](../../ontology/glossary.md#term-wire-record) — object in a persisted Mutable file.
 * [Handle](../../ontology/glossary.md#term-annotation-id) — positive numeric identity used by the runtime for a property or segment.
 * [Mark](../../ontology/glossary.md#term-property) — scalar interval for one property in a Text Block.
 * [Membership](../../ontology/glossary.md#term-ownership-membership) — owned edge placing a child in a parent role.
 * [Checkpoint](../../ontology/glossary.md#term-checkpoint) — acknowledgement bound to captured content.
 * [Epoch](../../ontology/glossary.md#term-epoch) — one resolver residency's load identity.
 */
import type { Block, DocumentAuthority, Ref, Registry, Runtime } from '../sdk.ts';
import type { DocumentFile, WireRelation } from './wire.mts';
import { decodeWireStandoff, captureWireStandoff } from './standoff-codec.mts';
import {
  registeredWireBlockProperties,
  captureWireBlockProperties,
  requireDistinctWirePropertyGroups,
} from './block-property-codec.mts';
import { createRuntime } from '../index.ts';
import { requireValue, makeBlock, relation as createWireRelation } from './profile.mts';

// Wire identifiers are arbitrary strings. Session handles are positive integers.
// Preserve the original strings and payload when the corresponding mark survives.
/** One admitted Document. The resolver drops the wire adapter on eviction so a closed
 * lease retained by its caller cannot keep the original file and mark payloads alive. */
export interface ResidentDocument {
  /** Owner-qualified topology and text ports, disposed on final eviction. */
  runtime: Runtime;
  /** Stable writer port independent of active text membership. */
  authority: DocumentAuthority;
  /** Persistent semantic Document ID. */
  owner: string;
  /** Owner-local root Block ID. */
  root: string;
  /** Optional initial text suggestion for presentation. */
  first?: Ref;
  /** Load identity renewed on reopening. */
  epoch: string;
  /** Resident-only access to the original wire template for routes and manual snapshots. */
  wire?: {
    /** Check the target's previously opaque slots after the actor and schema checks. A
     * newly installed provider can claim the candidate's group and require re-admission. */
    requireAvailablePropertyGroup(block: string, type: string): void;
    /** Current edge for a surviving authored or generated membership. */
    route(id: string): WireRelation | undefined;
    /** String identity used by the native writer for this authored Standoff handle. */
    standoffId(handle: number): string;
    /** Candidate session handle for an exact persisted Standoff ID. */
    standoffHandle(id: string): number | undefined;
    /** Capture the version, complete bytes and matching save acknowledgement together. */
    capture(): {
      /** Owner revision serialized in these bytes, before subsequent edits. */
      revision: number;
      /** Complete file image including opaque authored payloads. */
      bytes: string;
      /** Advance this captured checkpoint only after the binding confirms this file image. */
      acknowledge: () => void;
    };
  };
}
const decodeWireRoleName = (wire: string) => wire.replace(/^core\/(.+)@1$/, '$1');
/** Decode wire IDs, scalar annotations, Block payloads and ordered relations for cold
 * admission. Retain the original property payload by handle so a later save can round-trip
 * unfamiliar extension fields. No runtime exists until these checks succeed. */
function decodeDocumentGraph(
  registry: Registry,
  file: DocumentFile,
  blockPropertiesEnabled: boolean,
) {
  const { owner } = file;
  // The runtime admits header ownership and all target-local anchor bounds together after
  // creating the text buffers. The wire adapter maps persistent IDs to session handles once.
  const standoff = decodeWireStandoff(file);
  const admittedPropertyIds = new Map<string, ReadonlySet<string>>();
  // Only Blocks retaining opaque slots need a final lookup on a later group edit.
  const opaqueTypesByBlock = new Map<string, readonly string[]>();
  const blocks: Block[] = file.blocks.map((block) => {
    const type = registry.block(block.type);
    const textBearing = type.capabilities.includes('standoff.text');
    const { text, ...settings } = block.data;
    requireValue(!textBearing || typeof text === 'string', 'Text Block requires a string');
    const properties = blockPropertiesEnabled
      ? registeredWireBlockProperties(registry, block.properties)
      : undefined;
    if (properties?.length)
      admittedPropertyIds.set(block.id, new Set(properties.map((property) => property.id)));
    if (properties && properties.length < block.properties.length) {
      const admitted = admittedPropertyIds.get(block.id);
      opaqueTypesByBlock.set(
        block.id,
        block.properties.filter((row) => !admitted?.has(row.id)).map((row) => row.type),
      );
    }
    return {
      owner,
      id: block.id,
      type: block.type,
      settings: textBearing ? settings : block.data,
      properties,
      text: textBearing && typeof text === 'string' ? text : undefined,
    };
  });
  /** Resolve each relationship against its subject definition. Sorting on wire order
   * establishes sibling order before the runtime installs its graph. */
  const blockTypesById = new Map(blocks.map((block) => [block.id, registry.block(block.type)]));
  const edges = [...file.relations]
    .sort((leftEdge, rightEdge) => leftEdge.order - rightEdge.order)
    .map((edge) => {
      requireValue(edge.object.owner === owner, 'External Document relation requires recovery');
      const role = decodeWireRoleName(edge.role);
      requireValue(
        blockTypesById
          .get(edge.subject)!
          .roles.some(
            (relationRecord) =>
              relationRecord.end === 'subject' &&
              relationRecord.name === role &&
              relationRecord.kind === edge.kind,
          ),
        'Invalid relation kind',
      );
      return { from: { owner, id: edge.subject }, to: edge.object, role };
    });
  return { blocks, edges, standoff, admittedPropertyIds, opaqueTypesByBlock };
}

/** Build one resolver residency from an admitted file. Its epoch distinguishes this
 * load from later acquisitions of the same owner. Ownership of the runtime passes
 * to the resolver, which closes it on eviction. */
export function reconstruct(
  registry: Registry,
  file: DocumentFile,
  unsaved: boolean,
  blockPropertiesEnabled = true,
  // Only the experiment supplies this policy. Stock files retain source order.
  enumerateGraph?: (file: DocumentFile) => DocumentFile,
): ResidentDocument {
  return {
    ...admitDocumentImage(registry, enumerateGraph ? enumerateGraph(file) : file, unsaved, blockPropertiesEnabled, enumerateGraph),
    epoch: crypto.randomUUID(),
  };
}

/** One native Document graph and its wire identity mapping before resolver residency. */
interface AdmittedDocumentImage extends Omit<ResidentDocument, 'epoch' | 'wire'> {
  /** Original wire template, alive with this runtime and its explicit save projection. */
  wire: NonNullable<ResidentDocument['wire']>;
}

/** Admit live Blocks, marks and ordered relationships from a checked Document image.
 * The caller owns the runtime. Unsupported shapes fail native admission. Route,
 * Standoff, save projection and first-editor access all refer to the same graph. */
/* <site id="document.admit-native-image" contributes="assertion:NativeCanonicalRootCompatibility"/> */
export function admitDocumentImage(
  registry: Registry,
  file: DocumentFile,
  unsaved: boolean,
  blockPropertiesEnabled = true,
  // Only the experiment supplies this policy. Stock files retain source order.
  enumerateGraph?: (file: DocumentFile) => DocumentFile,
): AdmittedDocumentImage {
  const { owner } = file;
  const { blocks, edges, standoff, admittedPropertyIds, opaqueTypesByBlock } = decodeDocumentGraph(
    registry,
    file,
    blockPropertiesEnabled,
  );
  const runtime = createRuntime(
    registry,
    { blocks, edges, standoff: standoff.properties },
    // Retain up to 512 owner history entries in the interactive application.
    // This is a retention policy, independent of the saved file revision.
    { revision: file.rev, unsaved, historyLimit: 512, blockProperties: blockPropertiesEnabled },
  );
  const authority = runtime.documentAuthority({ owner, id: file.root });
  const firstText = blocks.find((block) => block.text !== undefined);
  const wireIdentity = standoff.identity;
  const wireBlockById = new Map(file.blocks.map((block) => [block.id, block]));
  const wireMembershipByChild = new Map(
    file.relations
      .filter((relationRecord) => relationRecord.kind === 'owned')
      .map((relationRecord) => [relationRecord.object.id, relationRecord]),
  );
  const occupiedPrefixes = new Set(file.relations.map((edge) => edge.id.split('/', 1)[0]));
  let prefixSuffix = 0;
  let prefix = 'membership';
  while (occupiedPrefixes.has(prefix)) {
    prefixSuffix++;
    prefix = 'membership' + prefixSuffix;
  }
  const wirePrefix = prefix + '/';
  /** Create a wire record for a child introduced after admission. The generated prefix is
   * chosen outside all admitted relation ID families. */
  function createOwnedWireRelation(ref: Ref) {
    const id = wirePrefix + ref.id;
    const position = runtime.parent(ref);
    requireValue(position, 'Missing owned membership');
    return createWireRelation(id, 'owned', position.role, position.parent.id, owner, ref.id);
  }
  /** Reuse admitted provider slots and revision floors for one current Block.
   * File capture enumerates all members. Graph capture calls this by identity. */
  function projectWireBlock(block: DocumentFile['blocks'][number]) {
      const ref = { owner, id: block.id };
      const relationshipRevision = runtime.relationshipRevision(ref);
      const properties = blockPropertiesEnabled
        ? captureWireBlockProperties(
            block.properties,
            admittedPropertyIds.get(block.id),
            runtime.blockProperties(ref),
          )
        : block.properties;
      if (opaqueTypesByBlock.has(block.id)) requireDistinctWirePropertyGroups(registry, properties);
      const rev = Math.max(
        block.rev,
        runtime.editorRevision(ref) ?? 0,
        blockPropertiesEnabled ? (runtime.blockPropertyRevision(ref) ?? 0) : 0,
        relationshipRevision ?? 0,
      );
      if (!registry.block(block.type).capabilities.includes('standoff.text')) {
        return { ...block, rev, properties };
      }
      const editor = runtime.editor(ref);
      return {
        ...block,
        rev,
        properties,
        data: { ...block.data, text: editor.read() },
      };
    }
  /** Carry explicit schema-2 values through the private graph route. The
   * runtime also generates fallback ranks for older files and new handles.
   * Those positions must never turn into graph facts. Look only at the
   * touched headers and their own segments on a partial checkpoint. */
  function captureMarks(properties: Parameters<typeof captureWireStandoff>[0], schema?: 1 | 2) {
    const output = captureWireStandoff(properties, wireIdentity, schema);
    if (!enumerateGraph || output.schema !== 2) return output;
    for (const header of output.standoff) {
      const handle = wireIdentity.headerHandles.get(header.id);
      const prior = file.schema === 2 && handle !== undefined ? wireIdentity.headers.get(handle) : undefined;
      if (prior?.order === undefined) delete header.order;
      const explicit = new Set(prior?.segments.filter(s => s.order !== undefined).map(s => s.id));
      for (const segment of header.segments) if (!explicit.has(segment.id)) delete segment.order;
    }
    return output;
  }
  let fullCaptures=0;
  // Manual save boundary. Merge current membership, text and ranges into the
  // admitted wire records so authored IDs and opaque payload fields survive.
  // Full traversal and serialisation belong here, outside writer notification.
  function captureDocumentForSave() {
    fullCaptures++;
    const semanticFile = captureMarks(authority.semantics.properties());
    const siblingOrderByRole = new Map<string, Map<string, number> | null>();
    const members = new Map(runtime.members(owner).map((ref) => [ref.id, ref]));
    const relations = file.relations
      .filter((edge) => edge.kind !== 'owned' || members.has(edge.object.id))
      .map((edge) => projectCurrentWireRelation(edge, siblingOrderByRole));
    const records = file.blocks.filter((block) => members.has(block.id));
    for (const ref of members.values()) {
      if (!wireBlockById.has(ref.id)) {
        records.push(makeBlock(ref.id, runtime.type(ref), runtime.settings(ref)));
      }
      if (ref.id !== file.root && !wireMembershipByChild.has(ref.id)) {
        relations.push(
          projectCurrentWireRelation(createOwnedWireRelation(ref), siblingOrderByRole),
        );
      }
    }
    /** Refresh each surviving wire record. Preserve opaque authored fields, choose the latest
     * relevant revision and rebuild Text Block payloads from the current editor. Semantic ownership and segments
     * were captured from the same owner revision above. */
    const currentBlocks = records.map(projectWireBlock);
    if (enumerateGraph && relations.some(edge => !edge)) throw Error('Missing graph relation');
    const image = { ...file, rev: authority.revision, blocks: currentBlocks, relations: relations as WireRelation[], ...semanticFile };
    return {
      bytes:
        JSON.stringify(
          enumerateGraph ? enumerateGraph(image) : image,
          null,
          2,
        ) + '\n',
      /** Advance the checkpoint for these captured bytes only after storage confirms installation. */
      revision: authority.revision,
      acknowledge: authority.history.checkpoint(),
    };
  }
  const wireRelationsById = new Map(file.relations.map((edge) => [edge.id, edge]));
  const authoredSiblingGroups = new Map<
    string,
    {
      /** Child IDs in the originally authored sibling order for this parent and role. */
      ids: string[];
      /** Original wire spelling used when projecting the group back to storage. */
      wireRole: string;
    }
  >();
  for (const edge of file.relations
    .filter((edge) => edge.kind === 'owned')
    .sort((leftEdge, rightEdge) => leftEdge.order - rightEdge.order)) {
    const group = JSON.stringify([edge.subject, decodeWireRoleName(edge.role)]);
    const previous = authoredSiblingGroups.get(group) ?? { ids: [], wireRole: edge.role };
    previous.ids.push(edge.object.id);
    authoredSiblingGroups.set(group, previous);
  }
  /** Project an owned relation through its current parent. Keep authored order numbers if the
   * sibling sequence still matches. Group orders are memoised for one capture or lookup. A
   * missing runtime parent makes the route unavailable. */
  function projectCurrentWireRelation(
    edge: WireRelation,
    siblingOrderByRole: Map<string, Map<string, number> | null>,
  ) {
    if (!edge || edge.kind !== 'owned') {
      return edge;
    }
    let position;
    try {
      position = runtime.parent(edge.object);
    } catch {
      return undefined;
    }
    if (!position) return undefined;
    const subject = position.parent.id;
    const key = JSON.stringify([subject, position.role]);
    const group = authoredSiblingGroups.get(key);
    let role = edge.role;
    if (position.role !== decodeWireRoleName(edge.role)) {
      role =
        group?.wireRole ??
        (position.role.includes('/') ? position.role : 'core/' + position.role + '@1');
    }
    if (!siblingOrderByRole.has(key)) {
      const ids = runtime
        .targets(position.parent, position.role)
        .map((relationRecord) => relationRecord.id);
      const previous = group?.ids;
      const identical = previous?.length === ids.length && previous.every((id, i) => id === ids[i]);
      siblingOrderByRole.set(key, identical ? null : new Map(ids.map((id, i) => [id, i])));
    }
    const siblingOrder = siblingOrderByRole.get(key)?.get(edge.object.id) ?? edge.order;
    return { ...edge, subject, role, order: siblingOrder };
  }
  const wire = {
    capture: captureDocumentForSave,
    // Private projection used only by the isolated graph resolver. Keep
    // object key order and wire IDs identical to the complete file oracle.
    checkpoint: {
      get fullCaptures(){return fullCaptures;},
      envelope: () => ({...file, rev:authority.revision,blocks:[],relations:[],standoff:[]}),
      block(id:string){
        const ref={owner,id};
        return projectWireBlock(wireBlockById.get(id)??makeBlock(id,runtime.type(ref),runtime.settings(ref)));
      },
      relation(id:string,orders:Map<string,Map<string,number>|null>){
        const edge=wireMembershipByChild.get(id)??createOwnedWireRelation({owner,id});
        return projectCurrentWireRelation(edge,orders);
      },
      membershipId:(id:string)=>wireMembershipByChild.get(id)?.id??wirePrefix+id,
      marks:(properties:Parameters<typeof captureWireStandoff>[0],schema:1|2)=>
        captureMarks(properties,schema),
    },
    standoffId(handle: number) {
      return wireIdentity.headers.get(handle)?.id ?? 'p' + handle;
    },
    standoffHandle(id: string) {
      const handle = wireIdentity.headerHandles.get(id) ?? Number(id.slice(1));
      if (Number.isSafeInteger(handle) && handle > 0 && wire.standoffId(handle) === id) return handle;
    },
    requireAvailablePropertyGroup(block: string, type: string) {
      const opaque = opaqueTypesByBlock.get(block);
      if (!opaque) return;
      const group = registry.blockProperty(type)!.group;
      if (opaque.some((key) => registry.blockProperty(key)?.group === group))
        throw Error('Reopen the Document to admit the installed Block Property group ' + group);
    },
    /** Resolve an authored relation or a newly generated membership ID. A retired or unknown
     * child yields no route. */
    route(id: string) {
      if (wireRelationsById.has(id)) {
        return projectCurrentWireRelation(wireRelationsById.get(id)!, new Map());
      }
      if (!id.startsWith(wirePrefix)) {
        return;
      }
      const child = id.slice(wirePrefix.length);
      if (wireBlockById.has(child)) {
        return;
      }
      try {
        return projectCurrentWireRelation(createOwnedWireRelation({ owner, id: child }), new Map());
      } catch {
        return undefined;
      }
    },
  };
  return {
    wire,
    /** Runtime owned and disposed by the caller. */
    runtime,
    /** Independent owner authority, including revision, dirty state and history for empty Documents. */
    authority,
    /** Owner-local ID of the admitted Document root. */
    root: file.root,
    /** Stable semantic identity from the supplied image. */
    owner,
    /** Owner-qualified reference to the first admitted editable Text Block. */

    first: firstText && Object.freeze({ owner, id: firstText.id }),
  };
}
