/** Local server authority for canonical Knowledge in one selected Cabinet.
 * SQLite owns record, revision, receipt and audit. The host owns directory
 * qualification and releases both identity and writer leases on retirement.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — local directory owning these stores.
 * [Commit](../../ontology/glossary.md#term-commit) — durable installation of record and receipt.
 */
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { openCabinetFoundation } from '../../../src/knowledge-sqlite/foundation.mjs';
import { regularFile } from '../../../src/knowledge-sqlite/paths.mjs';
import { lockCabinetIdentity, lockVaultEstablishment, inspectVaultScope } from '../../../src/knowledge-sqlite/vault-scope.mjs';
import { admitObservedZeroEntityCreation, canonicalEntityPage, compileNativeEntitySearch, nativeEntityAddedUtc } from '../../../src/knowledge-sqlite/cardex-query.mjs';
import { cabinetKnowledgeTarget, isCabinetKnowledgeTarget, historicalRelationshipSource } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { discoverSemanticRecords, inquireCabinetClaims, inspectSemanticRecord } from './cabinet-semantic-read.mjs';
import { readCardexNexus } from './cardex-nexus-read.mjs';
import { qualifyStandoffRead } from './cardex-standoff.mjs';
import { guid, historicalGuid } from '../../../src/knowledge-sqlite/canonical-ledger.mjs';

function authorityError(code, message, cause) {
  return Object.assign(Error(message, { cause }), { code });
}

/** Turn an old Entity into a detached SDK value. Keep its original ID. The
 * Cabinet GUID qualifies that ID. Rich fields are read-only in this plain editor. */
function recordFromEntity(row, cabinet) {
  return {
    id: row.id, cabinet, target: cabinetKnowledgeTarget(cabinet, 'entities', row.id), name: row.name, type: row.typename ?? undefined,
    description: row.description ?? undefined, deleted: !!row.deletedUtc,
    aliases: row.aliases?.map(alias => alias.name),
    revision: row.revision, nameProtected: !!row.nameProtected,
    ...(Object.hasOwn(row, 'createdByActorGuid') ? { attribution: {
      createdByActorGuid: row.createdByActorGuid, createdUtc: row.createdUtc,
      lastUpdatedByActorGuid: row.lastUpdatedByActorGuid, modifiedUtc: row.modifiedUtc,
    } } : {}),
    descriptionProtected: !!row.descriptionProtected,
    ...(Object.hasOwn(row, 'addedUtc') ? { addedUtc: row.addedUtc } : {}),
  };
}

/** Establish or resume one Cabinet service. The marker remembers durable
 * identity independently of the database files. A marker without its current
 * database requires recovery, including after an interrupted establishment. */
