# Liminal Spaces in Mutable

## Decision

Give each authored Document and Page four optional named ownership slots. For example, the south slot owns a container titled “Footnotes”. Its children are ordinary Mutable blocks. A note is an identified container within that sequence. Its text, tables, images and annotations use the same repository as the principal text. A source paragraph carries a standoff property pointing to the note. Removing the last source range leaves the authored note available.

Opening an empty slot should cost zero document writes. The first content edit or title change materialises the slot. A document-wide space belongs to the Document across page switches. A page-local space belongs to the actual Page under the document tab. Legacy documents with direct paragraph children can start with document-wide spaces immediately.

## Ownership and wire format

| Concern | Repository finding | Design consequence |
| --- | --- | --- |
| Page identity | `prepareTabs` in `block-tree/compound-authoring.ts` builds document-tab rows, tab blocks and page-block children. Flint can also host a distinct retained Document in a tab. | Resolve the nearest real Page and Document on the occurrence path. A tab label, window and Flint tab slot are unsuitable persistent owners. |
| Rich content | `ContentRecord` carries children, inline content and owned relations. `BlockOutlet` selects a native renderer and mount policy for each occurrence. | Give spaces and notes authored Block IDs. Store supplementary blocks through ordinary placements, and keep the principal child sequence intact. |
| Legacy DTO | `block-tree/codecs.ts` interprets only explicitly recognised relation names as owned. It preserves other relation fields as opaque data. | Recognise exactly the four reserved slots. Existing opaque data with unrelated names must round-trip. |
| Native storage | `persistence/native-resource.ts` traverses owned relations when collecting resource records. The package exporter does likewise. | Keep the existing manual save, backup and restore boundary. Verify a close/reopen with a fresh repository, including an empty principal page. |
| Projected content | A Block occurrence has a view-specific key and a placement backed by a content definition. | A projected Portal can share edge chrome later. Docking it should affect host state only. A separate explicit transfer is required to change ownership. |

Proposed legacy-compatible shape, abbreviated to show the three identities:

```json
{
  "type": "document-block", "id": "essay",
  "children": [{
    "type": "standoff-editor-block", "id": "passage", "text": "Evidence",
    "standoffProperties": [{
      "id": "segment", "type": "liminal/note-anchor",
      "start": 0, "end": 7, "value": "note-1"
    }]
  }],
  "relation": {
    "liminal:south": {
      "id": "south-space", "type": "container-block", "metadata": { "title": "Sources" },
      "children": [{
        "id": "note-1", "type": "container-block",
        "metadata": { "liminalNote": true },
        "children": [{ "type": "standoff-editor-block", "id": "note-text", "text": "Letter of 1507." }]
      }]
    }
  }
}
```

A move within the resource can use the existing placement move operation. Duplication requires explicit remapping of note targets along with authored block IDs. A partial clipboard fragment can carry an unresolved source-scoped target when it excludes the note. A destination must never bind it to a coincidentally matching local ID.

## Anchoring, numbering and navigation

Use the native inclusive Cell interval for a passage. For a selection with half-open boundaries [a,b), persist start a and end b−1. At a collapsed caret use the supported isZeroWidth point with equal endpoints and the native affinity convention, including the last boundary and an empty paragraph. `interchange/ranges.ts` and the resident Cell implementation already handle replacement, affinity and consumed points. Resolve current coordinates at navigation time. The paragraph may have split since creation.

Each segment has an ID. Each note has a separate authored Block ID. Several segments can refer to one note. The linked annotation registry in `block-tree/linked-annotations.ts` and Gloss's definition/segment index provide precedents for discontinuous and cross-block referents. Cross-resource references additionally require qualified identity, an unavailable-target state and explicit navigation policy. Entity, block, page and document targets can follow once their distinct reveal semantics have tests. The existing spatial AnchorRecord stores a block ID plus x/y offsets and cannot express the text interval.

Compute conventional numbers within the owning space in anchor document order. Ties use authored note order. Place unanchored notes in authored order after anchored notes. Store styles such as numeric or alphabetic on the space if added. Scope tied to a true section requires a stable section owner. No persistent ordinal or numbering edit belongs in the Undo stack.

A marker resolves its note in the current owned Document, unfolds its surface, scrolls the note into view and provides visible feedback. The reverse action uses the occurrence path and `revealMatch` to activate parent tabs and materialise a virtual paragraph. Resolve the segment again after the asynchronous reveal. Use `editor.decorations` to show the range and the real caret for an empty point. Cancel stale reveal requests on navigation or disposal.

## Articulated surfaces and input

