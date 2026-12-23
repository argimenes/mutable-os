/** Persistence operations for verified saved linked wording. The native
 * corpus owns admission; these SQL helpers never open a file or confer access.
 * Glossary: [Text gap](../../metamorphosis/ontology/glossary.md#term-text-gap) —
 * scalar gap from the saved Block's start; [Token](../../metamorphosis/ontology/glossary.md#term-token) — saved generation.
 */
export const linkedTextProfile = 1;
export const normalizeLinkedWording = wording => wording.normalize('NFKC').toLowerCase();

/** Is the native Property an eligible local single nonempty TextBlock range? */
export function isLinkedExtent(row, blockType, scalarLength) {
  return row.isEntityReference === 1 && !!row.targetEntityGuid && blockType === 'core/text@1' &&
    Number.isSafeInteger(row.startGap) && Number.isSafeInteger(row.endGap) &&
    row.startGap >= 0 && row.startGap < row.endGap && row.endGap <= scalarLength;
}

/** Write only changed keys for an already admitted owner, inside its existing
 * transaction. Count actual derivative row mutations (excluding head update). */
export function applyLinkedExtentDelta(db, document, linked) {
  const remove = db.prepare('DELETE FROM NativeLinkedExtent WHERE document=? AND property=?');
  const upsert = db.prepare(`INSERT INTO NativeLinkedExtent(document,property,wordingKey) VALUES(?,?,?)
    ON CONFLICT(document,property) DO UPDATE SET wordingKey=excluded.wordingKey`);
  let writes = 0;
  for (const property of linked.remove) writes += remove.run(document, property).changes;
  for (const row of linked.write) writes += upsert.run(document, row.property, row.wordingKey).changes;
  return writes;
}

/** Publish a derivative of an existing verified head. The base generation
 * remains unchanged. A concurrent native publication wins and rejects this plan. */
/* <site id="native-index.commit-linked-extent-backfill" contributes="assertion:CabinetSavedLinkedWordingDiscovery"/> */
export function commitLinkedExtentBackfill(db, plan, check) {
  return db.transaction(() => {
    check();
    const { head, linked } = plan;
    const prior = db.prepare('SELECT path,generation,profile,linkedTextProfile FROM NativeStandoffSource WHERE document=?').get(head.document);
    if (!prior || prior.path !== head.path || prior.generation !== head.generation || prior.profile !== head.profile)
      throw Error('Native generation changed during linked-wording preparation');
    if (prior.linkedTextProfile === linkedTextProfile) return { linkedWrites: 0 };
    const linkedWrites = applyLinkedExtentDelta(db, head.document, linked);
    db.prepare('UPDATE NativeStandoffSource SET linkedTextProfile=?,linkedTextOmissions=? WHERE document=?')
      .run(linkedTextProfile, linked.omissions, head.document);
    check();
    return { linkedWrites };
  }).immediate();
}

export const linkedExtentJoins = `FROM NativeLinkedExtent x
  JOIN NativeStandoffProperty p ON p.document=x.document AND p.property=x.property
  JOIN NativeStandoffSource h ON h.document=x.document`;

/** Read a physical candidate page before admission and grouping. A Contains
 * call advances across nonmatching rows too, preventing sparse LIMIT scans. */
export function readLinkedExtentCandidates(db, key, exact, after, limit) {
  const predicate = exact ? 'x.wordingKey=? AND' : '';
  const matched = exact ? '1' : 'instr(x.wordingKey,?)>0';
  const sql = `SELECT x.document,x.property,p.targetEntityGuid,h.path,h.generation,h.profile,h.linkedTextProfile,
    ${matched} AS matched ${linkedExtentJoins}
    WHERE ${predicate} (x.document,x.property)>(?,?) ORDER BY x.document,x.property LIMIT ?`;
  return db.prepare(sql).all(key, after?.[0] ?? '', after?.[1] ?? '', limit);
}
