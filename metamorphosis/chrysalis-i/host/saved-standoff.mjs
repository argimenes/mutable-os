/** Publish and read the derived Standoff of one Cabinet activation. Reuse the
 * Cabinet's native file inventory and the Knowledge authority's SQLite store.
 * The native file remains authoritative at every read and write boundary.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — File and Knowledge scope of a projection.
 * [Binding](../../ontology/glossary.md#term-binding) — Verified filename and generation of a saved Document.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — Zero-based scalar gap in one saved Text Block.
 */
import { readQualification } from '../media/entity-qualification.mjs';
import { parseFile } from '../application/profile.mts';
import { editionProperties, readableTypes } from '../media/vocabulary.mjs';
import { qualifyEntityReference, isLocalEntityGuid } from '../media/knowledge-reference.mjs';

const entityTypes = new Set(readableTypes(editionProperties.entityReference));

/** Extract exact eligible ranges and detach the original wire records for SQL.
 * Unknown extension fields stay in the JSON. Only recognized Entity reference
 * types contribute to corpus-wide Entity membership.
 *
 * Pseudocode
 * Read the native Document once and find its Text Blocks by local ID.
 * For each saved mark, keep its complete wire value and any explicit author.
 * A mark with one extent supplies exact scalar gaps. A mark crossing two
 * Blocks still supplies one Property identity and both extents in its JSON.
 */
export function buildSavedStandoff(bytes, cabinet) {
  return projectAdmittedStandoff(parseFile(bytes, 'document'), cabinet);
}

/** Project the admitted wire image without rereading or parsing its bytes. The native
 * worker already knows each TextBlock's scalar length and does not encode array ordinal. */
export function projectAdmittedStandoff(file, cabinet, textLengths = new Map(), persisted = false) {
  const blocks = new Map(file.blocks.map(block => [block.id, block]));
  const sourceIds = new Set();
  let rangeOmissions = 0;
  // Invalid explicit Entity judgements withheld from ordinary membership
  // in this one generation, excluding valid undecided Properties.
  let invalidQualifications = 0;
  const rows = file.standoff.map((property, order) => {
    if (sourceIds.has(property.id)) throw Error('Duplicate saved Standoff identity');
    sourceIds.add(property.id);
    // These two index columns drive ordinary discovery before paging.
    // The original wire image still serves every authored intersection.
    const nomination = entityTypes.has(property.type) && readQualification(property).nomination;
    if (nomination==='INVALID') invalidQualifications++;
    const isEntityReference = nomination==='NOMINATED';
    const target = isEntityReference && qualifyEntityReference(property.value, cabinet);
    for (const { block, anchor } of property.segments) {
      if (!textLengths.has(block)) {
        const value = blocks.get(block)?.data?.text;
        if (typeof value !== 'string' || !value.isWellFormed()) throw Error('Expected saved Text Block');
        let length = 0;
        for (const _scalar of value) length++;
        textLengths.set(block, length);
      }
      const start = anchor.kind === 'point' ? anchor.at : anchor.start;
      const end = anchor.kind === 'point' ? anchor.at : anchor.end;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
          start < 0 || end < start || end > textLengths.get(block))
        throw Error('Saved Standoff is outside its Text Block');
    }
    const extent = property.segments.length === 1 ? property.segments[0] : undefined;
    const anchor = extent?.anchor;
    const targetEntityGuid = target && target.cabinet === cabinet ? target.id : null;
    if (isEntityReference && !extent) rangeOmissions++;
    const authoredActor = property.createdByActorGuid ?? property.meta?.createdByActorGuid;
    return {
      property: property.id, typename: property.type, sourceOrder: persisted ? 0 : order,
      isEntityReference: Number(isEntityReference),
      targetEntityGuid, actorGuid: isLocalEntityGuid(authoredActor) ? authoredActor : null,
      block: extent?.block ?? null,
      startGap: anchor?.kind === 'point' ? anchor.at : anchor?.start ?? null,
      endGap: anchor?.kind === 'point' ? anchor.at : anchor?.end ?? null,
      original: JSON.stringify(property),
    };
  });
  const title = blocks.get(file.root)?.data?.title;
  return {
    document:file.owner, title:typeof title==='string' ? title : null,
    rangeOmissions:rangeOmissions+invalidQualifications, rows,
    ...(invalidQualifications && {invalidQualifications}),
  };
}