`DocumentMarginDrawer` projects existing left/right margin blocks attached to individual paragraphs. Preserve those existing relation names and semantics. Its mounted BlockOutlet, source action and focus restoration are reusable patterns. `GlossMargin` already narrows work to visible anchors, uses the measurement service, observes card heights and stacks collisions. Its presentation cards read Gloss metadata. Rich editable notes need one authoritative mount per visible occurrence. The Pivot's panels articulate around a temporary passage opening. Document-edge extents belong to the document frame and use a different coordinate origin.

The following sketch shows a proposed frame. ChildBlocks, RelationBlocks and BlockOutlet are existing components. The grid centre keeps its Solid owner throughout folding and resizing.

```tsx
<LiminalFrame ownerKey={props.nodeKey}>
  <RelationBlocks parentKey={props.nodeKey} />
  <ChildBlocks parentKey={props.nodeKey} />
</LiminalFrame>

// Within an open edge, using its occurrence in the same projection
<section aria-label={title()}>
  <header><button onClick={fold}>Collapse</button></header>
  <div class="liminal-scrollport">
    <Show when={spaceKey()}>{key => <BlockOutlet nodeKey={key()} />}</Show>
  </div>
</section>
```

Use a disclosure per edge, a named scroll region, keyboard-operable resizing and pointer capture for touch. Clamp opposite extents against available space. Respect reduced motion. Capture the focused occurrence, caret or selection and scroll offset on fold. Release or suspend hidden mounts. Restore on explicit re-entry after checking occurrence identity and revision. Keep dimensions and independent scroll/fold state in the presentation session. Editing a title or note is an authored change.

`editor-input.ts` resolves the mounted editor through the event path. The same ReactiveViewProvider and BlockOutlet give note paragraphs their own mount handles while sharing command routing, document dirtiness and history. Keep header inputs native. A folded space must release editing ownership. Check movement across block boundaries, document-level shortcuts, IME composition, stale toolbar selections and undo after moving focus back to the principal text.

## Search, ingestion and output

| Path | Behaviour and work required |
| --- | --- |
| Scoped Find | `scopeNodes` walks children and owned relations. Include notes in Document/Page subtree queries. Exclude edge relations in a main-text-only query. A folded hit needs an edge reveal in addition to existing tab activation. |
| Knowledge and RAG | `knowledge/collect-facts.ts` and the SQLite saved projection enumerate owned relations. `retrieval/passages.mjs` follows local owned edges and gives a named slot its own passage context. Exercise these existing policy boundaries with notes, including excluded resources. Indexing belongs to the normal save/index workflow. |
| Editable interchange | Native save and package export can retain the graph. Verify note IDs, range properties, entity bindings and rich child blocks across a round trip. Verify shared or missing targets on import and scoped duplication. |
| HTML, Markdown, text | `interchange/export-plan.ts` emits related content after its owner with a layout diagnostic. Use the author's title as the supplementary section heading with the edge default as fallback. A native footnote writer can subsequently use conventional numbered callouts. |
| Web publishing | `publication/projection.ts` applies an owned-relation allowlist and counts omissions. Add an explicit supplementary-content policy and diagnostic. Preserve sanitisation and reference restrictions for each child. Preview must account for excluded supplementary material. |

## Delivery and qualification

1. **Independent spaces.** Introduce the default-on feature flag. Add lazy document/page ownership, native editable blocks, renaming, simultaneous panels, resizing and focus restoration. Verify disabled-feature read/save compatibility, manual dirty/save/reopen and two independent occurrences of the same Document.
2. **Anchored notes.** Create the note, optional space and source association in one canonical transaction. Check undo/redo for the first note as well as subsequent ones. Exercise caret-at-end, selection, emoji, deletion, split/join, navigation after page switch and orphaned note content.
3. **Ordering and exchange.** Exercise adding citations in reverse order, moving passages, multiple anchors, note relocation, scoped Find and labelled linear exports. Ensure a duplicated resource resolves its own notes.
4. **Advanced presentation.** Adapt the visible-anchor/collision algorithm from Gloss for left/right lanes. Measure wrapping, reflow, zoom, variable card heights, hidden anchors and independent scrolling. Multiple named spaces per edge would require an ordered collection behind each primary slot. Portal docking needs a distinct projection tab. Both can reuse frame state without changing canonical note identity.

Canonical planning needs particular care. `setRelation` currently requests a repository snapshot outside a transaction. Ordinary structural admission also rejects changes to existing owned relations for its fast path. A local draft alone therefore does not establish bounded creation or undo. Extend the proof for the exact supported owner/slot changes, and exercise the inverse. Subscribe counts to child membership. Subscribe markers to their local annotation set. Preserve the native inline fast path for unrelated typing, and avoid rebuilding a document-wide anchor index on offset rebases.

