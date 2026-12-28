/** Local filesystem side of the Desktop. The browser owns all editable residents.
 * A selection is an opaque token issued by the launch arguments or the native picker.
 * Only explicit Save and Adoption send a complete authored image to this host.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — selected directory and system resources.
 * [Adoption](../../ontology/glossary.md#concept-adoption) — exclusive verified publication of a working image.
 */
import { isNominated } from '../media/entity-qualification.mjs';
import path from 'node:path';
import * as fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createFolioImport } from '../host/folio-import.mjs';
import { readFolioSource } from '../host/folio-source.mjs';
import { localFolder } from '../host/folder.mjs';
import {
  digest,
  openCabinetDirectory,
  readCheckedLocalSource,
  relativeMediaName,
  selectLocalFile,
} from '../host/cabinet-files.mjs';
import {
  publishAdoptedImage,
  requireVerifiedBinding,
  selectedDependencies,
} from '../host/cabinet-adoption.mjs';
import { parseFile, parseNativeDocumentCandidate } from '../application/profile.mts';
import { admitDocumentImage } from '../application/document.mts';
import { defaultSavedTransclusionEntryBudget } from '../host/saved-transclusions.mts';
import { inspectVaultScope, lockManagedCabinet } from '../../../src/knowledge-sqlite/vault-scope.mjs';
import { admitManagedCabinet, reserveManagedScope } from '../host/managed-cabinet-admission.mjs';
import { createNativeIndexScheduler } from '../host/native-index-scheduler.mjs';
import { createNativeCorpus } from '../host/native-corpus.mjs';
import { isBlockBindingAddress } from '../extensions/block-binding.mts';
import { prepareDocumentDerivation } from '../host/document-derivation.mjs';
import { parseMediaJson, mediaServices, requireMediaProviders, interpretDocument } from '../media/convert.mjs';
import { editionProperties, readableTypes } from '../media/vocabulary.mjs';
const execute = promisify(execFile);
const systemKeys = new Set(['workspace.json', 'desktop.json']);
const referenceTypes = new Set(readableTypes(editionProperties.entityReference));

/** Check a page before either source query computes its SQLite offset. */
function standoffSourcePage(page = 0) {
  if (!Number.isSafeInteger(page) || page < 0 || page > 33333)
    throw Error('Invalid saved Standoff page');
  return page;
}

/** Check the native wire profile and installed types without constructing a
 * Document. Keep a plausible owner from unsupported native data so a competing
 * filename cannot be mistaken for an independently verified saved source. */
function inspectSavedNativeDocument(bytes, registry) {
  const envelope = JSON.parse(bytes);
  if (envelope?.format !== 'mutable.chrysalis' || envelope.kind === 'workspace') return;
  try {
    parseMediaJson(bytes);
    const file = parseFile(bytes, 'document');
    requireMediaProviders(file, registry);
    for (const block of file.blocks) {
      const provider = registry.block(block.type);
      const { text, ...settings } = block.data;
      const textBearing = provider.capabilities.includes('standoff.text');
      if (textBearing && (typeof text !== 'string' || !text.isWellFormed()))
        throw Error('Invalid saved Text');
      if (provider.validateData && provider.validateData(textBearing ? settings : block.data) !== true)
        throw Error('Invalid Block settings');
    }
    return { file };
  } catch {
    return { unsupportedOwner: typeof envelope.owner === 'string' ? envelope.owner : undefined };
  }
}

/** Accept only the installed scoped address shape. Its filename hint is never used
 * to select a file. A foreign source may be reported by a saved reference. */
function requireSavedAddress(source) {
  if (!source || typeof source !== 'object' || !isBlockBindingAddress(source))
    throw Error('Expected a Cabinet- and owner-qualified saved Originator');
  return { ...source };
}

/** Normalise a saved file with the installed media interpreter. The rank and
 * half-open Block-local scalar extents identify candidate Property captures. */
