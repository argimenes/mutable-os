# CARDex Standoff I Semantic Inspection

These excerpts are verbatim from a357c23159adfea00a0e1219d3c993b84d3da0a6. See the [executed witnesses](README.md) for behaviour and scope.

## Authored identity

The live lease maps a handle through the already admitted wire codec. The lookup does not serialise the Document. [Source](https://github.com/argimenes/mutable-os/blob/a357c23159adfea00a0e1219d3c993b84d3da0a6/metamorphosis/chrysalis-i/application/lease.mts#L171-L178)

```javascript
    authoredId(handle) {
      requireLiveLease();
      if (resident.authority.semantics.property(handle)) return resident.wire!.standoffId(handle);
    },
    handleForAuthoredId(id) {
      requireLiveLease();
      const handle = resident.wire!.standoffHandle(id);
      if (handle !== undefined && resident.authority.semantics.property(handle)) return handle;
```

## Exact live navigation

Navigation re-reads the exact Property and resolves an eligible presented segment. A bound occurrence keeps the source identity. [Source](https://github.com/argimenes/mutable-os/blob/a357c23159adfea00a0e1219d3c993b84d3da0a6/metamorphosis/chrysalis-i/extensions/edition-standoff.mts#L70-L79)

```javascript
    navigate(address, cabinet) {
      const current = resolveLiveSegment(address, cabinet);
      if (!current) {
        const borrowed = matchingBorrow(address, cabinet);
        if (!borrowed) throw Error('The exact mark is not currently presented in this Edition.');
        return borrowed.reader.navigate(address, cabinet);
      }
      const { anchor } = current.segment;
      current.surface.restore(anchor.kind === 'range' ? anchor.start : anchor.at,
        anchor.kind === 'range' ? anchor.end : anchor.at);
```

## Saved source observation

The host checks media and Cabinet identity. Only an admitted saved image can report the exact Property absent. [Source](https://github.com/argimenes/mutable-os/blob/a357c23159adfea00a0e1219d3c993b84d3da0a6/metamorphosis/chrysalis-i/host/cardex-standoff.mjs#L21-L36)

```javascript
  const image = await captureSavedDocumentImage(folder, selection, async bytes => {
    const { report, file } = await interpretDocument(bytes);
    if (report.format !== 'mutable.chrysalis' || report.status !== 'editable')
      throw Error('An editable native Ink image is required');
    return file;
  }, { observeCurrent: !binding });
  const authored = image.decoded.standoff.find(mark => mark.id === property);
  const base = { document: image.document, property, key: image.key, token: image.token,
    verify: image.verifyCurrentSource };
  if (!authored) return { ...base, status: 'withdrawn' };
  const target = qualifyEntityReference(authored.value, cabinet);
  if (authored.type !== editionProperties.entityReference || target?.cabinet !== cabinet)
    throw Error('The persisted Property is outside the admitted Entity-reference profile');
  return { ...base, status: 'verified-saved', entity: target.id };
}

```

## Independent Graph commitment

Enrolment creates one independently identified Graph mark. Enrichment submits a separate ledger change. [Source](https://github.com/argimenes/mutable-os/blob/a357c23159adfea00a0e1219d3c993b84d3da0a6/src/knowledge-sqlite/cardex-standoff.mjs#L144-L160)

```javascript
export function commitCardexStandoff(db, ledger, request, admission) {
  const { check, actor, observation } = admission;
  const result = ledger.mutate(request, context => {
    if (request.kind !== 'enrol') return changeOutgoingRelation(db, context, request);
    const { document, property } = request;
    requireSourceIdentity(document, property);
    if (observation?.status !== 'verified-saved') throw Error('Selected authored Entity reference is unavailable');
    const existing = db.prepare('SELECT guid FROM CardexStandoffMark WHERE documentGuid=? AND propertyId=?')
      .get(document, property);
    if (existing) return { id: existing.guid };
    const id = randomUUID();
    context.change('CardexStandoffMark', id, () =>
      db.prepare('INSERT INTO CardexStandoffMark VALUES (?,?,?,?,?)')
        .run(id, document, property, context.actorGuid, context.now));
    installObservation(db, id, observation);
    return { id };
  }, check, actor);
```

## Derived-only maintenance

The keyed maintenance transaction updates saved membership and fences the file generation. Independently authored rows stay outside that update. [Source](https://github.com/argimenes/mutable-os/blob/a357c23159adfea00a0e1219d3c993b84d3da0a6/src/knowledge-sqlite/cardex-standoff.mjs#L167-L176)

```javascript
export function refreshCardexStandoff(db, id, source, check) {
  return db.transaction(() => {
    check();
    const mark = markById(db, id);
    if (!mark || mark.documentGuid !== source.document || mark.propertyId !== source.property)
      throw Error('Enrolled Standoff source changed');
    installObservation(db, id, source);
    check();
  }).immediate();
}
```

## Glossary

- [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — authored source mark with a durable local identity.
