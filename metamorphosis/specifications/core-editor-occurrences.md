---
id: CORE-EDITOR-OCCURRENCES
model: TRANSITION
status: proposed-for-review
entities: [OCC, INPUT, SEL, RANGE, MATERIAL, SPAN, GEOM, PROP, SYNC]
witnesses: [W51, W53, W54, W55, W58]
invariants: [EI02, EI03, EI05, EI06]
verification: [ET01, ET08, ET09, ET10]
---
# From a browser gesture to an accepted edit and back

An occurrence can own a browser selection, an IME session and several pending geometry reads. Another occurrence of the same Block can remain narrower, read-only and focused on a different passage. The following contract proposes the minimum they exchange.

## Input, caret and selection

**Logical bookmark.** Keep scoped resource, Block or placement as needed for an ambiguous occurrence, revision, anchor and head, and affinity for each endpoint. Include visual line affinity at a wrap when it changes which caret is shown. Preserve direction even when two selections have the same ordered extent. A cross-Block range carries two identified endpoints and an ordered traversal admitted by the host. An empty Block can resolve the single logical gap 0 through a mount-local placeholder; that placeholder supplies no character. The same logical gap can appear at the end of one wrapped line and the beginning of the next.

**Resolve in both directions.** From native Selection, verify both nodes belong to an admitted editable surface, resolve their local run/Cell and offsets, convert to logical gaps, and retain anchor/focus order. Restore with two resolved DOM boundaries and direction-preserving selection facilities. Browser visual navigation can choose the correct edge in mixed bidi text; preserve the observed logical result. In a native-to-specialist drag, let the owning host negotiate a Block-level selection or stop at the supported boundary. Prevent a character command traversing an opaque embedded widget. Cross-Block highlighting can be a temporary range while the actual browser selection belongs to the input owner. A semantic selection identifies an Entity or property independently of both ranges. [Original caret](../archaeology/core-editor-lineage.md#w51) · [Current mount](../archaeology/core-editor-lineage.md#w54) · [Cross-Block input routing](../../src/input/cross-block-input.ts#L463)

| Event or handoff | Owner and timing |
|---|---|
| Keydown, visual arrows, Home/End, Shift-selection | Resolve focused mount and input policy. Leave ordinary native navigation available when its mapping is faithful. Map anchor/head on selectionchange, deduplicate self-generated restoration. A selection-only change updates local state. Shortcuts such as Undo and Save retain their explicit command owners. |
| beforeinput / input | Bind actual insertion/deletion intent and target ranges to a checked Block. Cancel a cancellable event only when taking ownership of the mutation. For browser-owned or noncancelable input, reconcile the bounded changed preimage once on input or reject and restore. Track the pending intent so keydown, beforeinput and input cannot commit the same text twice. |
| Dead key, IME and dictation | A key label can be unrelated to the text that eventually arrives. Keep provisional DOM/string, selected preimage, revision and generation local. Permit repeated updates. On end use committed text, validate currency and perform one replace plus one undoable result. A cancelled session restores local presentation. Revoke on unmount, blocked embed, or conflicting change; expose uncommitted text for recovery. |
| Clipboard / drop | Choose plain or structured representation, capture writable destination and revision before async reads, then admit ED08/09. Moving text additionally captures and validates the source under ED12. Ignore duplicate native insertion when the editor accepts the transfer. Dropping a Block uses the placement operation. |
| Scry, semantic tools and accessibility | Capture logical bookmark before focus transfer. Scry owns its search input. Preview through the existing temporary decoration collection. On return resolve target/expected revision, map an admitted intervening edit or report stale, and restore direction only to a reachable admitted mount. Give keyboard and assistive-technology users an equivalent operation, a readable text value and an observable focus outcome. Check actual screen readers, OS IME and bidi selection before qualifying this path. [Desktop interaction witnesses](../atlas/interaction-workflows.md) |

```mermaid
stateDiagram-v2
 [*] --> Idle
 Idle --> Provisional: composition starts at verified bookmark
 Provisional --> Provisional: browser updates local candidate
 Provisional --> Admitting: end with committed text
 Provisional --> Cancelled: cancel or mount lost
 Admitting --> Committed: base and authority still current
 Admitting --> Cancelled: stale or permission lost
 Committed --> Idle: map selection and notify peer
 Cancelled --> Idle: reconcile local display
```

Provisional input can temporarily join or divide visible glyphs. Keep its display addresses outside the committed Cell sequence, permanent endpoint buckets, source proof and history. A peer sees only accepted content. Independently committed peer text may invalidate composition before the local end event. The current compact adapter tracks mutated nodes in a local observer; CodeMirror accumulates provisional ChangeSets. These are two implementation witnesses for a common admission rule. [Native composition](../../src/rendering/compact-composition.ts#L9) · [SDK composition](../../src/features/standoff-code-mirror/controller.ts#L85)

## Independent occurrences and specialist adapters

```mermaid
sequenceDiagram
 participant A as Flint occurrence A
 participant B as Block authority
 participant C as Independent occurrence C
 participant G as Local geometry in C
 A->>B: Replace at expected revision r
 B->>B: Validate, store inverse, advance to s
 B-->>A: Accepted splice and local selection outcome
 B-->>C: Block, r to s, splice, changed properties
 alt C represents revision r
 C->>C: Apply once and map local anchor and head
 C->>G: Invalidate local lines and affected shapes
 else C has a gap or unsupported change
 C->>B: Read scoped current Block and necessary dependencies
 C->>C: Rebind local addresses and qualify bookmark
 end
```

Include placement mapping for a split, merge or move and property IDs for membership changes. Recognise an already-applied change by its commit/revision. Never replay a skipped splice on the wrong preimage. A pinned historical reader can keep its version and expose a newer one. A hidden proxy can mark its projection stale. Releasing a mount stops its subscription and queued tasks; releasing a focused editor first resolves or cancels provisional input. An interrupted mount can reconstruct from authoritative records without retaining peer Cells. Distributed character protocols and all-owner rollback are outside this local contract.

| Host | Private machinery | Shared obligation |
|---|---|---|
| Native editable | Own Cell bindings, DOM nodes, native input address and local geometry; optional shared character storage with compatible lease. | Emit typed splice against resource revision, admit standoff policies, map selection after acceptance. |
| CodeMirror | UTF-16 document positions, EditorSelection anchor/head, ChangeSets, decorations, composition and local view. Legacy CRLF is held for explicit normalisation. | Convert exact boundaries; retain native standoff identity and source proof. Reject surrogate split or stale base, admit through owner, suppress own echo, map external change and canonical history to SDK state. Include costs of full text conversions and projection where used. [Bridge](../archaeology/core-editor-lineage.md#w58) |
| Quill / SVG text | Resolve shaped glyphs and path fragments to logical text, use the input adapter for editing; grouping glyphs need not create native character SPANs. | Preserve logical selection, source order, text authority and capability declarations. A nearby glyph on a path may be a different logical boundary. [Quill input](../../src/features/quill/input.ts#L7) · [SVG runs](../../src/features/quill/svg-glyphs.ts#L20) |
| Read-only HTML, distant Scroll proxy or graph node | May use a text run, measured thumbnail or representative bounds. Inline native editor mounts only on demand. | Expose supported hit/resolve fidelity. If exact fragments are unavailable, open a capable reader or show a labelled approximate preview. Historical citations still carry original proof. |

## Geometry and SVG rendering

**Geometry request.** Supply occurrence/generation, Block revision, local range or gap, requested coordinate space and layout generation. Return available line fragments with x, y, width, height, direction and baseline when needed, or an explicit pending/unavailable result. Character positions, surface origin and transform can be shared by hit tests, selection and annotation drawing. Keep previous valid fragments until comparable current fragments are available; an invalid generation cannot answer a new hit test. A coordinate conversion has explicit source and destination spaces.

| Coordinate space | Conversion and invalidation rule |
|---|---|
| Document and Block | Logical flow order and local boxes differ. A Block moving in a Document changes its outer placement. Retain internal geometry when wrapping/style are demonstrably unchanged. |
| Annotation container and SVG | Store fragments relative to the TextBlock's annotation surface. Set the SVG view box or transform to those same units. In-flow scrolling moves the overlay with the text. No fresh glyph measurements solely because a reader scrolled. |
| Viewport and desktop/canvas | Read the relevant origin and transforms once. Map pointer/client geometry into the occurrence; invert a supported canvas transform for hit testing. Translation or pan affects projection. A resize, font load, zoom that induces reflow, changed shaping or a noninvertible transform requires validation or a fresh measurement. |
| External source | PDF page and IIIF Canvas regions have their own snapshot, units and transforms. A display overlay may project a verified region into a viewport. It cannot establish a passage alignment from pixel proximity. |

<a id="frame-pass"></a>
### Coordinated occurrence-local geometry pass

TO-BE. An underline, a temporary preview and vertical navigation can all need the same newly wrapped line. Measuring it once when the visible text has settled gives even the later navigation action a valid answer. A closed inspector contributes no measurement demand. Compatible requests share the same occurrence, layout generation, coordinate space and required precision. A thumbnail’s approximate bounds cannot satisfy a caret hit test. [Observed Speedy sequence and exceptions](../archaeology/core-editor-lineage.md#strategic-measurement)

| Order | Owner and work |
|---|---|
| 1 · Accept text and write the editing DOM | The resource owner admits the splice and publishes its revision. The active mount reconciles text nodes, Cells and input selection promptly. Each interested occurrence maps the splice into its own display. Canonical history and dirty state have no dependency on a painted frame. |
| 2 · Identify affected geometry | Within each mount, start with edited or retired Cells and old line membership. Include shaping neighbours, the earliest possibly rewrapped line, downstream reflow and decorations crossing that area. An index shift alone does not prove a Cell moved visually. A width or font change can invalidate the whole mounted Block. |
| 3 · Schedule one read phase | Merge pending damage and active requests under one pending callback per occurrence. Rebase dirty intervals across multiple accepted edits or invalidate the affected Block if the mapping is uncertain. Finish pending layout-affecting DOM writes first. Read the common origin/transform and the required boxes or native Range fragments together, extending through reflow until a known valid line boundary or the Block end. Avoid interleaved decoration writes. The first geometry read can still force browser layout. |
| 4 · Commit the cache and derive deltas | Compare against the preceding compatible snapshot. Track added, moved, resized and retired boxes, and changed line membership, visual direction or fragment shape. A first measurement is new. Install the completed batch under its mount and layout generation before notifying consumers. Discard superseded results. |
| 5 · Write decorations | Map changed fragments to affected SVG shapes, including interiors of ranges whose endpoints survived. Compare geometry and paint inputs, then create, update or remove only affected shapes. A paint-only style change can reuse geometry. Any write that changes text flow invalidates a subsequent pass. |
| 6 · Consume and release | Hit testing, navigation, persistent annotations and temporary range previews reuse valid measurements. A late exact request with missing coverage joins the next batch. If an input action genuinely needs an immediate answer, reuse the same reader for the smallest required region, publish its result and exclude it from duplicate frame reads. Native caret feedback continues during IME. Release queued work and cache entries on unmount. |

**Worked case.** Two keystrokes arrive before paint and push a word onto the next line. The authority admits both in order. The native occurrence updates its text twice and coalesces both dirty spans for geometry. Its underline and preview read the same new fragments. A later arrow key uses the retained row geometry. A wider second occurrence can find its line breaks unchanged and keep its SVG. Pure scrolling leaves container-local fragments valid while the viewport transform used for a pointer or cross-surface connector can change. [Phase VI handoff](block-synchronisation.md#presentation-timing) · [Phase VIII measurement](../verification/core-editor-workloads.md#frame-cost)

**Drawing contract.** Input comprises typed style, logical range(s) or gap, visibility and occurrence-local fragments. A stable local key includes property or ephemeral collection ID, occurrence, segment and layer. Underlines follow the baseline per fragment. Highlights fill separate visual fragments. Boundary markers and points use verified gap geometry; collapsed selections have their own caret presentation. Coincident decorations retain separate keys and deterministic layer/author order. Keep background fills behind readable text, underline/markers above fills and transient hover/selection in the host's declared overlay layer. Semantic connections resolve each endpoint's host and transform, clip or hide unavailable ends and update only affected connectors. Hide/release shapes when their owner, segment or occurrence disappears. Use `editor.decorations` / `editor.temporaryRanges` for temporary previews; release their collections on blur, tool dismissal or unmount as applicable. [Temporary collections](../../src/runtime/session-decorations.ts) · [Existing layer](../../src/rendering/standoff-editor-view.tsx#L165)

### Minimum invalidation by cause

| Cause | Synchronous correctness | Deferred or explicitly invoked |
|---|---|---|
| Committed splice | Canonical text and inverse, touched endpoints, mapping of active selection, dirty flag and affected revision/interval for validity checks. Immediate input feedback. | Reflow dirty lines, update dependent fragments, peer display and wording consumers. Re-evaluate source correspondence or analytic results under their own review policy. |
| Boundary / property edit | Validate identity, old/new coverage, reverse memberships and any authoritative target change. | Repaint affected shapes; remeasure only if styling alters metrics. Refresh membership subscribers only for actual membership changes. |
| Structural edit | Validate parent/child and reference dependencies, identity mappings, history and revision as a unit. | Rebind affected mounts/order, remap bookmarks and reflow changed containers. Wider validation requires a named structural invariant. |
| Scroll / focus / hover | Update viewport transform or local input state. Semantic proof and text stay valid. | Reuse valid local geometry; redraw only transient presentation or cross-surface connectors that moved. |
| Font, width, zoom, visibility | Invalidate the affected occurrence generation before returning new geometry. | Read layout once for relevant material, update visible fragments, release hidden surfaces. |
| Analysis or source changes independently | Mark the specific run/version dependency stale at its authority. | Re-extraction, graph investigation, tokenisation and Claim review need an explicit source or request. Ordinary typing must not touch unopened resources. |

[Per-operation scope](core-editor-operations.md) · [Two-occurrence and source traces](../atlas/microarchitecture/core-mutation-traces.md) · [Measurement plan](../verification/core-editor-workloads.md)

## Glossary

- [Text splice](../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Viewport](../ontology/glossary.md#term-viewport) — The visible area of a mounted presentation.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Position / Range](../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
