# Executable specimens

Each excerpt is taken from executable revision `0bdecd10283e5bbc191ef2c6345cfbcd57666a6e`. The line addresses refer to that revision. Compare the historical S32–S37 witnesses before treating a similar spelling as evidence of a similar meaning. [Historical specimens](../semantic-audit-i/specimens.md)

## Native witness creation

The Edition writer stores a qualified Claim target as a native range. The Cabinet Graph receipt is already established before this authoring action. [Source](https://github.com/argimenes/mutable-os/blob/0bdecd10283e5bbc191ef2c6345cfbcd57666a6e/metamorphosis/chrysalis-i/extensions/edition-context.mts#L267-L274)

```typescript
          /* <site id="realignment.cite-independent-claim" contributes="assertion:RealignmentIndependentDomainExistence"/> */
          lease.semantics.dispatch({
            kind: 'createProperty', owner: { kind: 'document' }, type: editionProperties.claimReference,
            value: { ...target }, segments: [{ block, anchor: { kind: 'range', start, end } }],
          }, rev, authoring);
          restoreRevision = lease.revision;
        } : undefined,
        citeRelationship: source.authoring && sourceEvidence ? (target, lifetime, property) => {
```

## Conjunctive role inquiry

Each named incidence has its own set membership predicate. The canonical Claim GUID is tested against that set. [Source](https://github.com/argimenes/mutable-os/blob/0bdecd10283e5bbc191ef2c6345cfbcd57666a6e/src/knowledge-sqlite/semantics.mjs#L196-L203)

```javascript
   // An exact Entity predicate can begin at its incidence index instead
   // of enumerating unrelated Claims. Each predicate keeps its own role.
   if (t === 'Claim' && own(row, 'entityGuid'))
    where.push(`r.guid IN (SELECT x.${parent} FROM ${child} x WHERE ${terms.join(' AND ')})`);
   else where.push(`EXISTS(SELECT 1 FROM ${child} x WHERE ${[`x.${parent}=r.guid`, ...terms].join(' AND ')})`);
  }
 }
 if(t==='DataPoint'&&request.dataSetGuids!==undefined){
```

## Exact imported association roles

The Cabinet verifies both the preserved import and its live directional memberships before returning a legacy assertion. [Source](https://github.com/argimenes/mutable-os/blob/0bdecd10283e5bbc191ef2c6345cfbcd57666a6e/metamorphosis/chrysalis-i/host/cabinet-semantic-read.mjs#L107-L121)

```javascript
  const endpointRoles = new Set();
  for (const incidence of incidences) {
    const imported = JSON.parse(incidence.attributes)?.legacyImport;
    const dominant = incidence.typename === 'dominant-in';
    if (imported?.rule !== 'RelationAssertion-incidence-preservation-v1' ||
        imported.snapshot !== evidence.snapshot || !imported.sourceRecords?.some(source =>
          source.file === 'graph/edges/agent_is_related_metarelation.json' &&
          source.record?.MetaRelation?.Guid === id && source.record.Agent?.Guid === incidence.sourceEntityGuid &&
          source.record.Relation?.IsDominant === dominant)) return { status: 'unqualified' };
    endpointRoles.add(JSON.stringify([incidence.sourceEntityGuid, dominant]));
  }
  for (const source of connections)
    if (source.MetaRelation?.Guid !== id ||
        !endpointRoles.delete(JSON.stringify([source.Agent?.Guid, source.Relation?.IsDominant])))
      return { status: 'unqualified' };
```

## Reversible native placement

The receiving writer creates a placement containing the scoped source address and owns native history. [Source](https://github.com/argimenes/mutable-os/blob/0bdecd10283e5bbc191ef2c6345cfbcd57666a6e/metamorphosis/chrysalis-i/extensions/block-binding.mts#L57-L64)

```typescript
      if (source.owner === state.root.owner) throw Error('Choose the source in another Document.');
      return {
        kind: 'assemble',
        create: [{ id, type: blockBindingType, settings: source }],
        place: [{ child: id, parent: state.root.id, role: 'content',
          index: state.targets(state.root, 'content').length }],
      };
    },
```

## Source-only presentation

The receiving renderer mounts the source lease in a new occurrence, so content shares authority while each renderer owns input and geometry. [Source](https://github.com/argimenes/mutable-os/blob/0bdecd10283e5bbc191ef2c6345cfbcd57666a6e/metamorphosis/chrysalis-i/extensions/edition.mts#L350-L357)

```typescript
    port.onClose(context.blockBinding.observe(address, (source, root) => {
      const borrowing = mountEditionOccurrence(source, body, {
        ...context, root, blockBinding: undefined, savedReferenceSource: undefined,
      });
      status.textContent = 'Bound Block';
      return borrowing.close;
    }, unavailable));
  });
```

## Scoped generated inquiry

The generated instrument wires two role-specific reads to an admitted Graph port and closes them with the instrument. [Source](https://github.com/argimenes/mutable-os/blob/0bdecd10283e5bbc191ef2c6345cfbcd57666a6e/metamorphosis/chrysalis-i/experiments/semantex-i/ClaimInquiry.generated.tsx#L13-L19)

```tsx
export function bindClaimInquiryReads(context: DeclarationContext) {
  observeKnowledgeChanges(context.ports.knowledgeReader, context.controller.knowledgeChanged, context.signal);
  const read1 = readClaimPage(context.ports.claimReader, context.controller.queryIntent, context.signal);
  const read2 = readClaimInspection(context.ports.claimReader, context.controller.inspectionIntent, context.signal);
  return { page: read1, inspection: read2 };
}

```

## Glossary

- [Cabinet](../../ontology/glossary.md#concept-cabinet) — qualified local authority for Graph records and native files.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — independently mounted presentation.
- [Text gap](../../ontology/glossary.md#term-text-gap) — a boundary between scalars within one Text Block.
