# Chrysalis I — I1-D Delta and anchorage

**TRANSITION · 8 December 2026 · submitted for final I1 review.** Inserting before 10,000 annotations now publishes one text splice and zero Property records. Inserting inside 10,000 overlapping annotations can change all their textual memberships at the same cost to Property publication. A reader can still request exact numerical before/after values for an identified Property. The native editor and Solid host use the same owner, public Editor and existing default-enabled I1 entry. [SDK contract and migration](../specifications/chrysalis-i/sdk.md#i1-d-committed-delta)

## Representation and ownership

The Document allocates Property IDs and owns one history across its Blocks. Each text-bearing Block indexes its live Properties by ID. A range has a start and an end gap between Unicode scalars. A gap can follow the scalar on its left or precede the one on its right, including the outer text sentinels. The registered type selects that side independently at each endpoint. The directory interns each occupied (gap, side) pair. Its users are grouped by starting and ending role. Indexed numerical endpoints per Property would duplicate coincident positions. Attaching every boundary to a raised Cell would make a headless edit depend on a materialisation. [I1-C candidate evidence](CONSOLIDATION.md#what-to-store-at-a-boundary) · [Endpoint directory](core/anchors.ts)

A page holds up to 128 handles with a shared base. Binary lookup finds the cut. Moving a suffix updates bases and at most one partial page of handles. The writer can therefore translate a shared boundary once even if thousands of Properties use it. Index maintenance releases unused handles, drops empty pages and merges small neighbours. An augmented AVL tree groups identical endpoint pairs and retains the largest end handle in each subtree. A query can find a covering range with both endpoints outside the query. Spared handles keep their order across a splice, so subtree maxima stay valid through translation. The second index supplies the overlap query that the I1-C endpoint directory could only answer by scanning every Property. [Overlap index](core/intervals.ts) · [Owner integration](core/properties.ts)

## Publication, replay and reader responsibilities

Every accepted edit installs the text, anchor and interval changes, and history before publication. The frozen Delta carries the target and the owner revision transition. The splice carries both logical and UTF-16 information. Explicit changes identify creation, retirement or the particular boundary referents that changed. A scalar coordinate or covered text can change independently of these events. I1 admits nonempty ranges with a fixed type. Future authored payload edits belong to the semantic header operation. A deliberate point remains a separate future type. [Range and replacement rules](../specifications/chrysalis-i/transactions.md#splice-and-range-policy)

A synchronous subscriber can call `editor.detail(delta, id)` and retain the immutable result. The lookup verifies the exact target publication and reconstructs the preimage of spared anchors from the inverse splice. A delayed caption uses `editor.mark(id)` for the latest value. A consumer requiring a particular owner revision passes it to `mark` and handles stale rejection. An unsupported or failed mounted client can release its lease and remount from current state. An owner revision may advance on a sibling without any Block delivery here. [SDK declarations](sdk.ts) · [Independent revision tests](test/delta.test.mjs)

Undo swaps text and explicit images, moves surviving anchors with the inverse splice and restores exact IDs and affinity. History contains strings and immutable numerical exceptions. Private anchor handles belong exclusively to the live index. Diverging after Undo drops the redo branch and its retention counters. Owner disposal clears the indexes, subscriptions and both stacks. Cell materialisations retain the I1-C generation rule. A read by an earlier subscriber applies the current target’s publishing Delta before raising a page. The normal callback skips an already applied revision. This one derived structure needs no additional generation service. [Writer](core/document.ts) · [Cells](core/cells.ts) · [Lifecycle checks](test/consolidation.test.mjs)

## Paired computational results

The runner extracts I1-C at `7475ace4b68bccbc8f0d8a7ac36a37a3a9c22211` into a temporary directory. It applies identical public commands to the control and working tree on an Apple M1, macOS arm64, Node 22.12.0. Each fixture has 100,000 scalars and 10,000 Properties with all four combinations of insertion affinity. It checks the complete ordered postimages, query results and exact Undo/Redo state outside measurement. Counts are for the first forward edit. Timing is the median of seven subsequent forward dispatches with Undo between them. [Runner](qualification/i1d/compare.mjs) · [Per-operation counts and timings](qualification/i1d/comparison.json)

| Edit | Memberships changed | Properties examined C → D | Explicit records C → D | D boundary releases/acquisitions | D individual anchors moved | D directory / interval steps | Dispatch ms C → D |
|---|---:|---:|---:|---:|---:|---:|---:|
| Before disjoint suffix | 0 | 10,000 → 0 | 10,000 → 0 | 0 | 0 | 242 / 0 | 4.081 → 0.049 |
| Inside strict overlaps | 10,000 | 10,000 → 0 | 10,000 → 0 | 0 | 22 | 7 / 0 | 3.186 → 0.010 |
| At coincident starts | 5,000 | 10,000 → 0 | 10,000 → 0 | 0 | 3 | 5 / 0 | 2.916 → 0.007 |
| Delete entire shared range | 10,000 | 10,000 → 10,000 | 10,000 → 10,000 | 20,000 | 0 | 23 / 15,003 | 2.361 → 7.278 |
| Replace across nearby endpoints | 6,250 | 10,000 → 7,083 | 8,750 → 6,250 | 12,500 | 9 | 31,402 / 39,601 | 2.552 → 11.424 |

Membership counts come from pre/post intersection with the removed and inserted text. I1-C additionally emitted 1,250 unchanged touched records in the final row. Directory steps count searches, page work and moved storage slots. Individual anchor offsets and boundary releases/acquisitions are counted separately. In the first three rows I1-D retained two UTF-16 history units and zero Property changes per edit. Mass retirement retained five units and 10,000 changes. Replacement retained four units and 6,250 changes. Undo and Redo reused those retained preimages and sent one Delta each. The I1-C history used each explicit numerical change as a replay record. [Control writer and qualification](CONSOLIDATION.md#ownership-invariants-and-coherence) · [Replay measurements](qualification/i1d/comparison.json)

The selective suffix query returned one match after 13 tree-node visits and one Property read. I1-C visited 10,000 Properties. Requesting the 10,000 overlapping matches still read 10,000 Properties. The index adds memory and maintenance cost when many boundaries genuinely change. In particular, both the mass retirement and the partial replacement ran slower than the numeric writer in this fixture. [Query, retirement and restoration results](qualification/i1d/comparison.json)

## Native and Solid presentations

The text node and selection reconcile synchronously. Chromium’s replaceData collapses endpoints inside its cut to the left edge. An affined endpoint may instead belong at the right edge. Each mount queues those IDs via the public boundary query, together with lifecycle and referent exceptions. Before painting it resolves current IDs, including any further translation or retirement since scheduling. Native layout handles reflow. Inspector page selection and the native highlight group have independent lifetimes and demand. Each populated ID band has at most twenty rows. [Input](html/gateway.ts) · [Native ranges](html/text-view.ts) · [Inspector](html/inspector.ts)

On the 10,000-annotation suffix fixture, six alternating prefix edits produced six native text patches, three selection writes and zero explicit native Range endpoint writes in both versions. **Caption writes fell from 60,000 to 120.** I1-D made 120 individual coordinate lookups. The test navigated directly to the last inspector page and verified its final caption. The estimated retained JS heap for this mounted fixture increased from 2.86 MB to 8.21 MB. These post-GC differences include semantic and presentation state and exclude native rendering memory. [I1-C browser measurements](qualification/i1c/browser.json) · [I1-D browser measurements](qualification/i1d/browser.json)

Chrome 158 exercised ordinary input, deletion, Unicode graphemes, IME, selection direction, undo and two occurrences. Two independent presentations agreed with authoritative UTF-16 bounds across all four affinity policies, including multiple revisions before one frame. Solid unmount, editing while closed, remount and recovery after injected delivery failure passed. The realistic typing loop recorded zero full-text and full-mark reads. The separate real Flint control completed entry and Undo with zero snapshots, vault row reads, status reads or service requests before and after. Its 12-sample synchronous median/p95 was 12.3/25.3 ms before and 6.5/14.5 ms after. Flint runs different code. These timings describe the measurement environment. [Native results](qualification/i1d/native.json) · [Affinity and Solid results](qualification/i1d/browser.json) · [Flint measurements](qualification/i1d/flint.json)

## Five mutations through the source

1. **Insert before 10,000 annotations.** Editor.dispatch enters DocumentWriter’s revision and admission checks. TextBuffer prepares the local splice. Properties.plan returns an empty exceptions list. Anchors.shift changes page bases. Intervals keeps its root and maxima. The writer journals the splice and publishes one Delta. A prefix shift leaves every existing native highlight in place on its original text. Only the selected inspector page requests numbers. [Writer](core/document.ts) · [Measured suffix operation](qualification/i1d/comparison.json)
2. **Insert inside overlapping ranges.** The same path translates the right-side gaps. A strict crossing includes the inserted scalar with both referents intact. A consumer tracking that ID can call detail during delivery and observe membershipChanged with the exact pre/post extent. Rendering the unchanged native endpoints requires no intervention here. [Property detail](core/properties.ts) · [Membership oracle](test/delta.test.mjs)
3. **Delete shared boundaries.** Properties.plan finds consumed biased gaps, deduplicates their users and checks the exact outward-facing interval spanning the cut. That final check catches a range whose two outside referents survive but whose membership becomes empty. Install removes each retired ID from the interval tree and the two endpoint memberships. The last user releases a shared anchor. The 10,000 retirements are individually observable. [Endpoint and overlap maintenance](core/properties.ts) · [Shared fixture](qualification/i1d/compare.mjs)
4. **Undo after retirement.** DocumentWriter.reverse turns each retirement into creation at its recorded bounds, reverses the splice and reuses the recorded type. Install reacquires or shares postimage anchors and restores the original Property and segment IDs. The history entry moves to redo. A mount recreates the highlight and inspector membership during its next frame. [Writer](core/document.ts) · [Exact restoration and branch release](test/delta.test.mjs)
5. **Independent extension.** The Place fixture registers its own type, annotates gaps 30–45, then dispatches a replacement with “Rome”. The right boundary is rebound, the type and ID survive, and a single target notification follows admission. The separate affinity fixture uses registerMark and the same mounted Editor as the foundation styles. All semantic mutations enter dispatch. Public exports and AST checks restrict the package boundary, and the semantic SDK compiles with no DOM or Node globals. [Place fixture](qualification/i1c/walkthroughs.mjs) · [Two-view extension](qualification/i1d/projection.mjs) · [Architecture checks](test/boundaries.test.mjs)

## Reproduction and review order

From the trial directory with repository and Atlas dependencies installed, Node 22.12 or later, local Git history and Google Chrome available, run the following commands.

```sh
npm run check
npm test
node --experimental-strip-types qualification/i1d/compare.mjs
node --experimental-strip-types qualification/i1c/walkthroughs.mjs
npm run test:browser
node qualification/i1c/browser.mjs
```

The browser qualification uses the Atlas bundles built by test:browser. The benchmark checks synchronous and deferred work. Neither browser command exercises a million-character fixture. For the real Flint control, run this command at the repository root with a fresh output directory.

```sh
BENCHMARK_SKIP_CPU_PROFILE=1 BENCHMARK_SKIP_SCREENSHOT=1 BENCHMARK_TYPING_SAMPLES=12 \
  BENCHMARK_OUTPUT="$(mktemp -d)" node scripts/benchmark-flint-typing-browser.mjs
```

| Read in order | Review question |
|---|---|
| [SDK declarations](sdk.ts), [SDK specification](../specifications/chrysalis-i/sdk.md#i1-d-committed-delta) | Which values are historical and which require a live query? |
| [Property model](core/properties.ts), [anchor directory](core/anchors.ts), [interval tree](core/intervals.ts) | Which referents survive, which work is shared, and what does an overlap query visit? |
| [Writer](core/document.ts), [Cells](core/cells.ts) | Which state is coherent before the first subscriber runs, and what does history retain? |
| [HTML mount](html/views.ts), [native adapter](html/text-view.ts), [inspector](html/inspector.ts) | How does a delayed frame recover current bounds and release its leases? |
| [Regression tests](test/delta.test.mjs), [comparison](qualification/i1d/compare.mjs), [browser proof](qualification/i1d/projection.mjs) | Do membership, replay, revision checks and bounded-work counts agree with the independent observations? |

## Remaining decisions

**I2 gate.** The implementation and targeted regressions are ready for independent review. Final I1 acceptance and authorisation to begin I2 remain with the architect.

**Provisional choices.** Page capacity, ID bands and the interval tree are private choices. A suffix translation still costs one base update per affected page. Bulk retirement/restoration and all-hit queries can be significant. Each styled live Property still owns one native Range per mount. Browser results cover the tested Chromium build.

**Later increments.** Session history currently grows with reachable commands. A bounded policy should budget both splice data and explicit Property images, evict whole oldest entries, preserve a saved-state token independently of undo depth, and report the oldest undoable edit. Persistence, multi-segment Properties, deliberate points and payload-update commands retain their planned scope. [History direction](../specifications/chrysalis-i/transactions.md) · [Requirements](../specifications/chrysalis-i/requirements.md)

## Glossary

- [Augmented interval tree](../ontology/glossary.md#term-interval-tree) — An ordered tree of endpoint pairs and their Property IDs. A cached maximum end lets an intersection query skip subtrees outside its scalar range.
- [Directory](../ontology/glossary.md#term-directory) — Ordered index that identifies which bounded part contains a requested position.
- [Text splice](../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Owner revision](../ontology/glossary.md#term-revision) — In Chrysalis the number of an accepted owner publication.
- [Standoff anchor handle](../ontology/glossary.md#term-anchor-handle) — A shared mutable endpoint owned by a Block’s anchor directory.
- [Unicode scalar](../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