async function interpretReferenceDocument(bytes) {
  const { file } = await interpretDocument(bytes);
  if (!file) return;
  const references = file.standoff.flatMap((property, ordinal) => {
    if (!isNominated(property) || !referenceTypes.has(property.type) || typeof property.value !== 'string') return [];
    return [{
      selector: { order: property.order ?? ordinal, segments: property.segments.map(({ block, anchor }) => ({ block, anchor })) },
      property: property.id,
      lexical: property.value,
    }];
  });
  return { owner: file.owner, references };
}
/** Hold only selected paths and pinned file adapters. No editable Document exists here. */
export function createDesktopFileService(choices = [], publishKnowledge = () => {}, { beforeNativeCommit, beforeNativeCleanup, observeNativeIndex, nativeFileStage } = {}) {
  const { registry } = mediaServices();
  const grants = new Map(),
    roots = new Map(),
    sources = new Map(),
    managedCabinets = new Map();
  const scheduler = createNativeIndexScheduler();
  const folio = createFolioImport(registry,installNativeSource);

  /** Supply a single checked native image for Resolver admission, or the
   * metadata match for an already admitted writer. An Explorer selection of
   * another format owns a grant over the same checked buffer. Verify root and
   * session after I/O before offering any result or recording index work. */
  /* <site id="native-index.share-checked-acquisition-source" contributes="assertion:NativeAcquisitionRepresentationReuse assertion:NativeFileOperationsIndependentOfIndex"/> */
  async function readCabinetDocumentSource(root, request, location, requireRoute) {
    const { key, observation, previousToken, select } = request;
    if (previousToken !== undefined && (observation !== undefined ||
        typeof previousToken !== 'string' || !/^[a-f0-9]{64}$/.test(previousToken)))
      throw Error('Invalid closed native generation offer');
    if (observation !== undefined && (typeof observation !== 'string' || !/^[a-f0-9]{64}$/.test(observation)))
      throw Error('Invalid resident binding observation');
    let source;
    try {
      source = await readCheckedLocalSource(location, { observation, nativeBinding: true });
    } catch (error) {
      requireRoute();
      if (error.code === 'ENOENT') return { kind: 'missing' };
      throw error;
    }
    requireRoute();
    if (source.kind === 'unchanged') return source;

    let bytes, native;
    try {
      bytes = new TextDecoder('utf-8', { fatal: true }).decode(source.bytes);
      native = parseNativeDocumentCandidate(bytes);
      if (native) requireMediaProviders(native, registry);
    } catch (failure) {
      // A failed native profile or invalid wire cannot become a portable draft.
      if (!select) throw failure;
      throw Object.assign(Error('Protected source · ' + failure.message), { code: 'protected' });
    }
    if (!native) {
      if (!select) return { kind: 'selection' };
      const grant = randomUUID();
      sources.set(grant, source);
      return { kind: 'selection', selection: {
        source: grant, name: path.basename(key), text: bytes, token: source.token,
      } };
    }
    // Pseudocode: offer the host-admitted object to the managed index, then
    // lend the browser the same exact wire generation for its own admission.
    root.managed.corpus.observeLoaded(root.knowledge, key, native, source.token, source.bytes.length);
    if (previousToken === source.token)
      return { kind: 'exact-wire', token: source.token, observation: source.observation,
        owner: native.owner, root: native.root };
    return {
      kind: 'native', bytes, token: source.token, observation: source.observation,
      owner: native.owner, root: native.root,
    };
  }
  function addChoice(kind, location) {
    // A stable label lets this browser remember which re-granted choice it used.
    // Only entries in this host's explicit grants map can be selected.
    const resolved = path.resolve(location);
    const id = createHash('sha256')
      .update(JSON.stringify([kind, resolved]))
      .digest('hex');
    grants.set(id, { kind, location: resolved });
    return id;
  }
  for (const choice of choices) addChoice(choice.kind, choice.location);
  const list = () =>
    [...grants].map(([id, g]) => ({ id, kind: g.kind, name: path.basename(g.location) }));
  async function chooseNative(kind) {
    if (process.platform !== 'darwin')
      throw Error('Supply --cabinet, --folder or --external on the host command line.');
    const script =
      kind === 'external'
        ? 'POSIX path of (choose file)'
        : kind === 'create'
          ? 'POSIX path of (choose file name with prompt "Create Cabinet directory")'
          : 'POSIX path of (choose folder)';
    const result = await execute('/usr/bin/osascript', ['-e', script]);
    return addChoice(kind, result.stdout.trimEnd());
  }
  /** Release the shared file and Knowledge authorities only after the last route
   * and any admitted file installations finish. Durable pending records survive. */
  function releaseManagedCabinet(managed) {
    if (managed.routes || managed.installations) return;
    managedCabinets.delete(managed.folder.bindingIdentity);
    managed.corpus?.close();
    try { managed.knowledge?.close(); }
    finally { managed.unlock(); }
  }

  function releaseRoot(id) {
    const root = roots.get(id);
    if (!root) return false;
    folio.retire(root);
    roots.delete(id);
    root.managed.corpus.releaseLinkedInterest();
    root.managed.routes--;
    releaseManagedCabinet(root.managed);
    return true;
  }

  /** Borrow a single Cabinet store across native publishing and canonical Graph. */
  async function acquireManagedKnowledge(managed, requireActive) {
    const { openCabinetKnowledge } = await import('../host/cabinet-knowledge.mjs');
    requireActive();
    managed.folder.verifyRootAtCommit();
    const store = managed.knowledge ??= openCabinetKnowledge(managed.folder.root, { managed: true });
    managed.corpus.establish(store);
    return store;
  }
  function acquireCabinetKnowledge(root, requireActive) {
    return acquireManagedKnowledge(root.managed, requireActive);
  }

  /** Preserve an admitted conditional Save through session retirement, including
   * its file checkpoint. Secondary publication receives only the parsed snapshot. */
  async function installNativeSource(root, key, image, bytes, install) {
    const managed = root.managed;
    managed.installations++;
    try { return await managed.corpus.install(key, image, Buffer.byteLength(bytes), install); }
    finally {
      managed.installations--;
      releaseManagedCabinet(managed);
    }
  }
  /** Dispatch the limited Knowledge protocol. Each ticket is tied to an
   * authenticated Desktop Application grant by the composition's SDK adapter. */
  /* <site id="persistence.knowledge-grants" contributes="assertion:CabinetKnowledgeActivation assertion:PersistentKnowledgeObservation assertion:KnowledgeAvailabilityDistinction"/> */
  async function dispatchKnowledgeRequest(root, request, checkSession, identity) {
    const { op, root: id, ticket, ids, query, change, role, kind, recordId, source, cabinet } = request;
    const eligible = () => {
      checkSession();
      if (roots.get(id) !== root || (!['knowledge-acquire', 'knowledge-status'].includes(op) && !root.knowledgeTickets.has(ticket)))
        throw Object.assign(Error('Cabinet Knowledge capability retired'), { code: 'unavailable' });
      root.folder.verifyRootAtCommit();
    };
    if (op === 'knowledge-release') {root.linkedReaders.delete(ticket);root.managed.corpus.releaseLinkedInterest();return root.knowledgeTickets.delete(ticket);}
    if (op === 'knowledge-status') {
      eligible();
      const home = root.folder.marker;
      if (!root.knowledge && !['knowledge-id', 'mutable.db', 'audit.db', 'mutable.db-wal', 'audit.db-wal',
        'mutable.db-shm', 'audit.db-shm', 'mutable.db-journal', 'audit.db-journal']
        .some(file => existsSync(path.join(home, file)))) return { status: 'not-established' };
      try {
        if (!root.knowledge) await acquireCabinetKnowledge(root, eligible);
        return root.knowledge.availability();
      } catch (error) { return { status: 'unavailable', message: error.message }; }
    }
    if (op === 'knowledge-acquire') {
      if (!['writer', 'reader', 'reconciler', 'claim-writer', 'relationship-writer', 'standoff-writer', 'inquiry-reader', 'inquiry-writer'].includes(role)) throw Error('Choose a Knowledge capability role');
      if (!root.knowledge) await acquireCabinetKnowledge(root, eligible);
      eligible();
      if (!root.knowledgeReplayAttempted) {
        root.knowledgeReplayAttempted = true;
        recoverKnowledgeAudit(root.knowledge);
      }
      const freshTicket = randomUUID();
      root.knowledgeTickets.set(freshTicket, role);
      return { ticket: freshTicket, cabinet: root.knowledge.cabinet, noticeSequence: root.knowledgeNoticeSequence };
    }
    eligible();
    const ticketRole = root.knowledgeTickets.get(ticket);
    if (op === 'knowledge-inquiry-read' || op === 'knowledge-inquiry-write') {
      if (cabinet !== root.knowledge.cabinet) throw Error('Choose the active Cabinet');
      const writing = op === 'knowledge-inquiry-write';
      if (ticketRole !== (writing ? 'inquiry-writer' : 'inquiry-reader'))
        throw Error(writing ? 'Inquiry writer capability required' : 'Inquiry reader capability required');
      if (!identity) throw Error('Local participation authority unavailable');
      const participation = identity.captureWrite(request.participation, request.origin);
      if (!writing) return root.knowledge.readInquiry(query, participation);
      try {
        const result = root.knowledge.commitInquiry(change, eligible, participation);
        recoverKnowledgeAudit(root.knowledge);
        return result;
      } catch (error) {
        if (/^SQLITE_(IOERR|FULL|CORRUPT|CANTOPEN)/.test(error.code ?? ''))
          throw Object.assign(Error('Inquiry commitment could not be confirmed'), { code: 'uncertain', cause: error });
        throw error;
      }
    }
    if (ticketRole === 'inquiry-reader' || ticketRole === 'inquiry-writer')
      throw Error('Inquiry ticket is scoped to Inquiry operations');
    if (ticketRole === 'relationship-writer' && op !== 'knowledge-write-relationship')
      throw Error('Relationship writer is scoped to Relationship authoring');
    if (op === 'knowledge-cardex-read') {
      if (ticketRole !== 'reader' && ticketRole !== 'writer') throw Error('Knowledge reader capability required');
      if (query?.kind === 'saved-documents') {
        if (ticketRole !== 'reader') throw Error('An independent reader is required.');
        return root.managed.corpus.readDocuments(root.knowledge, ticket, query);
      }
      return root.knowledge.cardexRead(query);
    }
    if (op === 'knowledge-resolve') return root.knowledge.resolve(ids);
    if (op === 'knowledge-search') return root.knowledge.search(query, kind);
    if (op === 'knowledge-saved-linked-text') {
      if (ticketRole !== 'reader' || cabinet !== root.knowledge.cabinet) throw Error('Expected current Cabinet reading authority');
      if (query?.kind === 'release') {if(root.linkedReaders.get(ticket)===query.interest)root.linkedReaders.delete(ticket);root.managed.corpus.releaseLinkedInterest();return true;}
      if(query?.kind==='search'&&typeof query.interest==='string')root.linkedReaders.set(ticket,query.interest);
      const result=await root.managed.corpus.readLinkedText(root.knowledge,query,eligible);
      eligible();
      return result;
    }
    if (op === 'knowledge-inquire-claims') return root.knowledge.inquireClaims(query);
    if (op === 'knowledge-inspect') {
      if (cabinet !== undefined && cabinet !== root.knowledge.cabinet) return { status: 'unavailable' };
      const result = root.knowledge.inspect(kind, recordId, source);
      if (request.savedSources !== true || kind !== 'entities' || !result.record) return result;
      const page = standoffSourcePage(request.savedSourcePage);
      let savedSources;
      try { savedSources = await root.managed.corpus.readEntity(root.knowledge, recordId, page); }
      catch { savedSources = { coverage: 'unavailable', rows: [], next: null }; }
      eligible();
      return { ...result, savedSources };
    }
    if (op === 'knowledge-standoff-read' || op === 'knowledge-standoff-write' || op === 'knowledge-standoff-refresh') {
      if (cabinet !== root.knowledge.cabinet) throw Error('Choose the active Cabinet');
      if (op === 'knowledge-standoff-read') {
        if (query?.kind !== 'saved-native-range') return root.knowledge.readStandoff(query);
        const { document, block, start, end } = query;
        if (typeof document !== 'string' || !document || typeof block !== 'string' || !block ||
          !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start)
          throw Error('Expected a qualified native scalar range');
        const result = await root.managed.corpus.readRange(root.knowledge, {
          document, block, start, end, page: standoffSourcePage(query.page),
        });
        eligible();
        return result;
      }
      if (root.knowledgeTickets.get(ticket) !== 'standoff-writer') throw Error('Standoff writer capability required');
      const { observeCardexSavedMark } = await import('../host/cardex-standoff.mjs');
      const inputs = { folder: root.folder, activation: id, cabinet };
      if (op === 'knowledge-standoff-refresh') {
        const mark = root.knowledge.readStandoff({ kind: 'record', id: request.markId });
        if (!mark) throw Error('Enrolled Standoff source unavailable');
        let observation;
        try {
          observation = await observeCardexSavedMark({ ...inputs, binding: request.binding,
            known: mark.source, property: mark.source.property });
        } catch (error) {
          eligible();
          return { status: 'unavailable', message: error.message };
        }
        root.knowledge.refreshStandoff(mark.id, observation, eligible);
        return { status: observation.status };
      }
      if (!change || Object.hasOwn(change, 'actorGuid')) throw Error('Supply an attributed Standoff command');
      const participation = identity?.captureWrite(request.participation, request.origin);
      const staged = { receiptOnly: request.receiptOnly === true };
      if (change.kind === 'enrol' && !staged.receiptOnly) {
        if (!change.binding) throw Error('Select the acknowledged saved source');
        try {
          staged.observation = await observeCardexSavedMark({ ...inputs, binding: change.binding, property: change.property });
        } catch (error) { staged.error = error; }
      }
      try {
        // The source read may have yielded to Cabinet or writer retirement.
        // Refuse before touching a released store and recheck inside the ledger.
        eligible();
        const result = root.knowledge.commitStandoff(change, eligible, participation, staged);
        if (!staged.receiptOnly) recoverKnowledgeAudit(root.knowledge);
        return result;
      } catch (error) {
        if (/^SQLITE_(IOERR|FULL|CORRUPT|CANTOPEN)/.test(error.code ?? ''))
          throw Object.assign(Error('Standoff commitment could not be confirmed'), { code: 'uncertain', cause: error });
        throw error;
      }
    }
    if (op === 'knowledge-references') {
      if (!Array.isArray(ids) || ids.length > 100) throw Error('Invalid Knowledge reference batch');
      if (cabinet !== root.knowledge.cabinet) return [];
      return root.knowledge.resolve(ids);
    }
    if (op === 'knowledge-historical-references' || op === 'knowledge-confirm-reference') {
      /* <site id="service.authorize-reference-interpretation" contributes="assertion:AttributedReferenceReconciliation assertion:VerticalArchitecturalRealisationTrace"/> */
      const confirming = op === 'knowledge-confirm-reference';
      if (confirming && root.knowledgeTickets.get(ticket) !== 'reconciler')
        throw Error('Reference reconciliation capability required');
      if (request.binding?.activation !== id) throw Error('The saved source belongs to a different Cabinet activation');
      const participation = confirming ? identity?.captureWrite(request.participation, request.origin) : undefined;
      const { captureSavedReferenceSource } = await import('../host/historical-reference-source.mjs');
      eligible();
      let capture, sourceFailure;
      try { capture = await captureSavedReferenceSource(root.folder, request.binding, interpretReferenceDocument); }
      catch (error) { sourceFailure = error; }
      eligible();
      if (!confirming) {
        if (sourceFailure) throw sourceFailure;
        return root.knowledge.inspectReferenceInterpretations(capture, request.lexical);
      }
      if (Object.hasOwn(change ?? {}, 'actorGuid')) throw Error('Actor attribution belongs to local identity');
      // Capture failure gates a new write. An equivalent receipt remains
      // readable after the saved source changes or is no longer available.
      const matching = capture?.properties.find(({ source }) => ['document', 'property', 'lexical', 'fingerprint']
        .every(field => source[field] === change?.source?.[field]));
      const verifySource = () => {
        if (sourceFailure) throw sourceFailure;
        if (!matching) throw Error('Saved reference changed. Inspect the source again.');
        capture.verifyCurrentSource();
      };
      let result;
      try { result = root.knowledge.confirmReference(change, eligible, participation, verifySource); }
      catch (error) {
        if (/^SQLITE_(IOERR|FULL|CORRUPT|CANTOPEN)/.test(error.code ?? ''))
          throw Object.assign(Error('Interpretation commitment could not be confirmed', { cause: error }), { code: 'uncertain' });
        throw error;
      }
      if (result.committed) recoverKnowledgeAudit(root.knowledge);
      return result.association;
    }
    const claim = op === 'knowledge-commit-claim';
    const relationship = op === 'knowledge-write-relationship';
    if (!claim && !relationship && op !== 'knowledge-write') throw Error('Unknown Knowledge operation');

    /* <site id="service.authorize-knowledge-write" contributes="assertion:GatewayParticipationAuthority assertion:VerticalArchitecturalRealisationTrace"/> */
    if (root.knowledgeTickets.get(ticket) !== (claim ? 'claim-writer' : relationship ? 'relationship-writer' : 'writer'))
      throw Error('Knowledge writer capability required');
    let result;
    try {
      // The host resolves an opaque participation interval after checking the
      // independent writer ticket. The submitted patch carries no Actor identity.
      if (Object.hasOwn(change ?? {}, 'actorGuid')) throw Error('Actor attribution belongs to the local identity authority');
      const participation = identity?.captureWrite(request.participation, request.origin);
      let verifyEvidence;
      if (claim && Array.isArray(change?.evidenceEdits) && change.evidenceEdits.length <= 12 &&
          change.evidenceEdits.some(edit => edit?.op === 'add' || edit?.op === 'update')) {
        let checks, sourceFailure;
        try {
          const { stageClaimEvidenceSources } = await import('../host/claim-evidence-source.mjs');
          checks = await stageClaimEvidenceSources(root.folder, id, change.evidenceEdits);
        } catch (error) { sourceFailure = error; }
        verifyEvidence = () => {
          if (sourceFailure) throw sourceFailure;
          for (const check of checks) check();
        };
      }
      result = claim
        ? root.knowledge.commitClaim(change, eligible, participation, verifyEvidence)
        : relationship ? root.knowledge.writeRelationship(change, eligible, participation)
        : root.knowledge.write(change, eligible, participation);
    } catch (error) {
      if (/^SQLITE_(IOERR|FULL|CORRUPT|CANTOPEN)/.test(error.code ?? ''))
        throw Object.assign(Error('Knowledge commitment could not be confirmed', { cause: error }), { code: 'uncertain' });
      throw error;
    }
    /* <site id="service.publish-established-knowledge-commit" represents="concept:KnowledgeRecordCommitted" contributes="assertion:SemanticEventOutcomeCoherence"/> */
    if (result.committed) {
      // Failure to deliver a notice cannot change the durable receipt.
      try {
        publishKnowledge({
          root: id, kind: claim ? 'claims' : relationship ? 'relationships' : 'entities', id: result.record.id, target: result.record.target,
          sequence: ++root.knowledgeNoticeSequence,
        });
      }
      catch (error) { console.error('Knowledge notification delivery failed', error); }
    }
    recoverKnowledgeAudit(root.knowledge);
    return result.record;
  }
  /** Drain one bounded outbox batch. Pending receipts survive audit outage. */
  function recoverKnowledgeAudit(store) {
    try { store.deliverAudit(); }
    catch (error) { console.error('Knowledge audit delivery deferred:', error.message); }
  }
  async function dispatchFileRequest(body, checkSession = () => {}, identity) {
    const { op, choice, key, bytes, expected } = body;
    if (op === 'choices') return list();
    if (op === 'pick') return chooseNative(body.kind);
    const g = grants.get(choice);
    if (op === 'activate') {
      if (!g || !['cabinet', 'folder', 'create'].includes(g.kind))
        throw Error('Choose a directory');
      let mode = body.mode;
      if (
        !['open', 'initialise', 'create'].includes(mode) ||
        (mode === 'initialise' && body.consent !== true)
      )
        throw Error('Explicit consent required');
      let dir = g.location;
      if (mode === 'create' && g.kind !== 'create') {
        relativeMediaName(body.name);
        if (body.name.includes('/')) throw Error('Choose one directory name');
        dir = path.join(dir, body.name);
      }
      if (mode === 'create') {
        const parent = await fs.realpath(path.dirname(dir));
        if (inspectVaultScope(parent, { allowUninitialisedCabinet: true, inspectDescendants: false }).existing)
          throw Error('Choose a location outside the existing Cabinet');
      }
      const folder = await openCabinetDirectory(dir, mode, reserveManagedScope);
      const id = randomUUID();
      const blockBindingScope = createHash('sha256').update('mutable/block-binding@1:' + folder.bindingIdentity).digest('hex');
      const system = await localFolder(folder.marker, () => folder.verifyRoot());
      checkSession();
      let managed = managedCabinets.get(folder.bindingIdentity);
      if (!managed) {
        admitManagedCabinet(folder, folder.inspectedNewScope);
        const unlock = lockManagedCabinet(folder.markerIdentity);
        try {
          // Register the shared activation before async setup can yield again.
          managed = { folder, unlock, routes: 1, installations: 0 };
          managedCabinets.set(folder.bindingIdentity, managed);
          managed.opening = (async () => {
            managed.disk = await localFolder(folder.root, async (stage, key) => {
              await folder.resolve(key, true);
              await nativeFileStage?.(stage, key);
            });
            managed.corpus = createNativeCorpus({
              folder, scope: blockBindingScope, scheduler,
              beforeCommit: beforeNativeCommit, beforeCleanup: beforeNativeCleanup, observe: observeNativeIndex,
              linkedInterested: () => [...roots.values()].some(route=>route.managed===managed&&route.linkedReaders.size),
              linkedChanged: version => {
                for (const [root,route] of roots) if(route.managed===managed&&route.linkedReaders.size)
                  publishKnowledge({root,kind:'saved-linked-text',version});
              },
              inspect: bytes => inspectSavedNativeDocument(bytes, registry),
              async read(key) {
                await requireVerifiedBinding(folder, key);
                await folder.resolve(key, true);
                return managed.disk.read(key);
              },
              acquireStore: () => acquireManagedKnowledge(managed, () => {
                if (!managed.routes && !managed.installations) throw Error('Managed Cabinet retired');
              }),
            });
            await managed.corpus.start();
          })();
          // Concurrent aliases borrow the identical setup promise and writer lock.
        } catch (error) {
          managedCabinets.delete(folder.bindingIdentity);
          unlock();
          throw error;
        }
      } else {
        if (managed.folder.root !== folder.root) throw Error('Use the admitted Cabinet location');
        managed.routes++;
      }
      try {
        await managed.opening;
        checkSession();
      } catch (error) {
        managed.routes--;
        releaseManagedCabinet(managed);
        throw error;
      }
      roots.set(id, {
        folder, disk: managed.disk, system, blockBindingScope, managed,
        get knowledge() { return managed.knowledge; },
        knowledgeTickets: new Map(),
        linkedReaders: new Map(),
        knowledgeNoticeSequence: 0,
      });
      let restoreChoice = choice;
      if (g.kind !== 'cabinet' || dir !== g.location) restoreChoice = addChoice('cabinet', dir);
      return { id, name: path.basename(dir), choice: restoreChoice, blockBindingScope };
    }
    if (op === 'external') {
      if (g?.kind !== 'external') throw Error('Choose an external file');
      const file = await selectLocalFile(g.location);
      const source = randomUUID();
      sources.set(source, file);
      return {
        source,
        name: path.basename(file.location),
        text: new TextDecoder('utf-8', { fatal: true }).decode(file.bytes),
        token: file.token,
      };
    }
    if (op === 'release-source') {
      sources.delete(body.source);
      return true;
    }
    if (op === 'release-root') return releaseRoot(body.root);
    const root = roots.get(body.root);
    if (!root) throw Object.assign(Error('Choose an active Cabinet'), { code: 'unavailable' });
    const { folder, disk, system } = root;
    await folder.verifyRoot();
    if (op.startsWith('knowledge-')) return dispatchKnowledgeRequest(root, body, checkSession, identity);
    const corpus = root.managed.corpus;
    const requireRoute = () => {
      checkSession();
      if (roots.get(body.root) !== root) throw Error('Saved Cabinet retired');
      folder.verifyRootAtCommit();
    };
    if (op === 'rebuild-transclusion-index' || op === 'saved-transclusions' || op === 'saved-originator') {
      if (body.scope !== root.blockBindingScope) throw Error('Expected the active Cabinet scope');
      requireRoute();
      const store = await acquireCabinetKnowledge(root, requireRoute);
      if (op === 'rebuild-transclusion-index') {
        const { maxEntries = defaultSavedTransclusionEntryBudget } = body;
        if (!Number.isSafeInteger(maxEntries) || maxEntries <= 0)
          throw Error('Expected a positive Cabinet rebuild entry budget');
        await corpus.rebuild(store, maxEntries, requireRoute);
        return corpus.describeCoverage(store);
      }
      if (op === 'saved-originator')
        return corpus.readOriginator(store, requireSavedAddress(body.source), body.annotated === true);
      const { query } = body;
      if (query?.kind === 'inbound')
        return corpus.discover(store, { kind: 'inbound', source: requireSavedAddress(query.source) });
      if (query?.kind === 'outgoing' && typeof query.owner === 'string' && query.owner.length)
        return corpus.discover(store, { kind: 'outgoing', owner: query.owner });
      if (query?.kind === 'unresolved') return corpus.discover(store, { kind: 'unresolved' });
      throw Error('Expected a saved Transclusion query');
    }
    if (op === 'saved-entity-membership') {
      const { scope, owner, documentRoot, token, after, check } = body;
      if (!scope || scope !== root.blockBindingScope ||
          ![key, owner, documentRoot].every(value => typeof value === 'string' && value.length) ||
          (token !== undefined && (typeof token !== 'string' || !token.length)) ||
          ((after !== undefined || check === true) && !token) ||
          (after !== undefined && (typeof after !== 'string' || !after.length)))
        throw Error('Expected a qualified saved Document membership request');
      relativeMediaName(key);
      requireRoute();
      // The ordinary reader owns admission to Knowledge. This narrow page
      // uses only an already available store and cannot establish an index.
      if (!root.knowledge) return { status: 'unavailable' };
      return corpus.readEntityMembership(root.knowledge, { owner, documentRoot, key, token, after, check: check === true });
    }
    if (op === 'saved-block') {
      const { ref, expectedToken, interval } = body;
      if (!ref || typeof ref.owner !== 'string' || typeof ref.id !== 'string')
        throw Error('Expected an owner-qualified saved Block');
      if (expectedToken !== undefined && typeof expectedToken !== 'string')
        throw Error('Expected a saved generation token');
      let store;
      try { store = await acquireCabinetKnowledge(root, requireRoute); }
      catch { return { edition: { status: 'unavailable' } }; }
      return corpus.readBlock(store, ref, body.annotated === true, { expectedToken, interval });
    }
    if (op === 'folio-check' || op === 'folio-source') return readFolioSource(root, body, requireRoute, registry);
    if (op.startsWith('folio-')) return folio.dispatch(root,body,g,requireRoute);
    if (op === 'list') return folder.enumerate(key ?? '');
    if (op === 'reveal') {
      if (process.platform !== 'darwin') throw Error('Reveal requires Finder on this host');
      await execute('/usr/bin/open', ['-R', key ? await folder.resolve(key) : folder.root]);
      return true;
    }
    if (op === 'system-read' || op === 'system-write') {
      if (!systemKeys.has(key)) throw Error('Unknown Workspace resource');
      return op === 'system-read'
        ? ((await system.read(key)) ?? null)
        : system.replace(key, expected, bytes);
    }
    await requireVerifiedBinding(folder, key);
    const location = await folder.resolve(key, true);
    if (op === 'read-document-source')
      return readCabinetDocumentSource(root, body, location, requireRoute);
    if (op === 'read') {
      const image = await disk.read(key);
      if (image) {
        const native = parseFile(image.bytes, 'document', { rejectSignedZero: true });
        requireMediaProviders(native, registry);
        corpus.observeLoaded(root.knowledge, key, native, image.token, Buffer.byteLength(image.bytes));
      }
      return image ?? null;
    }
    if (op === 'retry-saved-edition') {
      if (typeof body.owner !== 'string' || typeof body.token !== 'string')
        throw Error('Expected the verified saved Document generation');
      const stored = await disk.read(key);
      if (!stored || stored.token !== body.token) return { status: 'unavailable' };
      const document = parseFile(stored.bytes, 'document', { rejectSignedZero: true });
      if (document.owner !== body.owner) return { status: 'unavailable' };
      requireMediaProviders(document, registry);
      // Explicit retry may start in a new activation with only file bytes. Native
      // admission checks the image once. The saved reader itself opens no writer.
      admitDocumentImage(registry, document, false).runtime.dispose();
      corpus.observeLoaded(root.knowledge, key, document, stored.token, Buffer.byteLength(stored.bytes));
      const store = await acquireCabinetKnowledge(root, requireRoute).catch(() => undefined);
      return store ? corpus.readBlock(store, { owner: body.owner, id: document.root }, false,
        { expectedToken: stored.token }).edition : { status: 'unavailable', token: stored.token };
    }
    if (op === 'save-as') {
      const { from } = body;
      if (await disk.read(key)) throw Object.assign(Error('Destination already exists'), { code: 'conflict' });
      const derivative = await prepareDocumentDerivation({
        folder, registry, cabinet: root.blockBindingScope, from, key,
      });
      /* <site id="native-index.admit-derivative-binding" contributes="assertion:NativeFileOperationsIndependentOfIndex assertion:DerivedDocumentIdentity"/> */
      corpus.refuseKnownDerivationBindingConflict(root.knowledge, from);
      const installed = await installNativeSource(root, key, derivative.image, derivative.bytes, prepare =>
        disk.replace(key, null, derivative.bytes, () => {
          checkSession();
          if (roots.get(body.root) !== root) throw Error('Save As Cabinet retired');
          derivative.admitInstallation();
        }, prepare),
      );
      return { ...installed, key, owner: derivative.owner };
    }
    if (op === 'inspect') {
      const file = await selectLocalFile(location),
        source = randomUUID();
      sources.set(source, file);
      return {
        source,
        name: path.basename(key),
        text: new TextDecoder('utf-8', { fatal: true }).decode(file.bytes),
        token: file.token,
      };
    }
    if (!['replace', 'adopt'].includes(op)) throw Error('Unknown file operation');
    const admissionStart = performance.now();
    const native = parseFile(bytes, 'document', { rejectSignedZero: true });
    requireMediaProviders(native, registry);
    observeNativeIndex?.({ stage: 'admission', bytes: Buffer.byteLength(bytes), milliseconds: performance.now() - admissionStart });
    if (op === 'replace') {
      const installStart = performance.now();
      const receipt = await installNativeSource(root, key, native, bytes, prepare =>
        disk.replace(key, expected, bytes, () => folder.verifyRootAtCommit(), async evidence => {
          const { previous } = evidence;
          // The storage adapter already read the predecessor under its binding
          // reservation. Reuse it to refuse historical or competing owners.
          if (previous) {
            const original = parseFile(previous.bytes, 'document', { rejectSignedZero: true });
            requireMediaProviders(original, registry);
            if (original.owner !== native.owner) throw Error('Destination Document identity changed');
          }
          observeNativeIndex?.({ stage: 'predecessor', reads: Number(!!previous),
            bytes: previous ? Buffer.byteLength(previous.bytes) : 0 });
          await prepare(evidence);
        }));
      observeNativeIndex?.({ stage: 'file-receipt', milliseconds: performance.now() - installStart });
      return receipt;
    }
    const selected = sources.get(body.source);
    if (!selected) throw Error('Source selection expired');
    if (await disk.read(key)) throw Error('Destination exists; choose another filename');
    const assets = new Map();
    for (const [locator, id] of body.assets ?? []) {
      const asset = grants.get(id);
      if (asset?.kind !== 'external') throw Error('Choose each dependency');
      assets.set(locator, await selectLocalFile(asset.location));
    }
    const dependencies = selectedDependencies(native, selected.location, key, assets);
    /** Recheck the captured request, Cabinet and source at the binding decision.
     * Once admitted, the native journal completes verification even if delivery retires. */
    function admitAdoptionInstallation() {
      checkSession();
      if (roots.get(body.root) !== root || sources.get(body.source) !== selected)
        throw Error('Adoption authority expired');
      folder.verifyRootAtCommit();
    }
    admitAdoptionInstallation();
    /* <site id="service.admit-adoption-installation" contributes="assertion:DocumentNegotiationAndLeaseIndependence"/> */
    await installNativeSource(root, key, native, bytes, async prepare => {
      await publishAdoptedImage(folder, key, bytes, dependencies, () =>
        disk.replace(key, null, bytes, admitAdoptionInstallation, prepare),
      );
      return { token: digest(bytes) };
    });
    return true;
  }
  return Object.assign(dispatchFileRequest, {
    retireKnowledge() {
      for (const root of roots.values()) {
        root.knowledgeTickets.clear();
        root.knowledge?.close();
        root.managed.knowledge = undefined;
        root.knowledgeReplayAttempted = false;
      }
    },
    releaseSession() {
      sources.clear();
      for (const id of roots.keys()) releaseRoot(id);
    },
  });
}
