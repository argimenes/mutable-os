---
id: DOSSIER-INVESTIGATION
model: TRANSITION
status: submitted-for-human-review
directive: constitution/dossier-directive.md
baseline: 1ba76d3c14cf4913fe4e9f90ce17953be4dc6d35
decisions:
  - {id: DOCDEC-01, kind: documentation-convention, status: endorsed-by-human, scope: substantial-architectural-documents, authority: dossier-directive-section-17}
design_intents:
  - {id: DIR-016, kind: research-direction, status: supplied-by-human, subject: authorable-research-environments}
  - {id: DIR-017, kind: research-direction, status: supplied-by-human, subject: semantic-transparency}
  - {id: DIR-018, kind: research-direction, status: supplied-by-human, subject: declarative-portable-composition}
open_questions:
  - {id: Q35, kind: open-question, subject: ownership-and-extraction}
  - {id: Q36, kind: open-question, subject: authored-versus-personal-layout}
  - {id: Q37, kind: open-question, subject: citable-capture-and-disclosure}
  - {id: Q38, kind: open-question, subject: proposal-acceptance-and-recovery}
  - {id: Q39, kind: open-question, subject: native-import-identity}
verification: [DV01, DV02, DV03, DV04, DV05, DV06, DV07, DV08]
---
# Dossier as an authorable research environment · supplementary report

**Submitted for architectural review.** Much of the Atlas's visible structure can be expressed with existing Mutable concepts. Text, tabbed pages, tables, grids, ordered material collections, Portals, Scroll arrangements and Trails already have implementation witnesses. A curator could use this vocabulary to organise the pages of an investigation. The missing capability is the ability to **save the investigation itself** with a continuing identity, authored routes, reusable questions, transparent results and an explicit distinction between shared and private arrangements. Current CARDex still exposes an unavailable Dossier association. [Capability-by-capability comparison](../../atlas/dossier/decomposition.md) · [Current CARDex source](../../../src/features/cardex/details.tsx#L70)

### What the Atlas demonstrates

A reviewer can go from an architectural witness to the relevant line of historical code and keep the citation open beside it. A reader can also filter a maturity table, follow a named relationship, or pin documents for comparison. Those actions change different things. Filtering changes a view, following a link changes an occurrence, pinning changes a local arrangement, and editing a maturity judgement would change the authoritative source. Nine screenshots preserve those distinctions in the running implementation. They also reveal limits worth carrying forward: the overview samples citations, the hierarchy depends on specific Markdown conventions, and the source viewer opens a current file at a cited line without verifying its historical fingerprint. [Design witness and workflow anatomy](../../atlas/dossier/atlas-witness.md) · [Offline screenshot gallery](../../atlas/dossier/captures/index.html)

### What can be recovered, and what needs design

| Recover from existing practice | Generalise an existing proposal | Genuinely new work for Dossier |
|---|---|---|
| Native Blocks and material arrangements; retained external targets; source inspection, scoped search, local semantic authoring and host admission | Shared reference resolution across hosts; compatible query-result projections; declared live or captured results; attributable selective exchange | A revisioned Dossier definition, editable navigation over heterogeneous materials, instrument bindings, authored layout policy, template derivation and explicit acceptance of proposed composition |
| Preserve the distinction between membership, scholarly relationship and visual position | Represent MutaQL independently of a provider; expose units, coverage, parameters, input versions, exclusions and contributors | Make composition, its research methodology and its state of evidence legible after an instrument, source or renderer becomes unavailable |

The class model identifies which objects require durable IDs and which can remain scoped configuration or disposable occurrences. The navigation and lifecycle proposals allow one letter to appear in two routes, survive unpinning and remain interpretable in a shared, captured edition. They also permit a small object study to grow into an Atlas under the same Dossier identity. [Formal passports, relationships and lifecycle](../../specifications/dossier.md) · [Navigation and templates](../../atlas/dossier/authoring.md)

### Three tests of the same architecture

- **Metamorphosis Architecture Atlas.** An overview and two routes lead into documentary, hierarchical and matrix projections. A judgement leads to its witness and source. The maturity vocabulary belongs to this investigation. [Declarative composition A](../../atlas/dossier/compositions.md#architecture)
- **Michelangelo’s Sistine Chapel ceiling.** Image regions, correspondence and two rival attributions share one artwork subject. Temporal uncertainty, iconography and the distinction between place of writing and a place mentioned matter to the question. [Declarative composition B](../../atlas/dossier/compositions.md#sistine)
- **Landucci’s Diary.** An edition-scoped Mention result feeds both table and map. A scholar can inspect the source wording and linguistic layer, then capture a reading that survives reanalysis. [Declarative composition C](../../atlas/dossier/compositions.md#diary)

A template can establish any of these starting points. An assistant can propose a revised route, additional sources or a query using the same vocabulary. The curator can accept a table, defer the map and decline to create suggested Claims. The native-import scenario applies that same discipline to the Markdown Atlas, including explicit anchors, structured metadata, original diagram source, conflicts and unavailable archive references. [Proposal and import workflows](../../atlas/dossier/authoring.md) · [MutaQL and semantic viewer contracts](../../atlas/dossier/instruments.md)

### Review and evidence limits

Human decisions remain on ownership and extraction, portable layout, evidence disclosure, multi-owner acceptance and repeatable import. Progressive materialisation and scoped invalidation can be tested by increasing the number of unopened sources and instruments while holding one active edit fixed. The expected outcome is measurable; Dossier latency and residency remain unmeasured. The declarative examples describe proposed compositions. They supply no historical findings about the artworks or Diary, and no working MutaQL or native Dossier implementation. [Questions Q35–Q39](../open-questions.md#q35) · [Maturity ledger](../entity-coverage.md#dossier) · [Eight verification scenarios](../../verification/dossier-scenarios.md)

**Review trail.** [Complete directive](../../constitution/dossier-directive.md) · [Design intents DIR-016–018](../../constitution/design-intents.md#dir-016) · [Source anchors A95–A101](../../archaeology/reference-anchors/INDEX.md#a95) · [Architectural Witnesses W37–W43](../../archaeology/witnesses.md#w37).

**Document verification.** The supplied directive has all 20 sections. Nine original screenshots opened at 1440 × 940 in the offline gallery. The eight structured study documents and three YAML composition examples parsed successfully. All 80 Metamorphosis Markdown documents were reachable from the project README, with 2,555 local links checked. All five new Mermaid diagrams rendered, as did the other 85 in the corpus. The DV cases describe future acceptance conditions.

## Glossary

- [Dossier](../../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Waypoint / Trail](../../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Witness](../../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Capability](../../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Relationship](../../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
