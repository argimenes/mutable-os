---
id: DOSSIER-VERIFICATION
model: TRANSITION
status: acceptance-cases-proposed
scenarios:
  - {id: DV01, operation: DO02, invariant: independent-memberships, witness: AV05}
  - {id: DV02, operation: DO01, invariant: host-independent-identity, witness: AV06}
  - {id: DV03, operation: DO04, invariant: explicit-result-grain, witness: W29}
  - {id: DV04, operation: DO03, invariant: attributable-capture, witness: W30}
  - {id: DV05, operation: DO07, invariant: local-acceptance, witness: AV04}
  - {id: DV06, operation: DO04, invariant: bounded-materialisation, witness: AV03}
  - {id: DV07, operation: DO06, invariant: editable-template-derivation, witness: AV01}
  - {id: DV08, operation: DO08, invariant: portable-declarative-source, witness: AV07}
---
# Dossier verification scenarios

**Status.** AV01–07 describe observed viewer behaviour. DV01–08 are acceptance cases for a future architecture. The interim viewer supplied a reproducible interaction witness, including a live source preview and a second reading pane. Dossier, template instantiation, native import and MutaQL evaluation were not executed. [Viewer evidence](../atlas/dossier/atlas-witness.md) · [Resource contract](../specifications/dossier.md)

| ID and action | Setup, failure injection and observable acceptance condition |
|---|---|
| <a id="dv01"></a>DV01 · Curate, remove, share, reopen | Place the same letter under “Sources” and “Patronage”, with different local labels and passage targets. Publish a review selection. Remove the first entry, save and reopen. Only that entry disappears. The other address and letter still resolve; the published selection reports its revision. Reparenting a group under itself is refused. Opening reciprocal Dossier references stops automatic expansion at the repeated ID. [Navigation](../atlas/dossier/authoring.md) |
| <a id="dv02"></a>DV02 · Host independently | Open the same Dossier in its specialist app, Flint and a Scroll Space. Keep two distinct reading positions. Reorder a published page in one authorised instance. Verify identity/revision and local selection in the others; a pinned occurrence stays on its version. Remove map support from one host, then close it. The labelled question, compatible table or captured answer remains and the other host retains its reading position. [Hosting and lifecycle](../specifications/dossier.md) |
| <a id="dv03"></a>DV03 · Inspect the unit of a result | Feed a map and a table one evaluation, including unmappable rows and several contributions at one coordinate. Verify the unit, denominator, omissions, contributors and passage proof. Repeat with event location in place of referent location; privileged or missing contributors cannot leak through a count. An unavailable provider yields unknown coverage rather than an empty finding. [Result witness](../atlas/dossier/instruments.md) |
| <a id="dv04"></a>DV04 · Cite, rerun and contest | Capture a Diary query and add commentary. Change the source edition, revise the tokenizer and revoke access to one passage before rerunning. The original evaluation, disclosure limits and attribution remain legible. The new evaluation identifies changed inputs and omissions. A stale line or span is labelled; a generated token relationship becomes an authored Claim only through a separate accepted mutation. [Diary scenario](../atlas/dossier/compositions.md#diary) |
| <a id="dv05"></a>DV05 · Review an AI proposal | Propose creation of one source Document and Dossier pages, a map and two canonical Claims. Grant composition rights only, defer the map and reject both Claims. Change a resource revision before acceptance. Check that preview and rejection performed zero writes; only current, permitted selections commit. A second attempt checks receipts and avoids duplicate creation, with partial cross-owner outcomes visible. [Proposal workflow](../atlas/dossier/authoring.md) |
| <a id="dv06"></a>DV06 · Bound work and release | Keep one active text paragraph and one visible table fixed. Increase unrelated entries, unopened sources, hidden maps and child Dossiers by an order of magnitude. Count source opens, query executions, subscriptions, retained results, DOM/layout reads and unrelated typing work. Compare cold overview, expanding one group, scrolling, provisional input, a relevant membership change, hiding and final release. Require no extra hidden instruments or vault scans on typing; deduplicate equal permitted evaluations; cancel replaced work and ignore delayed responses. Publish actual workload, baseline and variability before assigning a latency budget. [Lifecycle experiment](../atlas/dossier/instruments.md) |
| <a id="dv07"></a>DV07 · Grow, fork and revise a template | Create an object Dossier, add research questions, a nested collection and a second navigation route. Then fork the study and offer a newer template revision. Confirm the original Dossier ID survives growth, forked owned content has mapped identities, shared targets retain theirs and the original curator's changes survive a declined update. [Template and magnification](../atlas/dossier/authoring.md) |
| <a id="dv08"></a>DV08 · Import without the viewer | Begin with the Atlas Markdown, metadata, diagrams and evidence files. Exclude all viewer code and UI state. Import once, repeat unchanged, then repeat with an ambiguous ID, a moved file, a locally edited Document and an absent academic archive. The preview identifies conflicts and omissions; no duplicate or silent overwrite occurs. Follow a passport to a witness and its original locator, recover the Mermaid source without its renderer, and compare exported references and authorship. [Import workflow](../atlas/dossier/authoring.md) |

### Review trace in both directions

| Design witness | Proposed responsibility | Failure case |
|---|---|---|
| [AV01 · Overview](../atlas/dossier/atlas-witness.md#overview) and [AV02 · Library](../atlas/dossier/atlas-witness.md#library) | Dossier owns authored grouping and launch choices; discovery and counts disclose scope. | DV01, DV07, DV08 |
| [AV03 · Hierarchy and graph](../atlas/dossier/atlas-witness.md#relationships) | Name the edge kind, preserve multiple useful routes and bound expansion. | DV01, DV03, DV06 |
| [AV04 · Maturity](../atlas/dossier/atlas-witness.md#maturity) | Read an authored judgement without accidentally creating approval. | DV03, DV05 |
| [AV05 · Board](../atlas/dossier/atlas-witness.md#board) | Separate curated membership, published placement and private arrangement. | DV01, DV02, DV07 |
| [AV06 · Source inspection](../atlas/dossier/atlas-witness.md#source) and [AV07 · Markdown contracts](../atlas/dossier/atlas-witness.md) | Preserve source proof, declarative input and per-occurrence reading state. | DV02, DV04, DV08 |
| [AC W29–30](../archaeology/academic-codex-sources.md#w29) and [current operations](../specifications/semantic-operations.md) | A counted coordinate and a dated assertion carry distinct scope, grain and evidence. | DV03, DV04 |

## Glossary

- [Witness](../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
