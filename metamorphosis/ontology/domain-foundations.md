# Mutable: domain foundations and semantic triangulations

**Human architect's conceptual clarifications, 12 December 2026.** Prepared from the discussion with the original Codex/Mutable architect. This is a record of meaning, not a claim about complete current implementation, a schema migration, a new synchronisation contract or a work order for new features. The explanatory wording is a synthesis; the [intellectual history](../history/intellectual-history.md) preserves dated first-person statements. Read with the [Codex Semantic Ontology](codex-semantic-ontology.md), [Text, graph and authority](../specifications/text-graph-authority.md) and [Semantic Triangulation and Architectural Mandate](../constitution/semantic-triangulation.md). If existing text conflicts with these clarifications, expose the specific discrepancy and reconcile the concepts without retroactively falsifying earlier evidence.

## 1. Document, Block and composition

The environment is conceived as a **BlockGraph** (often a BlockTree within one composition), from the Desktop Workspace to an empty ContainerBlock. A Block is a unit of composition with its own content, rendering and behaviour, subject to appropriate contracts. It is not a paragraph, a rectangle or a DOM element by definition. Applications are themselves intended to be Blocks, usually memory-resident. In principle an ApplicationBlock may be serialised or composed inside another Block, including a Document. That conceptual possibility is not an assertion that all such combinations are implemented, safe, admissible under current SDK contracts, or required now.

