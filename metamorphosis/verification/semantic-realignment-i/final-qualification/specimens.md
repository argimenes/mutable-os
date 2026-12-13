# Semantic Inspection

These excerpts are verbatim from executable `67bbd0488392fa6abcf7b0918a4a88b04228d896`. The accompanying judgement identifies the decision site and its scope. Behavioural evidence is linked from the qualification record. [Qualification](README.md)

## Derived projection ownership

The maintained projection installs Resource and Block rows through one SQLite transaction. The native historical evidence test separately observes the saved quotation survive; it does not prove an enriched projected mark workflow. [src/knowledge-sqlite/reconcile.mjs, lines 49–57](https://github.com/argimenes/mutable-os/blob/67bbd0488392fa6abcf7b0918a4a88b04228d896/src/knowledge-sqlite/reconcile.mjs#L49-L57)

```javascript
    if(baseline(db,projection.resourceId)!==expected||sqlRevision(db)!==revision)throw Error('Stale SQL reconciliation baseline');
    const mutationStart=performance.now();
    if(prior){db.prepare(`UPDATE Resource SET ${Object.keys(row).filter(k=>k!=='guid').map(k=>`${k}=?`).join(',')} WHERE guid=?`).run(...Object.entries(row).filter(([k])=>k!=='guid').map(([,v])=>v),row.guid);}
    else insert(db,'Resource',row);
    for(const id of [...removed,...changed]){check();db.prepare('DELETE FROM Block WHERE guid=? AND resourceGuid=?').run(id,projection.resourceId);}
    for(const id of changed){check();const b=next.get(id);insert(db,'Block',b.block);for(const [key,[table]]of Object.entries(children))for(const row of b[key]){check();insert(db,table,row);}}
    if(stable(prior?.tags??[])!==stable(projection.tags)){db.prepare('DELETE FROM ResourceTag WHERE resourceGuid=?').run(projection.resourceId);for(const tag of projection.tags)insert(db,'ResourceTag',{resourceGuid:projection.resourceId,tag});}
    db.prepare('DELETE FROM IndexIssue WHERE path=?').run(evidence.path);
    mutationDone=performance.now();if(timings)timings.mutationAndFtsMs=mutationDone-mutationStart;
```

## Copy admission

The captured source verifies its current lease and revision. The receiving admission checks the exact binding root and uses the captured receiver version. The stored images supply history without a source read. [metamorphosis/chrysalis-i/extensions/block-copy.mts, lines 154–172](https://github.com/argimenes/mutable-os/blob/67bbd0488392fa6abcf7b0918a4a88b04228d896/metamorphosis/chrysalis-i/extensions/block-copy.mts#L154-L172)

```javascript
 * admission before publication. Undo and Redo use the receiving history image. */
/* <site id="realignment.admit-exact-detach-source" contributes="assertion:RealignmentUnlinkDetachDistinct assertion:RealignmentSharedBlockEditAuthority"/> */
export function commitBlockCopy(receiver: Resource, copy: CapturedBlockCopy, replace?: Ref) {
  const expected = { epoch: receiver.epoch, revision: receiver.revision };
  const binding = replace && { owner: replace.owner, id: replace.id };
  if (binding && binding.owner !== receiver.owner) throw Error('Binding belongs to a different Document');
  function requireCurrentCopyAdmission() {
    copy.requireCurrent();
    if (!binding) return;
    const address = receiver.settings(binding);
    if (receiver.type(binding) !== blockBindingType || !isBlockBindingAddress(address) ||
        address.owner !== copy.sourceRoot.owner || address.block !== copy.sourceRoot.id)
      throw Error('Captured Block does not match the binding source');
  }
  return receiver.dispatch(receiver.root, copyBlockContent, {
    create: copy.create, place: copy.place, standoff: copy.standoff, replace: binding?.id ?? null,
  }, expected, undefined, undefined, requireCurrentCopyAdmission);
}
```

## Gateway reader retirement

A receiver, Cabinet and caller each bound access. Each cleanup releases the matching borrow. Native tests observe a continuing source writer and independent reader. [metamorphosis/chrysalis-i/mutable/resources.mts, lines 72–100](https://github.com/argimenes/mutable-os/blob/67bbd0488392fa6abcf7b0918a4a88b04228d896/metamorphosis/chrysalis-i/mutable/resources.mts#L72-L100)

```javascript
    ].filter((key): key is string => typeof key === 'string'))];
    if (!hints.length) throw Error('Source location unavailable');
    const receivingLifetime = new AbortController();
    const stopReceiver = receiver.lease.onClose(() => receivingLifetime.abort());
    const signal = AbortSignal.any([lifetime, activation.signal, receivingLifetime.signal]);
    let delivered = false;
    try {
      for (const key of hints) {
        try {
          const lease = await cabinet.resolver.openReadOnlyResource(key, ref, signal);
          if (signal.aborted || !clients.has(receiver)) {
            lease.close();
            throw Error('Source request retired');
          }
          const retire = () => lease.close();
          signal.addEventListener('abort', retire, { once: true });
          lease.onClose(() => {
            signal.removeEventListener('abort', retire);
            stopReceiver();
          });
          delivered = true;
          return lease;
        } catch (error) {
          signal.throwIfAborted();
          if (resident || hints.length === 1) throw error;
        }
      }
      throw Error('Exact source unavailable at the admitted locations');
    } finally {
```

## Graph evidence admission

Evidence rechecks the acknowledged file generation for new writing. Equivalent previously committed work uses its established receipt and attribution. The Document writer is separate. [metamorphosis/chrysalis-i/host/cabinet-knowledge.mjs, lines 192–217](https://github.com/argimenes/mutable-os/blob/67bbd0488392fa6abcf7b0918a4a88b04228d896/metamorphosis/chrysalis-i/host/cabinet-knowledge.mjs#L192-L217)

```javascript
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
```

## Scoped relationship navigation

Current mark details come from the Edition and change is checked again at navigation. The browser distinguishes a withdrawn mark from a live association. [metamorphosis/chrysalis-i/mutable/relationship-citation.mjs, lines 61–77](https://github.com/argimenes/mutable-os/blob/67bbd0488392fa6abcf7b0918a4a88b04228d896/metamorphosis/chrysalis-i/mutable/relationship-citation.mjs#L61-L77)

```javascript
  function showWitnesses(target) {
    if (lifetime.aborted || target !== selected) return;
    detail.querySelector('[aria-label="Relationship citations in this edition"]')?.remove();
    const group = el('section');
    group.setAttribute('aria-label', 'Relationship citations in this edition');
    try {
      const { rows, more } = source.relationshipWitnesses(target);
      if (!rows.length) group.append(el('p', '', 'No current citations in this edition'));
      for (const row of rows) group.append(action('Open citation ' + row.property + ' · ' + row.block, () => {
        try { source.navigateRelationshipWitness(row); }
        catch (error) { status.textContent = error.message; }
      }));
      if (more) group.append(el('p', '', 'Showing the first 32 extents in this edition'));
    } catch (error) { group.append(el('p', '', error.message)); }
    detail.append(group);
  }
  async function page(requestedOffset) {
```

## Record family and commit delivery

Notices refresh the catalogue within its family. Entity form refresh is scoped to Entities. The timed browser witness and the deterministic presenter discriminator show why the distinction matters. [metamorphosis/chrysalis-i/mutable/cardex.mjs, lines 375–391](https://github.com/argimenes/mutable-os/blob/67bbd0488392fa6abcf7b0918a4a88b04228d896/metamorphosis/chrysalis-i/mutable/cardex.mjs#L375-L391)

```javascript
  observeKnowledgeCommits(reader, event => {
    if (event.kind !== kind) return;
    const sameId = form?.id === (event.target?.id ?? event.id);
    if (sameId && (form.target || event.target)) {
      const inspected = form.target;
      const incoming = event.target;
      if (!inspected || !incoming || inspected.cabinet !== incoming.cabinet ||
          inspected.namespace !== incoming.namespace || inspected.family !== incoming.family ||
          inspected.id !== incoming.id) return;
    }
    refresh();
    // Entity notices can invalidate an editable Entity form. A Claim notice
    // refreshes discovery and leaves the Claim inspection and draft in their family.
    if (kind === 'entities' && entityWriter && sameId && !busy && !attempt) {
      if (form.dirty) notice.textContent = 'Entity changed. Reopen it before applying edits.';
      else return inspectRecord('entities', event.target ?? event.id);
    }
```

## Glossary

- [Qualification](../../../ontology/glossary.md#term-qualification) — evidence for a stated outcome.
- [Lease](../../../ontology/glossary.md#term-lease) — revocable access to a resident resource.
- [Assembly](../../../ontology/glossary.md#term-assembly) — one native structural change with its history.