Measure initial reveal, resize, fold and typing separately. Count repository snapshots, full validation, principal remounts, unrelated property reads and layout measurements. Run the real Flint typing benchmark before and after with the same fixture. Inspect handler and queued caret time separately from headless frame time. Fold/resize should commit zero repository operations. A new independent surface should incur no anchor geometry reads. Shared cached range geometry, frame-batched reads and cleanup are prerequisites for anchored mode.

## Using the implementation

The default-on flag is `liminalSpaces`. Open **Document notes** or **Page notes**, then choose an edge. Each open panel has its own title, size control, scroll position and add button. To add a footnote to a passage, select text, open its context menu, and choose **Add note to page** or **Add note to document**, then **Footnotes**. A caret creates a point anchor. The add button creates a note without a referent. The normal document Save command writes the authored blocks and anchors.

A superscript button at the end of the source paragraph opens and focuses its note. Hovering or focusing the button previews a range with the editor’s temporary SVG decorations. **Go to passage** returns to a segment, including segments on another tab. This paragraph-end placement keeps the marker out of the editable character sequence. Numbering follows source order within each space. Left and right panels offer **Near passages**, which aligns the existing editable cards with visible source ranges. **Move to…** relocates a note to another edge of the same owner in one undoable operation.

The frame retains the principal mount. Folded panels release their editing mounts. The current presentation session retains the last note selection and checks its revision before restoring it. Open edges, side layout, extents and scroll offsets can be restored for a native Document after reopening on the same browser. This presentation state is independent of manual document persistence.

Document and Page Find include owned notes and unfold the matching space. Main-text Find excludes them. Native JSON preserves the owned graph. Editable package copies remap in-scope note IDs and associations. Plain text, Markdown and HTML export append supplementary sections using the author’s titles. Web publication has a separate **Include note spaces** option, off by default. It exports notes beneath supported public reading containers and applies the existing omission policy and diagnostics for excluded ancestors, including unsupported tab containers.

The first release supports one named primary space per edge. Point, contiguous, discontinuous and cross-paragraph text selections can identify a note. Entity and structural referents, multiple named spaces on one edge, section-specific numbering and projected Portal docking remain design extensions. Dragging or promoting a note into the principal composition also requires decisions about ownership and how its marker will navigate after the move. The implemented relocation control operates between edges of the same owner.

## Verification

The feature tests exercise both compact and expanded native text, independent panels, focus ownership, undo/redo, native round trips, moving a note, derived numbering, deletion of referents, search, interchange and publication disclosure. A bounded-work regression observes unrelated canonical payload and annotation reads, repository snapshots, reference-index rebuilds and projection rebuilds through note creation, editing, undo and redo.

The real Flint benchmark compares typing in the same Michelangelo letter. The initial baseline recorded a synchronous median of 9.3 ms and p95 of 15.0 ms. A paired implementation run recorded 9.1 ms and 14.5 ms respectively. Both runs recorded zero repository snapshots, vault row work, status reads and service requests. Headless frame medians were 21.2 ms and 32.0 ms respectively, with p95 values of 182.7 ms and 147.8 ms. These short runs do not establish a perceptual latency improvement.

Run `BENCHMARK_LIMINAL=1 node scripts/benchmark-flint-typing-browser.mjs` to include panel timings and verify native Chrome input goes to the note, the principal editor retains its mount and text, and folding and resizing preserve the document revision. The paired implementation run measured 56.5 ms to create a note, 0.7 ms for the resize handler, 10.8 ms for the fold handler, 16.5 ms to unfold, and 4.7 ms for a Chrome text-insertion round trip. Handler times exclude completion of the fold animation. Physical touch and IME composition in an auxiliary pane have not been separately qualified.

A subsequent Chrome run also switched the open side panel to **Near passages** and verified that the active editing surface survived. With publication tests running concurrently, synchronous typing measured 9.4 ms median and 17.1 ms p95. Frame times measured 33.4 ms median and 229.4 ms p95. Repository snapshots, status reads, vault row work and service requests remained at zero. In this run note creation took 41.2 ms, resize 1.3 ms, fold 9.0 ms, unfold 24.6 ms and the note input round trip 8.2 ms.

Three failures in related suites were reproduced on the original checkout. Two Page-conversion undo assertions expect the original DTO without focus metadata. A type-extension assertion expects an empty property registry even though normal assembly registers `tei/semantic`.
