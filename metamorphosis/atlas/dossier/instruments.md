---
id: DOSSIER-INSTRUMENTS
model: TO-BE
status: proposed-for-review
entities: [DOSSIER, DINSTR, SQUERY, SRESULT, SPROJECTION, SVIEWER, REF]
operations:
  - {id: DO04, intent: evaluate-bound-question, writes: none, returns: SRESULT}
  - {id: DO05, intent: inspect-contribution, writes: none, returns: REF}
relationships: [DR04]
verification: [DV03, DV04, DV06]
---
# A research instrument that can explain its answer

**Proposal.** A Dossier can bind an independently meaningful MutaQL question to a corpus and present its answer through several viewers. The binding is small enough to inspect and exchange. A scholar may edit the question in a form, compose it graphically, write a textual expression or review an AI proposal. These are possible authoring modalities for the same serialisable, database-independent meaning. A backend-specific query or vendor chart configuration would be a poor exchange boundary. This investigation leaves grammar, planner and storage open. [Phase III-B query and viewer passports](../knowledge/research-instruments.md#projection)

If a viewer or query engine disappears, the Dossier retains the authored question, bindings and viewer preference. The availability of a current answer and the availability of a way to draw it are separate facts. [Dossier contraction case](../capability-independence.md#composition)

### The contract from question to evidence

| Boundary | Required meaning | Counterexample |
|---|---|---|
| Definition · SQUERY | Identified question and revision, input roles and types, logical predicates and paths, result grain, grouping and required capabilities. A public name helps a person find it. | Two queries named “Places” may return places mentioned in a letter and birthplaces of people mentioned in it. Their labels do not make them interchangeable. |
| Binding · DINSTR | Reference to a definition, pinned or following revision policy, corpus scope, bound parameter values, viewer choices and refresh policy. Validate required parameters and authority in this workspace. | Two Dossiers bind the same question to an original-language edition and a translation. Reuse the definition and distinguish the evaluations. |
| Evaluation · SRESULT | Execution identity or receipt, bound definition/revision, actual input versions or coverage watermark, evaluation time, effective permissions, row/group identities, units, explicit incomplete or failed outcome and supporting references. | An unavailable provider or partly indexed corpus cannot support an unqualified “zero observations”. Restricted contributors may require redacted evidence and restricted sharing. |
| Presentation · SPROJECTION / SVIEWER | Declare required fields and meaningful actions. Preserve contribution identity in transformations. Each viewer occurrence owns selection, zoom, sort and outstanding requests. | A timeline requires interpretable time, a map requires a typed geographic role and coordinates, and a quantitative comparison requires compatible units. A table can disclose excluded rows in every case. |
| Capture and interpretation | An explicit capture fixes the result, omissions, source versions, method and permitted evidence. A researcher can annotate that snapshot or deliberately cite it in an authored Claim. | Reopening a published chart after the index changes must still reveal the captured answer. A changed count requires a new evaluation; adding a scholarly interpretation requires an authored operation. |

**Shared result example, illustrated rather than measured.** A bound Diary question returns 12 identified Mention incidences. Eight have a place with coordinates, three have unresolved place identity, and one has a place without coordinates. The map projects eight contributions. The accompanying table retains all twelve. If two map contributions share a coordinate, the marker can count two occurrences while representing one place. Select the marker to see the two contributing references, each source Document and passage proof. “Where the referent is located” and “where the diarist wrote” remain independently selectable roles. These sample values illustrate result semantics. [Historical map and containment queries](../knowledge/research-instruments.md#queries)

```mermaid
sequenceDiagram
 actor R as Researcher
 participant D as Dossier occurrence
 participant Q as Local query capability
 participant V as Map and table
 participant S as Source owner
 R->>D: Open Places and bind Diary edition
 D->>Q: Evaluate definition revision with scope and parameters
 Q-->>D: Result with grain, coverage, contributors and evaluation time
 D->>V: Project one result with two compatible views
 R->>V: Select a map mark
 V->>S: Resolve selected contributor and expected source version
 S-->>R: Verified passage or stale/unavailable evidence
 R->>D: Capture this evaluation with commentary
 D-->>R: Attributed capture after local acceptance
```

### What an explanation should expose

A compact label can say **8 mappable Mentions of 12 returned · captured evaluation**. Opening “How was this measured?” should reveal the question and revision, edition and resources included, supplied parameters, grouping, date of evaluation, units, omissions and row-level source evidence the reader may inspect. A snapshot also names its capturer, capture time and original evaluation. A live instrument identifies its most recent successful result and whether a refresh is pending. Sorting the table or selecting a mark cannot revise the question. If a capture lacks permission to include a source excerpt, retain the restriction and attribution without leaking the excerpt.

| Dossier material | Which authority can change it? | Persistence and provenance |
|---|---|---|
| Authored prose and commentary | Dossier or referenced Document owner, according to the placement | Save with author and revision. A comment on a capture retains the specific evaluation it discusses. |
| Curated collection | Curator changes identified memberships and local order | Record who added a particular use and why. Removing it leaves an independent target intact. |
| Live result or semantic projection | The query/provider reads authorised sources. Source owners revise their records. | The binding persists. A cached evaluation identifies its scope and freshness. Window closure releases the view. |
| Captured result | Capturer owns a versioned record of what was observed | Store the permitted result, evidence and omissions. Corrections become new captures or commentary with lineage. |
| Source evidence | Source owner controls the underlying text, file or graph assertion. Citation owner controls the reference. | Keep scoped ID, version or fingerprint, coordinate convention and range. A stale locator may still have a readable historical excerpt. |
| Derived measurement or interactive instrument | Method and query have authors; the bound occurrence has a curator; evaluation and presentation have separate lifetimes. | Keep denominator, units, input revisions, exclusions and derivation. A reviewer can inspect or rerun a method. A domain assertion requires independent attribution and acceptance. |

### Reuse, refresh and release

One authorised evaluation may feed a graph, table, timeline, map, metric or chart if each viewer can explain its required fields. A graph preserves direction and parallel edge identities. A timeline preserves uncertainty and identifies undated exclusions. A DataSet viewer retains DataPoint membership, dimensions and units. A metric discloses its distinctness rule and denominator. A query-backed collection can derive navigation rows with stable logical keys. Reordering the visible rows must not rewrite the source collection. Where a grouped result lacks passage references, a bounded follow-up query must reproduce the group's scope and version, or disclose that exact drill-down is unavailable.

Share work only when the definition revision, bound values, source scope, effective authority, input coverage and freshness policy agree. On a change to a relevant relationship, invalidate the affected evaluations and labels. A source text edit can invalidate an exact passage proof even when Entity membership and aggregate counts still stand. A query parameter change starts a new generation; a slow response from the old generation cannot paint the new map. A restricted or missing provider can leave the question, bound parameters and available snapshot visible. Refresh never silently replaces published evidence. [Text and graph authority](../../specifications/text-graph-authority.md)

**Residency experiment for later verification.** Start with one visible table and increase the number of closed nested Dossiers and hidden maps. Count opened Documents, query executions, subscriptions, source reads and retained viewer objects at open, during unrelated typing, after a relevant semantic edit and after final release. A navigation entry should require its label and target, plus enough permission information to display it. It should incur no recursive materialisation. Expanding a nested entry may justify one bounded page read. Two visible projections may share the same evaluation; neither needs to mount the other's renderer. Under memory pressure, release derived data, retain owned dirty edits and preserve enough state to restore an occurrence. No timing or throughput has been measured in a Dossier implementation. [Verification plan](../../verification/dossier-scenarios.md#dv06)

## Glossary

- [Dossier](../../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [State owner](../../ontology/glossary.md#term-authority) — The participant responsible for the authoritative version of a particular resource and for admitting changes to it.
- [Capability / permission](../../ontology/glossary.md#concept-capability) — A capability makes an operation available for a target. Permission determines whether the current caller may invoke it.
- [Placement / occurrence](../../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Entity / Mention](../../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Relationship](../../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
