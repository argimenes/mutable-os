# The Pivot · architectural assessment

## Finding and prerequisites

Flint renders a linked mention as an inclusive property range over a particular mounted TextBlock occurrence. An entity GUID may appear several times, and several occurrences may even share a definition. The invocation must capture the occurrence key, content key, stable property identity and bound entity. The current offsets are resolved against that tuple when geometry or an action is needed. A screen coordinate alone cannot identify the mention. Use stored property IDs or the renderer’s retained occurrence identities for legacy properties. Suspend an ambiguous or missing identity. [Standoff renderer](src/rendering/standoff-editor-view.tsx) · [Shared annotation resolution and commands](src/runtime/linked-annotations.ts)

The same occurrence supplies the verified Vault through the Entity service. CARDex already has paginated saved mentions, document navigation, claim participants, qualifiers and evidence, relationship direction, expected revisions and retry receipts. Its detail pane is reusable. Extract the counts already calculated by CARDex search into an exact-ID projection before using them for synopses. Planetarium and Folio can consume canonical graph data through their existing services. Local Gloss edges have different ownership and mutation semantics. [Entity service](src/application/entity-service.ts) · [CARDex queries](src/knowledge-sqlite/cardex-query.mjs) · [Detail pane](src/features/cardex/details.tsx) · [Gloss authoring](src/features/gloss/relationship-authoring.tsx)

## Instrument

Use one retained instrument per editor, rendered in the invocation view’s application surface portal. Keep semantic bindings distinct from each panel’s edge, expanded state and placement. A registry maps applicable contexts to contributions with stable IDs, a preferred edge, a synopsis and a workspace factory. A fifth perspective can be placed in a selected slot. Initial perspectives are Mentions, Claims, Relations and Provenance. Its source count covers indexed documents containing the entity. The evidence attached to a particular claim remains visible in the claim inspector. The first visible panel holds the occurrence and entity actions under ⋯. Native reversible document surfaces store authored children and therefore have the wrong lifetime for these session controls.

```tsx
<ApplicationSurfacePortal ownerKey={anchor.nodeKey}>
  <PivotHarness anchor={anchor}>
    <For each={applicablePanels()}>{panel =>
      <ArticulatedPanel edge={placement(panel)} expanded={isExpanded(panel)}>
        <header>{panel.title} {panel.synopsis(summary())}</header>
        <RetainedWorkspace contribution={panel} />
      </ArticulatedPanel>
    }</For>
  </PivotHarness>
</ApplicationSurfacePortal>
```

Keep the panel header available while the body scrolls. Initialise the body on first expansion. Folded bodies remain inert and retain draft, scroll, paging and filter state. Retain one entity context and require explicit resolution of outstanding drafts before replacing it. Use discrete hinges and reversible CSS transitions. The ordinary mention has no additional chrome.

## Geometry, layout and input

Use the mounted occurrence’s live range boundaries and shared MeasurementService. Prefer the activated fragment for multiline mentions. Translate retained local rectangles after scrolling. Invalidate on width, revision, font, scale and mount changes. Coalesce geometry reads into a frame while deployed. Suspend a missing, clipped or rebound anchor. Keep the panels in a four-way cross. Leave an opening around the rendered text of the mention. The document owns focus, typing and selection there. Each perspective touches one edge of this opening. When a side expands, the upper and lower panels yield their overhang to the expanded workspace. When a window edge or a wrapped range leaves too little space for four panels around the text, group the panels in the available space beside it. The overlay background passes pointer events through. Register the controls as an opaque widget so native inputs own their keystrokes. Folding by keyboard restores the invoking text focus. Preserve IME and drafts when handling Escape. [Measurements](src/runtime/measurements.ts) · [Mount policy](src/runtime/mounts.ts) · [Window ownership](src/rendering/window-manager.tsx)

## Commands, cost and qualification

Document annotation operations go through the editor’s transaction and Undo machinery. Changes remain subject to manual document saving. Graph writes go to the invoking Vault’s ledger with operation IDs and optimistic revisions. Do not infer a global graph Undo action from the document Undo stack. Indexed mention totals describe saved coverage. A local unsaved mention can still open the instrument. Avoid eager instantiation of four detail lists, full-vault discovery, and subscriptions from document revisions to graph queries. Start with one keyed synopsis read, bounded pages and refresh after relevant mutations. Test dormant and deployed typing separately. [Concertina](src/runtime/concertina.ts) · [Canonical ledger](src/knowledge-sqlite/canonical-ledger.mjs)

