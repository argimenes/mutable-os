---
id: DOSSIER-ATLAS-WITNESS
model: AS-IS
status: observed
baseline: 1ba76d3c14cf4913fe4e9f90ce17953be4dc6d35
witnesses:
  - {id: W37, route: AV01, source: A95, subject: "Overview and report collections", verification: DV07}
  - {id: W38, route: AV02, source: A96, subject: "Scoped library and global search", verification: DV01}
  - {id: W39, route: AV03, source: A97, subject: "Citation and passport traversal", verification: DV06}
  - {id: W40, route: AV04, source: A98, subject: "Projected maturity matrix", verification: DV03}
  - {id: W41, route: AV05, source: A99, subject: "Arrangement and membership", verification: DV01}
  - {id: W42, route: AV06, source: A100, subject: "Reference preview and second occurrence", verification: DV02}
  - {id: W43, route: AV07, source: A101, subject: "Declarative corpus", verification: DV08}
---
# Inside the Architecture Atlas viewer

**AS-IS · UI and implementation witness · 7 December 2026.** A reviewer can follow a question from a phase report into a Claim form in Academic Codex and still see the citation that led there. That continuity is a stronger Dossier design requirement than reproducing the sidebar. The nine screenshots below were taken in the running local viewer at revision `1ba76d3c14cf4913fe4e9f90ce17953be4dc6d35`, using a fresh Chrome 158.0.8127.108 profile at 1440 × 940 CSS pixels, scale 1. Captures precede this investigation's additions to the corpus. The board pins, filters, open tabs and focus are choices made for the walkthrough. For the full-size images, open the static gallery from the checkout. The interim viewer’s source inspector serves text files; a local browser or Markdown reader can display the original PNGs. [Open the screenshot gallery](captures/index.html) · [Capability comparison](decomposition.md)

<a id="overview"></a>
### AV01 · Enter through a project, report or collection

![Overview with a project map, linked phase reports and collection cards](captures/01-overview.png)

| Region or action | What the user sees and what produces it | Consequence for an authorable environment |
|---|---|---|
| Workspace header and metrics | The project heading and introductory copy are built into Overview. Document count comes from the catalogue, the collection count from populated configured groups, and the diagram count from parsed Mermaid fences. | An author can write the heading. Each count needs a named unit and scope. A missing provider must not silently turn a metric into zero. |
| Map | The central project opens its README. Branch nodes open a collection and leaf nodes open documents. Root and branch locations come from a fixed layout. The overview samples cross-collection citations, keeping the first eligible example per ordered pair of groups. | Declare the difference between an editorial hierarchy and a citation, and expose the sampling rule. Layout is a presentation choice. |
| Phase reports | The view selects paths containing the phase-report directory and sorts by descending file identifier. It extracts display labels from titles. | A project author should be able to curate a report series or choose a predicate and an explicit sort. Filename order alone establishes no review or approval status. |
| Collection cards and sidebar | Both use named groups. A card combines label, icon, count, description and a navigation action. The workspace-level files are treated separately. | One collection can support a card, a navigation entry and a list. Each occurrence can have a local label or layout. |

