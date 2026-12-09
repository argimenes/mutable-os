# Qualification evidence and implementation sequence

**TRANSITION · proposed gates · 9 December 2026.** Use Git `9a498646` as the control for proposed changes. Preserve the existing I5-B comparisons and I5-C feature-off workload. Acceptance criteria below describe future assignments unless explicitly marked measured here. The [inventory](report.md) and [atlas](../../atlas/computational-coherence.md) identify each decision’s owner.

## What has been measured

**Archived Chrysalis evidence.** Both implementations already coalesced each subscriber’s eight offers. The shared coordinator reduced host requests from 32 to 1 for 256 offers, executed the same 32 reactions, consumed the same damage and ended with zero pending keys. In hosted Chrome, adding 256 unrelated annotated Blocks left measured local-edit counts unchanged. A front insertion in a wrapped passage cost one measurement pass and 64 adapter reads in each live occurrence. A paint-only change made five retained SVG updates with zero layout reads, allocations or removals of SVG elements. A browser trace is needed to determine how many actual layouts correspond to these counts. [Scheduler comparison](../../chrysalis-i/qualification/i5c/candidate/scheduler-comparison.json) · [Hosted laboratory](../../chrysalis-i/qualification/i5c/candidate/laboratory.json) · [Historical gate and feature-off controls](../i5c/qualification.md)

**Repeated for this investigation.** Node 22.12.0 passed 18/18 focused frame and geometry tests, including reentrant scheduling, headless edits, bounded suffix work and invalidation between Measure and Paint. The standalone Chrome oracle passed its 12 named geometric cases including wrapping, bidi, supplementary characters, point, font, resize, scale and scroll. Locally resolved esbuild emitted a target warning for ES2023 during that run. The [review probes](probes.md) reproduced the independent-registry, async, lifecycle, late-join, stale semantic value during Paint, pending-read and mandatory-lane observations. They exercise actual implementation boundaries with synthetic rectangles. The full 220-test result belongs to the archived candidate run. All 188 entries in its published source manifest matched this checkout. [Focused test output](evidence/focused-tests.tap) · [Native oracle output](evidence/native-geometry.json) · [Probe output](evidence/probes.log)

```sh
node --experimental-strip-types --test metamorphosis/chrysalis-i/test/{frame-coordinator,occurrence-geometry}.test.mjs
node metamorphosis/chrysalis-i/test/geometry-browser.mjs
```

### Real Flint comparison and trace

The existing Michelangelo-letter workload loads the product application in Chrome. Its timed loop dispatches synthetic beforeinput events alternating insertion and backward deletion. It measures dispatch, a microtask boundary and elapsed time **from dispatch start to the next RAF callback**. That interval includes the handler and scheduling delay. It cannot establish how long the browser spent in reflow or when pixels reached the display. The diff between `0e8254c9` and `9a498646` under `src/` and `scripts/` is empty. The measured Flint route runs outside the Chrysalis Frame Coordinator. That distinction matters when interpreting the historical increase from 6.5 to 10.6 ms. [Benchmark source](../../../scripts/benchmark-flint-typing-browser.mjs) · [Historical driver](../i5-consolidation/qualify.sh)

| Run, 12 samples each | Sync median / max (ms) | Dispatch to RAF median / max (ms) |
|---|---:|---:|
| [Corrected I5-B](../../chrysalis-i/qualification/i5c/consolidated/flint.json) | 6.5 / 12.9 | 19.9 / 650.8 |
| [Archived I5-C](../../chrysalis-i/qualification/i5c/candidate/flint.json) | 10.6 / 14.8 | 21.7 / 668.9 |
| [Fresh 1](evidence/flint-1.json) | 6.2 / 13.1 | 16.5 / 425.1 |
| [Fresh 2](evidence/flint-2.json) | 6.2 / 11.6 | 15.6 / 428.2 |
| [Fresh 3](evidence/flint-3.json) | 6.1 / 12.6 | 16.6 / 412.2 |
| [Separate traced run](evidence/flint-traced-samples.json) | 9.2 / 15.4 | 21.9 / 231.6 |

All four fresh runs restored the text and reported zero repository snapshots, native status reads, service fetches and Worker starts. The vaultRows result counted zero visible Explorer rows at final observation. A separate counter is needed to detect a vault scan. With 12 samples the harness’s p95 selects the maximum. This sample size cannot establish population tail latency.

