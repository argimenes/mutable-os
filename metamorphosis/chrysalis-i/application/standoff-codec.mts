/**
 * Translate persistent Standoff identities at cold open and manual save. The Document
 * writer owns live headers, segment membership and anchors. This codec supplies admitted
 * header records once, then retains only the wire templates needed to preserve opaque
 * fields and the strings corresponding to numeric session identities. It does no edit work.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#term-property) — one semantic identity owning a set of anchored segments.
 * [Segment](../../ontology/glossary.md#term-segment) — an identified range or point in one target Block.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — a position counted from the start of the named Block at this revision.
 * [Wire record](../../ontology/glossary.md#term-wire-record) — the persisted JSON representation of an authored record.
 */
import type { StandoffProperty } from '../sdk.ts';
import type { DocumentFile, WireProperty } from './wire.mts';
import { indexBy, requireValue } from './profile.mts';

/** Cold-open correspondence. The enclosing resident releases these maps at eviction. */
interface WireIdentity {
  /** Original envelope generation. A generation 2 Document keeps its explicit owner grammar. */
  schema: DocumentFile['schema'];
  /** Original header by runtime ID. Used for its wire string and opaque extension fields. */
  headers: Map<number, WireProperty>;
  /** Reverse map from a cold-open persisted ID to its assigned session handle. */
  headerHandles: ReadonlyMap<string, number>;
  /** Original string by segment handle, independent of which Block currently contains it. */
  segments: Map<number, string>;
}

/** Assign a unique numeric session handle to each wire ID. Reserve canonical positive numeric suffixes (for example p7) first. Assign remaining
 * wire IDs unused positive handles so arbitrary authored IDs can coexist with runtime
 * allocations. These handles identify live records only. Authored ties use array order. */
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
/** Resolve a wire header's semantic owner for both editable admission and independent
 * retrieval. Version 1 admitted only one Block-local range, and additional header fields
 * were opaque to that reader. Version 2 carries an explicit owner even for one range. */
export function resolveWirePropertyOwner(
  schema: DocumentFile['schema'],
  header: WireProperty,
): StandoffProperty['owner'] {
  if (schema === 1) {
    requireValue(
      header.segments.length === 1,
      'Version 1 multi-segment property requires recovery',
    );
    const only = header.segments[0];
    requireValue(only.anchor.kind === 'range', 'Version 1 point requires recovery');
    return { kind: 'block', block: only.block };
  }
  requireValue(header.owner, 'Version 2 Property requires an explicit owner');
  return header.owner;
}

/** Decode headers in authored order and return the ID correspondence for later captures.
 * The accepted version 1 reader admitted precisely one range per header and its Block
 * owned the live mark. Later readers must preserve this interpretation even if an opaque
 * version 1 header field happens to be named owner or order. */
/* <site id="standoff.decode-wire-identity" contributes="assertion:CellCoordinateContinuity"/> */
export function decodeWireStandoff(file: DocumentFile) {
  const headers = indexBy(file.standoff, (header) => header.id);
  const segments = indexBy(
    file.standoff.flatMap((header) => header.segments),
    (segment) => segment.id,
  );
  const headerIds = allocateSessionHandles([...headers.keys()], 'p');
  const segmentIds = allocateSessionHandles([...segments.keys()], 's');
  const identity: WireIdentity = {
    schema: file.schema,
    headers: new Map(),
    headerHandles: headerIds,
    segments: new Map(Array.from(segmentIds, ([wire, handle]) => [handle, wire])),
  };
  const properties = file.standoff.map((header, index): StandoffProperty => {
    const id = headerIds.get(header.id)!;
    identity.headers.set(id, header);
    return {
      document: file.owner,
      id,
      owner: resolveWirePropertyOwner(file.schema, header),
      type: header.type,
      value: header.value,
      meta: header.meta,
      order: file.schema === 2 ? (header.order ?? index) : index,
      segments: header.segments.map((segment, rank) => ({
        id: segmentIds.get(segment.id)!,
        block: segment.block,
        order: file.schema === 2 ? (segment.order ?? rank) : rank,
        anchor: segment.anchor,
      })),
    };
  });
  return { properties, identity };
}

/** Carry opaque fields across the version boundary without interpreting old extension data
 * as new wire grammar. On a name collision, the reserved version 1 fields move together
 * into legacyFields. An original field of that name is preserved inside the same object. */
function preserveHeaderTemplate(template: WireProperty | undefined, upgrading: boolean) {
  if (
    !template ||
    !upgrading ||
    (!Object.hasOwn(template, 'owner') && !Object.hasOwn(template, 'order'))
  ) {
    return template;
  }
  const { owner, order, ...other } = template;
  const legacyFields: Record<string, unknown> = {};
  for (const key of ['owner', 'order', 'legacyFields'] as const) {
    if (Object.hasOwn(template, key)) legacyFields[key] = Reflect.get(template, key);
  }
  return { ...other, legacyFields };
}

/** Encode the live authored inventory once for a manual save. A reassigned segment uses
 * its current target even when its original string ID came from another Block. Version 1
 * Documents stay readable by the accepted baseline while all headers fit its semantics.
 * Version 2 stores stable authored ranks and explicitly states ownership for every header.
 * The live inventory arrives in rank and source order; emitting it in that sequence
 * preserves the relative positions of equal-ranked records on the next admission. */
export function captureWireStandoff(
  properties: readonly StandoffProperty[],
  identity: WireIdentity,
  // A partial graph projection has already resolved the complete envelope.
  projectedSchema?: 1|2,
) {
  const needsExplicitOwnershipOrRank = properties.some(
    (property, index) =>
      property.owner.kind === 'document' ||
      property.order !== index ||
      property.segments.length !== 1 ||
      property.segments[0].order !== 0 ||
      property.segments[0].anchor.kind === 'point',
  );
  const schema = projectedSchema ?? (identity.schema === 2 || needsExplicitOwnershipOrRank ? 2 : 1);
  const standoff = properties.map((property): WireProperty => {
    const template = preserveHeaderTemplate(
      identity.headers.get(property.id),
      schema !== identity.schema,
    );
    return {
      ...template,
      id: template?.id ?? 'p' + property.id,
      type: property.type,
      value: property.value,
      meta: property.meta,
      ...(schema === 2 && { owner: property.owner, order: property.order }),
      segments: property.segments.map((segment) => ({
        id: identity.segments.get(segment.id) ?? 's' + segment.id,
        block: segment.block,
        ...(schema === 2 && { order: segment.order }),
        anchor: segment.anchor,
      })),
    };
  });
  return { schema, standoff };
}
