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
