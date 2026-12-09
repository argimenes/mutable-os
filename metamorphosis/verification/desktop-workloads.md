# Interaction hot path and desktop workload evidence

**L3–L6 · TRANSITION.** Editing a local passage remains the chief latency constraint. Distinguish work that must happen before feedback, work triggered by actual changes, and avoidable work that should never enter the path. [Earlier comparison plan](knowledge-workloads.md) · [Runtime witnesses](../archaeology/witnesses.md#w21)

**TO-BE critical paths.** The graph names required outcomes. A transient presentation change does not create a resource edit.

```mermaid
flowchart TD
 I["Native input"] --> O["Resolve eligible local owner"]
 O -->|committed text| T["Bounded mutation, affected endpoints, history and dirty state"]
 T --> V["Immediate text, selection and caret"]
 O -->|caret or selection only| V
 O -->|explicit semantic invocation| C["Resolve scoped intent, capture source, show surface"]
 C --> Q["Cancellable query with generation"]
 O -->|move or resize| P["Local geometry preview"]
 P -->|gesture ends| B["Commit bounds once"]
 T -->|actual visible reflow| G["Frame-coalesced geometry reads then writes"]
 T -->|changed reference membership only| M["Affected subscribers"]
```

| Action | Synchronous correctness | Eligible later work and exclusions |
|---|---|---|
| Ordinary insertion | Actual owner, composition state, affected text/annotation boundaries, canonical validation, Undo, cheap dirty bit and immediate feedback. | Coalesce related visible geometry only. No full snapshot, repository/vault scan, inactive app dispatch, unrelated row, SQL discovery, indexing or AI request. |
| Caret / selection | Maintain local direction and target, time ownership and keyboard behaviour correctly. | Notify actual range transitions and visible tools. No content transaction or serialisation. Reuse valid occurrence geometry. |
| Open Scry / Pivot | Capture logical source/owner, admit visible surface, establish required focus policy. | Read only relevant candidates, summaries or selected details. Abort stale reads. Closing releases listeners/markers before eligibility changes. |
| Switch apps | Enforce guards, choose current instance and host, release old active input and focus eligible destination. | Resume or acquire requested presentation. Blocked switches preserve origin. Avoid waking every app or materialising hidden views. |
| Move / resize Window | Capture a permitted gesture, preview valid bounds, maintain pointer/keyboard cancellation. | Batch necessary layout reads before DOM writes. Commit presentation bounds on completion. No Document edit, history scan or window-wide search on every pointer move. |

**TO-BE activation, residency and subscriptions.**

```mermaid
flowchart LR
 D["Discoverable app metadata"] -->|explicit invocation| S["Session and required services"]
 S -->|mount| V["Visible occurrence and subscriptions"]
 V -->|minimise| H["Retain required session dependencies"]
 H -->|release paper| X["Remove visual listeners, geometry and DOM"]
 H -->|restore| V
 H -->|last owner and guards pass| R["Release session resources"]
```

**Recorded results.** In the paired Flint/Scroll headless Chrome fixture, enabling release of minimised Flint reduced hidden peer text mutations from 40 to zero per 40 edits and mounted paragraphs from 16 to eight. Both Document sessions remained resident. Compact handler p95 changed from 5.5 to 3.8 ms; expanded handler p95 changed from 17.9 to 19.5 ms. The reproducible finding is the eliminated hidden work. In a separate real Flint benchmark with 250 paragraphs, 25,000 characters and 40 edits, the input-ownership report recorded 1.60 ms median handler time before and after, p95 of 6.50 and 5.60 ms and zero snapshots. Fifty ownership classifications with 300 unrelated mounts required no mount enumeration or layout reads. These historical runs cannot establish physical input-to-display latency or general speedup. [Lifecycle qualification](../../MUTABLE_APPLICATION_INDEPENDENCE_AND_LIFECYCLE_REPORT.md) · [Ownership qualification](../../EDITOR_INPUT_OWNERSHIP_IMPLEMENTATION.md)

### Proposed future comparisons

| Workload pair or sweep | Measurements and regression witness |
|---|---|
| Cold desktop startup, ordinary Document open, first launch of an inactive app | Separate shell input-ready, first source feedback, first usable app surface and service acquisition. Count eager imports, listeners, workers, filesystem reads and retained memory. Compare matched open tasks with Obsidian on the same device/content and cold/warm conditions. |
| Switch resident Flint/Scroll, open one/many windows, restore named session | Count admitted/blocked mounts, focus readiness, rematerialisations, restore queue concurrency, stale callbacks and correct resource/selection. Compare switch latency distributions for equivalent text documents. |
| Move/resize normal window and cancel under viewport change | Count layout reads per affected frame, writes, unrelated document/geometry notifications and content mutations. Check keyboard, capture loss and transform correctness. |
| Real Flint typing with unrelated apps installed, then active, hidden and minimised | Hold text, affected properties and visible dependency count fixed; vary unrelated windows and subscriptions. Report input handler and visible feedback tails, affected-record reads, snapshots, scans, unrelated updates, memory and peer mutations. |
| Invoke/dismiss Scry and Pivot repeatedly, with slow and superseded reads | Count query launches/cancellations, listeners, services, temporary marks and late focus attempts. Measure first usable result separately from input response. |
| Enter and leave native, CodeMirror and SVG editors | Compare local navigation, composing, remapped shortcuts and return to prior owner. Count path classification reads, duplicate commands, canonical commits and incorrect history effects. |
| Release last app resource, reopen dirty retained source and restore after restart | Compare heap, mounts, workers and subscriptions before/after, verify resources retained for a reason, distinguish hot session retention from descriptor reconstruction. |

Record hardware, OS/browser, display conditions, settings, fixtures, sample count and cache state. Repeat comparable tasks, report p50/p95 and tails with counters, and test interactive feedback on real hardware alongside headless observations. Keep numerical budgets open for human review. This phase executed no product benchmarks.

## Glossary

- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Surface / Face](../ontology/glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Document](../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Qualification](../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Viewport](../ontology/glossary.md#term-viewport) — The visible area of a mounted presentation.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
