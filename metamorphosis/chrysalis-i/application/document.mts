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
 */
import type { Block, DocumentAuthority, Mark, Ref, Registry, Runtime } from '../sdk.ts';
import type { DocumentFile, WireProperty, WireRelation } from './wire.mts';
import { createRuntime } from '../index.ts';
import {
  indexBy as indexUniqueRecords,
  requireValue,
  makeBlock,
  relation as createWireRelation,
} from './profile.mts';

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
    /** Current edge for a surviving authored or generated membership. */
    route(id: string): WireRelation | undefined;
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
/** Assign a unique numeric session handle to each wire ID. Reserve canonical positive numeric suffixes (for example p7) first. Assign remaining
 * wire IDs unused positive handles so arbitrary authored IDs can coexist with runtime
 * allocations. */
function allocateSessionHandles(keys: string[], prefix: string) {
  const ids = new Map<string, number>();
  const used = new Set<number>();
  for (const key of keys) {
    const number = Number(key.slice(1));
    if (Number.isSafeInteger(number) && number > 0 && key === prefix + number) {
      ids.set(key, number);
      used.add(number);
    }
  }
  let next = 1;
  for (const key of keys) {
    if (!ids.has(key)) {
      while (used.has(next)) {
        next++;
      }
      ids.set(key, next);
      next++;
    }
  }
  return ids;
}
const decodeWireRoleName = (wire: string) => wire.replace(/^core\/(.+)@1$/, '$1');
/** Decode wire IDs, scalar annotations, Block payloads and ordered relations for cold
 * admission. Retain the original property payload by handle so a later save can round-trip
 * unfamiliar extension fields. No runtime exists until these checks succeed. */
function decodeDocumentGraph(registry: Registry, file: DocumentFile) {
  const { owner } = file;
  const marksByBlock = new Map<string, Mark[]>();
  const wirePropertyByHandle = new Map<number, WireProperty>();
  indexUniqueRecords(file.standoff, (property) => property.id);
  indexUniqueRecords(
    file.standoff.flatMap((property) => property.segments),
    (segment) => segment.id,
  );
  /** Check uniqueness before converting wire IDs. Property and segment IDs occupy separate
   * namespaces. */
  const propertyHandles = allocateSessionHandles(
    file.standoff.map((property) => property.id),
    'p',
  );
  const segmentHandles = allocateSessionHandles(
    file.standoff.flatMap((property) => property.segments.map((segment) => segment.id)),
    's',
  );
  for (const property of file.standoff) {
    requireValue(property.segments.length === 1, 'Multi-segment property requires recovery');
    registry.annotation(property.type);
    const [segment] = property.segments;
    requireValue(segment.anchor.kind === 'range', 'Point property requires recovery');
    const id = propertyHandles.get(property.id)!;
    wirePropertyByHandle.set(id, property);
    const marks = marksByBlock.get(segment.block) ?? [];
    marks.push({
      id,
      segment: segmentHandles.get(segment.id)!,
      type: property.type,
      start: segment.anchor.start,
      end: segment.anchor.end,
    });
    marksByBlock.set(segment.block, marks);
  }
  /** Consume each Block’s grouped marks once. Text Blocks pass content separately from
   * settings; a non-text target carrying marks fails admission. */
  const blocks: Block[] = file.blocks.map((block) => {
    const type = registry.block(block.type);
    const textBearing = type.capabilities.includes('standoff.text');
    const marks = marksByBlock.get(block.id);
    requireValue(!marks || textBearing, 'Annotation target lacks text');
    marksByBlock.delete(block.id);
    const { text, ...settings } = block.data;
    requireValue(!textBearing || typeof text === 'string', 'Text Block requires a string');
    return {
      owner,
      id: block.id,
      type: block.type,
      settings: textBearing ? settings : block.data,
      text: textBearing && typeof text === 'string' ? text : undefined,
      marks,
    };
  });
  requireValue(marksByBlock.size === 0, 'Unknown annotation target');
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
  return { blocks, edges, wirePropertyByHandle };
}

