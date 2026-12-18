# Ephemeral Cells II · native-editor exploratory specimen

Status: exploratory commission only; follows Iian's play with
[Ephemeral Cells I](../ephemeral-cells-i/brief.md). Production design approval,
canonical adoption, Core compound edit changes and production qualification remain
pending.

## Question

Can the proposed ephemeral run semantics be realised naturally using actual
Chrysalis Text, native Standoff, native History and HTML projection in a
meaningfully minimal editor context? Can the same mechanism support an independent
label and both completion delimiters without knowing any Entity semantics?

Use the previously reconciled [Ephemeral Text Stream intent](../../intent.md) and
[Algorithmica](../../behaviour.alg.md); the [Inline Scry intent](../../../../instruments/inline-scry/intent.md)
owns the consumer-specific boundary action, and its
[scenarios](../../../../instruments/inline-scry/scenarios.md)
express the discriminating gestures. These documents carry the Architectural Code,
not the prototype source.

## Provenance of the previous iteration

- Architectural review at `acb5da0909e3dcdbd35f005a362bc2b7de464099`.
- Standalone experimental source `78b6b9b12b7134d1169e77ad35c241b3947dc1ce`.
- Recorded Chrome observations `560835b662db88b44734d60e7eeaabbe0bb3d041`.
- Iian's subsequent hands-on observations: arrow traversal has extra marker-interior
  caret stops; pointer shows a question mark; typing from marker interior maps to
  the adjacent native boundary; Backspace from the inner opening seam deletes the
  character before the opening. These are reported experiential observations, not
  a new automated browser run.

## Small real composition

Use the actual lower-level editor capabilities where feasible. Prefer one real
native Text Block, real existing typed Standoff Properties and the native writer,
History and editable Text projection, on a minimal standalone host. Include a
styled passage, enough text to exercise both seams and wrapping, and an independent
marker/label. Use ordinary keyboard and pointer input. Avoid Flint, Cabinet, Graph,
Entity lookup, Entity creation or Scry's candidate Drawer. The experiment concerns
editor boundaries, not the full feature.

Illustrative Semantex (a compositional sketch; **not** a new executable dialect,
catalogue or framework):

~~~xml
<Specimen name="Ephemeral Cells II">
  <DocumentEditor source="disposable fixture">
    <TextBlock>
      <NativeStandoffProperties />
      <NativeHistory />
      <NativeTextProjection />
      <EphemeralTextStream />
    </TextBlock>
  </DocumentEditor>
  <CellInspector />
  <HistoryInspector />
</Specimen>
~~~

Astra chooses the nearest actual public or internal experimental composition
seam; document actual modules used and eligibility boundaries. A disposable
worktree/branch can adapt real projection code for this investigation. Prefer
reusing existing components, including previous prototype UI/inspector where
genuinely useful; do not centralise reusable capability in a specimen-specific
component. Keep the canonical owner real rather than substituting an unlabelled
string model. If a minimal real composition is impractical, report the specific
dependency/boundary and try the smallest economical real subset. A labelled
surrogate can explore remaining cases but cannot establish native History or
Standoff correspondence. No broad extraction, speculative API redesign or
production patch follows merely from a difficult composition.

The existing `RunDirectory` carries canonical UTF-16 weights; adding a zero-width
native slot or separate marker nodes does not by itself supply unambiguous visual
selection. Investigate only the affected seam. Preserve ordinary native
projection, revisions, weighted navigation, sparse scalar identity, styles and
local update economics. An experimental effect may adapt them, but not replace
the whole editor with per-character DOM, a second authorial store, or full-block
reconstruction on each ordinary edit. Use existing input-mode registration where
practicable; a narrowly scoped test adapter must be labelled, not mistaken for
production orchestration.

## Playable exercises

Expose the minimum useful native Text/selection/History/Property inspector and
marker events/geometry, with reset and a simple way to vary width. Provide native
Backspace and forward Delete (on Mac the latter can be Fn+Delete), left/right
movement, ordinary selection and typing. Render generated square and round pairs
through the same implementation. An independent label tests non-Scry semantics.

1. Open an empty pair, immediately before a word, or inside a word (suffix
   behaviour). Type normally; inspect canonical text, real caret and zero-width
   effect presence. Test both pair variants.
2. Traverse a multi-glyph marker run with ArrowLeft/ArrowRight. One gesture
   crosses the whole region, not each glyph; preserve legal adjacent positions.
   Try the independent label. Record any browser normalization or seam refusal.