/* <site id="persistence.open-cabinet-knowledge" implements="concept:CabinetKnowledgeAuthority" contributes="assertion:CabinetStorageAdmission assertion:DurableKnowledgeIdentity"/> */
export function openCabinetKnowledge(root, { managed = false } = {}) {
  let unlockEstablishment, foundation, unlockIdentity;
  try {
    unlockEstablishment = lockVaultEstablishment();
    const { home } = inspectVaultScope(root, { allowUninitialisedCabinet: true, inspectDescendants: !managed });
    const marker = path.join(home, 'knowledge-id');
    const current = path.join(home, 'mutable.db');
    const marked = regularFile(marker, true);
    const hasCurrent = regularFile(current, true);
    const id = marked ? guid(fs.readFileSync(marker, 'utf8').trim()) : hasCurrent ? undefined : randomUUID();
    if (marked && !hasCurrent) throw Error('Established Cabinet Knowledge database is missing; restore it explicitly');

    /** Publish identity before initialisation or upgrade. Exclusive creation
     * leaves a partial marker diagnosable after interruption. */
    function bindIdentity(identity) {
      unlockIdentity ??= lockCabinetIdentity(identity);
      if (marked || fs.existsSync(marker)) return;
      const file = fs.openSync(marker, 'wx', 0o600);
      try {
        fs.writeFileSync(file, identity + '\n');
        fs.fsyncSync(file);
      } finally { fs.closeSync(file); }
      const directory = fs.openSync(home, 'r');
      try { fs.fsyncSync(directory); } finally { fs.closeSync(directory); }
    }

    foundation = openCabinetFoundation(root, {
      id, managed,
      establish() {
        // Sidecars or an orphan audit indicate an existing store, even when
        // the current database and its establishment marker are missing.
        for (const file of ['audit.db', 'mutable.db-wal', 'mutable.db-shm', 'mutable.db-journal',
          'audit.db-wal', 'audit.db-shm', 'audit.db-journal']) {
          if (regularFile(path.join(home, file), true)) throw Error('Incomplete Knowledge store; restore it explicitly');
        }
        bindIdentity(id);
      },
      accept: bindIdentity,
    });
    const cabinet = foundation.vaultGuid;
    // Continuation counters are local to this store opener and cannot be
    // replayed after a new SQLite connection happens to report the same values.
    const connection = randomUUID();
    const currentNode = fs.lstatSync(current);
    const asRecord = row => recordFromEntity(row, cabinet);

    /** Confirm we still own the installed current-store file immediately before
     * SQLite's synchronous commit. The server also checks grant and activation. */
    function verifyCurrentStore() {
      const now = fs.lstatSync(current);
      if (!now.isFile() || now.dev !== currentNode.dev || now.ino !== currentNode.ino)
        throw authorityError('unavailable', 'Cabinet Knowledge database changed; reopen it');
    }
    return {
      cabinet,
      /** Ask whether canonical Knowledge has any research records. Indexed
       * passages and private receipts do not constitute a populated store. */
      availability() {
        verifyCurrentStore();
        const populated = foundation.readKnowledge(db => db.prepare(
          'SELECT EXISTS(SELECT 1 FROM Entity UNION ALL SELECT 1 FROM Claim UNION ALL SELECT 1 FROM Relationship) AS populated',
        ).get().populated);
        return { status: populated ? 'populated' : 'empty' };
      },
      resolve(ids) {
        verifyCurrentStore();
        return foundation.entities({ op: 'resolve', ids }).entities.map(asRecord);
      },
      /** Read an exact Cabinet record under its canonical or admitted historical identity. */
      inspect(kind, id, source) {
        verifyCurrentStore();
        historicalGuid(id);
        const historicalClaim = kind === 'claims' && ['codex/claim-reference', 'codex/trait-reference'].includes(source);
        const historicalAssociation = kind === 'relationships' && source === historicalRelationshipSource;
        if (source && !historicalClaim && !historicalAssociation)
          throw Error('Unsupported historical Knowledge namespace');
        if (kind === 'entities') {
          const { entity, revision: consistency } = foundation.entities({ op: 'get', id });
          return entity ? { status: entity.deletedUtc ? 'retired' : 'resolved', record: asRecord(entity), consistency }
            : { status: 'missing', consistency };
        }
        return foundation.readKnowledge(db => inspectSemanticRecord(foundation, db, kind, id, source));
      },
      /** Return up to 100 Entity summaries or rank keys for one Cabinet read.
       * CARDex supplies list options at the top level. ELW supplies canonical
       * ordering inside its predicate, including for previously matched Linked
       * Text targets. Reject mixed options before reading the Entity page.
       * Wording and source evidence stay with the separate native reader. */
      /* <site id="persistence.search-cabinet-entities" contributes="assertion:CabinetSavedLinkedWordingDiscovery assertion:BoundedRetrievalByDefault"/> */
      search({ term = '', limit = 30, offset = 0, sort = 'name', deleted = false, candidateDetails = false, canonical, status, orderBy, direction = 'asc', eligibleKind } = {}, kind = 'entities') {
        verifyCurrentStore();
        if (kind !== 'entities') return foundation.readKnowledge(db => discoverSemanticRecords(db, cabinet, kind, { term, limit, offset }));
        const order = { name: 'e.nameKey', id: 'e.guid', type: 'e.typename' };
        if (!Object.hasOwn(order, sort) || !Number.isInteger(limit) || limit < 1 || limit > 100 ||
          !Number.isInteger(offset) || offset < 0 || offset > 1000000 || typeof deleted !== 'boolean' || typeof candidateDetails !== 'boolean')
          throw Error('Invalid Knowledge page');
        if (canonical !== undefined) {
          if (!canonical || deleted || offset || status !== undefined || orderBy !== undefined ||
              direction !== 'asc' || eligibleKind !== undefined)
            throw Error('Invalid canonical Entity page');
          const { field, match, after, rankOnly, consistency, consent, reassess,
            orderBy: canonicalOrder, direction: canonicalDirection } = canonical;
          if (canonicalOrder !== undefined && !['name', 'created'].includes(canonicalOrder))
            throw Error('Invalid canonical Entity order');
          if (canonicalDirection !== undefined && !['asc', 'desc'].includes(canonicalDirection))
            throw Error('Invalid canonical Entity direction');
          const constraint = canonical.members;
          if (consent !== undefined && (consent !== true || !rankOnly || !Array.isArray(constraint) || constraint.length > 1))
            throw Error('Consent observation requires at most one exact member');
          if (reassess !== undefined && (reassess !== true || consent !== true || constraint?.length !== 1))
            throw Error('Reassessment requires explicit singleton consent');
          if (constraint !== undefined && !Array.isArray(constraint)) throw Error('Expected local member keys');
          if ((rankOnly || consistency !== undefined) && (!Array.isArray(constraint) || constraint.length > 100))
            throw Error('Expected one bounded canonical member partition');
          const members = constraint && [...new Set(constraint.map(target => {
            if (!isCabinetKnowledgeTarget(target, 'entities') || target.cabinet !== cabinet)
              throw Error('Expected an Entity qualified to this Cabinet');
            return historicalGuid(target.id);
          }))].sort();
          const result = foundation.readKnowledge(db => canonicalEntityPage(db, {
            term, field, match, sort: canonicalOrder ?? sort, direction: canonicalDirection,
            limit, members, after, connection, rankOnly, consistency, reassess,
          }));
          return { ...result, rows: result.rows.map(row => ({ ...asRecord(row), matchingForms: row.forms })),
            ...(result.ranks && { ranks: result.ranks.map(rank => ({ ...rank, target: cabinetKnowledgeTarget(cabinet, 'entities', rank.id) })) }) };
        }
        if (orderBy !== undefined && !['name', 'type', 'created'].includes(orderBy) ||
            !['asc', 'desc'].includes(direction) || eligibleKind !== undefined &&
            (typeof eligibleKind !== 'string' || !eligibleKind.trim() || eligibleKind.length > 256))
          throw Error('Invalid native Entity page options');
        const { where: filter, args, aliasPattern } = compileNativeEntitySearch({ term, deleted, status, eligibleKind });
        const directionSql = direction === 'asc' ? 'ASC' : 'DESC';
        const primary = orderBy === 'created' ? '(addedUtc IS NULL), addedUtc ' + directionSql :
          order[orderBy ?? sort] + ' ' + directionSql;
        const page = 'SELECT guid AS id,name,typename,revision,deletedUtc,' + nativeEntityAddedUtc + ' AS addedUtc' +
          (candidateDetails ? ',substr(description,1,220) AS description' : '') +
          ' FROM Entity e WHERE ' + filter + ' ORDER BY ' + primary + ',e.guid LIMIT ? OFFSET ?';
        return foundation.readKnowledge(db => db.transaction(() => {
          const total = db.prepare('SELECT count(*) AS n FROM Entity e WHERE ' + filter).get(...args).n;
          const rows = db.prepare(page).all(...args, limit, offset);
          // A contextual page adds one bounded matching alias and a plain excerpt.
          // Probe only returned Entity IDs using the existing EntityAlias index.
          const findAlias = candidateDetails && aliasPattern ? db.prepare(
            "SELECT substr(alias,1,140) AS alias FROM EntityAlias WHERE entityGuid=? " +
            "AND origin IN ('curated','imported') AND aliasKey LIKE ? ESCAPE '\\' ORDER BY aliasKey,id LIMIT 1"
          ) : undefined;
          return { total, rows: rows.map(row => {
            const alias = findAlias?.get(row.id, aliasPattern)?.alias;
            if (alias) row.aliases = [{ name: alias }];
            return asRecord(row);
          }) };
        })());
      },
      /** Read a current CARDex page under the same qualified store opening. */
      cardexRead(query) {
        verifyCurrentStore();
        return foundation.readKnowledge(db => readCardexNexus(db, cabinet, connection, query));
      },
      /** Read a bounded semantic page in this Cabinet. The lexical reader stays independent. */
      inquireClaims(query) {
        verifyCurrentStore();
        return inquireCabinetClaims(foundation, query);
      },
      /** Commit a binary Relationship with a private expected-revision grant.
       * The exact durable receipt is recognised before new endpoint admission. */
      writeRelationship(change, eligible, participation) {
        if (change?.cabinet !== cabinet) throw Error('Choose the active Cabinet');
        const { id, operationId, expected, source, target, type } = change;
        guid(id);
        guid(operationId);
        if (expected !== null && (!Number.isSafeInteger(expected) || expected < 0)) throw Error('Expected Relationship revision required');
        for (const endpoint of [source,target])
          if (!isCabinetKnowledgeTarget(endpoint,'entities') || endpoint.cabinet !== cabinet)
            throw Error('Choose qualified endpoints in this Cabinet');
        if (typeof type !== 'string' || !type.trim() || type.length > 256) throw Error('Choose a Relationship type');
        const prior = foundation.operationOutcome(operationId);
        if (prior.status === 'unavailable') throw authorityError('uncertain', prior.diagnostics.join(' · '));
        const retry = prior.status === 'committed';
        const actor = retry ? undefined : participation?.actor;
        if (!retry && !actor) throw Error('Select a Profile with a declared Actor before committing.');
        const check = () => {
          eligible();
          verifyCurrentStore();
          participation?.check();
          if (!retry) participation.checkOrigin();
        };
        const result = foundation.entities({
          op: expected === null ? 'relationship-create' : 'relationship-update', id, operationId, expected,
          source: source.id, target: target.id, type, requireActiveEndpoints: true,
          actorGuid: retry ? prior.actorGuid : actor.id,
        }, check, actor);
        return { committed: !retry, record: { id: result.id, cabinet,
          target: cabinetKnowledgeTarget(cabinet,'relationships',result.id) } };
      },
      /** Commit one explicit draft through the existing canonical ledger.
       * The captured participation supplies attribution, distinct from Subject or AccordingTo. */
      /* <site id="realignment.cabinet-claim-commit" contributes="assertion:RealignmentClaimTraitAuthorship assertion:RealignmentIndependentDomainExistence"/> */
      commitClaim(change, eligible, participation, verifyEvidence) {
        verifyCurrentStore();
        if (change?.cabinet !== cabinet) throw Error('Choose the active Cabinet');
        const { id, operationId, expected, kind, expression } = change;
        guid(id);
        guid(operationId);
        if (kind !== null && typeof kind !== 'string' || expression !== null && typeof expression !== 'string')
          throw Error('Supply a Claim kind and expression, or null');
        if (expected !== null && (!Number.isSafeInteger(expected) || expected < 0))
          throw Error('Expected Claim revision required');
        const incidences = rows => {
          if (!Array.isArray(rows) || rows.length > 100) throw Error('Claim incidence budget exceeded');
          return rows.map(row => {
            if (!isCabinetKnowledgeTarget(row.target, 'entities') || row.target.cabinet !== cabinet)
              throw Error('Choose an Entity in this Cabinet');
            return { guid: guid(row.id), role: row.role, entityGuid: row.target.id };
          });
        };
        const evidence = change.evidenceEdits;
        if (evidence !== undefined && (!Array.isArray(evidence) || evidence.length > 12))
          throw Error('Claim evidence amendment limit exceeded');
        const evidenceEdits = evidence?.map(entry => {
          const { id, op, expected, passage } = entry;
          guid(id);
          if (!['add', 'update', 'remove'].includes(op) ||
              (op === 'add' ? expected !== null : !Number.isSafeInteger(expected) || expected < 0))
            throw Error('Invalid Claim evidence amendment or revision');
          if (op === 'remove') return { guid: id, op, expectedRevision: expected };
          if (!passage?.binding || !/^[a-f0-9]{64}$/.test(passage.binding.token) ||
              typeof passage.quote !== 'string' || passage.quote.length > 16384 ||
              !Number.isSafeInteger(passage.startIndex) || !Number.isSafeInteger(passage.endIndex) ||
              passage.startIndex < 0 || passage.endIndex <= passage.startIndex ||
              passage.quote.length !== passage.endIndex - passage.startIndex)
            throw Error('Choose an exact nonempty saved passage');
          return { guid: id, op, expectedRevision: expected, resourceGuid: passage.binding.document,
            blockGuid: passage.block, sourceContentHash: passage.binding.token,
            startIndex: passage.startIndex, endIndex: passage.endIndex, coordinate: 'utf16',
            authoredPropertyId: null, excerpt: passage.quote, ...(op === 'add' ? { evidenceKind: 'quotation' } : {}) };
        });
        const prior = foundation.operationOutcome(operationId);
        if (prior.status === 'unavailable') throw authorityError('uncertain', prior.diagnostics.join(' · '));
        const retry = prior.status === 'committed';
        const actor = retry ? undefined : participation?.actor;
        if (!retry && !actor) throw Error('Select a Profile with a declared Actor before committing.');
        const check = () => {
          eligible();
          verifyCurrentStore();
          participation?.check();
          if (!retry) {
            participation.checkOrigin();
            if (evidenceEdits?.some(edit => edit.op !== 'remove')) {
              if (!verifyEvidence) throw Error('A verified saved passage is required');
              verifyEvidence();
            }
          }
        };
        const result = foundation.semantics({
          op: 'commit-claim', recordType: 'Claim', guid: id, operationId,
          actorGuid: retry ? prior.actorGuid : actor.id,
          expectedRevision: expected, kind, expression,
          participants: incidences(change.participants), qualifiers: incidences(change.qualifiers),
          ...(evidenceEdits?.length ? { evidenceEdits } : {}),
        }, check, actor);
        const record = result.record;
        return { committed: !retry, record: {
          id: record.guid, target: cabinetKnowledgeTarget(cabinet, 'claims', record.guid),
          expression: record.expression, revision: record.revision,
        } };
      },
      /** Read existing records for the currently admitted Actor or guest. */
      readInquiry(query, participation) {
        verifyCurrentStore();
        participation.check();
        if (query.kind === 'inverse') {
          if (!isCabinetKnowledgeTarget(query.target, 'entities') || query.target.cabinet !== cabinet)
            throw Error('Choose an exact Entity in this Cabinet');
          query = { ...query, entityId: query.target.id };
        }
        const result = foundation.readInquiry(query, participation.actor?.id ?? null);
        participation.check();
        return result;
      },
      /** Match a durable receipt under the same Actor scope. A new effect
       * additionally requires the capture's original participation interval. */
      commitInquiry(change, eligible, participation) {
        verifyCurrentStore();
        const prior = foundation.operationOutcome(change?.operationId);
        if (prior.status === 'unavailable') throw authorityError('uncertain', prior.diagnostics.join(' · '));
        const replay = prior.status === 'committed';
        const actor = participation.actor;
        const actorGuid = actor?.id ?? null;
        if (replay && prior.actorGuid !== actorGuid) throw Error('Query receipt unavailable in the current Actor scope');
        function check() {
          eligible();
          verifyCurrentStore();
          if (replay) participation.check();
          else participation.checkOrigin();
        }
        return foundation.commitInquiry(change, { check, actorGuid, actor: replay ? undefined : actor });
      },
      /** Admit exact reads and indexed inverse queries in this Cabinet. */
      readStandoff(request) {
        verifyCurrentStore();
        return foundation.readStandoff(qualifyStandoffRead(request, cabinet, isCabinetKnowledgeTarget));
      },
      /** Private host projection ports. The caller owns file-generation
       * admission. Reuse the same Cabinet store without issuing a Graph write. */
      readNativeCorpus(read) {
        verifyCurrentStore();
        return foundation.readKnowledge(db => db.transaction(() => read(db))());
      },
      nativePreparationBinding() {
        verifyCurrentStore();
        return { file: current, identity: { dev: currentNode.dev, ino: currentNode.ino }, cabinet };
      },
      commitNativeDocumentDelta(plan, check) {
        verifyCurrentStore();
        return foundation.commitNativeDocumentDelta(plan, () => {
          verifyCurrentStore();
          check();
        });
      },
      /** Same admitted writer reservation for a derived linked-key backfill. */
      commitLinkedExtentBackfill(plan, check) {
        verifyCurrentStore();
        return foundation.commitLinkedExtentBackfill(plan, () => {verifyCurrentStore();check();});
      },
      removeMissingNativeSource(head, check) {
        verifyCurrentStore();
        return foundation.removeMissingNativeSource(head, check);
      },
      setNativeCorpusEstablished(established) {
        verifyCurrentStore();
        foundation.setNativeCorpusEstablished(established);
      },
      nativeStandoffSource(document) {
        verifyCurrentStore();
        return foundation.nativeStandoffSource(document);
      },
      publishNativeStandoff(source, rows, check) {
        verifyCurrentStore();
        return foundation.publishNativeStandoff(source, rows, check);
      },
      readEntityStandoffSources(entity, page) {
        verifyCurrentStore();
        return foundation.readEntityStandoffSources(entity, page);
      },
      readNativeStandoffRange(query) {
        verifyCurrentStore();
        return foundation.readNativeStandoffRange(query);
      },
      /** Reuse the canonical ledger and declared participation. A retry checks
       * the original request and does not require the earlier file to survive. */
      /* <site id="standoff.qualify-writer-receipt" contributes="assertion:CardexStandoffActivationAndReceiptContinuity"/> */
      commitStandoff(change, eligible, participation, staged) {
        verifyCurrentStore();
        const { kind, operationId } = change;
        const prior = foundation.operationOutcome(operationId);
        if (prior.status === 'unavailable') throw authorityError('uncertain', prior.diagnostics.join(' · '));
        const retry = prior.status === 'committed';
        if (staged?.receiptOnly && !retry)
          throw authorityError('not-committed', 'No committed Standoff outcome was found for this request.');
        const actor = retry ? undefined : participation?.actor;
        if (!retry && !actor) throw Error('Select a Profile with a declared Actor before committing.');
        const request = { kind, operationId, actorGuid: retry ? prior.actorGuid : actor.id };
        if (kind === 'enrol') {
          const { document, token } = change.binding ?? {};
          Object.assign(request, { document, property: change.property, savedGeneration: token });
        } else if (kind === 'associate' || kind === 'withdraw') {
          const { markId, associationId, expected } = change;
          Object.assign(request, { markId, associationId, expected });
          if (kind === 'associate') {
            if (!isCabinetKnowledgeTarget(change.target, change.target?.family) || change.target.cabinet !== cabinet)
              throw Error('Choose an exact enrichment target in this Cabinet');
            const { family, id } = change.target;
            Object.assign(request, { target: { family, id }, role: change.role });
          }
        } else throw Error('Unknown Standoff write');
        function check() {
          eligible();
          verifyCurrentStore();
          participation?.check();
          if (retry) return;
          participation.checkOrigin();
          if (kind === 'enrol') {
            if (staged?.error) throw staged.error;
            if (staged?.observation?.status !== 'verified-saved')
              throw Error('The exact saved source mark is unavailable');
            staged.observation.verify();
          }
        }
        return foundation.commitStandoff(request, { check, actor, observation: staged?.observation });
      },
      /** Publish only the explicit saved observation after Cabinet and file
       * admission. This refresh does not alter independently owned Graph data. */
      refreshStandoff(id, observation, eligible) {
        return foundation.refreshStandoff(id, observation, () => {
          eligible();
          verifyCurrentStore();
          observation.verify();
        });
      },
      /** Admit the opted-in plain fields through canonicalEntities. The ledger
       * checks activation in the transaction and commits the receipt with the
       * record. A retry consults that receipt even after an intervening edit. */
      /* <site id="persistence.commit-entity" contributes="assertion:PersistentKnowledgeCommit assertion:PersistentKnowledgeAuthority assertion:AttributedKnowledgeCommit assertion:GatewayParticipationAuthority"/> */
      write({ id, operationId, expected, fields, zeroObservation }, eligible = () => {}, participation) {
        guid(operationId);
        if (expected !== null && (!Number.isSafeInteger(expected) || expected < 0))
          throw Error('Expected Entity revision required');
        if (!fields || typeof fields !== 'object' || !Object.keys(fields).length ||
          Object.keys(fields).some(key => !['name', 'type', 'description'].includes(key) || typeof fields[key] !== 'string'))
          throw Error('Supply editable Entity fields');
        if (zeroObservation !== undefined && (expected !== null || typeof zeroObservation?.term !== 'string' ||
            zeroObservation.term.length > 1000 || !zeroObservation.term.trim() || fields.name !== zeroObservation.term.trim() ||
            typeof zeroObservation.proof !== 'string' || !/^\d+\.[a-f0-9]{64}$/.test(zeroObservation.proof)))
          throw Error('Expected an observed complete-zero Inline creation');
        const check = () => { eligible(); participation?.check(); verifyCurrentStore(); };
        check();
        const prior = foundation.operationOutcome(operationId);
        if (prior.status === 'unavailable')
          throw authorityError('uncertain', prior.diagnostics.join(' · '));
        const committed = prior.status === 'committed';
        // Only a committed receipt can supply an earlier Actor. New operations
        // borrow the current declared Actor and require their original interval.
        const actor = committed ? undefined : participation?.actor;
        const request = {
          op: expected === null ? 'create' : 'update', id, operationId, expected,
          actorGuid: committed ? prior.actorGuid : actor?.id ?? null,
          name: fields.name, typename: fields.type, description: fields.description,
          ...(zeroObservation !== undefined && { zeroObservation: { term: zeroObservation.term, proof: zeroObservation.proof } }),
        };
        const checkCommitment = () => {
          check();
          if (!committed) participation?.checkOrigin();
        };
        checkCommitment();
        if (!committed && expected !== null) {
          const { entity } = foundation.entities({ op: 'get', id });
          if (entity?.deletedUtc) throw Error('Deleted Entity cannot be edited');
          if ((entity?.nameProtected && fields.name !== undefined && fields.name !== entity.name) ||
              (entity?.descriptionProtected && fields.description !== undefined && fields.description !== entity.description))
            throw Error('This Entity field has rich content and requires its original editor');
        }
        // The callback runs after ledger receipt recognition in its immediate
        // transaction. A replay never re-admits a previously committed effect.
        const admitCreation = zeroObservation === undefined ? undefined : () =>
          foundation.readKnowledge(db => admitObservedZeroEntityCreation(db, connection, request.zeroObservation));
        const result = foundation.entities(request, checkCommitment, actor, admitCreation);
        return { record: asRecord(result.entity), committed: !committed && result.outcome !== 'already-equivalent' };
      },
      /** Inspect recorded interpretations for a deliberately requested saved
       * lexical value. Evidence is returned separately from referent lookup. */
      /* <site id="reconciliation.inspect-recorded-interpretations" contributes="assertion:AttributedReferenceReconciliation"/> */
      inspectReferenceInterpretations(capture, lexical) {
        verifyCurrentStore();
        capture.verifyCurrentSource();
        if (typeof lexical !== 'string' || !lexical || lexical.length > 4096)
          throw Error('Choose a saved lexical reference to inspect');
        return foundation.readHistoricalKnowledge((db, referenceInterpretations) => {
          const name = db.prepare('SELECT name FROM Entity WHERE guid=?').pluck();
          return capture.properties.filter(entry => entry.source.lexical === lexical).map(({ selector, source }) => {
            const associations = referenceInterpretations(source).filter(row => row.lexical === source.lexical);
            const evidence = associations.map(row => ({
              id: row.guid, target: row.targetGuid, name: name.get(row.targetGuid),
              actor: row.actorGuid, at: row.confirmedUtc,
            }));
            return { selector, source, evidence };
          });
        });
      },
      /** Confirm an exact Property under a separate mutation role. A receipt can
       * acknowledge the original Actor after participation or source changes. */
      /* <site id="reconciliation.confirm-property" contributes="assertion:AttributedReferenceReconciliation"/> */
      confirmReference({ operationId, source, target, expected }, eligible, participation, verifySource) {
        if (!isCabinetKnowledgeTarget(target, 'entities') || target.cabinet !== cabinet)
          throw Error('Choose an Entity in this Cabinet');
        const prior = foundation.operationOutcome(operationId);
        if (prior.status === 'unavailable') throw authorityError('uncertain', prior.diagnostics.join(' · '));
        const committed = prior.status === 'committed';
        const actor = committed ? undefined : participation?.actor;
        if (!committed && !actor) throw Error('Select a Profile with a declared Actor before confirming.');
        const check = () => {
          eligible();
          verifyCurrentStore();
          participation?.check();
          if (!committed) {
            participation.checkOrigin();
            verifySource();
          }
        };
        check();
        return foundation.confirmReference({ operationId, source: {
          document: source?.document, property: source?.property, lexical: source?.lexical, fingerprint: source?.fingerprint,
        }, target: target.id, revision: expected }, { check, verifySource, actor, prior: committed ? prior : undefined });
      },
      deliverAudit(afterAuditCommit) { verifyCurrentStore(); return foundation.deliverAudit({}, verifyCurrentStore, afterAuditCommit); },
      backup(destination) { verifyCurrentStore(); return foundation.backup(destination); },
      close() {
        // A snapshot can defer closure. Keep the Cabinet identity leased until
        // these handles have actually retired.
        foundation.close();
        unlockIdentity?.();
      },
    };
  } catch (error) {
    foundation?.close();
    unlockIdentity?.();
    throw authorityError('unavailable', error.message, error);
  } finally { unlockEstablishment?.(); }
}
