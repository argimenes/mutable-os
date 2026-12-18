# Ephemeral Cells I · exploratory realisation

**Purpose:** let Iian and Sophia play with one reusable editor mechanism before
committing to a particular mixed Cell projection, native writer change or Scry III
construction. See the [intent](../../intent.md) and [proposed Algorithmica](../../behaviour.alg.md).
This is not production qualification. Only the provisional experiment is authorised.

## Question

Can ordinary presentation Cells with an `isEphemeral` discriminator inhabit an
editable text occurrence naturally, support the usual local visual/event behaviour,
yet remain outside the canonical Text, character indices and authored annotation
space? Can the browser maintain the author's real caret between two coincident
noncanonical marker runs, including as native text is inserted?

Prefer a reuse-based specimen using the actual current projection/input seam from
the [Chrysalis SDK](../../../../../chrysalis-i/sdk/cell-projection.ts) and
[HTML projection](../../../../../chrysalis-i/html/text-projection.ts), if cheap.
A minimal separately executable HTML/JS surrogate is equally acceptable to
explore browser mechanics, provided it does **not** claim to establish Chrysalis
native owner, History, clipboard or receipt correspondence. No Graph, Cabinet,
Flint multi-Document environment, Scry Workstation or real entity creation required.
Use disposable data only. Avoid external services and new dependencies.

## Small playable environment

- One editable text block with ordinary text (e.g. "The painter visited Florence.")
  and a word long enough to wrap; a simple second independent effect (a footnote
  marker or label) demonstrates that the mechanism is not Scry-specific.
- A compact adjacent inspector: visible Cell/run observation, canonical text,
  native index presence/absence, active ephemeral group and last marker event.
  Show only useful details; minimal controls.
- Typing an active pair `[[` or `((` at the caret invokes an effect; both open and
  close markers have real visible Cells, distinct visual placement, and a usable
  caret inside. The interior remains ordinary native text in a reuse-based
  specimen, or editable canonical surrogate text in a standalone one.
- Give the marker Cells their own muted CSS treatment and demonstrate optional
  presentation-owned SVG drawing based on a marker's measured geometry (if
  achievable without a second renderer). Clicking/hovering exposes a marker's
  identity/event and geometry, not a made-up authorial index.
- Escape retires the active pair's Cells and associated presentation bindings.
  An independent label remains. Preserve the typed words; no native annotation
  or canonical marker text is created by the effect.
- Show one simple literal-close interaction using the existing owner only if it
  supports the necessary semantics, otherwise a visibly labelled simulation or
  an explicit unimplemented boundary. Do not introduce the proposed compound
  Core writer, new public Delta variant or empty-point Mention writer merely to
  complete this specimen.

~~~algorithmica
procedure ObserveRun(existingMountedCells)
  display existingMountedCells.map(cell =>
    { value, isEphemeral, canonicalIndex? where !isEphemeral, geometry? })
  convenienceText = join(values where !isEphemeral)
  // authoritative canonical text is supplied independently by native owner
  // or explicitly labelled surrogate owner; do not manufacture a full Cell array

on Retire(group):
  remove only group.cells and its local presentation bindings
  preserve native text and independent effects
~~~

## Play with these cases

| Interactive exercise | What to notice |
|---|---|
| Type an opener before whitespace or at end of block; type a few letters | Caret between generated pairs; visible text changes; canonical text contains the letters, not the markers. |
| Type an opener immediately before a word, then inside a word | Closing placement at the word/suffix end in the proposed capture; inspect actual source and caret. If historical inside-word behaviour cannot be established cheaply, report precisely what the specimen models. |
| Move the caret, select across a bracket, copy and paste | Observe actual caret/selection mapping. Canonical clipboard/edit data should exclude generated markers; disclose where a browser default or surrogate path differs. |
| Resize until the line wraps; hover or click a marker | Its geometry and presentation effects follow reflow; no authored index is invented. |
| Escape, while the unrelated label is mounted | Both markers physically removed; typed words/native text unchanged; label remains. Try invocation again. |
| Type the matching closing pair; if provided, Undo | Observe literal punctuation exactly once, not a link. Native one-entry History is an explicitly untested requirement unless exercised on the real native owner. |

Where possible try an actual browser interaction, including normal backspace,
navigation and composition. Do not pretend that a controlled event fixture is an
OS-native IME witness. If the caret slot cannot be represented faithfully, that is
valuable evidence; bring the design question back rather than replacing the editor.

## Delivery and stop

One small specimen, a short exploratory browser walkthrough, and a few notes.
Provide a directly openable self-contained HTML/JS file or small package with its
instructions, or a disposable worktree with a single documented launch command and
URL. Prefer a portable artifact if that is practical. The author should be able
to try it quickly without configuring a real Cabinet. Record exact source and
artifact/runtime provenance and label substitutions in the specimen itself.

Do not implement Inline Scry's production search, registration, Graph or authoring
contracts. Do not commit to the proposed paired splice or qualify a runtime patch.
No system-wide UI audits, formal performance suite or new qualification budget.

QUESTION(Astra) [ETS-SPEC-1] Which existing pieces were cheaply redeployable in
the specimen, which had to be substituted, and what was the smallest boundary
that prevented closer correspondence? Return discrepancies as proposed
Architectural Code changes, including any actual browser caret constraint.

