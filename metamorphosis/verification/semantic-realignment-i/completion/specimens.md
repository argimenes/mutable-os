# Exact completion specimens

Verbatim excerpts from executable `905e659f2d777c0384ed76846fcef4c5c1245e86`. The included observations describe the scope of each excerpt. Runtime evidence is separately qualified. [Qualification](qualification.md)

## A. Final receiving admission

Stages authored Standoff with topology under one receiver revision. The second excerpt shows the final permission check and shared publication. These excerpts do not qualify the source copy profile. [Exact source](https://github.com/argimenes/mutable-os/blob/905e659f2d777c0384ed76846fcef4c5c1245e86/metamorphosis/chrysalis-i/core/document.ts#L650-L658)

```javascript
  ) {
    return this.#atRevision(revision, () => {
      const captured = this.#captureOrigin(origin);
      const truncate = prepareTruncation?.();
      if (truncate && prepareAuthoredStandoff) throw Error('Cannot seed authored Standoff during a split');
      const relationship = prepareRelationshipEdit();
      const authored = relationship && prepareAuthoredStandoff?.();
      let edit: Edit | undefined = authored && relationship ? { ...authored, relationship } : undefined;
      let prepared: PlannedTextEdit['prepared'] | undefined;
```

## A. Receiving publication

The final admission check precedes installation and publication. The native assembly witness exercises actual history. [Exact source](https://github.com/argimenes/mutable-os/blob/905e659f2d777c0384ed76846fcef4c5c1245e86/metamorphosis/chrysalis-i/core/document.ts#L680-L685)

```javascript
      }
      validateAdmission?.();
      if (relationship)
        this.#installAndPublishEdit(edit ?? { relationship }, 'move', prepared, captured);
      return { revision: this.#revision, changed: !!relationship };
    });
```

## B. Exact source candidates

Verifies Cabinet and receiver, then uses known candidate locations and exact owner/Block admission. The returned lease has its own retirement callback. The resolver separately denies all native writer commands. [Exact source](https://github.com/argimenes/mutable-os/blob/905e659f2d777c0384ed76846fcef4c5c1245e86/metamorphosis/chrysalis-i/mutable/resources.mts#L59-L83)

```javascript
  async function borrowBlockSource(receiver: ResourceClient, source: BlockBindingAddress, lifetime: AbortSignal) {
    const cabinet = cabinets.current;
    const activation = cabinets.knowledgeActivation;
    if (!cabinet || !activation || !clients.has(receiver) || receiver.blockBindingScope !== source.scope ||
      receiver.lease.owner === source.owner) throw Error('Source belongs to a different Cabinet or Document scope');
    const signal = AbortSignal.any([lifetime, activation.signal]);
    signal.throwIfAborted();
    const ref = { owner: source.owner, id: source.block };
    const resident = cabinet.resolver.currentResidentLocation(source.owner);
    const hints = resident ? [resident] : [...new Set([
      ...cabinet.workspace.routes.filter(route => route.document.owner === source.owner).map(route => route.key),
      source.hint,
    ].filter((key): key is string => typeof key === 'string'))];
    if (!hints.length) throw Error('Source location unavailable');
    for (const key of hints) {
      try {
        const lease = await cabinet.resolver.openReadOnlyResource(key, ref, signal);
        if (signal.aborted || !clients.has(receiver)) {
          lease.close();
          throw Error('Source request retired');
        }
        const retire = () => lease.close();
        signal.addEventListener('abort', retire, { once: true });
        lease.onClose(() => signal.removeEventListener('abort', retire));
        return lease;
```

## C. Verified passage and existing receipt

A new evidence-bearing write rechecks authority and its saved source. An equivalent prior operation uses the canonical receipt. The excerpt leaves validation of quotation coordinates to the file verifier. [Exact source](https://github.com/argimenes/mutable-os/blob/905e659f2d777c0384ed76846fcef4c5c1245e86/metamorphosis/chrysalis-i/host/cabinet-knowledge.mjs#L192-L215)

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
```

## C. Canonical evidence mutation

An amendment addresses a distinct evidence row of this Claim. The aggregate write uses the same ledger transaction as the Claim and its incidences. This operation does not rewrite the independent Document. [Exact source](https://github.com/argimenes/mutable-os/blob/905e659f2d777c0384ed76846fcef4c5c1245e86/src/knowledge-sqlite/semantics.mjs#L262-L280)

```javascript
 if (!Array.isArray(evidenceEdits) || evidenceEdits.length > 12) throw Error('Claim evidence amendment limit exceeded');
 const amended = new Set();
 for (const edit of evidenceEdits) {
  const old = read(db, 'ClaimEvidence', guid(edit.guid));
  if (amended.has(edit.guid) || (edit.op === 'add' ? !!old : old?.claimGuid !== id))
   throw Error('Evidence amendment must address one distinct record of this Claim');
  amended.add(edit.guid);
  write(db, ctx, 'ClaimEvidence', { ...edit, claimGuid: id }, { aggregate: true });
 }
 return header;
}

export const semanticMutation=r=>r?.op==='identity-commit'||r?.op==='batch'||r?.op==='commit-claim'||['create','add','update','remove'].includes(r?.op);
/** Typed canonical operations; shared transaction ledger owns audit and revisions. */
export function canonicalSemantics(db,ledger,request,check=()=>{},declaredActor){
 check();if(!request||typeof request!=='object'||Buffer.byteLength(JSON.stringify(request))>32768)throw Error('Semantic request budget exceeded');
 if(['identity-preview','identity-commit'].includes(request.op))return resolveDocumentEntity(db,ledger,request,check);
 if(semanticMutation(request))return ledger.mutate(request,ctx=>{
  if(request.op==='commit-claim')return commitClaimDraft(db,ctx,request);
```

## C. Exact witness navigation

Re-resolves the segment, header, exact association and mounted surface before selecting current scalar gaps. This is an explicitly borrowed Edition scope. [Exact source](https://github.com/argimenes/mutable-os/blob/905e659f2d777c0384ed76846fcef4c5c1245e86/metamorphosis/chrysalis-i/extensions/edition-context.mts#L232-L242)

```javascript
      navigateRelationshipWitness(witness) {
        source.signal.throwIfAborted();
        const found = lease.semantics.segment(witness.segment);
        if (witness.document !== lease.owner || found?.header.id !== witness.property ||
            found.header.type !== editionProperties.relationshipReference ||
            !citesAssociation(found.header.value, witness.association)) throw Error('Relationship citation is no longer present.');
        const surface = surfaces.get(found.segment.block);
        if (!surface) throw Error('The cited passage is no longer presented.');
        const { anchor } = found.segment;
        surface.restore(anchor.kind === 'range' ? anchor.start : anchor.at, anchor.kind === 'range' ? anchor.end : anchor.at);
      },
```

## D. Generated authoring admission

The opt-in controller receives and validates scoped native ports. The generated view supplies a draft and gestures. The four separate execution paths are recorded in the laboratory result. [Exact source](https://github.com/argimenes/mutable-os/blob/905e659f2d777c0384ed76846fcef4c5c1245e86/metamorphosis/chrysalis-i/experiments/semantex-i/claim-authoring-view.tsx#L25-L37)

```javascript
export function realignmentClaimAuthoringDefinition(): ApplicationDefinition {
  const uncertain = new Map<string, { change: ClaimDraftCommit; origin: string | undefined }>();
  return {
    key: experimentalClaimAuthoring, icon: 'cardex', title: 'Claim Authoring · Semantex',
    handles: [experimentalClaimAuthoring], persistent: false,
    start(context, input) {
      const writer = context.service(graphClaimWrite) as ClaimWriter | undefined;
      const reader = context.service(graphRead) as KnowledgeReader | undefined;
      if (!writer || !reader?.inspect) throw Error('Claim authoring and inspection grants required.');
      return mountDraft(context, writer, reader, uncertain, input.argument);
    },
  };
}
```

## Glossary

- [Standoff Property](../../../ontology/glossary.md#concept-standoff-property) — one authored property with independent identity and extents.
- [Lease](../../../ontology/glossary.md#term-lease) — an actor or caller’s scoped resource access.
- [Text gap](../../../ontology/glossary.md#term-text-gap) — a boundary measured in Unicode scalars from the beginning of the native Text Block.
