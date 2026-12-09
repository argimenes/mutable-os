# Verification witnesses and future experiments

**Phase IV extension.** [Interaction workload matrix](desktop-workloads.md) · [Traceable behavioural verification cases](runtime-traces.md).

**Phase III extension.** The [knowledge workload matrix](knowledge-workloads.md) adds cold startup, ordinary editing, graph queries, selective indexing, resource release and workspace growth, with historical measurements and a matched Obsidian comparison design.

**TO-BE acceptance evidence.** The checks below describe future work. Phase I inspected the existing oracles and recorded results. It introduced no executable tooling, tests or performance runs.

| Contract | Existing witness | Future falsifying case or measurement |
|---|---|---|
| One Document, many hosts | [Flint/Scroll qualification](../../MUTABLE_APPLICATION_INDEPENDENCE_AND_LIFECYCLE_REPORT.md), [host transfer tests](../../src/application/document-host-transfers.test.tsx) | Open a dirty Document in two apps at different widths. Cancel a Switch after destination preparation. Both paths must preserve the same canonical version and an accessible working session. |
| Window/input ownership | [Window lifecycle tests](../../src/application/window-manager.test.tsx), [SDK adapter tests](../../src/input/code-mirror-input.test.ts) | Compose with a real OS IME while a popup is open, then blur/unmount. Check resulting text, caret, focus, one commit, undo and native keyboard navigation. Repeat with a rejected SVG composition, touch cancel and screen reader. |
| One coordinate convention per boundary | [Grapheme tests](../../src/input/graphemes.test.ts), [Thesis transfer](../../src/features/thesis/model.test.ts) | Round-trip the coordinate specimen, mixed Hebrew/Latin, emoji ZWJ, inline image, empty paragraph and CRLF. Compare wire, logical, SDK and DOM addresses with direction. |
| Range topology and historical reads | [Resident differential](../../src/block-tree/resident-qualification.test.ts), [Ghost tests](../../src/features/ghosts/ghosts.test.tsx), [cross-block tests](../../src/block-tree/cross-text-edit.test.ts) | Cross two annotations and a point, replace their overlap, split, evict, restore and undo. Compare complete metadata, references and file representation for every revision. |
| Bounded canonical work | [Inline bounds](../../src/block-tree/inline-performance.test.ts), [structural bounds](../../src/block-tree/structural-performance.test.ts), [real Flint benchmark](../../scripts/benchmark-flint-typing-browser.mjs) | Hold edit size and local coverage fixed. Vary unrelated Blocks, files, open Documents and Explorer rows. Count planning, validation, snapshots, semantic scans, persistence or network work, property reads and unrelated DOM writes. An increase attributable to unrelated records fails the bound. |
| Occurrence-local drawing | [Shared-occurrence samples](../../docs/qualification/shared-occurrences), [temporary ranges](../../src/runtime/session-decorations.ts) | Compare one visible source, five visible related, five unrelated, five hidden. Count layout reads by occurrence, SVG replacements, DOM nodes, subscriptions and stale results after disposal. Test font load, wrapping, scrolling and zoom against fresh geometry. |
| Manual persistence and authority | [Explicit Save tests](../../src/application/document-save.test.tsx), [native session tests](../../src/persistence/native-session.test.ts) | Type, preview, undo, then explicitly save. Check per-resource dirty state, unchanged disk bytes before Save, exact destination, saved/reopened metadata and independent Space state. Inject stale target or interrupted publication. |
| Resource limits and retention | [Collection measurements](../../docs/qualification/material-collections), [resident report](../../RESIDENT_CELL_BOUNDARY_QUALIFICATION_REPORT.md) | Vary code points, annotations, fragmented history and mounts independently. Record retained heap after final release, allocations per edit, DOM nodes per visible character, peak memory at cold open and final manual save. |

**Cost hypotheses.** A resident splice may shift the suffix of the affected paragraph. Range maintenance can depend on displaced endpoints, CSS on coverage, and geometry on the number and wrapping of visible related occurrences. A changed record does not justify a cost proportional to all vault files or Documents. Loading, explicit indexing, explicit export and Save need separate workloads and ownership of cancellation.

**Future measurement design.** Hold text, annotation distribution, feature flags and visible width fixed across paired runs. Alternate order, warm each configuration, and retain first-open latency separately. Record device, browser, GPU/renderer, build, sample counts and p50/p95/tails. Separate synchronous handler, next frame, settled work and structural counters. Compare output against a correctness oracle before interpreting a speedup. Per-character memory budgets, frame targets and projection fidelity remain architectural review items.

<a id="locality"></a>
## Phase II · Measure the cost of coherence

