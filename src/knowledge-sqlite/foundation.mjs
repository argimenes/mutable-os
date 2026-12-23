/** SQLite connection, verification and transaction ports for the host.
 * Glossary. [Cabinet](../../metamorphosis/ontology/glossary.md#concept-cabinet) — local directory owning the current and audit stores.
 */
import {sharedCache} from './cache.mjs';
import {canonicalCardex} from './cardex.mjs';
import { isMainThread } from 'node:worker_threads';
import { inspectVaultScope, lockVaultEstablishment } from './vault-scope.mjs';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { migrate, validateSchema, inspectDatabase, verifyDatabase, rebuildFts, clearDerived } from './schema.mjs';
import { regularFile, directory, prepareHome, writerLock } from './paths.mjs';
import { canonicalPropositions, propositionMutation } from './propositions.mjs';
import { canonicalEntities, entityMutation } from './entities.mjs';
import { canonicalLedger } from './canonical-ledger.mjs';
import { canonicalSemantics, semanticMutation } from './semantics.mjs';
import { confirmReferenceInterpretation, prepareReferenceInterpretationLookup } from './reference-reconciliation.mjs';
import * as indexing from './reconcile.mjs';
import { commitLinkedExtentBackfill } from './native-linked-extent.mjs';
import { commitNativeDocumentDelta } from './native-block-index.mjs';
import { readPersistentInquiry, commitPersistentInquiry, qualifyInquiryCommand } from './persistent-inquiry.mjs';
import { readCardexStandoff, commitCardexStandoff, refreshCardexStandoff } from './cardex-standoff.mjs';
import { publishNativeStandoff, readEntityStandoffSources, readNativeStandoffRange } from './native-standoff.mjs';
function checkFiles(home, kind = 'mutable') {
  for (const suffix of ['', '-wal', '-shm', '-journal']) regularFile(path.join(home, `${kind}.db${suffix}`), true);
}
function syncFile(file) { const fd = fs.openSync(file, 'r'); try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); } }
function syncDirectory(dir) { const fd = fs.openSync(dir, 'r'); try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); } }
/** Verify private snapshot files with a fixed 256 KiB I/O buffer regardless of
 * file size. The recovery owner closes the descriptor even on a failed read. */
function hashSnapshotFile(file) {
  const hash = createHash('sha256');
  const chunk = Buffer.alloc(256 * 1024);
  const fd = fs.openSync(file, 'r');
  try {
    for (let length; (length = fs.readSync(fd, chunk)) > 0;) hash.update(chunk.subarray(0, length));
    return hash.digest('hex');
  } finally { fs.closeSync(fd); }
}
function initialize(file, kind, vaultGuid) {
  const temporary = `${file}.init-${randomUUID()}`;
  const fd = fs.openSync(temporary, 'wx', 0o600); fs.closeSync(fd);
  let db;
  try {
    db = new Database(temporary, { fileMustExist: true });
    migrate(db, kind, { fresh: true, vaultGuid });
    db.close(); db = undefined; syncFile(temporary);
    // Publish without replacing anything that appeared at the destination.
    fs.linkSync(temporary, file); fs.unlinkSync(temporary); syncDirectory(path.dirname(file));
  } finally { db?.close(); if (fs.existsSync(temporary)) fs.unlinkSync(temporary); }
}

export function openFoundation(options = {}, context = {}) {
 if(!isMainThread){if(!context.scopeValidated)throw Error('Vault scope was not verified by the host');return openValidatedFoundation(options,context);}
 const release=lockVaultEstablishment();try{inspectVaultScope(options.vault);return openValidatedFoundation(options,context);}finally{release();}
}
/** Open a Cabinet-admitted store under the host's establishment lock. The caller
 * verifies the directory scope and owns its durable identity lease. */