Deliver the flag and occurrence invocation first, then the tested geometry and hinge states, then live paginated readers and shared mutation forms. Validate simultaneous expansion, focus, draft retention, partial coverage, stale responses and collisions. A typed Trait projection can use an explicit Claim typename and the existing Claim editor. A trait ontology or hierarchy needs a separate canonical service. Document-wide symbolic rename, multi-record retraction and arbitrary nested graph traversal require distinct scope and dependency checks. Investigate recursive hinges, docking and drag proposals after qualifying the core. Unresolved risks include portal clipping in embedded windows, incomplete saved indexes, and graph views with independent refresh lifecycles.

## Using the initial release

In Flint, Option-click a linked mention (Alt-click on Windows or Linux), put the caret inside it and press **Alt–Shift–P**, or choose **Unfold Pivot** from the mention’s context menu. The instrument opens around that occurrence. The four headings show counts for the entity in the invoking document’s Vault. Open a heading to work in its panel. Open ⋯ in the Mentions header and choose Pin to keep it open while selecting text elsewhere in the document. Folding a panel or the entire instrument retains its draft during the editor session.

| Perspective | Available work |
| --- | --- |
| Mentions | Browse saved excerpts, navigate to their documents, inspect live occurrences in the current document, run Concertina on the current page, or link selected text. |
| Claims | Edit the expression and claim type, manage the anchor’s participation, and inspect qualifiers and evidence. New claims start with the anchor as a participant. Removing its participation preserves the claim and its evidence. |
| Relations | Inspect incoming and outgoing links, follow their other endpoint to a mention in the current document (or its CARDex card), edit their type, choose a new link’s other endpoint by name or from the document, and unlink a specific edge after confirmation. |
| Provenance | Browse indexed documents containing a saved mention. Individual claim evidence is available in Claims. |
| Traits | Select Traits from the ⋯ menu to inspect and author claims explicitly typed as Trait. |
| Mention | Choose **Inspect mention binding** from ⋯ to inspect its binding, re-link it, or unbind it. Open the entity’s CARDex card from the menu to edit its identity. |

Document edits participate in editor Undo/Redo and become durable on the next manual save. Graph forms save to the Vault when submitted and use its revision checks and operation receipts. A graph write and a document edit have separate histories. Keep unfinished work folded in the current session or finish it before closing the editor. A fresh browser session does not recover a folded draft.

### Verification and boundaries

The browser exercise used a native Flint document, a temporary Chrome profile, and an isolated SQLite Vault. It invoked the keyboard command, expanded two panels, edited and reopened a draft, committed a claim, selected a relationship target from the document, committed the edge, and checked the refreshed counts. Chrome hit testing confirmed the original text remained exposed after scrolling and resizing. A native drag selected part of “Magnificent Messer Pietro”, typing replaced the selection in Flint, and document Undo restored the passage while the Pivot stayed open. The same session switched to dark material and followed the relationship to its other endpoint at a second linked mention. Automated coverage also exercises context-menu targeting with the caret on a different entity, refusing to discard an unfinished draft, document Undo, Concertina cleanup, panel collisions, canonical revision checks, dependency-protected unlinking and preservation of claim qualifiers.

The Pivot and CARDex subscribe to committed changes in the same renderer and across same-origin windows with BroadcastChannel. Other graph consumers see committed records through their existing Vault readers. Immediate updates in independently hosted applications were not verified. Saved counts exclude unsaved or incompletely indexed material. The current-document view can inspect unsaved mentions. Traits use authored claims; hierarchy, inference, recursive panels, continuous articulation and docking remain future work.

[Invocation and feature registration](src/features/pivot/index.ts) · [Panel registry and workspaces](src/features/pivot/panels.tsx) · [Geometry](src/features/pivot/geometry.ts) · [Interaction and bounded-work regressions](src/features/pivot/pivot.test.tsx)

### Measured work

The real Flint typing benchmark opened an eight-paragraph native document in Chrome and exercised character input and Undo. With the Pivot enabled and folded, synchronous handler time was 13.8 ms median and 18.2 ms at p95. With the feature disabled it was 13.0 ms and 17.1 ms respectively. Both runs restored the document and recorded zero document snapshots, save-status reads, Vault rows visited, service requests and worker starts. These single-run headless measurements include the editor’s normal work and do not establish input-to-display latency.

With the instrument deployed, the regression test edits an unrelated paragraph and checks for zero additional graph reads or range measurements. Editing the anchor paragraph rebases its range with at most one measured refresh and no graph reload. A separate SQLite fixture with 3,000 incident edges returned the exact synopsis in 4.3 ms and the first two 30-row relationship pages in a further 5.3 ms on this machine. The session diagnostics retain a count, latest duration and maximum duration for invocation, synopsis loads, panel expansion, workspace requests and graph mutation requests.