/** Connect the existing native inventory to the saved mark index. A forced or
 * failed rebuild can be retried by ordinary discovery. Each Save handles one
 * acknowledged file, regardless of how many other files the Cabinet contains. */
export function createSavedStandoffIndex({ read, inventory, rebuildInventory, requireActive, build = buildSavedStandoff }) {
  /** Latest outstanding generation per filename. A newer acknowledgement
   * replaces the entry. Publication removes it. Each entry owns its in-flight retry. */
  const pending = new Map();
  /** First complete or limited traversal for this activation, shared across readers. */
  let recovery;
  /** Whether the initial sweep of eligible observed sources finished. */
  let inventoried = false;
  /** Whether the sweep withheld a source because eligibility could not be established. */
  let withheldDuringSweep = false;

  /** Verify a database generation against the observed Cabinet binding and disk. */
  async function isCurrent({ document, path, generation }) {
    if (!inventory.hasNativeSourceBinding(document, path, generation)) return false;
    try {
      const file = await read(path);
      requireActive();
      return file?.token === generation && inventory.hasNativeSourceBinding(document, path, generation);
    } catch {
      return false;
    }
  }

  /** Retain a file receipt at acknowledgement, before inventory observation
   * or either derived publication yields. The handle binds later work to it. */
  function rememberAcknowledgedSource(key, owner, token) {
    const attempt = { key, owner, token, publication: undefined };
    pending.set(key, attempt);
    return attempt;
  }

  /** Publish one remembered file. SQL failures or superseding writes leave the
   * prior generation available for diagnosis and retry. Readers verify its token.
   *
   * Pseudocode
   * On discovery, give inventory verification one chance to recover this file.
   * Check the file still has the exact saved token. Reuse an already indexed token.
   * Prepare one Document's rows, then check the token and activation again.
   * If a newer Save won, leave its entry in charge. If verification or the
   * index fails, keep this receipt outstanding for the next discovery.
   */
  /* <site id="standoff.publish-saved-native" contributes="assertion:VerifiedNativeStandoffSource"/> */
  async function publishSource(store, attempt, retryVerification) {
    const { key, owner, token } = attempt;
    function checkAttempt() {
      requireActive();
      if (pending.get(key) !== attempt || !inventory.hasNativeSourceBinding(owner, key, token))
        throw Error('Saved Standoff generation superseded');
    }
    let prior;
    try {
      requireActive();
      if (retryVerification) await inventory.reverifyNativeSourceBinding(owner, key, token);
      checkAttempt();
      const file = await read(key);
      checkAttempt();
      if (file?.token !== token) throw Error('Saved Standoff file changed');
      prior = store.nativeStandoffSource(owner);
      if (prior?.generation !== token || prior.path !== key) {
        const { document, title, rangeOmissions, rows } = await build(file.bytes, store.cabinet);
        if (document !== owner || !await isCurrent({ document, path: key, generation: token }))
          throw Error('Saved Standoff generation changed');
        checkAttempt();
        store.publishNativeStandoff({ document, path: key, generation: token, title, rangeOmissions }, rows, checkAttempt);
      }
      pending.delete(key);
      return { status: 'current', token };
    } catch {
      return { status: prior ? 'stale' : 'unavailable' };
    }
  }

  /** Share publication for the same receipt across simultaneous readers. A
   * cold Knowledge store leaves the receipt outstanding until discovery. */
  function publish(store, attempt, retryVerification = false) {
    if (pending.get(attempt.key) !== attempt) return { status: 'unavailable' };
    if (!store) return { status: 'pending' };
    return attempt.publication ??= publishSource(store, attempt, retryVerification)
      .finally(() => { attempt.publication = undefined; });
  }

  /** Publish a verified inventory observation without superseding a different
   * acknowledged receipt. Used by the initial sweep and the existing explicit retry. */
  function publishObservedSource(store, key, owner, token) {
    if (!inventory.hasNativeSourceBinding(owner, key, token)) return { status: 'unavailable' };
    const attempt = pending.get(key);
    if (attempt && (attempt.owner !== owner || attempt.token !== token)) return { status: 'unavailable' };
    return publish(store, attempt ?? rememberAcknowledgedSource(key, owner, token));
  }

  /** Recover native files from the existing inventory on first discovery.
   *
   * Pseudocode
   * Share the initial traversal across readers. Index each uniquely bound file
   * at its observed token and record gaps in the traversal.
   * On later reads, retry just the failed bindings. An older letter can become
   * discoverable after restart while its editor stays closed. */
  async function recover(store) {
    if (!inventoried && !recovery) {
      recovery = (async () => {
        const found = await rebuildInventory();
        if (found.changedDuringRequest) return;
        for (const source of inventory.nativeSourceBindings()) {
          requireActive();
          if (!source.eligible) {
            if (!pending.has(source.key)) withheldDuringSweep = true;
            continue;
          }
          await publishObservedSource(store, source.key, source.owner, source.token);
        }
        inventoried = true;
      })().finally(() => { recovery = undefined; });
      // Surface a failed initial build on this response. Pending files retry
      // on the next demand, so a failed build cannot look current already.
      await recovery;
      return;
    }
    if (recovery) { await recovery; return; }
    for (const attempt of [...pending.values()]) await publish(store, attempt, true);
  }

  /** Read the retained Codex page and native page for the same Entity.
   *
   * Pseudocode
   * Read both indexes. Check each native Document on this page once.
   * Show a row only while its saved bytes still match. If a later Save
   * removed the mark but its build failed, keep the old row out of the answer
   * and report incomplete coverage. */
  /* <site id="standoff.read-corpus-sources" contributes="assertion:SavedEntityCorpusDiscovery"/> */
  async function readEntity(store, entity, page) {
    await recover(store);
    const found = store.readEntityStandoffSources(entity, page);
    const verified = new Map();
    for (const row of found.native) {
      if (!verified.has(row.document)) verified.set(row.document, await isCurrent(row));
    }
    const outstandingOwners = new Set(Array.from(pending.values(), attempt => attempt.owner));
    const native = found.native.filter(row => verified.get(row.document) && !outstandingOwners.has(row.document) &&
      !pending.has(row.path) &&
      inventory.hasNativeSourceBinding(row.document, row.path, row.generation));
    return {
      rows: [...found.historical, ...native],
      coverage: inventoried && !withheldDuringSweep && inventory.hasCompleteNativeInventory() &&
        !pending.size && found.native.length === native.length ? 'current' : 'partial',
      next: found.more ? page + 1 : null,
    };
  }

  /** Read overlap in one qualified native Block and report deferred exact
   * coverage separately. The range uses half-open scalar gaps. */
  async function readRange(store, query) {
    await recover(store);
    const found = store.readNativeStandoffRange(query);
    if (!found.source || !await isCurrent(found.source) || pending.has(found.source.path) ||
      [...pending.values()].some(attempt => attempt.owner === found.source.document))
      return { status: 'unavailable', rows: [], next: null };
    return {
      status: found.source.rangeOmissions ? 'partial' : 'current', rows: found.rows,
      rangeOmissions: found.source.rangeOmissions, next: found.more ? query.page + 1 : null,
    };
  }

  return { rememberAcknowledgedSource, publish, publishObservedSource, readEntity, readRange };
}
