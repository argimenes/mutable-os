# Flint Viewport Scroll I · Causal investigation

**AS-IS at `c1576a2236c59b7c0bbffbe689cb1f878e885b3a`.** Local and remote `main` and the accepted `palette-i` milestone matched this revision. Executable source in the affected tree matched the qualified Palette executable `8f7883df84e29c2f02d4be6401a08ffe52b8c53f`. This investigation leaves the shipped viewport and native editing paths at that revision. [Commission](commission.smp) · [Palette acceptance](../palette-i/acceptance.md)

## Reproduction

The submitted recording shows the Michelangelo letter moving forward and then backward, with corresponding scrollbar movement, around 1.3 s and 2.2 s. The Architect identified macOS two-finger scrolling and independently reported Arrow Down at the last visible line. The recording establishes the symptom. The traces below identify a shared mechanism for the two automated reproductions.

Each run opened a byte-for-byte copy of the bundled Michelangelo primary specimen in a fresh disposable Cabinet and separate settings directory. The bundled edition predates the edits visible in the recording. Chrome 159.0.8154.59 on macOS 27.2.1 ran the stock build, built to an isolated directory using Node 22.12.0. The browser viewport was 1350 × 690 CSS pixels and the Flint scrollport was 346 CSS pixels tall. Exact physical recording geometry and finger release timing were unavailable. The bounded Chromium wheel sequence sent ten positive deltas. The keyboard sequence started at the last visible line of Block 4, ending at Y 345.23 of the 346-pixel scrollport with more lines below, and sent ten Arrow Down keys. Block references below use zero-based native sibling ordinals. Reported caret offsets are UTF-16 units local to the same Text. [Fixture and trace runner](../../chrysalis-i/qualification/viewport-i/scroll-investigation.mjs) · [Bounded traces](trace.json)

| Delivered bundle | Sustained downward wheel sequence | Arrow Down at the visible edge |
| --- | --- | --- |
| Stock JavaScript with external observations | Three visible reversals. The common visible paragraph moved backward by 127, 143 and 192 CSS pixels between consecutive samples. | Two visible reversals of 194 CSS pixels. The repeated action began inside Block 4, with content below. |
| Stock decisions with viewport probes | Three visible reversals. The first retained focused-row `moveBefore` changed `scrollTop` from 310 to 68 and the caret from Block 4 offset 1 to 0. | Two visible reversals. The first such move changed `scrollTop` from 262 to 68 and the caret from Block 4 offset 692 to 0. |
| Suppress only the explicit corrective write | Three visible reversals and the same first focused move outcome. | Two visible reversals and the same first focused move outcome. |
| Preserve the terminal spacer in the diagnostic bundle | No visible reversal or focused-wrapper move. The same positive deltas moved the view from 106 to 761. The caret remained at Block 4 offset 1. | No visible reversal or focused-wrapper move. The same starting selection advanced from Block 4 offset 503 to 1468 while the view moved from 68 to 456. |

For the table, a visible reversal means a common visible Block moved more than 4 CSS pixels backward between consecutive frame samples during the directional sequence and settling. This exploratory threshold separates the observed large jumps from minor geometry variation. The detailed trace also records numeric scroll changes between samples. Every arm peaked at five mounted root rows, and the terminal-spacer arm continued to mount or retire rows where demanded. No page errors, dropped trace entries or changed native fixture bytes were observed. Synthetic wheel input produced browser scroll events and is not a physical trackpad or momentum measurement.

## One input boundary and one shared cause

| Moment | Wheel trace | Arrow Down trace |
| --- | --- | --- |
| Browser advances | Positive wheel deltas move the viewport to 310. Block 4 remains focused with its caret at offset 1. | The last visible line receives native Arrow Down. The browser moves the view to 262. The caret advances inside Block 4, reaching offset 692 before reconciliation. The trace records no explicit cross-Block reveal or caret-scroll call for the reversal. |
| Measure, next Layout pending | At about 230 ms, Measure selects provisional anchor 4, uses a zero prefix correction and requests sibling window `[2, 5)`. | Measure selects provisional anchor 4, uses a zero correction and requests window `[1, 5)`. |
| Layout starts | At 263.6 ms, rows 0 and 1 are released above the focused row. | At 97.5 ms, row 0 is released above it. |
| The gap pool changes placement | The first pooled spacer was trailing. The new leading gap reuses that element. A newly created spacer serves the tail. The reverse placement loop therefore issues `flow.moveBefore` for retained Block 4 even though its native sibling order is unchanged. | The same pool and placement sequence occurs when the leading gap gains a single row. |
| Native caret and viewport change | Across the focused wrapper move at 265.1–266.8 ms, the caret changes to Block 4 offset 0 and `scrollTop` changes 310→68. `scrollHeight` is 2615 CSS pixels before and after. The visible frame then moves backward even with another positive wheel input. | Across the move at 98.8–101.2 ms, the caret changes 692→0 in Block 4 and `scrollTop` changes 262→68. `scrollHeight` stays 2615. Focus still identifies Block 4. |