An ApplicationBlock owns its meaningful Application state and determines which aspects of that state warrant persistence. Its persistent representation must remain independent of incidental runtime machinery and presentation context. [Approved ApplicationBlock state](../verification/anamnesis-ii/workspace-authority-final-consolidation-acceptance.md#approved-applicationblock-state)

A Document is a bounded authored BlockGraph constituted by a DocumentBlock, which is its root Block. The Document's identity is the identity of that DocumentBlock, independent of its title, filename, placement or presentation. The title attribute supplies the human-readable name. A filename identifies one filesystem representation. An empty or memory-only Document is still a Document, and its serialized bytes can live in another suitable medium. Mutable ordinarily saves the authored BlockGraph as JSON in a local file, generally within the Cabinet. Searchable copies of saved constituent Blocks support text search and Entity linking. They supply no authoring authority and do not reconstruct independently authored Graph Knowledge. A valid file Save survives a stale projection, which consumers disclose where relevant. Unavailable Knowledge leaves Document editing and persistence available. Competing filesystem representations retain the existing ambiguity handling.

On 16 December 2026 the Human Architect confirmed [Block Universality](../constitution/principles.md#block-universality) for independently meaningful Document constituents and [Primacy of Local Persistence](../constitution/principles.md#primacy-of-local-persistence) for authored work. A technical constituent uses ordinary Block composition and a scoped access capability. Document Save and index readiness have separate outcomes. The derived index can be rebuilt from native sources. Independently authored Claims, Traits, Relationships, qualifiers and meaningful provenance persist under their respective authorities. They must not be discarded merely because a native source or derived index changes. Their retirement follows their own applicable domain contracts. Preserve independently needed operation/outcome recovery and attribution. The present Audit mechanism remains governed by its current contract; universal comprehensive history is not a governing future requirement. [Independent persistence decision](../verification/exegesis-i/foundational-acceptance.md#independent-persistence-and-store-independence) [Source decision](../verification/native-index-persistence-i/local-persistence-amendment.smp#PrimacyOfLocalPersistence)

### Owner-qualified Identity · 15 December 2026

A Block has a GUID in its logical ownership scope. The optional OwnerGUID and GUID together identify it. A null OwnerGUID denotes an independently identified Block. Logical ownership, immediate structural parentage, presentation context and physical storage are independent. Rearrangement within an owner or transclusion in another context preserves qualified identity. Typed references or native compound addressing can carry the pair without a redundant third field.

The target native representation uses the DocumentBlock identity as the Document identity. Fresh and derived Documents use the new canonical GUID for both stored fields. Historical divergent representations are transitional: the current executable uses the envelope owner externally and the stored owner/root pair to address the root, preserving both on ordinary Save and restoration. The [historically approved compatibility decision](../verification/identity-realignment-i/acceptance.md#approved-decisions) is superseded for target architecture by the [21 December authorial decision](../verification/exegesis-i/foundational-acceptance.md#document-identity-and-supersession). Migrate historical nonconforming representations where intended identity can be established, or flag them where it cannot. Actual migration and retirement of compatibility code await separately authorised design and qualification. Preserve owner qualification and distinct independent references.

Save As creates a new root identity with an explicit `derivedFrom` reference to its source Document. Constituent GUIDs can survive within the new owner's scope. Only recognised internal references are requalified. The title, external and Entity references, and valid media references survive. Derivation records provenance. Shared mutation, synchronisation and succession require independent authority. [Construction commission](../verification/context-menu-i-construction/commission.smp) · [Accepted compatibility assessment](../verification/context-menu-i-construction/identity.md)

### Identity, presentation and descent

[Authorial decision](../verification/document-instantiation-ii/approval-and-handback.smp#Bank-Semantic-Decisions) · [Operational distinctions](../semanticon/shared/identity.alg.md#authored-boundaries-and-participation)

A [Window](glossary.md#concept-window) has a presentation lifetime under its host. A View projects an aspect of an actual instance. A split pane can present the same editor without an Application launch. Two independent Opens can present distinct editors of the same Document. Neither a View nor a Window grants authorial permission.

A [Clone](glossary.md#concept-clone) reproduces the owned graph of a Document or Block Graph within a new authored boundary. Rebase internal relationships into that boundary. References to canonical Entities continue to identify those Entities. [Lineage](glossary.md#concept-lineage) can identify an earlier progenitor after its deletion. The illustrative name `clonedFromDocumentId` prescribes no stored field, audit history or tombstone. Existing Save As keeps its own contract. [Synchronisation](glossary.md#concept-synchronisation) requires independently admitted propagation. External Echo treatment awaits [DW-072](../semantica/deferred.md#dw-072-clone-echo).

Wrapping supplies a new context and potentially capabilities. An ImageBlock wrapped in a DocumentBlock retains its image content and can gain Document capabilities through composition (such as surfaces, if supported). The architect's analogy is an item wrapped as a gift: the role derives from the intention, not merely the wrapper. This is a conceptual description, not an instruction to implement surfaces or serialise Applications.

Block Properties express a mark of intention without necessarily changing the underlying Block's type. For example, heading treatment should normally be a qualification of a TextBlock, not a compulsory transmutation into a new fundamental type. A genuine transmutation or conversion can materially change a Block's constitution while retaining equivalent text or semantic content. Do not confuse content equivalence with identity in all respects.

### Identity and the meaning of sameness

The architect rejects an undifferentiated, binary concept of sameness. Content, identifier, origin, context, declared intention and a binding can each establish different relationships. A moved or duplicated Block can have the same content, and a move may retain an identifier, while possessing characteristics specific to its new context. An identifier does not establish sameness in every respect. Duplication is not transclusion.

A transclusion is intentionally a **bound image** of a source Block (progenitor). Its contextual characteristics such as position, size and shape may be distinct. Its binding is meaningful and is not established by identical content or shared identifiers alone. The architect has not stipulated a universal GUID allocation rule for all transformations, or a universal sync protocol here. Existing Block-level binding decisions retain their scope; do not infer shared Cells or a new global identity calculus.

An author's intentional division of a TextBlock into two Blocks creates two distinct logical Blocks; the two pieces may initially be adjacent. A presentation engine that shows one logical TextBlock over multiple pages or visual containers has not thereby created two logical Blocks. The topology of representation need not be the topology of composition.

### Cell and character positions

A Cell abstracts one logical character occurrence. Ordinary Standoff addressing refers to default Unicode extended grapheme clusters and the gaps between them within the target text. Consumers can use these positions without resolving the text's encoding. A specialised annotation can use finer addressing through an explicitly authorised contract. A materialised Cell's identity belongs to its projection lifetime. Authored anchors and mark identities survive reopening independently of those objects.

The Chrysalis [scalar Cell projection](glossary.md#term-cell), writer and native wire retain their scalar units. The ordinary character-facing view derives exact images against one live Block revision. A stored endpoint inside a character has no exact ordinary image. Preserve the source anchor, its affinity and the mark's identity through edits, history and Save. Inspection, supported value edits and removal remain available. Retargeting requires an explicit eligible destination. [Cell Semantics II acceptance](../decisions/register.md#cell-semantics-ii-acceptance) · [Character-facing SDK](../chrysalis-i/sdk/character-standoff.ts)

## 2. Standoff: the same mark in two different worlds

A Standoff Property is **external markup anchored by reference and not by content hierarchy**. It is a mark on a text run carrying an intention, which may or may not be visualised. Stylistic, semantic and temporary uses share this fundamental nature. Overlap is possible because the marks do not live inside the text run. An author's bold mark and an Entity reference have equal structural legitimacy as marks; the semantic significance of one does not confer higher structural privilege. Two independent Entity reference annotations can coexist even when their interpretations differ. The renderer or an explicitly scoped extension may have its own presentation policy; that policy must not masquerade as a universal epistemic or structural rule.

Externalisation permits a mark to reside outside the run, outside the Document (e.g. as database data), or temporarily in memory. Search highlights and linting marks need not be authored or persisted. Some authored Properties, notably semantic references, have a Document representation and a graph representation as edge-nodes (entity-mention hyper-edges) between TextBlocks and Knowledge records. They are the same mark in two different worlds. This duality does not imply every authored or temporary Property must be a graph node. Actual persistence and index admission policies remain scoped.

The **standoff operation** makes possible the juxtaposition of two planes of knowledge that previously could not readily participate in a single inquiry. Text remains text; data remains data; something new emerges from their conjunction. The graph can direct the researcher to exact textual witnesses, while the textual witness may generate or reshape graph knowledge. The connective tissue itself can become an object of inquiry. Deep integration is not a requirement that one domain subsume the other, or a guarantee that any particular query reveals truth.

## 3. Two sovereign domains

The Document is the source and ultimate sanction of an authored Standoff Property **as a mark**. Its owner governs the mark's authored value and extent. In the usual case, the database representation of the mark itself can be reconstructed from the Document. However, once the edge-node participates in the Graph Domain, it may receive additional edges or other graph knowledge not present in the source. Graph-only enrichment does not have to modify the Document. A rebuild cannot be assumed to reconstruct the independent enrichments. A local-first, document-centric working environment is not an epistemology in which the entire Knowledge Graph is derived from files.

The two domains have their own sovereignty. A user operating in the Graph Domain may mutate data there. Divergence or loss of some integration can result; the architect has not demanded that such changes automatically round-trip to the authored mark, or that consistency be globally enforced. Do not invent cross-store transactions, bidirectional sync, conflict resolution, a specialised provenance ledger, or a deletion policy from this distinction. Preserve actual accepted persistence and correctness contracts. In particular, distinguish genuinely rebuildable projections from canonical graph-only information.

Entity references are analogous to hyperlinks, not database foreign keys imposed upon authored Documents. At creation or explicit reassignment, store the chosen Entity identity faithfully. The referenced Entity is in the applicable workspace/Knowledge context; its datastore may be relational or graph-based. A missing or retired target does not invalidate the Document, block Save, or author a change. An available diagnostic can report the absence or unavailability without rewriting authored information. Valid canonical database constraints within a single persistence authority are not prohibited. Graph-side mutation does not grant Document authoring authority.

### Principle of Independent Semantic Survival

On 13 December 2026 the architect confirmed that a Claim, Trait, Relationship, explicit ClaimEvidence or independently authored Graph association keeps its Graph identity and lifecycle even when it originates from a selection. Withdrawal of the last mark, removal of a Document and projection rebuild may withdraw reconstructable occurrence data. These operations preserve independent Graph Knowledge, including the identity and independently owned associations of an enriched graph-side representation of the mark.

The Document governs whether an authored occurrence is current. A Graph-owned historical quotation or enriched representation can survive a withdrawn or unresolved association. Current occurrence navigation requires an admitted exact authored mark. Unavailable or uninspected sources leave current location uncertain. Only a separate authorised Graph operation may withdraw Graph-owned information. If the available projection maintenance cannot preserve independent enrichment, the destructive cleanup is refused at its own boundary and ordinary Document mutation and Save continue. [Semantic Realignment I](../semantica/revisions/semantic-realignment-i.xml)

## 4. Facta, Claims, Traits and the nature of knowledge

The original Codex began with n-ary facta, not with a text editor. A Claim is fundamentally a **statement** (factum), whether true, mistaken, disputed, believed, deliberately false, fictional or otherwise. It is not a proposition admitted only after objective verification. Once created in the Knowledge Graph it is graph knowledge in its own right, whether it originated in a passage or was authored directly in the graph interface. Documentary witnesses may be linked through Standoff Properties for transparency, navigation and discovery; they are not a general precondition of a Claim's existence. Neither a Claim's existence nor its association with a witness establishes its truth.

Knowledge may be conceived as a view of the field of facta: a consensus, a minority interpretation, a study of historical beliefs, or another meaningful reading. The system is not required to adjudicate truth, consensus or logical consistency in order to preserve statements. A lie can be historically illuminating, but labelling a statement a deliberate lie is itself an interpretation, not automatic ground truth. Avoid compulsory epistemic filters that discard or prevent recording the very material a researcher may later wish to understand. This is epistemic hospitality, not a claim that all assertions are equally credible.

N-ary Claims enable Entities to perform roles in relation to a statement: subject, object, attributed historical source, contextual participant, and so forth. Temporal and other context can be expressed using the established Claim and qualifier model. A triple is a useful special case, not a compulsory limit on the domain. Role-bearing participants must be distinguished from authoring Actors. Do not make rich attribution, evidence, certainty or contextual roles universally mandatory; preserve the already established structural requirements and actual admission rules rather than inventing new ones.

A Trait is a kind of Claim that characterises a subject through a characteristic Concept, not necessarily an intrinsic taxonomic fact. Consider the illustrative case of Landucci describing the Venetians as untrustworthy. What matters to a researcher may be what Landucci thought or expressed in Florence at that moment, not whether the judgement was objectively true. The graph can capture the attributed characteristic and useful context; a researcher's recording or interpretation is distinguishable from the historical speaker. The point is the intellectual freedom to explore such characterisations and their contexts, not an obligation to require formal provenance for every casual Trait. An ordinary user can call a book beautiful without identifying a historical source or citing evidence.

### Resolved authorial decisions · 22 December 2026

<a id="fq1-statement-and-witness-identity"></a>

**FQ1 · Statement and witness identity**

An author may deliberately associate independently identified documentary witnesses with the same identified Claim, or author distinct Claims expressing equivalent propositional content. Statement identity, intended attribution and association are independently authorial. Equivalence of expression or witness content alone supplies neither Claim identity nor permission to merge, duplicate, relink or retire independently authored records. Preserve each independently authored witness association and statement under its applicable authority.

[Approved FQ1](../verification/exegesis-i/facta-and-knowledge/acceptance.md#fq1-statement-and-witness-identity) · [StatementAndTraitEpistemicHospitality](../semanticon/knowledge/facta-and-roles/contract.xml#StatementAndTraitEpistemicHospitality) · [RealignmentClaimTraitAuthorship](../semanticon/knowledge/facta-and-roles/contract.xml#RealignmentClaimTraitAuthorship)

<a id="fq2-typename-and-characterisation"></a>

**FQ2 · Typename and contextual characterisation**

An Entity's explicitly chosen typename may express descriptive classification or an independently established structural kind required by an admitted capability. Where no applicable structural contract requires a typename, characterisation may be expressed through optional role-bearing statements without mandating intrinsic classification. A Trait remains an independently identified Claim with its intended characteristic, subject and optional context. Neither typename nor contextual Trait alone entails the other or an automatic Entity type change. Preserve existing meaningful typenames, applicable role admission and the author's intentional classification choices.

[Approved FQ2](../verification/exegesis-i/facta-and-knowledge/acceptance.md#fq2-typename-and-characterisation) · [StatementAndTraitEpistemicHospitality](../semanticon/knowledge/facta-and-roles/contract.xml#StatementAndTraitEpistemicHospitality) · [RealignmentClaimTraitAuthorship](../semanticon/knowledge/facta-and-roles/contract.xml#RealignmentClaimTraitAuthorship)

## 5. From scholarly apparatus to citizen annotation

Codex's scholarly capabilities, including use in the Hildegard von Bingen Letters Project at Mainz, evolved into personal knowledge management. Mutable retains scholarly expressiveness without making scholarship compulsory. A person may simply make a mark or organise knowledge meaningful to them. They may enrich it later, or never do so. It is not an incomplete act merely because more formal semantic articulation was possible.

Standoff enables interpretive plurality across different people, human and machine services, and the same person over time. The author's expression and the reader's mark can retain their own voices. Lightweight attribution supports this (see the [2021 historical statement](../history/intellectual-history.md#witness-2021-06-22)). This is not an instruction to add real-time collaboration, permissions infrastructure, version history, replayable approvals, or an archival standard. Such proposals require mandate. Native permissions and attribution guarantees already agreed are not waived.

The democratic claim concerns the removal of compulsory content hierarchy as a precondition of expressing a mark. Hierarchies, classifications, typed data, linear forms and formal scholarly methods remain useful when chosen or appropriate. Standoff does not by itself guarantee equal access or eliminate presentation conflicts. The freedom to interpret should not depend on conforming to a prior interpretation. Software should make sophisticated thinking possible without making sophistication compulsory, and the environment should feel delightful, not merely correct.

## 6. Conceptual regression questions

These are a small set of discriminating questions to revisit when relevant. They are not a compulsory form or a new automated suite. The agreed answers guide future Semantica, design and proportionate qualification of actual affected features.

| Question | Architect-confirmed meaning / consequence |
|---|---|
| Is a memory-resident empty Document a Document? | Yes; identifiable logical container, not content or file. |
| Must an ImageBlock be converted to become a Document? | No; wrapping with a DocumentBlock confers the context. |
| Does a heading necessarily require changing the Block's typename? | No; Block Properties express intent. |
| Does paginating a paragraph create two logical Blocks? | No; presentation division differs from deliberate authorial division. |
| Does identical content or an identifier alone establish a transclusion? | No; the source binding is intentional, with contextual characteristics. |
| May two different Entity annotations overlap the same text? | Yes; structural coexistence is independent of intellectual agreement. |
| Must the Document validate all Entity targets to save? | No; capture intended identity faithfully; preserve independent Document operations. |
| Must graph-only enrichment change the Document? | No; graph knowledge can remain in its own domain. |
| Can every graph record be rebuilt from Documents? | No; distinguish reconstructable mark representations from independent graph knowledge. |
| Can a Claim be made directly in the graph without a text witness? | Yes; it is sovereign graph knowledge. |
| Should contradictory or fictional statements be rejected because they are not true? | No; they can be studied as statements. |
| Must a casual Trait include historical attribution and evidence? | No; rich scholarly expression is optional. |
| Does simple contributor attribution require archival provenance and replay infrastructure? | No; substantial inferred obligations require the human architect's mandate. |

### Unresolved questions; do not silently decide

- Exact identifier continuity, merge, conversion and binding semantics across all Block transformations are not yet specified by this conceptual discussion.
- Where a graph edit intentionally breaks alignment with an authored mark, what particular UI diagnostics, repair paths or workflows should be offered? Clarify only when a concrete use case calls for it.

## Glossary

[Document](glossary.md#concept-document), [Block](glossary.md#concept-block), [Container](glossary.md#concept-container), [Standoff Property](glossary.md#concept-standoff-property), [Entity / Mention](glossary.md#concept-entity), [Claim](glossary.md#concept-claim), [Trait](glossary.md#concept-trait), [Relationship](glossary.md#concept-relationship), [Application](glossary.md#concept-application) retain their existing stable anchors. Factum (plural facta) here means a statement as something made, not an assertion certified as true. BlockGraph describes the broad compositional environment, not the semantic Knowledge Graph. A bound image is the architect's description of an intentionally linked transclusion. Sovereignty means the domains maintain their own governing authority, not that their meaningful interfaces cease to matter.
