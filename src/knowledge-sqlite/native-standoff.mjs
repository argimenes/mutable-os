/** Own SQLite projection of saved native Standoff. This module accepts already
 * qualified source images from the Cabinet host. It never acquires file access
 * or authoring authority. Each transaction changes one Document generation.
 *
 * Glossary
 * [Projection](../../metamorphosis/ontology/glossary.md#concept-projection) — SQLite data recoverable from native files.
 * [Text gap](../../metamorphosis/ontology/glossary.md#term-text-gap) — Unicode scalar boundary from the native Text Block's start.
 * [Standoff Property](../../metamorphosis/ontology/glossary.md#concept-standoff-property) — Authored mark with one or more extents.
 */
import { eligible as eligibleCodexMention } from './cardex-query.mjs';

export const nativeStandoffPageSize = 30;

export const nativeEntitySourcesSql = `
  SELECT p.document, p.property, p.typename, p.block, p.startGap, p.endGap,
    CASE WHEN p.block IS NULL THEN p.original END AS multiExtentProperty,
    s.path, s.title, s.generation
  FROM NativeStandoffProperty p JOIN NativeStandoffSource s USING(document)
  WHERE p.targetEntityGuid = ?
  ORDER BY p.document, p.property LIMIT ? OFFSET ?`;

// A point at either end has explicit boundary semantics. An ordinary mark on
// [3, 5) overlaps [4, 6), while a point at 6 belongs to the next query.
export const nativeBlockRangeSql = `
  SELECT property, typename, block, startGap, endGap
  FROM NativeStandoffProperty
  WHERE document = ? AND block = ? AND startGap < ?
    AND (endGap > ? OR (startGap = endGap AND startGap = ?))
    AND isEntityReference = 1
  ORDER BY startGap, endGap, property LIMIT ? OFFSET ?`;

/** Project the same eligible historical membership used by retained CARDex.
 * Group by logical identity so several extents supply one source witness. */
const historicalEntitySourcesSql = `
  SELECT s.resourceGuid AS document,s.logicalGuid AS property,r.title,r.path,
    json_group_array(DISTINCT s.sourceBlockGuid) AS blocks
  FROM StandoffProperty s JOIN Resource r ON r.guid = s.resourceGuid
  WHERE ${eligibleCodexMention} AND s.targetEntityGuid = ?
  GROUP BY s.resourceGuid,s.logicalGuid ORDER BY s.resourceGuid,s.logicalGuid LIMIT ? OFFSET ?`;

/** Install one exact saved Document, including an empty image after all its
 * annotations were removed. Return only after its header and rows agree.
 *
 * Pseudocode
 * Remember the saved filename and token, then replace this Document's rows in
 * one transaction. If any insertion fails, keep the last complete image.
 * Example: removing Florence from one letter updates that letter's coverage
 * while a different letter with the same local property ID keeps its row.
 */
export function publishNativeStandoff(db, source, rows, check) {
  return db.transaction(() => {
    check();
    const { document, path, generation, title, rangeOmissions } = source;
    db.prepare(`INSERT INTO NativeStandoffSource(document,path,generation,title,rangeOmissions)
      VALUES(?,?,?,?,?) ON CONFLICT(document) DO UPDATE SET
      path=excluded.path,generation=excluded.generation,title=excluded.title,rangeOmissions=excluded.rangeOmissions,profile=NULL,linkedTextProfile=NULL,linkedTextOmissions=NULL`)
      .run(document, path, generation, title, rangeOmissions);
    db.prepare('DELETE FROM NativeStandoffProperty WHERE document = ?').run(document);
    const insert = db.prepare(`INSERT INTO NativeStandoffProperty
      (document,property,typename,sourceOrder,isEntityReference,targetEntityGuid,actorGuid,block,startGap,endGap,original)
      VALUES (@document,@property,@typename,@sourceOrder,@isEntityReference,@targetEntityGuid,@actorGuid,@block,@startGap,@endGap,@original)`);
    for (const row of rows) insert.run({ document, ...row });
    check();
  }).immediate();
}

/** Return one detached page per source format. Legacy rows retain their own
 * coordinate convention. Native rows name Blocks even when their exact extent
 * search is deferred. The host decides which native generations are current. */
export function readEntityStandoffSources(db, entity, page) {
  const offset = page * nativeStandoffPageSize;
  const native = db.prepare(nativeEntitySourcesSql).all(entity, nativeStandoffPageSize + 1, offset);
  const historical = db.prepare(historicalEntitySourcesSql).all(entity, nativeStandoffPageSize + 1, offset);
  return {
    native: native.slice(0, nativeStandoffPageSize).map(({ multiExtentProperty, ...row }) => ({
      ...row,
      kind: 'native',
      blocks: row.block ? [row.block] : [...new Set(JSON.parse(multiExtentProperty).segments.map(segment => segment.block))],
      coordinate: row.block ? 'scalar-half-open' : null,
    })),
    historical: historical.slice(0, nativeStandoffPageSize).map(row => ({
      ...row, kind: 'historical', blocks: JSON.parse(row.blocks),
    })),
    more: native.length > nativeStandoffPageSize || historical.length > nativeStandoffPageSize,
  };
}

/** Retrieve the saved generation and matching eligible Entity references in the
 * requested Block. The Cabinet host verifies the returned generation against disk. */
export function readNativeStandoffRange(db, { document, block, start, end, page }) {
  const source = db.prepare('SELECT * FROM NativeStandoffSource WHERE document = ?').get(document);
  const rows = source ? db.prepare(nativeBlockRangeSql)
    .all(document, block, end, start, start, nativeStandoffPageSize + 1, page * nativeStandoffPageSize) : [];
  return { source, rows: rows.slice(0, nativeStandoffPageSize), more: rows.length > nativeStandoffPageSize };
}