The first drop in each instrumented trace is immediate across the retained wrapper's `moveBefore`, before the application could issue a correction. Neither arm proposes a nonzero correction at the jump, so using the proposed correction in the demand calculation introduces no confound here. Both pre-move positions are within the sampled scroll range, and the unchanged extent provides no evidence of scroll-range clamping at the jump. Chromium keeps the focused Text owner while its native endpoint resets. The browser-internal sequence that resets the selection or reveals it was not instrumented. The traced DOM operation and the terminal-spacer comparison establish the caller-side cause without a claim about Chromium internals.

## AS-IS caller walkthrough

1. Flint mounts a native Document root role in each scrollport. The viewport owns estimated 44 CSS-pixel extents and measured samples, 180 CSS pixels of overscan, a pool of gaps, and pins for input-bearing rows. The Document owns authored sibling order, Text and history. ResizeObserver and native scroll both offer Measure work. [Flint mount](../../chrysalis-i/mutable/providers/flint-tabs.mts#L156) · [Viewport estimates and pins](../../chrysalis-i/html/block-viewport.ts#L25)
2. Wheel movement stays native. Arrow Down within the same TextBlock uses the browser's visual line motion when the Block edge has not been reached. At an actual Block crossing, separate existing navigation can demand a new occurrence and place the caret. The reported visible lower edge is independent of the logical TextBlock boundary. [Arrow routing](../../chrysalis-i/html/gateway.ts#L373) · [Explicit vertical entry](../../chrysalis-i/html/vertical-caret.ts#L112)
3. Measure reads the current role origin and scroll offset, consumes mounted ResizeObserver samples, chooses its provisional anchor and offers a demand window. A Layout offer issued from Measure waits for the following cadence. [Demand](../../chrysalis-i/html/block-viewport.ts#L212) · [Phase order](../../chrysalis-i/html/frame-coordinator.ts#L193)
4. Layout releases unwanted wrappers, assigns spacers in their current encounter order and places children backwards. The pooled spacer can switch from trailing to leading, indirectly reordering an otherwise retained focused wrapper. The existing input pin kept Block 4 materialised in both traces but did not protect its physical place. The later `scrollTop` guard was inoperative at the jumps. [Gap reassignment and ordering](../../chrysalis-i/html/block-viewport.ts#L143) · [Corrective write](../../chrysalis-i/html/block-viewport.ts#L232)

The terminal-spacer experiment is a diagnostic control for this letter. It holds a single tail slot through a leading-gap transition and leaves normal measurement, attachment and retirement active. It does not cover arbitrary interior gaps created by input pins, authored reordering, other browsers, or real momentum. The stage probes read bounded live geometry and may affect timing. The stock arm uses external sampling only, and reproduces the same directional reversal and caret displacement without any source-response probes. [Proposed repair and qualification](design.md)

## Reproduce and compare physical input

Run the diagnostic script from the repository root. Its four arms rebuild stock assets into a temporary directory, start isolated local servers, and emit a JSON trace. Each arm checks that the supplied native file bytes survive. The publication preserves the final run with whitespace condensed.

```sh
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/viewport-i/scroll-investigation.mjs > /tmp/flint-scroll-trace.json
```

A focused manual observation can use the existing demo launcher at an unused port and with temporary settings. Open its printed URL and the demo Michelangelo letter. With the caret inside the long first paragraph, make one continuous downward two-finger gesture, lift and wait for the view to settle. Note whether any reversal precedes or follows the lift. Separately put the caret on the last visible line of that same paragraph and press Arrow Down. A short recording that shows both the caret and scrollbar will distinguish physical-input confirmation from the synthetic result. Keep the specimen disposable and its contents unchanged. [Existing demo launcher](../../chrysalis-i/mutable/demo.mjs)

```sh
MUTABLE_PORT=4324 MUTABLE_SETTINGS_DIR="$(mktemp -d)" npm --prefix metamorphosis/chrysalis-i run demo:mutable
```

## Glossary

- [Viewport](../../ontology/glossary.md#term-viewport) — The visible area of one pane, measured in browser CSS pixels.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — An individual mounted row or Text surface.
- [UTF-16 unit](../../ontology/glossary.md#term-utf16-unit) — Here, a DOM endpoint offset from the start of its active Text occurrence.