export function openCabinetFoundation(vault, admission) {
  return openValidatedFoundation({ vault, initialize: true }, { cabinet: admission });
}
function openValidatedFoundation({ vault, readOnly = false, initialize: create = false, semanticServicesEnabled = true, thesisEnabled = true, entityReader = false } = {}, { hostLeaseHeld = false, cabinet } = {}) {
  const { root, home } = prepareHome({ vault, readOnly, initialize: create }); checkFiles(home);
  let unlock, mutable, audit, closed = false, auditError;
  // Owned by backup from entry through release of both SQLite write reservations.
  let snapshotInProgress = false;
  try {
    if (!readOnly && !hostLeaseHeld) unlock = writerLock(home);
    const currentFile = path.join(home, 'mutable.db');
    const hadCurrent = regularFile(currentFile, true);
    if (!hadCurrent && create) {
      cabinet?.establish();
      // An orphan audit cannot establish the lost current knowledge identity.
      if (fs.existsSync(path.join(home, 'audit.db'))) throw Error('Current database missing beside existing audit; restore current knowledge explicitly');
      initialize(currentFile, 'mutable', cabinet?.id);
    }
    mutable = new Database(currentFile, { readonly: readOnly, fileMustExist: true, timeout: 1000 });
    const currentNode = fs.lstatSync(currentFile);
    const identity = validateSchema(mutable, 'mutable', cabinet?.id);
    if (cabinet && (!cabinet.managed || identity.version < 18)) {
      const validation = new Database(currentFile, { readonly: true, fileMustExist: true });
      try {
        if (!verifyDatabase(validation, 'mutable').ok) throw Error('Cabinet current store failed integrity checks');
      } finally { validation.close(); }
      // Validate a present audit before altering either schema. Its loss is
      // recoverable only from existing receipts or an explicit restoration.
      checkFiles(home, 'audit');
      const auditFile = path.join(home, 'audit.db');
      if (regularFile(auditFile, true)) {
        const existing = new Database(auditFile, { readonly: true, fileMustExist: true });
        try {
          validateSchema(existing, 'audit', identity.vaultGuid);
          if (!verifyDatabase(existing, 'audit').ok) throw Error('Cabinet audit store failed integrity checks');
        } finally { existing.close(); }
      }
    }
    cabinet?.accept(identity.vaultGuid);
    if (create) migrate(mutable, 'mutable');
    configure(mutable, readOnly);
    if(!entityReader)try {
      checkFiles(home, 'audit');
      const auditFile = path.join(home, 'audit.db');
      if (!fs.existsSync(auditFile) && create && (!cabinet || !hadCurrent)) initialize(auditFile, 'audit', identity.vaultGuid);
      audit = new Database(auditFile, { readonly: readOnly, fileMustExist: true, timeout: 1000 });
      validateSchema(audit, 'audit', identity.vaultGuid);
      if (create) migrate(audit, 'audit', { vaultGuid: identity.vaultGuid });
      configure(audit, readOnly);
    } catch (e) { audit?.close(); audit = undefined; auditError = e.message; }
    const auditPath = path.join(home, 'audit.db');
    const auditNode = audit ? fs.lstatSync(auditPath) : undefined;
    const assertAuditBinding = () => {
      if (!auditNode) return;
      const current = fs.lstatSync(auditPath);
      if (current.ino !== auditNode.ino || current.dev !== auditNode.dev)
        throw Error('Cabinet audit database changed; reopen it');
    };
    const writable = () => {
      if (readOnly) throw Error('SQLite foundation is read-only');
      if (snapshotInProgress) throw Error('Knowledge recovery point is being acquired');
    };
    const active = () => {
      if (closed) throw Error('SQLite foundation is closed'); directory(home); regularFile(currentFile); checkFiles(home);
      if (audit) try { regularFile(path.join(home, 'audit.db')); checkFiles(home, 'audit'); assertAuditBinding(); } catch (e) { audit.close(); audit = undefined; auditError = e.message; }
    };
    const ledger = canonicalLedger(mutable, () => audit);
    const semanticActive = () => {
      active(); if (!semanticServicesEnabled) throw Error('Semantic services are disabled');
      if (!mutable.prepare("SELECT 1 FROM sqlite_schema WHERE name='Claim'").get()) throw Error('Semantic schema upgrade required');
    };
    return {
      vaultGuid: identity.vaultGuid,
      /** Route Entity requests through the canonical interpreter. The optional
       * host declaration is installed only in the ledger's new-write branch.
       * An optional zero-admission callback shares that same writer reservation. */
      entities(request, check, declaredActor, admitCreation) {
        active();
        if (entityMutation(request.op)) writable();
        const writer = declaredActor ? {
          mutate(input, perform, guard) { return ledger.mutate(input, perform, guard, declaredActor); },
        } : ledger;
        return canonicalEntities(mutable, request, check, writer, admitCreation);
      },
      cache(request, check) { active(); check?.(); if(request.op!=='get')writable(); return sharedCache(mutable,request); },
      cardex(request, check) { active(); if(request.op==='semantic')semanticActive(); if(['save','delete','restore','bulk-state'].includes(request.op)||request.op==='semantic'&&request.command?.op!=='get')writable(); return canonicalCardex(mutable,ledger,request,check); },
      propositions(request, check) { active(); if(!thesisEnabled)throw Error('Thesis is disabled'); if(propositionMutation(request.op))writable(); return canonicalPropositions(mutable,ledger,request,check); },
      semantics(request, check, actor) { semanticActive(); if(semanticMutation(request))writable(); return canonicalSemantics(mutable,ledger,request,check,actor); },
      /** Borrow the existing ledger for an attributed interpretation. This
       * port never grants the caller direct write access to the statements. */
      confirmReference(request, admission) {
        active();
        writable();
        return confirmReferenceInterpretation(mutable, ledger, request, admission);
      },
      /** Read a detached, Actor-scoped Query snapshot with no write permission. */
      readInquiry(request, actorGuid) { active(); return readPersistentInquiry(mutable, request, actorGuid); },
      /** Qualify the logical Inquiry inside the SQLite boundary, then borrow
       * the existing write reservation and ledger with host-derived attribution. */
      commitInquiry(change, admission) {
        active(); writable();
        const request = qualifyInquiryCommand(change);
        return commitPersistentInquiry(mutable, ledger, { ...request, actorGuid: admission.actorGuid }, admission);
      },
      readStandoff(request) { active(); return readCardexStandoff(mutable, request); },
      /** Read one derived generation header for incremental publication. */
      nativeStandoffSource(document) {
        active();
        return mutable.prepare('SELECT * FROM NativeStandoffSource WHERE document = ?').get(document);
      },
      /** Keep the saved index write under the foundation's store reservation. */
      publishNativeStandoff(source, rows, check) {
        active(); writable();
        return publishNativeStandoff(mutable, source, rows, check);
      },
      /** Publish one prepared derived delta under the same writer and backup guard. */
      commitNativeDocumentDelta(plan, check) {
        active(); writable();
        return commitNativeDocumentDelta(mutable, plan, check);
      },
      /** Publish derived wording against the verified existing base generation. */
      commitLinkedExtentBackfill(plan, check) {
        active(); writable();
        return commitLinkedExtentBackfill(mutable, plan, check);
      },
      /** Explicit reconciliation can retire a still-current derived head after the
       * Cabinet verifies its file is gone. Graph and Audit tables are independent. */
      removeMissingNativeSource(head, check) {
        active(); writable();
        return mutable.transaction(() => {
          check();
          return mutable.prepare('DELETE FROM NativeStandoffSource WHERE document=? AND path=? AND generation=?')
            .run(head.document, head.path, head.generation).changes;
        }).immediate();
      },
      setNativeCorpusEstablished(established) {
        active(); writable();
        mutable.prepare('UPDATE NativeCorpusCoverage SET established=? WHERE singleton=1').run(Number(established));
      },
      readEntityStandoffSources(entity, page) {
        active();
        return mutable.transaction(() => readEntityStandoffSources(mutable, entity, page))();
      },
      readNativeStandoffRange(query) {
        active();
        return mutable.transaction(() => readNativeStandoffRange(mutable, query))();
      },
      commitStandoff(request, admission) { active(); writable(); return commitCardexStandoff(mutable, ledger, request, admission); },
      refreshStandoff(id, source, check) { active(); writable(); return refreshCardexStandoff(mutable, id, source, check); },
      auditStatus() { active(); return ledger.status(); },
      operationOutcome(id) { active(); return ledger.outcome(id); },
      deliverAudit(options, check, afterAuditCommit) { active(); writable(); return ledger.deliver(options, cabinet ? () => {
        check?.();
        assertAuditBinding();
      } : check, afterAuditCommit); },
      knowledgeRevision() { active(); return indexing.sqlRevision(mutable); },
      readKnowledge(reader) { active(); return reader(mutable); },
      /** Read saved-source interpretations and Entity details at the same
       * SQLite read boundary. Reuse the prepared scope lookup for this batch. */
      readHistoricalKnowledge(reader) {
        active();
        return mutable.transaction(() => reader(mutable, prepareReferenceInterpretationLookup(mutable)))();
      },
      inventory() { active(); return indexing.inventory(mutable); },
      indexStatus() { active(); return {resources:mutable.prepare('SELECT count(*) AS n FROM Resource').get().n,
        incompleteResources:mutable.prepare("SELECT count(*) AS n FROM Resource WHERE indexStatus!='complete'").get().n,
        issueCount:mutable.prepare('SELECT count(*) AS n FROM IndexIssue').get().n,
        issues:mutable.prepare('SELECT path,reason FROM IndexIssue ORDER BY path LIMIT 32').all()}; },
      indexingBaseline(id) { active(); return indexing.baseline(mutable,id); },
      resourceProjection(id) { active(); return indexing.readProjection(mutable,id); },
      prepareReconciliation(projection,evidence,expected,options) { active(); return indexing.prepareReconciliation(mutable,projection,evidence,expected,options); },
      commitReconciliation(plan,options) { active(); writable(); return indexing.commitReconciliation(mutable,plan,options); },
      reconcile(projection,evidence,expected,options) { active(); writable(); return indexing.reconcile(mutable,projection,evidence,expected,options); },
      removeConfirmed(id,expected) { active(); writable(); return indexing.removeConfirmed(mutable,id,expected); },
      recordIssue(path,reason) { active(); writable(); return indexing.recordIssue(mutable,path,reason); },
      finishReconciliation() { active(); writable(); mutable.prepare('DELETE FROM IndexIssue').run(); return {complete:true,revision:indexing.sqlRevision(mutable)}; },
      inspect() { active(); return { root, home, readOnly, mutable: inspectDatabase(mutable, 'mutable'), audit: audit ? inspectDatabase(audit, 'audit') : { available: false, error: auditError } }; },
      verify() { active(); const current = verifyDatabase(mutable, 'mutable'); return { ok: current.ok, mutable: current, audit: audit ? verifyDatabase(audit, 'audit') : { available: false, error: auditError } }; },
      rebuildFts() { active(); writable(); rebuildFts(mutable); return verifyDatabase(mutable, 'mutable'); },
      clearDerived() { active(); writable(); clearDerived(mutable); return { cleared: true, repopulated: false, message: 'File-derived rows invalidated; run reconciliation to repopulate from authoritative saved files.' }; },
      /** Publish a database-only recovery point after acquiring SQLite write
       * reservations on both files. Separate read handles make WAL-aware copies. */
      /* <site id="persistence.snapshot-knowledge-pair" contributes="assertion:CoherentKnowledgeRecoveryPoint assertion:HistoricalKnowledgeCopyIntegrity"/> */
      async backup(destination) {
        active();
        if (!audit) throw Error('The audit store is required for a Knowledge recovery point');
        if (snapshotInProgress) throw Error('Knowledge recovery point is being acquired');
        if (typeof destination !== 'string' || !path.isAbsolute(destination)) throw Error('Backup requires an absolute new directory');
        const target = path.join(directory(path.dirname(destination)), path.basename(destination));
        if (target === home || target.startsWith(home + path.sep)) throw Error('Backup must be outside the live database directory');

        const reservations = [];
        snapshotInProgress = true;
        try {
          // SQLite excludes migrations, canonical writes and audit delivery across
          // connections and processes. Neither copy starts until both locks are held.
          for (const [file, binding] of [[currentFile, currentNode], [auditPath, auditNode]]) {
            const before = fs.lstatSync(file);
            if (before.dev !== binding.dev || before.ino !== binding.ino)
              throw Error('Database replaced before recovery point acquisition');
            const reservation = new Database(file, { fileMustExist: true, timeout: 1000 });
            reservations.push({ file, before, reservation });
            reservation.exec('BEGIN IMMEDIATE');
          }
          fs.mkdirSync(target, { mode: 0o700 });
          const files = {};
          for (const [kind, db] of [['mutable', mutable], ['audit', audit]]) {
            const file = path.join(target, `${kind}.db`);
            await db.backup(file);
            fs.chmodSync(file, 0o600);
            syncFile(file);
            const copy = new Database(file, { readonly: true, fileMustExist: true });
            try {
              validateSchema(copy, kind, identity.vaultGuid);
              if (!verifyDatabase(copy, kind).ok) throw Error('Backup integrity check failed');
            } finally { copy.close(); }
            files[kind] = { sha256: hashSnapshotFile(file) };
          }
          for (const { file, before } of reservations) {
            const after = fs.lstatSync(file);
            if (before.dev !== after.dev || before.ino !== after.ino)
              throw Error('Database replaced during recovery point acquisition');
          }
          const manifest = { format: 'mutable-sqlite-backup', version: 2, vaultGuid: identity.vaultGuid,
            createdUtc: new Date().toISOString(), files, scope: 'database-only',
            coherence: 'quiescent-sqlite-pair@1', auditAvailable: true };
          const staged = path.join(target, 'snapshot.pending');
          fs.writeFileSync(staged, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
          syncFile(staged);
          fs.renameSync(staged, path.join(target, 'snapshot.json'));
          syncDirectory(target);
          syncDirectory(path.dirname(target));
          return { directory: target, ...manifest };
        } finally {
          for (const { reservation } of reservations.reverse()) reservation.close();
          snapshotInProgress = false;
        }
      },
      close() { if (closed) return; if (snapshotInProgress) throw Error('Wait for Knowledge recovery point acquisition'); closed = true; try { audit?.close(); } finally { try { mutable.close(); } finally { unlock?.(); } } },
    };
  } catch (e) { audit?.close(); mutable?.close(); unlock?.(); throw e; }
}
function configure(db, readOnly) {
  db.pragma('foreign_keys = ON'); db.pragma('busy_timeout = 1000');
  if (!readOnly) {
    if (db.pragma('journal_mode = WAL', { simple: true }) !== 'wal') throw Error('Local WAL mode unavailable');
    db.pragma('synchronous = FULL');
  }
  if (db.pragma('foreign_keys', { simple: true }) !== 1) throw Error('Foreign key enforcement unavailable');
}

/** Restore only into an empty destination, never over a live vault. No file-resource restore claim. */
export function restoreSnapshot(source, destination, scopeValidated=false) {
 if(!isMainThread){if(!scopeValidated)throw Error('Vault restore scope was not verified');return restoreValidatedSnapshot(source,destination);}
 const release=lockVaultEstablishment();try{inspectVaultScope(destination);return restoreValidatedSnapshot(source,destination);}finally{release();}
}
/* <site id="persistence.admit-knowledge-recovery" contributes="assertion:CoherentKnowledgeRecoveryPoint assertion:HistoricalKnowledgeCopyIntegrity"/> */
function restoreValidatedSnapshot(source, destination) {
  if (typeof source !== 'string' || !path.isAbsolute(source) || typeof destination !== 'string' || !path.isAbsolute(destination)) throw Error('Restore requires absolute source and destination directories');
  const backup = directory(source), target = directory(destination);
  if (fs.readdirSync(target).length) throw Error('Restore requires an empty destination directory');
  regularFile(path.join(backup, 'snapshot.json'));
  const manifest = JSON.parse(fs.readFileSync(path.join(backup, 'snapshot.json'), 'utf8'));
  if (manifest.format !== 'mutable-sqlite-backup' || manifest.version !== 2 || typeof manifest.vaultGuid !== 'string' ||
    manifest.scope !== 'database-only' || manifest.coherence !== 'quiescent-sqlite-pair@1' || !manifest.files?.mutable || !manifest.files.audit ||
    Object.keys(manifest.files).some(k => !['mutable','audit'].includes(k)) ||
    Object.values(manifest.files).some(f => !f || typeof f.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(f.sha256))) throw Error('Unsupported backup manifest. A qualified Knowledge database pair is required');
  const staged = path.join(target, `.mutable-restore-${randomUUID()}`); fs.mkdirSync(staged, { mode: 0o700 });
  try {
    for (const kind of Object.keys(manifest.files)) {
      const from = path.join(backup, `${kind}.db`), to = path.join(staged, `${kind}.db`); regularFile(from);
      // Copy then verify the private copy: do not trust a source that can change after hashing.
      fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL); fs.chmodSync(to, 0o600);
      if (hashSnapshotFile(to) !== manifest.files[kind].sha256) throw Error('Backup hash mismatch');
      const db = new Database(to, { fileMustExist: true });
      try {
        validateSchema(db, kind, manifest.vaultGuid); if (!verifyDatabase(db, kind).ok) throw Error('Invalid backup database');
        // This snapshot contains no authoritative resource files at the new location.
        if (kind === 'mutable') db.prepare("UPDATE Resource SET indexStatus='stale'").run();
      }
      finally { db.close(); }
      syncFile(to);
    }
    // Under establishment authority, one rename publishes both verified files.
    const home = path.join(target, '.mutable');
    if (fs.existsSync(home)) throw Error('Restore destination changed during staging');
    syncDirectory(staged);
    fs.renameSync(staged, home);
    syncDirectory(target);
    return { restored: true, vaultGuid: manifest.vaultGuid, filesIncluded: false, reconciliationRequired: true };
  } finally { fs.rmSync(staged, { recursive: true, force: true }); }
}