/** Build live Blocks, marks and ordered relationships for one file and assign a new epoch.
 * Unsupported shapes fail admission. Capture, route lookup and first-editor access all
 * refer to this same runtime. */
export function reconstruct(
  registry: Registry,
  file: DocumentFile,
  unsaved: boolean,
): ResidentDocument {
  const { owner } = file;
  const { blocks, edges, wirePropertyByHandle } = decodeDocumentGraph(registry, file);
  const runtime = createRuntime(
    registry,
    { blocks, edges },
    // Retain up to 512 owner history entries in the interactive application.
    // This is a retention policy, independent of the saved file revision.
    { revision: file.rev, unsaved, historyLimit: 512 },
  );
  const authority = runtime.documentAuthority({ owner, id: file.root });
  const firstText = blocks.find((block) => block.text !== undefined);
  const propertyOrder = new Map(file.standoff.map((property, i) => [property.id, i]));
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
  // Manual save boundary. Merge current membership, text and ranges into the
  // admitted wire records so authored IDs and opaque payload fields survive.
  // Full traversal and serialisation belong here, outside writer notification.
  function captureDocumentForSave() {
    const standoff: WireProperty[] = [];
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
     * relevant revision and rebuild Text Block payloads plus scalar mark anchors from the
     * current editor. */
    const currentBlocks = records.map((block) => {
      const relationshipRevision = runtime.relationshipRevision({ owner, id: block.id });
      const rev = Math.max(
        block.rev,
        runtime.editorRevision({ owner, id: block.id }) ?? 0,
        relationshipRevision ?? 0,
      );
      if (!registry.block(block.type).capabilities.includes('standoff.text')) {
        return rev === block.rev ? block : { ...block, rev };
      }
      const editor = runtime.editor({ owner, id: block.id });
      for (const mark of editor.marks()) {
        let record = wirePropertyByHandle.get(mark.id);
        if (!record) {
          record = {
            id: 'p' + mark.id,
            type: mark.type,
            value: true,
            meta: {},
            segments: [
              {
                id: 's' + mark.segment,
                block: block.id,
                anchor: { kind: 'range', start: mark.start, end: mark.end },
              },
            ],
          };
        }
        standoff.push({
          ...record,
          segments: [
            { ...record.segments[0], anchor: { kind: 'range', start: mark.start, end: mark.end } },
          ],
        });
      }
      return {
        ...block,
        rev,
        data: { ...block.data, text: editor.read() },
      };
    });
    // Grouping by Block must never change authored appearance order on restart.
    /** Merge the original author order with newly allocated numeric property IDs. This ordering
     * is independent of the Block traversal above. */
    standoff.sort((leftProperty, rightProperty) => {
      const left = propertyOrder.get(leftProperty.id);
      const right = propertyOrder.get(rightProperty.id);
      if (left !== undefined && right !== undefined) {
        return left - right;
      }
      if (left !== undefined) {
        return -1;
      }
      if (right !== undefined) {
        return 1;
      }
      return Number(leftProperty.id.slice(1)) - Number(rightProperty.id.slice(1));
    });
    return {
      bytes:
        JSON.stringify(
          { ...file, rev: authority.revision, blocks: currentBlocks, relations, standoff },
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
    /** Resident runtime owned and disposed by the resolver when its final pin is released. */
    runtime,
    /** Independent owner authority, including revision, dirty state and history for empty Documents. */
    authority,
    /** Owner-local ID of the admitted Document root. */
    root: file.root,
    /** Stable semantic identity read from the bound file. */
    owner,
    /** Owner-qualified reference to the first admitted editable Text Block. */

    first: firstText && Object.freeze({ owner, id: firstText.id }),
    /** Fresh identity of this resident load; it changes when a later acquisition reconstructs the owner. */
    epoch: crypto.randomUUID(),
  };
}