**Environment and warm-up.** Three sequential fresh browser profiles plus a fourth with tracing. Apple M1 arm64, macOS 27.2.1, Node 22.12.0, Google Chrome 158.0.8127.108, default headless software-GPU harness, normal caret and development Vite serving. Default letter SHA-256 `d4d3546c61429a6ddef068a551670a65b1a0d73fb2592dee42a7711aede6ade8`. The harness waits for mount, startup settlement, selection restoration and frame turns before timing. These runs preserve the historic configuration including the first input. There was no discarded warm typing cycle. System load, power state, OS scheduling and display presentation timing were uncontrolled.

```sh
run_dir=$(mktemp -d)
for trial in 1 2 3; do
  BENCHMARK_OUTPUT="$run_dir/$trial" BENCHMARK_TYPING_SAMPLES=12 \
    BENCHMARK_SKIP_SCREENSHOT=1 BENCHMARK_SKIP_CPU_PROFILE=1 \
    node scripts/benchmark-flint-typing-browser.mjs || exit 1
done
BENCHMARK_OUTPUT="$run_dir/traced" BENCHMARK_TYPING_SAMPLES=12 \
  BENCHMARK_SKIP_SCREENSHOT=1 BENCHMARK_SKIP_CPU_PROFILE=1 BENCHMARK_CELL_TRACE=1 \
  node scripts/benchmark-flint-typing-browser.mjs
```

**Browser evidence.** Select events starting on the marked main thread from the first dispatch-start through the last start plus its measured RAF interval. The trace contains 12 Layout events totaling 24.746 ms and 12 UpdateLayoutTree events totaling 11.175 ms in this window. Zero of either fell wholly within a marked synchronous dispatch. One MinorGC of 1.810 ms did. The longest traced sample was input 8, at 7.0 ms synchronous and 231.6 ms to RAF. Within it, one Layout occupied 2.087 ms and one UpdateLayoutTree occupied 0.329 ms. Those activities leave most of the wait unexplained. The trace covers selected categories and thread identity. Events can nest, so adding all durations would double-count work. [Sanitized trace events in microseconds](evidence/flint-trace.json) · [Elapsed samples in milliseconds](evidence/flint-traced-samples.json) · [Trace collector](../../../experiments/lightweight-cells/qualification/trace.mjs)

The higher archived dispatch median did not recur in the three untraced runs. Long waits occurred on both historical revisions and in all fresh runs. Retain Flint as a product guard. Attribute the effects of the scheduling change using the Chrysalis drawing and typing workload with matched coordinator controls. Input-to-display latency and the cause of the long waits remain open.

## Qualification protocol for a changed implementation

Use the same fixture, viewport, zoom, font readiness, GPU mode, browser build, hardware, power mode and input order for paired runs. Alternate control/candidate order across fresh profiles. Report cold start separately, then use a fixed untimed fixture cycle with drained queues. Preserve raw per-run samples and trial counts. Compare I5-C enabled/disabled, then compare identical semantic presentation with private versus shared host clocks. Only the latter isolates scheduling. If variability spans the proposed budget, increase paired trials before making a release claim.