3. Hover and click markers. Default arrow, not help or text caret. Local marker
   ID/geometry still available. Try resizing and text reflow. Show how a click
   preserves or explicitly snaps the native caret. No interior editing position.
4. At the inside opening seam Backspace; at the inside closing seam forward
   Delete. First gesture retires the pair and mode, retaining all native words
   and neighbouring characters, and the independent label. The subsequent
   ordinary Delete acts natively. Contrast with deletion strictly within native
   wording. Do this also at an empty pair with coincident canonical anchors.
5. Inspect a pre-existing authored highlight spanning the marker location;
   style markers independently. Verify canonical Text and Property values/IDs,
   directed selection and clipboard or selected native text. Don't claim actual
   system clipboard/OS IME if only event fixtures are exercised.
6. Type a little ordinary text, retire its generated pair, then invoke real native
   Undo/Redo: the authorial edit reverses/replays; no generated text enters native
   History, and cancellation itself creates no native entry. Scope this to real
   native owner; a mock does not count. Check independent label retirement.
7. Explore the explicitly open IS-Q6 question if economical. A small policy
   switch comparing immediate exit-dismissal with staying active at the exterior
   seam would be useful: do not add new persistent settings/framework.
   Otherwise disclose one provisional choice. In either case definitive movement
   strictly outside source or loss of occurrence eligibility retires as already
   specified. ArrowUp/Down result nomination is outside this specimen.

The first iteration made literal-close behaviour observable through a simulation.
**Do not implement compound literalisation or simulate it as native success in
this iteration.** Real Entity authoring (square replacement or round preserved
link), case filtering, creation and query/paging, multi-gap Core editing and
empty-point typed insertion are deferred. A simple note that completion is
unimplemented is enough. Reserve only the scoped generated-marker interaction,
including matching fresh active invocation; an unpaired *physical* symbol must
not silently disappear. If pending handling cannot be realised cheaply through
the native owner, disclose the limit and use explicit pair trigger controls as a
labelled fallback. No background textual scan.

## Return and stop

One small runnable specimen and a short exploratory browser walkthrough. Give Iian
a single launch command and a browser URL or independently packaged artifact where
practical. No server requiring a configured user Cabinet. No new test harness
framework, exhaustive performance suite or stock qualification budget.

Return exact Architectural Code revision, experiment source pin, built artifact
or launch recipe, executing environment, actual observations, failures and
substitutions. In particular distinguish actual native owner/History/Properties
from actual browser-only observation and controlled event or mock behaviour.
Preserve previous specimen evidence, and document which parts were redeployed or
could not travel cheaply. Bring remaining questions back into Semanticon.

QUESTION(Astra) [ETS-SPEC-2] Can the native weighted run projection represent
legal visual side positions cheaply, skip the entire ephemeral region and offer
boundary input to a scoped consumer without changing canonical indices or
native History? Where are the minimal actual owner changes required? Use the
small experiment to inform the design rather than treating a successful
prototype as production authorisation.


ANSWER(Astra) [ETS-SPEC-2] Yes, within the disposable actual-Chrysalis composition and the scoped Chrome observations below. The existing weighted native directory alone cannot distinguish the two visual sides at one gap. The experimental adaptation places a cluster of indivisible noneditable marker shells and real empty DOM Text caret slots at a native run seam, with zero canonical width for all cluster children. The separately indexed visual side (slot ordinal within the cluster) does not belong to the native scalar/UTF-16 coordinate system. Each glyph has its own presentation identity and cursor/event target. The native projection knows the cluster children for child-count validity, native-gap translation, sibling traversal, merge barriers and affected-splice rebasing; native runs and sparse scalar identities remain in their original owner. Chrome admitted the empty slot and the two exterior positions at an unchanged gap. The normal native editor gateway and owner writer were able to install ordinary typing, deletion and replay with no extra canonical delimiter text.

### Playable source, artifact and observed execution

