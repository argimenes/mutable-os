# Project working conventions

- Read feature briefs before implementation and ask any needed clarifying questions at that point. Questions are welcome; do not invent blockers or require confirmation when the brief is clear.
- Use the [confirmed domain foundations](metamorphosis/ontology/domain-foundations.md) when interpreting Mutable's core concepts. Apply [Semantic Triangulation and Architectural Mandate](metamorphosis/constitution/semantic-triangulation.md) before formalising a consequential assumption or undertaking substantial inferred machinery.

- For Mutable commissions involving Semantica or Semanticate, follow the [two human approval gates](metamorphosis/semanticate/README.md#human-approval-gates). Obtain confirmation of your plain-English understanding before design and approval of the qualification plan before commissioning that work.
- Maintain the [Deferred Work Register](metamorphosis/semantica/deferred.md) during commissioned development. Record substantive deferred functionality, investigations, testing or refactoring using stable IDs, originating evidence, relevant Semantica references, reasons and reconsideration triggers. Reuse existing entries and retain fulfilment evidence when work is resolved. Register maintenance needs no separate approval. An entry confers no authority to execute the work.
- Use [Semantica](metamorphosis/constitution/semantica.md) for substantive Mutable architecture work, even when the brief is written in ordinary prose. Resolve existing obligations, assess whether work is needed, and specify intended outcomes and preservation duties. Where the approved scope calls for new tests, derive discriminating tests before implementation and preserve reproducible baseline failures. Qualify and enrich the registers within the approved scope. Investigate the public SDK first and submit significant SDK or core additions for architectural approval. [Earned Generality](metamorphosis/constitution/extension-first-directive.md#earned-generality) An isolated fix, cosmetic edit or documentation correction needs a formal revision only if the architectural obligations it touches warrant one.
- Introduce a feature flag when a product or architectural requirement calls for switchable behaviour. Name who needs each mode and give a temporary flag a retirement condition. A justified new flag defaults to enabled unless the specification says otherwise. Changes to existing defaults require a request. [Justified Variability](metamorphosis/constitution/principles.md#cohesion-and-variability)
- Document saving is manual. Edits mark the Document tab dirty; Command-S/Control-S saves the active Document to its opened filename in Mutable JSON. Do not add background document saves or automatic Markdown sidecars. Dirty indicators must use cheap per-document state, not serialization or document scans during typing.

# Editor performance conventions

- Reuse the existing temporary SVG range decorations (`editor.decorations` / `editor.temporaryRanges`) for transient text highlights, previews and similar features. Keep geometry relative to the TextBlock's annotation container so scrolling moves the SVG natively without measuring or redrawing highlights. Use the existing layout invalidation and cleanup mechanisms; do not add viewport-fixed highlight DIVs or a parallel highlight renderer.
- Uninterrupted, low-latency typing is the chief priority for editor changes. Preserve immediate text feedback and correct caret, selection, IME and undo behaviour. Optional UI updates, annotation drawing and background services must not introduce input lag.
- Ordinary typing must not scan the vault, capture a full document snapshot, or recompute unrelated Explorer rows. Its cost should follow the affected text and annotations, not the number of unrelated files or open documents.
- For every editor change, explicitly check that repository-wide planning, validation, scans, snapshots and change tracking are not being invoked unnecessarily. Editor mode switches, temporary characters and provisional input should remain local presentation/session work until committed. Committed content and structural edits must preserve canonical validation, Undo/Redo and dirty tracking with work bounded by the affected records and dependencies; use a broader pass only when a demonstrated invariant requires it. Verify this with bounded-work regression checks rather than assuming that a canonical transaction is inexpensive.
- Prefer valid, shared DOM geometry caches when locating cells, annotation ranges, hit targets and SVG decorations. Do not independently remeasure the same elements for each consumer or replace cached lookups with repeated DOM traversal. The original editor in `src/library/original/modules/speedy/editor-new-2.js` is the design reference: frame-batched cell `x`, `y`, `w`, `h` measurements, retained `previousOffset` values and position comparisons to avoid unnecessary redraws. This is a design requirement for ongoing work, not a claim that the current SolidJS renderer already implements the full cache.
- Coalesce necessary geometry refreshes in an animation frame, read layout before writing DOM/SVG, and limit measurement to invalidated regions and their reflow dependencies. Scheduling a full scan in `requestAnimationFrame` does not make it inexpensive. Retain previous/current geometry or deltas so consumers can skip unchanged output; reuse the same measured geometry for annotation SVG shapes.
- Make geometry cache validity explicit. Account for edits, wrapping, font changes, resizing, zoom/transforms and scrolling in the appropriate coordinate space; distinguish mounted occurrences and release removed elements. Reuse valid geometry, never stale positions. Refresh only what correctness requires; do not add an unconditional whole-document cell sweep to typing.
- Keep reactive dependencies narrow. File highlighting should observe file identity/location, not aggregate document properties containing save status. Memoize shared derivations instead of repeating them in each control or row.
- Trigger derived UI work from changes to its actual source data, not generic text-edit or document-revision events. Backlinks depend on entity-reference standoff properties: ordinary typing and automatic offset rebasing must not rebuild their inventory or refresh summaries. Resolve current occurrence ranges when previewing/navigating. Debounce or coalesce genuinely necessary burst work only after eliminating irrelevant triggers.
- When changing work triggered by text edits, add a meaningful regression check for bounded work (such as property reads, layout reads, full-document scans, snapshots, network requests or unrelated DOM updates). Correct output alone is not sufficient. Use the real Flint typing benchmark for before/after measurements when performance is in question; do not treat headless frame timing as guaranteed user-visible latency.
- Keep persistence, full validation, vault discovery and indexing outside the per-keystroke path. Deferring unnecessary work is not a substitute for removing it; deferred work must retain cancellation and stale-result checks where applicable.

# Human legibility qualification

Read and apply the [Human Legibility and Design Assurance standard](metamorphosis/constitution/human-legibility.md) before modifying implementation, tests, experiments or executable infrastructure. Preserve the reasoning in existing source. When behaviour changes, update its explanation at the same decision site.

Give substantive modules, data structures and significant functions contracts an incoming developer can understand before reading their bodies. Name the owner, coordinate space, return value, important side effects and failure boundary. Explain policies, optimisations, workload limits and unknown tuning provenance. Avoid the compressed, context-dependent style called Astra Assembly. Include a human-legibility check and evidence of preserved behaviour and bounded work in each implementation assignment.

Include a Glossary in each human-maintained file. Explain specialised terms briefly in their local context and link their stable identifiers in the [project glossary](metamorphosis/ontology/glossary.md). Explain the coordinate unit, origin and lifetime wherever a term has several meanings. Keep schema-valid documentation in configuration files and preserve generated artifacts as evidence. Check glossary references alongside function contracts.

A significant function’s name must identify its action and the object or unit it acts on. Test the name and signature before reading the comment. For example, getOrMaterialiseCell signals a possible allocation, and reconcileCellsAfterTextReplacement identifies a projection update after a committed edit. Keep established SDK entry points compatible and give their internal implementations descriptive names.

Check real callers as well as definitions. Start significant function documentation with what the operation does for its caller. Follow with conditional work, units, effects, lifetime and rationale. Document each nontrivial data member at its declaration, including private state, union branches, SDK descriptors, event and persistence fields. A counter must identify the event and unit it charges, its exclusions, and whether it is cumulative or a current quantity. Verify these statements against the writer of the field.

Apply Design Inspectability and Cumulative Engineering Intelligence at each increment. Use the [consolidated standard](metamorphosis/constitution/human-legibility.md) to examine responsibilities, dependencies, state topology and mutation flow before changing implementation. Document invariants, failure boundaries and meaningful breakpoints at the owning code. Review every signature above six parameters and smaller signatures with broad captures. Maintain foundational passports, compare behaviour and measured work, and record independent findings. The architect accepted foundational candidate `c64c472f60e104fa613360e9fe9a8880f328c4b5` and authorised I5 construction. The [roadmap](metamorphosis/specifications/chrysalis-i/roadmap.md) records the next review gate.

### Historical Milestones and Branch Economy

Maintain a single authoritative development trunk. Working branches should ordinarily be short-lived.

Preserve significant accepted architectural milestones, language versions, experimental checkpoints and historical work through descriptive annotated Git tags.

A tag must identify the actual checkpoint it describes. Experimental qualification must not be represented as production acceptance.

Before retiring a branch, ensure that its significant history and unique contributions remain reachable.

Do not move published milestone tags or introduce unnecessary permanent branches.

Apply this policy proportionately: preserve meaningful milestones rather than tagging every implementation increment.

## Glossary

- [Bounded-work check](metamorphosis/ontology/glossary.md#term-bounded-work) — A check that measures the work caused by an operation as unrelated data grows.
- [Document](metamorphosis/ontology/glossary.md#concept-document) — An identifiable logical container constituted as a DocumentBlock. It can be empty or in memory.
- [Cabinet](metamorphosis/ontology/glossary.md#concept-cabinet) — An ordinary local directory containing a `.mutable` system directory. Vault and Cavern are historical terminology. A Scroll Space is an authored arrangement with its own binding and history.
- [Position / Range](metamorphosis/ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Character / Cell / SPAN](metamorphosis/ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Viewport](metamorphosis/ontology/glossary.md#term-viewport) — The visible area of a mounted presentation.
- [IME composition](metamorphosis/ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Astra Assembly](metamorphosis/ontology/glossary.md#term-astra-assembly) — The project’s name for source whose compressed form conceals a significant operation’s purpose, units, decisions or effects.
