# Knowledge infrastructure and local-first responsiveness

**PERF · L3–L6 · evidence and future verification.** Ordinary block editing should remain immediate as unrelated knowledge grows. Obsidian supplies an experiential reference. Compare tasks where content and interaction can be matched. Record specialised Mutable workloads in their own right. These are proposed experiments. Phase III ran no product benchmarks. [Approved ambition](../decisions/register.md#adr-007) · [Existing evidence plan](evidence-plan.md)

### Editing hot path and capability activation

```mermaid
flowchart LR
 I["Input owner and composition state"] --> M["Local edit and affected boundary maintenance"]
 M --> H["Canonical local validation, history and dirty bit"]
 H --> V["Immediate text, caret and selection feedback"]
 H -->|affected visible geometry| G["coalesced frame: read then draw"]
 H -->|changed reference membership only| U["affected semantic subscribers"]
 H -->|user saves| S["persist and reconcile saved facts"]
 S -->|activated and authorised| R["index or retrieve"]
```

- Resolve who owns the keystroke, respect IME/provisional state and update the affected text, boundaries and available Undo atomically with the committed edit. Immediate caret, selection and correct DOM feedback depend on this. A temporary search marker or mode switch stays session-local until committed.
- A change to an Entity binding can alter membership. Ordinary typing that only shifts offsets does not. Resolve ranges when previewing/navigating. Draw only invalidated visible decorations, share Block-relative measurements, read before writes and release hidden/removed occurrences. A frame callback that scans the whole Document still incurs full cost.
- Eliminate work that the edit does not require. Count vault discovery, SQL writes, full snapshots, unrelated validation, backlink inventory rebuilds, Explorer row publication, vector and AI requests. Debouncing a needless scan leaves the dependency in place. Manual Save and confirmed source revisions can trigger later persistence/index work with cancellation and stale checks.
- A cache or service may remain cold until a user opens the relevant capability. Track registration overhead, leases, listeners, worker setup and memory through activation and release. Record recovery after dirty state, a changed saved generation or an interrupted index build. [Text authority](../specifications/text-graph-authority.md) · [A61](../archaeology/reference-anchors/INDEX.md#a61)

```mermaid
flowchart LR
 U["More unrelated Documents, Entities or inactive apps"] --> W["storage, startup or explicit workspace queries"]
 L["Local edit"] --> A["affected text, ranges and visible reflow"]
 B["Active background index"] --> C["possible CPU, I/O and memory contention"]
 W -. measure leakage into editing .-> A
 C -. measure tails and cancellation .-> A
 X["Open specialised surface"] --> Y["acquire limited subscriptions or worker"] --> Z["release when last owner closes"]
```

### Historical observations with limits

| Source and workload | What was observed | Limit |
|---|---|---|
| Gloss Stage B Chrome fixture, 32,400 characters, 36 paragraphs, 243 Gloss definitions, separate 18,000-character Document | Across tested mode, typing, edit and navigation operations the report recorded zero repository snapshots, projection builds, unrelated projection updates or network requests. Typing included 1,001 vault rows. | These are bounded-work witnesses for specific paths. Manual persistence was measured separately. Screenshot timing includes capture overhead. [Report](../../docs/development/glosses/GLOSS_MODE_STAGE_B_QUALIFICATION.md) |
| Scry lexical search, partial production coverage | Five Poe results for “Prospero” at 512 ms cold and three Theseus results for “composition” at 45 ms warm. Source verification passed. The hosted Scry run reported 6.25 s cold / 3.15 s loaded for Document open. | Different queries preclude a cold-to-warm speedup claim. Opening includes admission/render/reveal. Attribution to indexing or parity with Obsidian is unproven. [Milestone C](../../docs/development/NATIVE_VECTOR_SEARCH_RAG_MILESTONE_C_FINAL_ACCEPTANCE.md) |
| Phase II native resident and visible-occurrence evidence | A shared character sequence, independent CodeMirror state and additional visible Portal rendering reveal separate costs for residency and active occurrences. | A hidden or unmounted projection has a different workload. Retain previous fixture definitions before comparing. [Phase II evidence](evidence-plan.md) · [Local synchronisation](../specifications/block-synchronisation.md) |

### Extension and contraction of retrieval

Compare lexical-only, hybrid and alternative-model configurations on the same approved excerpts. Keep passage grain, source fingerprints, units, permission and changed generations visible. Compare extractor, tokeniser/chunker, embedding and ranking versions separately. Changing ranking can reuse compatible vectors; changing dimensions or source interpretation can invalidate a partition even if text is unchanged. Simulate an incomplete generation, a revoked grant and a removed provider. Time verified source opening separately from retrieval. Record coverage, false source matches, discarded stale work, billed or local work and the cost to typing when dormant. A scored neighbour remains a derived suggestion until a researcher authors a semantic statement. [Provider exercise](../atlas/extension-first-exercises.md#e08) · [DS12](../atlas/data-structure-passports.md#ds12)

### Future workload matrix

| Workload | Hold constant or vary deliberately | Observe and distinguish |
|---|---|---|
| Cold launch, then ordinary open | Same device, vault, textual content, cache state and startup condition. Vary installed inactive apps, specialised Block registrations and graph size. | Time to input-ready vs time to first usable source. Count eager imports, filesystem reads, worker starts and admission/materialisation work. |
| Native Flint typing and IME | Same passage, affected annotations and visible occurrences. Increase unrelated Documents, Blocks, graph nodes and inactive apps independently. | Real input-to-text/caret latency, p50/p95/tails, correctness of composition/Undo, affected record reads, snapshots, layout reads, unrelated row updates and network calls. |
| Caret movement and selection | Same text, wrap width, range, font and visible occurrence count. Repeat with hidden projections and semantic panels closed/open. | Input ownership, hit tests, geometry cache misses, reads/writes and redraw locality. |
| Document switch and reopen | Clean/dirty, resident/evicted, one/many views, matched text. | Time to focus, resident memory, rehydration, stale reads, selection restoration and asynchronous work remaining. |
| Workspace lexical search and Entity discovery | Match query and corpus, warm/cold state. Separate alias lookup, source passage hits and incomplete saved coverage. | First usable result, paging, FTS/query work, cancellation, disk reads and correct completeness. |
| Graph query and aggregation | Fix centre and fan-out while unrelated graph grows, then vary fan-out, repeated roles and result limit. | Rows/edges visited, page completeness, partial counts, tail latency and source verification cost. |
| Background indexing active / idle | Same edit trace, concurrent single-resource and bulk reindex, old/new save generations. | CPU/I/O contention, input tails, cancellation latency, stale-result exclusion, reindex scope and throughput. |
| Memory and release | Baseline, repeated acquire/close, hidden vs visible views, dirty retention and vault switch. | Heap/worker/lease counts, retained DOM/Cells, queue depth, whether released owners still receive updates. |
| Workspace growth | Increase unrelated Documents, Blocks, knowledge records, assets, hidden projections and inactive applications one axis at a time. | Distribution of local work at fixed affected material and independently measured growth costs of deliberate global queries. |

Compare equivalent open, type, select, switch and local text-search tasks on the same hardware, data, display settings and application state in Obsidian and Mutable. Record versions, extensions, startup conditions, sample counts and instrumentation overhead. Repeat interleaved runs, report distributions and outliers, and check that each application really completed the same user-visible action. For Mutable, use the real Flint typing benchmark alongside observed browser interaction and bounded-work counters. Headless frame timing alone cannot establish human-perceived latency. Numerical budgets and acceptable contention remain review decisions. [Questions](../progress/open-questions.md)

## Glossary

- [Bounded-work check](../ontology/glossary.md#term-bounded-work) — A check that measures the work caused by an operation as unrelated data grows.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Capability / permission](../ontology/glossary.md#concept-capability) — A capability makes an operation available for a target. Permission determines whether the current caller may invoke it.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Projection](../ontology/glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
