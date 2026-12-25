/** SQLite projection for the managed corpus. The caller validates the reader
 * and Entity, holds one verified transaction and supplies live exclusion rules.
 * Glossary. A [Document](../../metamorphosis/ontology/glossary.md#concept-document)
 * is scoped by format and Cabinet. An [Entity](../../metamorphosis/ontology/glossary.md#concept-entity)
 * is the exact local target, independent of wording. */
import { createHash } from 'node:crypto';
import { nativeProjectionProfile } from './native-block-index.mjs';

// The partial index supplies exactly this historical candidate population.
// Retired marks and Resource status MUST be checked after LIMIT, or one probe
// could hide arbitrarily many rejections. id is the index's implicit rowid.
const history = `SELECT resourceGuid AS document, logicalGuid AS mark,
  CAST(id AS TEXT) AS tie, isRetired FROM StandoffProperty
  INDEXED BY IX_Standoff_Entity_Document_Logical
  WHERE targetEntityGuid=? AND typename='codex/entity-reference'
    AND isDeleted=0 AND resolution IN ('direct','resolved')`;
const native = `SELECT document FROM NativeStandoffProperty
  INDEXED BY IX_NativeStandoff_Entity WHERE targetEntityGuid=?`;

/** Exposed to the scoped plan witness. The split equal-prefix seeks let
 * SQLite constrain rowid even with many extents of one logical mark. */
export const documentSeeks = {
  first: native + ' ORDER BY document,property LIMIT 1',
  next: native + ' AND document>? ORDER BY document,property LIMIT 1',
  historical: history + ' AND resourceGuid IS NOT NULL ORDER BY resourceGuid,logicalGuid,id LIMIT 1',
  resource: history + ' AND resourceGuid>? ORDER BY resourceGuid,logicalGuid,id LIMIT 1',
  mark: history + ' AND resourceGuid=? AND logicalGuid>? ORDER BY logicalGuid,id LIMIT 1',
  tie: history + ' AND resourceGuid=? AND logicalGuid=? AND id>? ORDER BY id LIMIT 1',
};

/** Resume only the predicate and reader that observed this position. No
 * credential is returned. Preserve 64-bit physical IDs as decimal text. */
function resumeDocuments(after, scope) {
  if (after === undefined) return { kind: 'native', partial: false };
  if (typeof after === 'string') {
    const key = JSON.parse(Buffer.from(after, 'base64url').toString());
    if (key?.scope === scope && ['native','historical'].includes(key.kind) &&
        typeof key.partial === 'boolean' && typeof key.document === 'string' &&
        ((key.mark === undefined && key.tie === undefined) ||
          (key.kind === 'historical' && typeof key.mark === 'string' &&
           typeof key.tie === 'string' && /^-?\d{1,19}$/.test(key.tie) &&
           BigInt.asIntN(64, BigInt(key.tie)).toString() === key.tie))) return key;
  }
  throw Error('Different saved Document page. Refresh.');
}

/** Read at most eight observed Documents or consume 32 candidate rows.
 * These local budgets size a single response, never the traversal. Seek
 * past a whole Document on emission or exclusion. If just one historical
 * mark is retired, first try its next physical sibling, then the next
 * logical mark, then the next Document. No scan of a duplicate group. */
/* <site id="pivot.seek-saved-documents" contributes="assertion:BoundedRetrievalByDefault assertion:DemandAndEffectiveOutcomeEconomy"/> */
export function readSavedDocuments(db, { cabinet, reader, entity, after }, coverage) {
  const scope = createHash('sha256').update(JSON.stringify(['documents-1', cabinet, reader, entity])).digest('hex');
  let position = resumeDocuments(after, scope);
  let partial = position.partial || coverage.incomplete;
  const rows = [];
  // Statements live for this transaction only. A continuation never pins a snapshot.
  const seek = Object.fromEntries(Object.entries(documentSeeks).map(([key, sql]) => [key, db.prepare(sql)]));
  const head = db.prepare('SELECT path,title,profile FROM NativeStandoffSource WHERE document=?');
  const resource = db.prepare("SELECT path,title,indexStatus FROM Resource WHERE guid=? AND typename='document-block'");
  function nextCandidate() {
    const { kind, document, mark, tie } = position;
    if (kind === 'native') return document === undefined ? seek.first.get(entity) : seek.next.get(entity, document);
    if (document === undefined) return seek.historical.get(entity);
    if (mark !== undefined) {
      const sibling = seek.tie.get(entity, document, mark, BigInt(tie)) ?? seek.mark.get(entity, document, mark);
      if (sibling) return sibling;
    }
    return seek.resource.get(entity, document);
  }

  // Charge each returned index candidate once, including every rejection.
  let consumed = 0;
  while (rows.length < 8 && consumed < 32) {
    const { kind } = position;
    const candidate = nextCandidate();
    if (!candidate) {
      if (kind === 'historical') return { rows, next: null, coverage: partial ? 'partial' : 'current' };
      position = { kind: 'historical' };
      continue;
    }
    consumed++;
    const { document, mark, tie, isRetired } = candidate;
    position = { kind, document };
    if (isRetired) {
      position = { kind, document, mark, tie };
      continue;
    }
    const source = kind === 'native' ? head.get(document) : resource.get(document);
    if (kind === 'native') {
      if (source?.profile !== nativeProjectionProfile || coverage.gap(document, source.path)) {
        partial = true;
        continue;
      }
    } else {
      if (source?.indexStatus !== 'complete') partial = true;
      if (!source || !['complete','incomplete'].includes(source.indexStatus)) continue;
    }
    rows.push({ cabinet, kind, document, path: source.path, title: source.title });
  }
  const next = Buffer.from(JSON.stringify({ scope, ...position, partial })).toString('base64url');
  return { rows, next, coverage: partial ? 'partial' : 'current' };
}