- Architectural Code used: the intact iteration II import `baef8707f7a109c3910c69b2d18b95aaeecab00e`, based on the previous accepted review pin.
- Experimental source: [`0d190867ec20118468dbc1129e804710545a52e2`](https://github.com/argimenes/mutable-os/commit/0d190867ec20118468dbc1129e804710545a52e2), on `experiment/semanticon-ii-ephemeral-cells-ii`. [Minimal composition and scoped adapter](https://github.com/argimenes/mutable-os/blob/0d190867ec20118468dbc1129e804710545a52e2/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-ii/specimen.mjs) uses the actual native modules. [Experimental Text projection change](https://github.com/argimenes/mutable-os/blob/0d190867ec20118468dbc1129e804710545a52e2/metamorphosis/chrysalis-i/html/text-projection.ts) and [gateway hook](https://github.com/argimenes/mutable-os/blob/0d190867ec20118468dbc1129e804710545a52e2/metamorphosis/chrysalis-i/html/gateway.ts) are confined to that branch. No Core writer, RunDirectory or native History changes.
- Portable [built specimen](https://github.com/argimenes/mutable-os/blob/04b943e6126c11aec5987696371d8387fb4e13ee/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-ii/specimen.html) and [observations](https://github.com/argimenes/mutable-os/blob/04b943e6126c11aec5987696371d8387fb4e13ee/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-ii/walkthrough.json) and [screenshot](https://github.com/argimenes/mutable-os/blob/04b943e6126c11aec5987696371d8387fb4e13ee/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-ii/preview.png) at evidence revision `04b943e6126c11aec5987696371d8387fb4e13ee`. Artifact SHA-256 `8d6b6c1953be4da5e94275dc021222ef9e00c5861326315ad738f0fc8f0d197e`. Open the built HTML directly in Chrome; no server, dependencies at execution, configured Cabinet or user data. The [build recipe](https://github.com/argimenes/mutable-os/blob/0d190867ec20118468dbc1129e804710545a52e2/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-ii/build.mjs) bundles the specimen with existing esbuild; a supplied `EPHEMERAL_ESBUILD` path and `NODE_PATH` can select existing installed build dependencies. Observed tool version 0.18.20 with Node 22.12.0; the older esbuild emitted a warning for the package's ES2023 tsconfig target, with explicit ES2022 browser target and successful execution.
- Execution on 18 December 2026: disposable Chrome 159.0.8154.112 headless on macOS, file URL, 1280×950. Trusted browser keys and pointer via CDP, direct DOM selection for prescribed source captures, actual browser CSS Highlights and geometric reads, controlled DataTransfer clipboard events, width-control reflow and actual Undo/Redo actions. No OS-native IME, full stock application or qualification procedure.

### Actual redeployment boundary

The real native Registry and foundation types, trial in-memory structural Document graph, DocumentAuthority, Editor, TextBuffer, Standoff catalogue, HistoryJournal, sparse Cell projection, native HTML weighted Text projection and native editing gateway were used. The authored fixture includes installed typed `core/bold@1` Property #1 with true value and initial [4,29) scalar extent; no setup History entry. The actual registered `inputGateway` arbitrates boundary-deletion offers for an entered scoped completion frame. A square or round consumer supplies glyphs and the same retirement policy; the projection does not import either consumer or any Entity capability.

The experimental adaptation is two existing HTML source files plus the isolated composition. The projection tracks cluster nodes outside RunDirectory, maps marker descendants and empty slots to canonical gaps, identifies an ordinal among legal slots, keeps region barriers during run joining, and reattaches only clusters touched by the splice while translating unaffected suffix gaps. Ordinary native edits use the existing native splice and per-run patch. Authored highlights use native-only range parts split at active barriers. The gateway exposes its existing checked UTF-16 replacement function to the local pending-input adapter. The fixture directly subscribes to owner publications; one native owner, no need to mount Flint, desktop services, a lease or stock edition presenter. Marker CSS/SVG and frame-batched observation reuse the presentation ideas from I; the standalone string is gone. The fixture inspector reads the tiny full native Text once per observation frame by design, and refreshes the limited native highlight ranges; no per-keystroke whole-Block projection rebuild or per-scalar DOM was introduced. Production cache integration, general workload bounds and the full renderer/edition grant and source continuity contract remain unexamined. Direct native fixture authority is not an Application grant.

### Native-backed exploratory observations

| Exercise | Actual observation and boundary |
| --- | --- |
| E2-1 · Single traversal | Empty square at canonical gap 80 offered side 1 between both runs. ArrowLeft traversed the entire two-glyph opening to side 0; ArrowRight returned to side 1, then crossed the entire closing to side 2; ArrowLeft returned inside. All four gestures left native gap 80 and revision 0 intact, with no interior caret stop. Independent footnote traversal at gap 11 likewise moved side 0→1 with no native change. The adapter uses browser native movement away from marker seams and the registered visual side at the seam. LTR only. |
| E2-2 · Pointer and reflow | Computed CSS cursor was `default`. Browser pointer click reached the opening Cell ID while retaining its native selection. Closing Cell measured at stage CSS pixels (476.1,62.3) before width change and (122.1,207.5) after actual reflow; its marker identity persisted and the one SVG outline followed. A controlled programmatic interior placement reported interior=true at gap 4; the selectionchange adapter normalized to legal side 1, interior=false. |
| E2-3 · Dismissal versus deletion | Actual Backspace at square/round inner opening, Delete at round inner closing and at typed square inner closing, and empty square Backspace/empty round Delete all withdrew the two generated runs. Before any native edit this kept revision 0, History empty, original Property and native wording; after three insertions and one in-phrase Backspace the square closing Delete kept revision 4 and wording `ac`. The next ordinary Backspace removed the real preceding character; the equivalent round's next forward Delete removed the native space after painter. In-range typing and Backspace installed actual revisions and native splices. |
| E2-4 · Canonical and Standoff | Typed `abc` at the actual empty slot; native revision advanced 0→3, close anchor moved to 83, and no bracket text entered native Text. Word-start square captured [4,11), inside-word round [7,11). Inserting X into the marked phrase preserved Property #1, type/value and ordinary range rebase [4,29)→[4,30). Real CSS Highlight ranges excluded the regions (two portions around the interior seam). The verified reverse directed DOM selection 14→2 mapped to canonical gaps. Controlled copy over the marker returned only native substring `e painter vi`; selecting only a generated run yielded empty controlled clipboard data and equal canonical gaps with distinct visual sides. |
| E2-5 · IS-Q6 deliberately open | With provisional B (default), crossing opening's inner side to exterior kept the mode at gap 4, then another ArrowLeft moved to native gap 3 and retired. A (optional checkbox) retired immediately on the first exterior traversal at gap 4. Both left native revision 0 and wording unchanged. Ordinary insertion at the exterior under B retired before native writer admission and authored Z at gap 4; no implicit mode renewal. This is a selectable experimental policy, not a human choice of A or B. |
| E2-6 · Shared effects and actual History | Square/round used one region mechanism and one registered retirement policy. Independently retiring then restoring the footnote left both active pair regions intact. After typing `abc` (revision 3), Escape left revision 3 and native Undo available; one actual native Undo restored original text at revision 4 and enabled Redo; actual Redo at revision 5 restored `abc` only. Typed brackets never entered the native History for invocation/dismissal. Mismatched physical opener `[x` went through the native writer; with one pending `[` on focus withdrawal, explicit recovery authored that glyph at a fresh native selection. |

The short walkthrough recorded 47 observations, including 44 snapshots matching native Text to projected native text, and three controlled clipboard/transient-selection observations. No browser JS exception or reported owner/projection error was recorded. This scope does not establish production performance, ordinary Bidi/Shift navigation comprehensively, system clipboard, native IME, full source/lease retirement, stock renderer or application orchestration, persist/reopen, compound literalisation or Entity authoring. The controlled interior-selection witness demonstrates the normalization route, not a browser-generated typing defect at every possible marker interior. The specimen leaves matching physical closing punctuation on the ordinary native input route. No literal-close simulation or native compound success is represented here.

PROPOSE [ETS-SPEC-D2] A bounded mounted region cluster with visual side ordinals can be refined as an adapter inside the existing native projection and input ownership. Preserve the current weighted run directory for native text; test an explicit side-token contract and zero-width DOM slots that are outside native weights. A single generic boundary-target offer supplies the eligible scoped effect's deletion policy, which does not itself have writer authority. Review the minimal migration surface (native range endpoints, wrapper/side preservation, native composition, stale-source refusal and actual edition integration) before approving production design. Keep IS-Q6 open for Iian and Sophia to choose after play. No need to change Core or introduce a paired edit for this experiment.

## Glossary

- [Projection](../../../../../ontology/glossary.md#term-projection) — mounted representation of native Text and independently owned ephemeral regions.
- [Text gap](../../../../../ontology/glossary.md#term-text-gap) — Block-local scalar boundary; the experimental region directory stores corresponding UTF-16 gaps.
- [Input frame](../../../../../ontology/glossary.md#term-input-frame) — one entered scoped mode with synchronous retirement.
- [Witness](../../../../../ontology/glossary.md#term-witness) — scoped actual execution with pinned artifact identity.

## Subsequent hands-on disposition · III

Iian's later play rejects both A/B exit policies and confirms free same-Block
navigation and edits, modality-independent legal selection (including mouse
drag), and live effect survival through eligible native authorial replay.
This supersedes the earlier experimental UX options, not their observations or
artifact provenance. See [Ephemeral Cells III](../ephemeral-cells-iii/brief.md),
ET-12–15 and IS-Q6/11–13. No retrospective production qualification is implied.
