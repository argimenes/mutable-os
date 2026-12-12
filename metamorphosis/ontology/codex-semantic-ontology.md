# Codex Semantic Ontology

This ontology governs the meaning of authored Codex and Mutable information. The [confirmed domain foundations](domain-foundations.md) explain its conceptual boundaries and unresolved policies. The [architectural ontology](resource-model.md) describes software ownership and runtime roles. [Semantica](../constitution/semantica.md) records software obligations and evidence.

## Authoritative meanings

The original Codex author confirmed the Entity-reference operation in the Emergence II-B Final brief. Selecting an Entity and storing its GUID in an Entity-reference Standoff Property intentionally associates the anchored passage with that Entity. Multiple annotations may name the same Entity. A document containing a missing or retired reference remains ordinary authored content under the same authority for text, Properties, structure, Undo, Redo and Save. The Document provides the authored identity and extents. Knowledge supplies the current referent and its descriptive fields. [Disposition](../decisions/register.md) · [Referential independence](../constitution/principles.md#authority-and-coordination)

| Domain term | Meaning |
| --- | --- |
| Entity | An independently identified Knowledge record, such as a person, place or Concept. Its GUID survives descriptive changes. |
| Entity reference | An authored Property carrying an Entity identity and one or more applicable passage extents. Text, placement, anchor and rendering have their own responsibilities. |
| Concept | An identified Entity for a concept or characteristic. In the migrated graph its typename is `Concept`. A string label is descriptive data. |
| Claim | An independently authored statement, or factum. A Claim can be made directly in the graph and can express disputed, mistaken or fictional material. N-ary participation can express named roles. Evidence and scholarly context are optional. Qualifiers can connect the Claim to additional Concepts or Time records under the applicable structural contract. |
| Trait | A Claim characterising a subject through an independently identified Concept. A Trait can express an ordinary judgement or a historically situated characterisation. Formal attribution and a taxonomic hierarchy are optional. |
| Relationship | A typed association with directed Entity endpoints. |
| Document | An identifiable logical container constituted as a DocumentBlock. It can be empty or in memory. A Knowledge reference contributes meaning while the Document retains its own authority. |
| Actor | A participant in authoring or operations. `ClaimParticipant.entityGuid` identifies the Entity discussed in a Claim. Audit Actor fields identify participation in creating or changing records. |

## Verified representation and sources

The historical Speedy reader stores the Entity search result's `Value` in the Property. The renderer reads the Property independently to draw purple underlines. The server's summariser reads those annotations and indexes the stored target IDs. The older original Trait editor records `Subject.Target.Guid`, `AccordingTo.Target.Guid`, `Trait.Target.Guid` and optional `Time.Target.Guid`. Actual graph exports use `acted_in_claim` with roles such as `Subject`, `Object` and `AccordingTo`, `type_of_claim` for classified Concepts, and `claim_at_time` for time. The witness Trait in the Landucci import uses `Subject`, `AccordingTo` and a `type-of` qualifier displayed as **Characteristic**. [Original selection](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/components/search-entities.tsx#L64-L69) · [Original annotation definitions](https://github.com/argimenes/speedy-ts/blob/5cb144cb2052cfde64ead65eff5f20b974906168/src/blocks/standoff-editor-block.ts#L350-L442) · [Original Trait editor](../../src/library/original/parts/trait-add.js#L95) · [Historical Trait witness](../verification/persistence-iia/report.md)

| Original representation | Canonical interpretation and Mutable representation |
| --- | --- |
| Graph `agents` and `concepts` nodes | Their original GUIDs identify `Entity.guid`. Concepts acquire typename `Concept`. Agent types, descriptive values and import provenance remain separate from identity. |
| `codex/entity-reference` | A scalar GUID addresses the local graph's Entity. Media conversion admits `mutable/entity-reference@1`, and the earlier native spelling `legacy/entity-reference@1` remains readable. Scalar GUIDs in either native registration and the structured `mutable/cabinet-knowledge@1` entity target denote the same referent when their GUID and authority agree. The structured value carries explicit Cabinet and family fields for independently portable qualification. |
| `codex/claim-reference` | An imported Claim GUID. The native key is `mutable/claim-reference@1`, with the earlier `legacy/claim-reference@1` alias. The Claim inspector recognises the admitted graph import convention and returns the same canonical `Claim` inspected by CARDex. |
| `codex/trait-reference` | A Trait Claim GUID. The native key is `mutable/trait-reference@1`. The inspector checks the Trait subtype and returns common `Entity` targets for participants and qualifiers. Neither native annotation key owns a separate Entity population. |
| Claim incidences and attached text | Original participant GUIDs become `ClaimParticipant.entityGuid`. `ClaimQualifier.entityGuid` connects identified Concepts and Time. For admitted Claim or Trait annotations, `ClaimEvidence` can retain Document, Block, Property, range and source digest as evidence of a passage. |
| Meta-Relation nodes and incidences | The importer can realise an approved binary directed relation as `Relationship`, preserving both Entity GUIDs. A complex or referenced assertion can remain an identified `RelationAssertion` Entity with directed incidence edges. |
| `codex/document-reference` and `codex/time-reference` | The media converter preserves the payloads under the corresponding `mutable/*-reference@1` keys and accepts earlier `legacy/` spellings. Document and Time targets have separate domain roles. Their navigation scope is independent of this Entity interpretation. |

Source claim and graph paths are corroborated by the original reader, the import mapping and the canonical schema. The historical interpretation register retains a separate saved-Property interpretation and its Actor and operation receipt. A corpus manifest remains useful as migration evidence. A routine Entity lookup uses the recognised annotation vocabulary and the canonical graph. [Import mapping](../../server/legacy-import-mapping.ts#L26) · [Import evidence](../../server/legacy-codex-import.ts#L117) · [Canonical schema](../../src/knowledge-sqlite/migrations/mutable/0002-semantic-knowledge.sql) · [Media registrations](../chrysalis-i/media/legacy-providers.mjs#L19) · [Explicit interpretations](../../src/knowledge-sqlite/migrations/mutable/0014-reference-reconciliation.sql)

## Scope boundaries and open questions

The Document governs its authored Standoff mark, including its value and extent. Where a mark has a graph representation, the Graph Domain can own independent associations to it. Rebuilding saved mark data recovers what the source supplies. The disposition of an enriched graph object after removal of its source mark remains open. [Sovereign domains](domain-foundations.md#3-two-sovereign-domains) · [Text and graph authority](../specifications/text-graph-authority.md)

A scalar Entity GUID is local to the graph in which a reading is situated. Renaming or relocating the file within that graph and converting or adopting its media do not change this meaning. Explicit Cabinet-qualified targets retain their own authority when encountered elsewhere. A scalar value alone carries no cross-Cabinet namespace. Values under an unrecognised external namespace retain their original address until there is an applicable provider.

The original UI exposes additional specialised types such as `codex/meta-relation-reference`. Their interpretation and complete compatibility coverage need their own source analysis. Some original import records are quarantined, missing or retain graph representations that the current editor cannot display. Neither these gaps nor an unavailable graph determine the validity of a supported Document.

## Glossary

- [Property](glossary.md#term-property) — an authored semantic value with identified extents in a Document.
- [Entity](glossary.md#concept-entity) — an independently identified Knowledge object.
- [Cabinet](glossary.md#concept-cabinet) — the authority that scopes the local Knowledge graph and the Document's current storage.
- [Local Actor](glossary.md#concept-local-actor) — a declared participant whose identity may accompany an authorised operation.
