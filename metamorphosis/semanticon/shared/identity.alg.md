# Qualified native identity · Algorithmica

Candidate shared expression, governed by [OwnerQualifiedIdentity](../../semantica/entities.xml#OwnerQualifiedIdentity), [DocumentIdentity](../../semantica/entities.xml#DocumentIdentity) and [domain foundations](../../ontology/domain-foundations.md#1-document-block-and-composition). The same qualified Block reference allows a native writer to address its constituent, a text consumer to address its source and a Standoff Segment to address that text. Each remains subject to the actual applicable authority.

<a id="qualified-native-identity"></a>
## Qualified native identity

~~~algorithmica
export opaque type OwnerGuid
opaque type BlockGuid

export type QualifiedBlockIdentity = {
  owner: OwnerGuid | null
  local: BlockGuid
}
~~~

The fields express the existing optional OwnerGUID and local GUID distinction. Null owner identifies an independent Block. Within a Document writer the owner identifies the actual native owner; qualify the constituent's local identity by that owner. Actual equality of these identities does not itself establish source permission, lifetime, parentage, placement, presentation or content equality. A Cabinet remains an independently governed scope in which identities and bindings must be qualified where required.

The [canonical Document identity target](../../semantica/revisions/semanticon-i-native-identity.xml#CanonicalNativeDocumentIdentity) identifies the Document with its root DocumentBlock. The current implementation preserves the admitted actual owner/root pair for supported historical images as recorded in [NativeCanonicalRootCompatibility](../../semantica/revisions/semanticon-i-native-identity.xml#NativeCanonicalRootCompatibility). This is a description of the present transitional realisation, not an enduring compatibility obligation; the approved migrate-or-flag transition remains pending under DW-065. This expression adds no identity allocation, transformation or migration rule. Opaque names and record fields convey conceptual meaning, with representation left to admitted actual implementations.

The Text and Coordinates, Standoff and Authoring and History homes import this expression. Specific coordinate gaps, revisions of a writer and Property/Segment identities belong to their actual capability homes. Imports refer to the existing meaning and are illustrative architectural references with no runtime module loading, grant, inferred inheritance or evaluation effects.

## Authored boundaries and participation

[Approved distinctions](../../verification/document-instantiation-ii/approval-and-handback.smp#Semantic-Discriminators) describe effects. They prescribe no universal API, new schema or cloning implementation.

~~~algorithmica
NewDocument(initial) → new authored identity with initial content
IndependentOpen(saved) → preserve logical and constituent identities
  reconstruct a fresh working instance, local history and opened checkpoint
View(instance, aspect) → project the admitted aspect without intrinsic authority
Transclude(source, receiver) → require explicit eligible participation in that source
  follow the source binding contract under its actual lifetime

Clone(Document or Block Graph S) → independent authored boundary C
  reproduce owned graph under C with new qualified identities
  rebase internal relationships through source → reproduction correspondence
  retain canonical Entity references, never absorb their targets as owned content
  record historical Lineage(C,S) in meaning, leave representation open
  infer no live connection, synchronisation or survival dependency
  external Echo treatment deferred to DW-072
ClonalIndependence(S,C)
  for each (X,Y) in [(S,C),(C,S)]
    mutating or deleting X alone leaves Y unchanged and independently usable
  an unresolved historical source does not invalidate lineage
Synchronisation → propagate only eligible changes within separately admitted scope
  infer neither lineage nor unrestricted authorial authority
~~~

See [source participation](../blocks/source-bindings/behaviour.alg.md), [Window creation](../applications/application-lifecycle/behaviour.alg.md#window-creation) and [working instance choice](../workspace/resource-routes/behaviour.alg.md#admission-and-handoff).

## Glossary

- [Block](../../ontology/glossary.md#concept-block) — independently meaningful compositional unit.
- [Document](../../ontology/glossary.md#concept-document) — identifiable logical container constituted by a DocumentBlock.
- [Cabinet](../../ontology/glossary.md#concept-cabinet) — independently governed local storage scope.