| Property | Observation and adversarial control | Pass condition |
|---|---|---|
| Atomic correctness | Earliest Block observer reads a peer participant. Last owner observer uses synchronous detail. Deferred consumer attempts late detail. Refuse a stale edit, then Undo/Redo across a save checkpoint. Exercise structural-only owner, replay-retained editor and reopen. | Same content, revisions, dirty state, history, refusal and terminal behavior. No partial result or borrowed detail escapes. [Publication review](../i5c/publication-review.md) |
| Immediate input | Pause frame and background queues. Type, make a backward selection, copy/cut, commit/cancel IME and add/remove ephemeral runs. Exercise a peer at another width. | Immediate native feedback and directed selection match the oracle. Zero snapshots, scans, background saves or canonical transactions from provisional input, mode switch or drawing. Committed edits preserve validation and replay. |
| Coherence and extension independence | Independently register a raw bounding box and lane bracket, late Minimap and failing inspector. Exercise live and clipped saved occurrences. Close a binding or commit a header change in a peer Measure/Paint callback. Throw from the diagnostic handler. | Same contract suite passes for first-party and independent providers using public capabilities. Never deliver an incompatible pair as exact. Healthy siblings continue. Geometry produces zero source mutations and zero heading/reference inventory rebuilds. |
| Locality and avoided work | Hold visible demand, annotation density and edit fixed. Vary unrelated Blocks, providers, dormant occurrences, prefix demands and vault size independently. Count source/property reads, index-entry moves, full validation/planning, snapshots, status reads, network requests, DOM writes and work through drained frames. Separately grow genuinely affected suffix and overlap density. | Output equals fresh recomputation. Unrelated work stays constant or zero for each charged operation. Report growth for affected dependencies and maintenance. No-demand and passive-read controls issue zero measurement requests. |
| Browser latency | Exercise genuine keyboard input via browser automation in Chrysalis and Flint. Collect input delay, processing and presentation delay via Event Timing where available. Mark style recalc, Layout, Paint, forced layout stacks and LoAF script attribution. Record RAF intervals, long frames, p50/p95/p99/max, sample sizes and representative slow traces. | Match behavior first. Establish control variability and a reviewed budget on specified hardware. Validate a headed run. Browser presentation timestamps are proxies for visible feedback. [Input timing](https://web.dev/articles/optimize-inp) · [Long Animation Frames](https://developer.chrome.com/docs/web-platform/long-animation-frames) |
| Allocation and caching | Count active rows, raw spans, hits/misses, retained boxes/estimated bytes, native reads, claims and SVG allocations. Profile heap/GC separately. Reveal, oscillate zoom, close and remount repeatedly. Compare last-user eviction with bounded retention. | No unbounded growth. Identify invalidation/non-reuse reasons. Compare heap at matched GC boundaries alongside deterministic live-resource counts. Native DOM memory can fall outside JS heap. |
| Cancellation and attribution | Tag offers by scope/provider and cause. Count submissions, supersessions, executions, cancellations, age, coverage, revision and live registrations. Close during yield or publication. Compare instrumentation disabled/enabled. | After closure, zero eligible callbacks, deliveries and owned drawings for that component. Healthy peers progress. Sampled logs have entry/byte caps and release object references. |

A diagnostic record can carry operation, owner/scope, cause, predecessor/source stamp, affected region/count, phase, duration and disposition (reused, superseded, cancelled, ran or unavailable). Count jobs pending, live leases and retained bytes as gauges. Count cache hits, demand visits and released claims cumulatively. Use development assertions for inappropriate DOM reads/writes through owned adapters. Native trace attribution covers browser calls outside those adapters. A later diagnostic panel should be able to inspect these records passively.

## Prioritized roadmap

Each row proposes a reviewable increment. Preserve a pinned control and deterministic work counters before each implementation. Record the real caller, state and coordinate owner, success/failure/release breakpoint, signature and closure captures, glossary links and independent reader’s finding in the owning passport. Compare the historical oracle and a fixed-relevant-work/growing-unrelated-data test. Update explanations at the changed decision sites. Use default-on flags for major new features and preserve existing feature-off controls. The architect retains acceptance of the sequence.

### 1 · Corrections before I5-C closure

| Task and dependency | Expected gain and risk | Acceptance |
|---|---|---|
| C1. Inject host rendering environment. Depends on the existing scope factory and lazy mount acquisition. | Cross-application ordering with independent provider configuration. Wrong host fallback can mix Windows or miss late-layout phase detection. | Two real registries in one host enqueue in reverse phase order. Exactly one native request, all Layout before all Measure before all Paint. Separate hosts progress independently. Closing A cancels only A. Headless runtime requests zero frames. Include property effects and idle-only caret reconciliation. |
| C2. Bind component cleanup to its failure boundary. Depends on mount disposal, Channel withdrawal and frame child. | One owner releases listeners, demand and drawings on normal and failed exit. Reentry during cleanup or adopting into a closed scope can orphan resources. | Throw in Minimap Paint or receive, then in inspector cleanup. Subsequent publications increment neither closed component’s count. Repeated dispose is harmless. No leaked subscriptions, SVG, pending keys or demands. A sibling still renders. |
| C3. Enforce synchronous reactions at the common execution site. Depends on C2 for complete containment. | Diagnose promise returns. Stricter types affect named void callbacks. An async continuation can still call external APIs. | Compile inline sync, named callbacks and rejected async cases. Exercise normal drain and exact Layout with resolved, rejected, foreign-realm and throwing-getter thenables. No unhandled rejection, duplicate terminal diagnostic or lost peer reaction. Captured SDK drawing handles expire. Document migration and JavaScript limits. |
| C4. Stamp and fence joined slices, make passive reads pure. Depends on the semantic bridge, writer publication timing and geometry invalidation. | Disambiguates semantic and physical changes. An owner-wide stamp could cause a full binding sweep per edit. | Edit a header between Measure callbacks, again from an earlier renderer’s Paint, and read during earliest CC01 publication. Withhold an old pair until current eligibility is proven. Font/resize changes geometry without advancing semantic revision. Unrelated edits cause zero eager binding sweeps. Ten pending peeks cause zero invalidations, enqueues and native reads. Recovery arrives even if boxes compare equal. |
| C5. Supply coherent late observation. Depends on C2, C4 and the existing Channel. | Removes early-subscription requirement and private ID discovery. Reentry or removal during installation could expose a partial batch. | A late Minimap gets installed inventory, then ordered changes/removals. Subscribe in a callback, mutate during reset, close a sibling mid-batch, force gap/reset and remount at the same numeric revision. Output matches fresh scoped inventory. No history log, full Document snapshot or per-edit image copy. |

C1 and C2 can be reviewed independently. C4 can be designed against the public reader before changing renderer callbacks. Retain compatible registration and inspection paths while consumers qualify the replacement. Return any necessary breaking change for explicit review.

### 2 · Consolidation before I6

| Task and dependency | Expected gain and risk | Acceptance |
|---|---|---|
| P1. Separate raw measurement from stroke placement and gutter decisions. Depends on C4. | Raw clients reuse geometry without modifying line layout. Splitting can duplicate reads or create endless gutter feedback. | One coincident raw miss, independent stroke claims. A bounding box adds zero claims/gutter writes. Existing proof bracket and underlines retain native-oracle positions, overflow and bounded gutter convergence on live and saved text. |
| P2. Qualify a minimal demand lease, coverage, fidelity and pin ownership. Depends on C2, C4–C5 and P1. | Share between exact navigation and coarse overview. Merging can inflate precision or release another consumer’s work. | Two consumers share an interval. Change one demand and close the other during a read. Obsolete work cannot install. Passive subscription does zero measurement. Coarse overview plus exact caret charges exact cost only to the target and proven dependencies. Verify public package use. |
| P3. Qualify legibility and total work at changed boundaries. Depends on C1–C5 and P1–P2. | Ensures the cost removed from consumers exceeds infrastructure added. Broad ports or wrappers can hide the same coupling. | Trace Minimap, temporary inspector and proof bracket through registration, refusal, failure and release. Inventory responsibilities and code removed plus new ownership state. Review captures and signatures above six parameters. Repeat deterministic/browser controls, including stale reads and resource gauges. |

Minimum prerequisites are per-environment cadence, scoped revocation, coherent reads with explicit coverage/fidelity, and shared geometry independent of stroke lanes. Carry these proposals alongside I5-D and I5-E in the [authorized roadmap](../../specifications/chrysalis-i/roadmap.md).

<a id="i6"></a>
### 3 · Investigate and qualify during I6

| Task and dependency | Expected gain and risk | Experiment and exit criterion |
|---|---|---|
| V1. Block windowing and logical selection. Depends on P2 and existing topology/navigation. | Bound mounted work in a long Document. Eviction can lose IME, focus, scroll position or selection direction. | Use many Blocks at two widths. Keep logical anchor/head, direction, Block-local scalar gaps, owner and epoch. Pin active editing/composition and required native endpoints. Evict intervening Blocks. Reveal an estimated offscreen target, then obtain an exact caret or decline. Copy across unmounted content from the source, Undo, scroll away/back and close one mount. Compare selection, scroll anchor and text with the unwindowed oracle. Count mounted nodes, reads and cancelled work. |
| V2. Intra-Block coverage and enormous paragraph. Depends on V1, raw boxes and passive states. | Restrict exact demand to visible content. Native layout may still shape the entire paragraph, or a truncated context may produce incorrect lines. | Scale a single no-LF paragraph through 10k, 100k and 1M scalars, with mixed bidi, combining sequences, fallback fonts, long tokens and style changes. Edit start/middle/end at two widths. Compare full native layout with viewport plus overscan and a candidate restart frontier. Check interior fragments, true endpoints, caret/hit and selections against a fresh DOM. Measure layout time, DOM size and demand visits separately. If restart equivalence fails, discard that shortcut, expose pending/estimated offscreen state and report remaining browser cost. |
| V3. Representation transitions. Depends on V1–V2 fidelity findings. | Avoid detailed rendering when zoomed out or hidden. Churn or cross-occurrence reuse can corrupt selection and geometry. | Scroll, resize, oscillate zoom around both hysteresis thresholds, change font, add/remove ephemeral runs, retrieve an older clipped fragment spanning the viewport. Show a silhouette in a Scroll and interactive text in an active occurrence. Promote on focus. Require zero canonical edits from transitions, no persisted Cells, correct clipping, bounded transition count and valid remount. A Portal borrows source identity and owns placement, clipping and focus. |
| V4. Test cancellable background preparation against an observed bottleneck. Depends on scoped cancellation, revision fences and a measured I6 job. | Reduce competition with input. One long unit or a flood of obsolete jobs can starve other work. | Compare bounded local slices with synchronous control for offscreen height estimation and private index-page preparation. Replace inputs during yield, flood a faster producer and hide the mount. Bound outstanding jobs per scope/key and rotate ready units. Track oldest waiting age, stale completions, peak bytes, unit p99 and input-to-paint. Tune budgets only after measuring device headroom. Defer shared scheduling if only one consumer benefits. |

For a crossing Property the owner retains the complete Segment. Measure its clipped intersection and required shaping context. Define which adjacent window owns a zero-width point at their shared edge. An older saved fragment never needs the live writer to recover geometry. Provisional IME may hide exact results locally until commit/cancel. Exercise each case with an independent renderer and an unaffected peer. Historical Speedy’s previous/current offsets provide a design precedent for selective redraw. Compare interior fragments and reuse valid geometry in occurrence space. [Original geometry cache](../../../src/library/original/modules/speedy/editor-new-2.js) · [Current native oracle](../../chrysalis-i/test/geometry-browser.mjs)

### 4 · Valuable capabilities deliberately deferred

| Candidate and dependency for reopening | Benefit and risk | Evidence needed |
|---|---|---|
| Common headless derived-view SDK, after real outline and Linked Entity References consumers | Shared initialization/recovery. A broader engine duplicates Solid and hides index maintenance. | Two independent reducers share the output contract. Retarget one Property, recover from a sequence gap, grow unrelated records. Compare with fresh builds and count zero inventory/summary refreshes from ordinary typing and offset rebasing. |
| Workspace spatial index, after representative Scroll/Portal or graph workloads | Lower intersection/nearest query costs. Large overlapping or moving objects can dominate maintenance. | Compare spatial hash, R-tree/BVH and hierarchical bounds with a scan and exact postfilter. Measure update plus query p95, candidates and bytes on clustered and sparse fixtures. |
| Representation registry or cross-job scheduler/worker pool, after V3–V4 | Provider substitution and compute sharing. An early API can enshrine arbitrary thresholds, unfair policies and worker transfer costs. | Two distinct applications swap providers/runners under the same correctness, cancellation and revision oracles. Measure simpler callers and lower total cost than local implementations. |
| Developer inspector UI or longer-lived geometry cache, after counters and a real reopen workload | Explain costs and reduce remount churn. Observer overhead and retained resources can dominate. | A passive inspector identifies an injected offender with zero geometry demand. A byte-capped cache measurably improves repeated reveal, respects the reviewed memory limit and releases at closure or incompatible epoch. |

### 5 · Patterns investigated and rejected for this design

- A global mutation/damage bus, universal mutable store or dependency graph would route irrelevant edits to unrelated owners. Participant deltas, scoped Channels and specialized indexes already encode the useful dependencies.
- A global clock singleton, continuous game loop or scheduler that time-slices authoritative writes would weaken environment isolation or atomicity. Event-driven frame queues and private, abandonable preparation serve the actual callers.
- Durable event sourcing solely for geometry catch-up would retain obsolete presentation history. An owner-scoped current image and subsequent changes suffice.
- A universal spatial tree, Entity Component System, parallel virtual DOM or general GPU renderer would introduce competing representations. Revisit a specific backend only with a demonstrated workload and domain oracle.
- Automatic exact measurement at every zoom level, unconditional post-edit cell sweeps and convergence inferred solely from equal endpoints would compromise locality or correctness.

## Glossary

- [Bounded work](../../ontology/glossary.md#term-bounded-work) compares cost for a fixed relevant operation as unrelated data grows.
- [Control](../../ontology/glossary.md#term-control) is a fixed revision or configuration receiving the same inputs as the candidate.
- [Occurrence](../../ontology/glossary.md#term-occurrence) is one mounting with its own physical coordinates and release boundary.
- [Viewport](../../ontology/glossary.md#term-viewport) is the visible region of a mount. Source intervals use Block-local scalar gaps. Native offsets count UTF-16 units from the projected passage start.
- [IME composition](../../ontology/glossary.md#term-ime) is provisional platform-managed input that must survive presentation changes.
- [Qualification](../../ontology/glossary.md#term-qualification) provides behavior and work evidence for a stated guarantee.