ANSWER(Astra) [ETS-SPEC-1] The first playable specimen is a standalone HTML/JS surrogate. [Current RunDirectory](../../../../../chrysalis-i/html/run-directory.ts) and [Text projection](../../../../../chrysalis-i/html/text-projection.ts) are designed for native runs: expected direct-child count, run sibling lookup and selection mapping exclude additional marker children. The current [SDK Cell](../../../../../chrysalis-i/sdk/cell-projection.ts#L12) is a scalar identity from a canonical-only sparse lookup. Adding marker children to the real projection would require the production representation change under review. Cheap extraction of the unmodified modules would therefore not witness the targeted mixed geometry and editing contract. Reused the semantic pattern of native Text runs, local event identity, native-only extraction, exact gap conversion, independent grouping and frame-coalesced measurement. The specimen substitutes a small authoritative string owner, direct DOM run mapping, browser Selection and local SVG geometry. It does not install Chrysalis Core, History, the production input route, lease, Standoff or Graph.

### Playable source and execution

- Architectural revision: `9957140da5429449bd56e52c098819f0cc703ace` (reconciled Semanticon II before experiment).
- Source: [specimen.html](https://github.com/argimenes/mutable-os/blob/78b6b9b12b7134d1169e77ad35c241b3947dc1ce/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-i/specimen.html), experimental branch `experiment/semanticon-ii-ephemeral-cells-i`, commit `78b6b9b12b7134d1169e77ad35c241b3947dc1ce`.
- Object/executing artifact: same self-contained interpreted HTML bytes, SHA-256 `63b3250594fe28487c52ae45c71e38283791a51a490a0f415c81a3b32e587a30`. No build or dependencies. Open the HTML file directly in a browser (download the raw file or open the delivered local copy).
- Observed execution: disposable headless Chrome 159.0.8154.112 on macOS, file URL, 1280×950 viewport, 18 December 2026. [Walkthrough observations](https://github.com/argimenes/mutable-os/blob/560835b662db88b44734d60e7eeaabbe0bb3d041/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-i/walkthrough.json) and [browser screenshot](https://github.com/argimenes/mutable-os/blob/560835b662db88b44734d60e7eeaabbe0bb3d041/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-i/preview.png) are generated evidence at `560835b662db88b44734d60e7eeaabbe0bb3d041`. CDP delivered browser keys and pointer, DOM Selection placed test captures, controlled ClipboardEvent/DataTransfer exercised canonical copy/paste, and the width control caused actual browser reflow. No external service or user Cabinet was used.

### Exploratory observations

| Exercise | Actual observation and boundary |
| --- | --- |
| Empty pair at end | Four distinct real marker spans and a real empty native DOM Text node between opening and closing. Selection was that Text node at UTF-16 offset 0, between `[` and `]`; canonical gap 80. Typing three letters used three browser-default edits, with canonical suffix `abc`, caret gap 83 and visual `[[abc]]`. No reconstruction repair occurred. A pair before whitespace also accepted one actual browser-default letter between the markers. |
| Word / suffix / selection | At gap 4 captured `painter` to gap 11; at gap 7 captured `nter` to gap 11, leaving `pai` outside. Reverse selection 11→4 wrapped the same source, with caret at its right boundary. |
| Editing and selection | Actual ArrowLeft/ArrowRight moved the native caret 82→81→82 inside the phrase. Backspace at the closing seam used the controlled surrogate path. Subsequent typing and Backspace strictly inside the text run raised the cumulative browser edit count to six, with zero repair. Cross-marker copy (controlled DataTransfer) returned only `ainter vi`; controlled paste used the canonical surrogate range. System clipboard and actual OS IME were not exercised. |
| CSS, SVG and events | Browser pointer click reached a specific marker Cell, with no canonical index present. The measured CSS-pixel box moved after wrapping; the single local SVG outline tracked it. The footnote retained distinct CSS, Cell identity and independent membership. |
| Retirement and literal close | Escape physically removed the four pair Cells while preserving typed text and the original footnote identity. Matching physical closer was explicitly simulated in the surrogate, yielding `[[Leonardo]]` exactly once and removing the effect. No native History or Entity authoring was performed. |
| Pending physical input | Lone `[` followed by `x` yielded literal `[x`; moving focus away with a lone `[` preserved that character in the surrogate. The actual production pending-input lifecycle remains untested. |

Across the 19 recorded observations, all mounted native-only text readings matched the independent canonical surrogate where recorded, no runtime JS exceptions were received and no browser-edit repair occurred. Ordinary eligible text insertion and in-run deletion are actual default contenteditable operations; structural rendering, seam Backspace, cross-marker edits, literal close and pending fallback are controlled surrogate operations. The inspector exposes native run gap indices and marker Cell IDs, with `isEphemeral=true` and canonical index absent. Native runs carry the default false discriminator; there is no eager per-scalar Cell array. Actual browser Selection and CSS/SVG geometry are observed, not production guarantees about selection across all markers, Unicode seams, IME, writer transactions, History, canonical annotation or bounds.

PROPOSE [ETS-SPEC-D1] Refine ET-D1's coincident-gap presentation to explore a **real empty native Text caret slot** between the separately addressable noneditable spans, rather than relying exclusively on a DOM child-boundary position. The successful Chrome result was at the empty Text node, not a claim that a parent-child position is sufficient across browsers. Integrate only through eligible native run members (zero canonical width while empty); test real selection and seam deletion in the native owner before committing to that representation. Keep physical marker events and CSS/SVG independent of authored Properties. Cross-marker range and clipboard mapping, marker-adjacent deletion and IME remain material design questions. This experiment supplies no authority for the proposed general `surroundRange` facade, paired native writer or production construction.

## Glossary

- [Projection](../../../../../ontology/glossary.md#term-projection) — mounted representation of surrogate text and ephemeral effects.
- [Text gap](../../../../../ontology/glossary.md#term-text-gap) — zero-based canonical scalar boundary; DOM edits use UTF-16 offsets.
- [Witness](../../../../../ontology/glossary.md#term-witness) — actual observed execution at its recorded source and artifact identity.

After Iian has played with it, we may refine the architecture, request another
specimen, or separately approve production design and qualifications.
