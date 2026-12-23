/** SQL for replaceable native Document projections. The Cabinet foundation owns the
 * single write transaction. Preparation sees one owner through a read-only snapshot.
 *
 * Glossary
 * [Block](../../metamorphosis/ontology/glossary.md#concept-block) — a constituent keyed by Document and local ID.
 * [Token](../../metamorphosis/ontology/glossary.md#term-token) — exact saved byte identity, recorded on the complete head.
 */
import { applyLinkedExtentDelta } from './native-linked-extent.mjs';

export const nativeProjectionProfile = 1;

/** Fetch the addressable head, including migration-17 sources that need backfill. */
export function readNativeDocumentHead(db, document) {
  return db.prepare('SELECT * FROM NativeStandoffSource WHERE document=?').get(document);
}

/** Read only fingerprints and bounds for the supplied owner. Variable-size page
 * payloads are read separately when their Block's candidate fingerprint differs. */
export function readNativeComparison(db, document) {
  return {
    head: readNativeDocumentHead(db, document),
    blocks: db.prepare(`SELECT block,descriptorInput,contextInput,textHash,scalarLength,postingHash
      FROM NativeBlock WHERE document=?`).all(document),
    marks: db.prepare('SELECT property,fingerprint FROM NativeStandoffProperty WHERE document=?').all(document),
    relations: db.prepare('SELECT relation,payload,placement FROM NativeRelation WHERE document=?').all(document),
  };
}

/** Read comparison rows from one changed Block, in its page-number coordinate space. */
export function readNativeBlockParts(db, document, block, text, postings) {
  return {
    text: text ? db.prepare('SELECT page,text FROM NativeTextPage WHERE document=? AND block=?').all(document, block) : [],
    postings: postings ? db.prepare(`SELECT page,bucket,payload
      FROM NativePagePosting WHERE document=? AND block=?`).all(document, block) : [],
  };
}

/** Install one prepared native delta. Check the old head and live authority on the
 * same synchronous reservation as SQL and FTS. Failure leaves the previous edition.
 * Counters charge actual prepared row operations for this transaction only.
 * Elapsed milliseconds cover the synchronous invocation through successful
 * return, including SQLite's final commit. */