[Overview, Views.jsx lines 32–147](../../../atlas-viewer/src/Views.jsx#L32-L147) · [directoryMap, Network.jsx lines 6–72](../../../atlas-viewer/src/Network.jsx#L6-L72) · [Collection definitions](../../../atlas-viewer/src/model.js)

<a id="library"></a>
### AV02 · Browse and search have different scopes

![Specifications collection filtered by runtime](captures/02-library.png)

The **Specifications** sidebar entry opens a Document library constrained to that group. Entering “runtime” further filters title and path. The result count belongs to this view. A row displays its relative location and opens the identified file. Global search instead indexes titles, paths and body text across the corpus and returns excerpts. A matching explicit anchor, or the heading above matching text, can supply the destination. Command-K or Control-K opens search and the arrow keys and Enter select a result. Search is a retrieval action. Adding the selected result to a curated collection is a separate authoring action. [Library, Views.jsx lines 149–194](../../../atlas-viewer/src/Views.jsx#L149-L194) · [searchIndex](../../../atlas-viewer/src/model.js#L127) · [searchHit and Finder](../../../atlas-viewer/src/Overlays.jsx#L13-L154) · [Global search screenshot](captures/07-search.png)

<a id="relationships"></a>
### AV03 · Follow a hierarchy edge or inspect a citation

![Entity hierarchy focused on SHELL, with parent, constituents and a named relationship](captures/03-hierarchy.png)

The hierarchy starts at OS. Choosing SHELL opens its passport, its parent and constituents, the runtime definition and named relationships such as RX01. Following a witness leads to the authored evidence record. The viewer interprets the headings, labelled paragraph segments and tables in three specific ontology documents. It identifies named relationship candidates by identifiers in their titles. The hierarchy's parent field describes the author's decomposition for review. It supplies no general test of object ownership. [interpret and Entities](../../../atlas-viewer/src/Entities.jsx#L14-L102) · [Entity passports](../../ontology/entity-catalogue.md#shell) · [RX01](../../ontology/runtime-relationships.md#rx01)

![Focused document graph of the CARDex workbench and its incoming and outgoing citations](captures/04-graph.png)

The **Relationship graph** answers a different question. Fixed document focus yields direct incoming and outgoing document citations. Repeated mentions of the same file in one document collapse to a document-level link. Select a node, focus its neighbourhood or read it. The accompanying list distinguishes incoming, outgoing and reciprocal links. Dragging a node records coordinates for that focus in browser state. This graph does not establish that the cited resources are related by a scholarly Claim. [neighbourhood and Network](../../../atlas-viewer/src/Network.jsx#L73-L120) · [GraphView](../../../atlas-viewer/src/Views.jsx#L196-L296) · [Per-document link collection](../../../atlas-viewer/catalogue.mjs#L57-L95)

<a id="maturity"></a>
### AV04 · Interpret a matrix while preserving its authority

![Maturity matrix filtered to domains with experimental-validation cells](captures/05-maturity.png)

The selected status is X. A row remains visible if **any** dimension contains X. The other cells in that row remain visible but subdued. The domain link opens its evidence. “Read source matrix” opens the formulation and legend. The viewer looks for the recorded specification-matrix table with a Structure column and interprets status codes. The result is a projection of authored judgements. Filtering, colouring or counting cells does not approve a specification. A reusable Dossier table needs field bindings, row identity, legend, filter semantics and source links. The maturity vocabulary can travel with this particular instrument. [Maturity](../../../atlas-viewer/src/Views.jsx#L297) · [Table extraction](../../../atlas-viewer/catalogue.mjs#L135) · [Authoritative matrix](../../progress/specification-matrix.md)

<a id="board"></a>
### AV05 · Pin documents for comparison

![A reading board containing CARDex, research instruments and historical sources](captures/06-board.png)

The board stores a card for each pinned file identifier. Its layout records x, y, width and height. A duplicate pin is ignored. The interface can move, resize, unpin, read and open beside. In this capture a reader pinned three related documents and moved the third using its keyboard handle. Pinning preserves document content. In the current viewer the layout lives in browser storage. In a Dossier a curator might publish a particular explanatory arrangement and a reader might rearrange a private copy. Those writes need different owners. A researcher who wants two cards for different passages in one Document also needs placement identity finer than a unique file key. [pinDocument and Board](../../../atlas-viewer/src/Board.jsx#L18) · [Reading-board persistence](../../../atlas-viewer/src/main.jsx) · [Material arrangements in Mutable](../../specifications/material-grammar.md)

<a id="source"></a>
### AV06 · Inspect a reference and read the evidence beside it

![Hover preview of a historical Razor source at the Claim graph form](captures/08-preview.png)

![Citation on the left and the historical form's highlighted source line on the right](captures/09-split-source.png)

1. Search for “two-repository source inventory” and open the historical catalogue. At HX01 the link, line and symbol identify the academic Claim editing form.
2. Hover or focus the link. The preview identifies Academic Codex and retrieves a small excerpt around line 27. A document anchor can instead preview the relevant table row, list item or surrounding prose.
3. Choose **Open beside**. The second pane shows the current file at line 27, including the form declaration. The divider changes the available reading area. Closing the second pane returns to the original document. A reader can reopen a tab and restore its position.
4. Interpret the evidence. The historical catalogue supplies a fingerprint. The viewer reads the current working copy and uses the cited line. It performs no automatic comparison to the catalogue fingerprint. A future source viewer must state whether a version and passage were actually verified before promising an exact return.

[Preview](../../../atlas-viewer/src/Overlays.jsx#L155) · [Source reader and line navigation](../../../atlas-viewer/src/Reader.jsx#L270) · [Workspace and pane state](../../../atlas-viewer/src/main.jsx#L90) · [Local source lookup](../../../atlas-viewer/server.mjs#L27) · [Historical citation](../../archaeology/academic-codex-sources.md#hx01)

### Anatomy across the workflow

```text
Document tab in pane A                     Source occurrence in pane B
┌──────────────────────────────┐           ┌──────────────────────────────┐
│ HX01 · Claim form            │  beside → │ Academic Codex / EditGraph   │
│ file · line · symbol · hash  │           │ line 27  BeginForm …         │
│   └─ preview excerpt         │           │ line numbers / go to line   │
└──────────────────────────────┘           └──────────────────────────────┘
   catalogue owns attribution                 repository owns file contents
   pane A retains reading position        ↔   host owns divider and focus
```

<a id="markdown"></a>

**AV07 · Markdown, metadata and lifecycle.** The catalogue parses local Markdown, front matter, links, explicit anchors, tables and Mermaid fences. The reader presents metadata, an outline, rendered diagrams and their declaration. Refresh re-reads changed source files. A recent tab, selected diagram or saved scroll position can be discarded and reconstructed independently of the source. The viewer's React components, grid, graph layout, path-based identities and browser storage establish how this witness works. Mutable can reuse the interaction while choosing a different representation and execution model. [catalogueReader](../../../atlas-viewer/catalogue.mjs#L208) · [DocumentReader](../../../atlas-viewer/src/Reader.jsx#L127) · [Browser interaction checks](../../../atlas-viewer/test/browser.mjs)

[Return to Dossier investigation](../../specifications/dossier.md) · [Review report](../../progress/phase-reports/DOSSIER_AUTHORABLE_RESEARCH_ENVIRONMENTS_REPORT.md)

[Cross-repository anchor index](../../archaeology/reference-anchors/INDEX.md#a95) · [Architectural Witnesses W37–43](../../archaeology/witnesses.md#w37) · [Acceptance scenarios](../../verification/dossier-scenarios.md)

## Glossary

- [Dossier](../../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Witness](../../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Relationship](../../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Anchor](../../ontology/glossary.md#concept-anchor) — A position with affinity, or a durable locator of an object/passage.
- [Claim / Claim Qualifier](../../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