**TO-BE hypotheses · performance, temporal and operational · L2–L5.** The experiments below compare alternatives for BLOCK, SYNC, MATERIAL, CELL, VIEW and GEOM. They have not been run. The existing headed compact result for five related Portals was 33.8 ms warm next-frame p95 versus 17.5 ms with the manager closed. Instrumented related peers increased range reads; five unrelated Portals produced the same 720 reads per 40 edits as the closed manager. These measurements concern the existing architecture. They cannot rank two unimplemented materialisation strategies. [Historical measurements](../../SHARED_OCCURRENCE_PERFORMANCE_QUALIFICATION_REPORT.md) · [Resident history and memory](../../RESIDENT_CELL_BOUNDARY_QUALIFICATION_REPORT.md)

### Map II.15 · Attribute work to the changed material

```mermaid
flowchart TD
    TX["TX · one accepted edit to B"] --> Content["Update B and affected semantic records"]
    Content --> Edit["Active MATERIAL · local splice"]
    Content --> Peer["Related visible OCC · reconcile once"]
    Content --> Sleeping["Related deferred VIEW · invalidate freshness"]
    Peer --> GEOM["GEOM · affected reflow and shapes"]
    Sleeping --> Demand["On demand · validate or reacquire"]
    Control["Unrelated documents, windows, entities"] --> Count["Control group · zero edit-triggered visits"]
```

Scope is ordinary committed typing. The control arrow denotes a measurement group. Actual costs depend on suffix length, annotation density, visible occurrences and wrapping. Structural edits can have wider justified dependencies. [Repository witnesses](../archaeology/reference-anchors/INDEX.md#a38) · [Counterexample with deleted endpoints](../archaeology/reference-anchors/INDEX.md#a39)

| Paired future experiment | Vary while holding the logical edit fixed | Record and falsify |
|---|---|---|
| Shared resident sequence / independent materialisations | 1, 2 and 5 editable views on the same Block, equal and unequal widths; compare one dirty source, two independent carets and a peer in IME. | Heap per character and endpoint, allocations, retargets, suffix writes, subscriber calls and input-to-frame distribution. Equal text, meaning and Undo after release of any one view. Sharing saves duplicate storage only if lifetime contention and fan-out costs remain bounded. |
| Per-operation patch / whole-Block replacement / scoped reread | 100, 5,000 and 25,000 characters, one-letter insert near start/end, dense/disjoint ranges and multi-Block split. Drop one update. | Bytes copied, full materialisations, surviving character and SPAN reuse, history allocations and gap recovery. A one-letter warm edit must have a path that retains unaffected character objects. A deliberate cold rebind is a separate sample. |
| Mounted / resident-only / evicted | Hold resource constant. Hide then release one peer; close last mount; rematerialise after changing source and width. | Live leases, subscriptions, DOM nodes, native Ranges, timers, peak/retained heap, stale callbacks and first usable input. Unmounted views need a named reason for ongoing update work. No manual file write from eviction. |
| Native editor / plain search excerpt / SVG / distant Scroll | Same Block and ranges; show visible, hidden and pinned-revision peers; perform edit, zoom and reveal. | Count Cell and editor allocations by projection, stale-result rejections, shape rebuilds, proxy hits and time to current result. A plain excerpt and proxy must be viable with zero interactive Cell allocation. |
| Invalidation breadth | Alter one character, wrap width, font, zoom/transform and scroll independently in one of two views. | Layout reads by occurrence and generation, stable SVG nodes and stale hits against fresh geometry oracle. Justify reflow propagation. Count zero geometry work in unrelated views. |
| Annotation endpoints / numerical rebasing | Insert before all ranges, inside one, delete a shared boundary and consume many overlapping ranges. | Numeric exports, endpoint-owner visits, survivor-list scans, suffix moves, coverage changes and visual redraws. Compare complete tuples including affinity against historical/numeric oracle. |
| Irrelevant scale | Increase unrelated files, graph entities, open Documents, windows and Explorer rows with fixed affected material. | Count repository-wide planning, validation, snapshots, persistence, vault discovery, service traffic, subscriptions invoked and unrelated UI reads/writes. Equal output with increased unrelated visits fails locality. |

Use paired real Flint runs for native input, plus tests at each alternative renderer's normal entry point. Report cold admission, steady typing, visible delivery, eviction and recovery separately. Count global callbacks that inspect and decline work as well as visible DOM updates. Record failures of coherence alongside cost. Budget thresholds, permitted search staleness and the lifetime of a dormant materialisation require human review. [Candidate change semantics](../specifications/block-synchronisation.md#change)

## Glossary

- [Correctness oracle](../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Portal](../ontology/glossary.md#concept-portal) — Material providing access to another target such as a block, section or passage.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Position / Range](../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Text splice](../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