/* <site id="native-index.commit-owner-delta" contributes="assertion:ManagedNativeIndexEconomy"/> */
export function commitNativeDocumentDelta(db, plan, check) {
  const transaction = db.transaction(() => {
    check();
    const { head, previous, blocks, marks, relations, linked } = plan;
    const document = head.document;
    const prior = readNativeDocumentHead(db, document);
    if (prior?.generation !== previous?.generation || prior?.profile !== previous?.profile || prior?.path !== previous?.path)
      throw Error('Native index changed during preparation');
    if (prior?.profile && prior.path !== head.path) throw Error('Competing native Document binding');
    const other = db.prepare('SELECT document FROM NativeStandoffSource WHERE path=? AND document<>? LIMIT 1').get(head.path, document);
    if (other) throw Error('Competing native Document at this binding');
    if (prior?.generation === head.generation && prior.profile === head.profile) return { writes: 0 };

    db.prepare(`INSERT INTO NativeStandoffSource(document,path,generation,title,rangeOmissions,root,revision,profile,wireSchema,linkedTextProfile,linkedTextOmissions)
      VALUES (@document,@path,@generation,@title,@rangeOmissions,@root,@revision,@profile,@wireSchema,@linkedTextProfile,@linkedTextOmissions)
      ON CONFLICT(document) DO UPDATE SET path=excluded.path,generation=excluded.generation,
        title=excluded.title,rangeOmissions=excluded.rangeOmissions,root=excluded.root,
        revision=excluded.revision,profile=excluded.profile,wireSchema=excluded.wireSchema,
        linkedTextProfile=excluded.linkedTextProfile,linkedTextOmissions=excluded.linkedTextOmissions`).run(head);
    let writes = 1, ftsWrites = 0, blockWrites = 0;
    const removeBlock = db.prepare('DELETE FROM NativeBlock WHERE document=? AND block=?');
    for (const removed of blocks.remove) {
      removeBlock.run(document, removed.block);
      blockWrites++;
      if (removed.textHash !== null) ftsWrites++;
      writes++;
    }
    const upsertBlock = db.prepare(`INSERT INTO NativeBlock(document,block,type,descriptor,descriptorInput,contextInput,textHash,scalarLength,postingHash)
      VALUES (@document,@block,@type,@descriptor,@descriptorInput,@contextInput,@textHash,@scalarLength,@postingHash)
      ON CONFLICT(document,block) DO UPDATE SET type=excluded.type,descriptor=excluded.descriptor,
        descriptorInput=excluded.descriptorInput,contextInput=excluded.contextInput,textHash=excluded.textHash,scalarLength=excluded.scalarLength,
        postingHash=excluded.postingHash RETURNING id`);
    const removeSearch = db.prepare('DELETE FROM NativeBlockSearch WHERE rowid=?');
    const insertSearch = db.prepare('INSERT INTO NativeBlockSearch(rowid,text) VALUES (?,?)');
    const removeText = db.prepare('DELETE FROM NativeTextPage WHERE document=? AND block=? AND page=?');
    const writeText = db.prepare(`INSERT INTO NativeTextPage VALUES (?,?,?,?)
      ON CONFLICT(document,block,page) DO UPDATE SET text=excluded.text`);
    const removePosting = db.prepare('DELETE FROM NativePagePosting WHERE document=? AND block=? AND page=? AND bucket=?');
    const writePosting = db.prepare(`INSERT INTO NativePagePosting VALUES (?,?,?,?,?)
      ON CONFLICT(document,block,page,bucket) DO UPDATE SET payload=excluded.payload`);
    for (const changed of blocks.write) {
      const { row, priorText, searchText, text, postings } = changed;
      const { id } = upsertBlock.get({ ...row, document });
      writes++;
      blockWrites++;
      if (searchText !== undefined && priorText) { removeSearch.run(id); ftsWrites++; }
      if (typeof searchText === 'string') { insertSearch.run(id, searchText); ftsWrites++; }
      for (const page of text.remove) removeText.run(document, row.block, page.page);
      for (const page of text.write) writeText.run(document, row.block, page.page, page.text);
      for (const part of postings.remove) removePosting.run(document, row.block, part.page, part.bucket);
      for (const part of postings.write) writePosting.run(document, row.block, part.page, part.bucket, part.payload);
      writes += text.remove.length + text.write.length + postings.remove.length + postings.write.length;
    }

    const removeMark = db.prepare('DELETE FROM NativeStandoffProperty WHERE document=? AND property=?');
    const writeMark = db.prepare(`INSERT INTO NativeStandoffProperty
      (document,property,typename,sourceOrder,isEntityReference,targetEntityGuid,actorGuid,block,startGap,endGap,original,fingerprint)
      VALUES (@document,@property,@typename,@sourceOrder,@isEntityReference,@targetEntityGuid,@actorGuid,@block,@startGap,@endGap,@original,@fingerprint)
      ON CONFLICT(document,property) DO UPDATE SET typename=excluded.typename,sourceOrder=excluded.sourceOrder,
        isEntityReference=excluded.isEntityReference,targetEntityGuid=excluded.targetEntityGuid,actorGuid=excluded.actorGuid,
        block=excluded.block,startGap=excluded.startGap,endGap=excluded.endGap,original=excluded.original,fingerprint=excluded.fingerprint`);
    for (const id of marks.remove) removeMark.run(document, id);
    for (const row of marks.write) writeMark.run({ ...row, document });
    const removeRelation = db.prepare('DELETE FROM NativeRelation WHERE document=? AND relation=?');
    const writeRelation = db.prepare(`INSERT INTO NativeRelation
      VALUES (@document,@relation,@subject,@role,@rank,@payload,@sourceScope,@sourceOwner,@sourceBlock,@placement)
      ON CONFLICT(document,relation) DO UPDATE SET subject=excluded.subject,role=excluded.role,rank=excluded.rank,
        payload=excluded.payload,sourceScope=excluded.sourceScope,sourceOwner=excluded.sourceOwner,
        sourceBlock=excluded.sourceBlock,placement=excluded.placement`);
    for (const id of relations.remove) removeRelation.run(document, id);
    for (const row of relations.write) writeRelation.run({ ...row, document });
    const linkedWrites = applyLinkedExtentDelta(db, document, linked);
    check();
    return {
      linkedWrites,
      writes: linkedWrites + writes + marks.remove.length + marks.write.length + relations.remove.length + relations.write.length,
      ftsWrites, blockWrites, changedBlocks: blocks.write.map(({ row }) => row.block),
      markWrites: marks.remove.length + marks.write.length,
    };
  });
  const started = performance.now();
  const mutations = transaction.immediate();
  return { ...mutations, milliseconds: performance.now() - started };
}

/** Supply only the keyed rows requested by the shared Block assembler, while head
 * and contents are pinned by the caller's SQLite transaction. */
export function readNativeEditionRow(db, document, kind, id, address) {
  switch (kind) {
    case 'block':
      return db.prepare('SELECT descriptor FROM NativeBlock WHERE document=? AND block=?').get(document, id);
    case 'page':
      return db.prepare(`SELECT t.text,p.payload FROM NativeTextPage t
        LEFT JOIN NativePagePosting p ON p.document=t.document AND p.block=t.block AND p.page=t.page AND p.bucket=0
        WHERE t.document=? AND t.block=? AND t.page=?`).get(document, id, address);
    case 'bucket':
      return db.prepare(`SELECT payload FROM NativePagePosting
        WHERE document=? AND block=? AND page=? AND bucket=?`).get(document, id, ...address);
    case 'property':
      return db.prepare('SELECT original FROM NativeStandoffProperty WHERE document=? AND property=?').get(document, id);
  }
}
