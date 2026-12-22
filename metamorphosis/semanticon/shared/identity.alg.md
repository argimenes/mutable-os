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

## Glossary

- [Block](../../ontology/glossary.md#concept-block) — independently meaningful compositional unit.
- [Document](../../ontology/glossary.md#concept-document) — identifiable logical container constituted by a DocumentBlock.
- [Cabinet](../../ontology/glossary.md#concept-cabinet) — independently governed local storage scope.
