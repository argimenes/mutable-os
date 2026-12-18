# Ephemeral Cells III · independently anchored native effects

Status: third exploratory iteration authorised by Iian. Production design,
canonical adoption, production implementation and qualification remain pending.

## Question

Can the native-backed specimen retain an independently living completion effect
while its author navigates, drags selections, edits outside the captured Native
Region (NR) of the same Text Block and replays ordinary native authorial History?
Can its two ephemeral run boundaries follow actual native edits without mistaking
the caret or a same-gap position for authorial capture identity?

The durable [Ephemeral Text Stream intent](../../intent.md) and
[Algorithmica](../../behaviour.alg.md), and the
[Inline Scry intent](../../../../instruments/inline-scry/intent.md),
[Algorithmica](../../../../instruments/inline-scry/behaviour.alg.md) and
[scenarios](../../../../instruments/inline-scry/scenarios.md) express
ET-12–15, IS-Q6/11–13 and E3-1–6. Use them rather than treating this brief
as a competing specification.

## Provenance

- Prior architectural review: `aab55af5e1bb7df94d1b5310fa6168bc4379500b`.
- Prior native-backed experimental source: `0d190867ec20118468dbc1129e804710545a52e2`.
- Prior browser evidence and portable HTML: `04b943e6126c11aec5987696371d8387fb4e13ee`.
- [Ephemeral Cells II](../ephemeral-cells-ii/brief.md) observed 44 matching native
  Text snapshots, actual native History and typed Standoff and both A/B policies.
  Iian's subsequent interaction supersedes the A/B choice, confirms free
  same-Block edits and selection beyond NR, and requires that native Undo
  not dismiss AM. Preserve the previous experiment and its scope.

## Increment, not a rebuild

Use the same actual Chrysalis-backed fixture and reusable presentation
components as II, on a distinct disposable experiment branch based on that
working source, reconciled with the new architectural revision. Retain real
DocumentAuthority, TextBuffer, typed Standoff, HistoryJournal, sparse Cells,
weighted native RunDirectory, adapted HTML projection and registered input mode.
Preserve the earlier working inner-seam cancellation, independent label,
pointer affordance, zero canonical width and real Text slot. Keep no
second authorial store. Prefer a small scoped projection/input adaptation. No
new generic prototype framework, Core writer replacement or broad reshaping.
Use as much actual reusable machinery as economically possible; label any
remaining substitutions precisely.

Remove the first/second provisional exit policy control in this new artifact
(or label it historical and expose only the approved behaviour as the specimen's
default). Navigation within the same live Text Block is not mode dismissal.
Do not preemptively retire on Command-Z/Control-Z or before actual native
History replay. Keep query operations absent; display the captured native
phrase/coordinates so Iian can observe whether an edit changes the query
source. A small local change indicator or counter is optional, explicitly not
a Graph request or a new caching framework.

### Playable observation surfaces

Retain the text, native revision, directed selection with visual side, region
identities and geometry, typed native Property and native Undo/Redo state.
Show both independently anchored NR and current native selection. Make it
easy to click/Arrow to either side and perform actual Shift navigation and mouse
drag. No UI redesign necessary.

## Try these discriminating cases

The vertical bar below denotes the caret, not a literal character.
The generated delimiters occupy no canonical width. Examples use ASCII so
coordinate expectations are transparent; actual offset conversion remains native
and Unicode-aware.

| Case | Expected |
|---|---|
| `The [[painter]] visited`: trace inside→outside seams, navigate through surrounding words in both directions, then return | AM remains live; markers stay with painter, native caret moves freely. |
| Use Shift+Arrow across a two-glyph run; drag mouse across one/both runs, including reverse direction and drag reversal | No settled marker-interior endpoint; entire run is skipped/snapped as one region. Anchor and head stay directed, selected canonical text excludes markers. Actual pointer drag, not merely programmatically placed range. |
| Type X at `The |[[painter]] visited` | `The X[[painter]] visited`: opening and closing shift, phrase unchanged. |
| Type X at `The [[|painter]] visited` | `The [[Xpainter]] visited`: phrase expands. |
| Type X at `The [[painter|]] visited` | `The [[painterX]] visited`: phrase expands. |
| Type X at `The [[painter]]| visited` | `The [[painter]]X visited`: phrase unchanged. |
| Empty pair at one canonical gap, type X at each of its three slots in fresh fixtures | Exterior left: `X[[]]`; middle: `[[X]]`; exterior right: `[[]]X`. All native texts contain only X, effect relationships differ. |
| Type normal text well before, well after and within NR; delete ordinary characters outside; return | Same effect identity/lifetime, native rebase and actual authored Property affinity. Captured phrase only changes when native edit actually affects it. |
| Wrap an existing word, insert text inside; immediately Cmd/Ctrl+Z then Redo without Escape | Native History undoes/redoes text while pair persists and rebases; no generated bracket or mode history row. |
| Repeat Undo/Redo for insertion exterior to opening or closing at shared gaps, including coalesced native typing where feasible | Actual prior inside/outside affiliation is preserved. If receipt cannot distinguish replay origin, report specific limitation; do not substitute shadow History or silently dismiss. |
| Explicit inner-seam outward Delete, then ordinary Delete; Undo after explicit dismissal | First removes effect only, next edits native Text; native History cannot resurrect dismissed AM. Independent label remains. |

Test square and round with the same mechanism; no need to repeat every case
twice. Exercise label at a coincident gap as a small control for side-ordinal
ambiguity, with its own membership and ordinary placement. If economical,
observe native cut/replacement spanning a delimiter: no authored marker text,
valid native range selection, and a clearly reported effect rebase outcome.
Do not invent a new policy for ambiguous full-overlap edits without review.

### Native replay and economics

Investigate exact admission provenance available from the native editing owner
and local History dispatch. Do not label mere subscription to any owner
revision as proof of the original local action. Fixture can exercise its single
native writer; actual stock edition/lease and peer publication authority are
later design questions. No requirement to retrofit the full production route
in this experiment.

An ordinal can become stale if an adjacent effect is retired. Use current
admitted effect-relative side correspondence, not cached naked ordinal.
Prove only the cases exercised. Keep a live-effect-local replay correspondence
if genuinely needed, bounded in the effect's own lifetime, without duplicating
native History. If ambiguity from grouped native replay cannot be resolved
economically, bring back the minimal specific design question. Preserve
existing authored Standoff affinities.

Ordinary native input outside an effect remains native; do not trigger an
independent search/read of an unchanged phrase or full-Block segmentation on
each key. The existing inspector may read a tiny fixture explicitly. Distinguish
actual production hot-path work from specimen observation overhead. The existing
prototype's small cluster traversal/rebase and geometry costs are unqualified;
do not perform a new performance suite or cosmetic optimization by assumption.

## Return and stop

A directly playable portable HTML or single launch recipe using real native
editor capabilities, with short reproduction instructions. Use one concise
exploratory browser walkthrough, actual keyboard and mouse interactions,
and native Text/Property/History observations at the affected seams. Record
true controls and limitations. System clipboard and OS-native IME, full Bidi
and touch coverage, real edition/lease integration and general work bounds
remain unqualified; do not represent synthetic observations as native witnesses.

Return exact architectural and source revisions, artifact identity, observations,
source correspondence and any remaining design questions. Preserve II's
experimental source and evidence. Stop for human play and architectural review.
No production design approval, main merge, tags, formal qualification,
compound literalisation, Entity creation/linking, Graph search or empty-point
typed authoring are authorised. No new multi-Block interaction policy.

QUESTION(Astra) [ETS-SPEC-3] What are the smallest meaningful adjustments to
the existing native projection and input path needed for the unified selection
law and independent range lifetime? Which exact History receipts can prove
inverse/redo seam placement without a second authorial history? Report the
actual correspondence and the specific unresolved cases in Semanticon.


ANSWER(Astra) [ETS-SPEC-3] The native-backed fixture now retains the same live pair across free same-Block selection, eligible exterior edits and actual native History replay. The experiment adapts the existing HTML projection with one-shot destinations for two live anchors at a proved splice; the actual weighted RunDirectory, native Text and Standoff writer, native HistoryJournal and sparse Cells are reused. The previous legal visual slots remain separate from the canonical weights. Shift extension and actual mouse drag now share a directed legal-position installer. Browser caret hit testing supplies native positions; a marker hit chooses one of the entire run's two sides. Whole-region selection is visually indicated by presentation CSS independent of the authored highlight. Native arrow movement away from a seam uses the browser's character movement, and explicit seam movement uses the actual grapheme boundaries in this tiny left-to-right fixture. No generalized bidi/touch policy is asserted.

### Source, artifact and execution

- Intact Architectural Code revision: `23a0e3cdf496895d50157466a19041f23d6e2e9d`. The new experimental branch starts at the working II source and pins that architecture in `82784f2fe4848db9794d48955110a7394cd3f4d2`.
- [Experimental source](https://github.com/argimenes/mutable-os/commit/7418a068c972565cf1c2eca1c86e84bb5515338c) on `experiment/semanticon-ii-ephemeral-cells-iii`: [shared native fixture and scoped selection/replay adapter](https://github.com/argimenes/mutable-os/blob/7418a068c972565cf1c2eca1c86e84bb5515338c/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-iii/specimen.mjs), [projection adaptation](https://github.com/argimenes/mutable-os/blob/7418a068c972565cf1c2eca1c86e84bb5515338c/metamorphosis/chrysalis-i/html/text-projection.ts), [actual local gateway hook](https://github.com/argimenes/mutable-os/blob/7418a068c972565cf1c2eca1c86e84bb5515338c/metamorphosis/chrysalis-i/html/gateway.ts), and the experiment-only [History content identity observation](https://github.com/argimenes/mutable-os/blob/7418a068c972565cf1c2eca1c86e84bb5515338c/metamorphosis/chrysalis-i/core/document.ts) exposed on its SDK History port. Native writer installation, authorial journal entries, RunDirectory, native Standoff and replay logic remain the existing implementation.
- [Portable HTML](https://github.com/argimenes/mutable-os/blob/7d60354a4af87d8f0dc4bb68e50568e25dbd215e/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-iii/specimen.html), [actual observations](https://github.com/argimenes/mutable-os/blob/7d60354a4af87d8f0dc4bb68e50568e25dbd215e/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-iii/walkthrough.json), [browser screenshot](https://github.com/argimenes/mutable-os/blob/7d60354a4af87d8f0dc4bb68e50568e25dbd215e/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-iii/preview.png) all at `7d60354a4af87d8f0dc4bb68e50568e25dbd215e`. HTML SHA-256 `84fa28f7319584f2b715c829ba9b8507c4d78dbd1d33886cfbc58a264f7f2bc1`. Open the file directly in Chrome. The [retained build recipe](https://github.com/argimenes/mutable-os/blob/7418a068c972565cf1c2eca1c86e84bb5515338c/metamorphosis/semanticon/editor/ephemeral-text-stream/specimens/ephemeral-cells-iii/build.mjs) uses existing esbuild 0.18.20, Node 22.12.0, explicit ES2022 browser target; the older builder warns about the package's ES2023 tsconfig target. No dependency or server is needed to play the output.
- Disposable headless Chrome 159.0.8154.112 on macOS, 1280×950, file URL, 18 December 2026. Actual CDP keyboard/mouse gestures, browser coordinate hit testing and native DOM Selection were used. Some seam/capture setups used fixture setters; actual clipboard cut/copy events were controlled DataTransfer, not system clipboard. The prior specimen and source/evidence remain preserved.

### Actual observations

| Discriminator | Observed scope |
| --- | --- |
| E3-1 · Independent lifetime | Round captured [4,11) painter. Inside/exterior arrow traversal, native gap 3, Home/End and return all retained exact pair IDs, native revision 0 and the same phrase. No A/B policy checkbox remains. Outside input is native unless the actual eligible boundary target is claimed. |
| E3-2 · Directed selection | Shift-left across the opening changed head side 1→0 at gap 4 while anchor stayed side 1, visually selecting the entire opening. Extension to gap 3, reversal to the near side and across the run collapsed exactly back to the anchor. Shift-right crossed closing then coincident label as separate indivisible regions. Actual forward mouse drag selected native 2→16 through both delimiters; reversal returned to anchor, reverse drag selected 16→2. Actual dragging onto the right and left halves of the opening settled respectively at side 1 and side 0, with whole-run visual selection or deselection. Marker-only controlled copy returned empty native text. |
| E3-3 · Four same-gap insertions | With initial NR [4,11), opening exterior XY yielded [6,13) painter, opening interior X yielded [4,12) Xpainter, closing interior X yielded [4,12) painterX, closing exterior XY stayed [4,11) painter. The same native typed Property ID and true value survived all observed edits, with existing Standoff endpoint semantics. |
| E3-4 · Empty capture | At gap 80 the three slots yielded [81,81), [80,81), and [80,80) respectively after X. Canonical native text contained X only. Undo restored identical original gap and side, and Redo restored the relevant anchored relationship. |
| E3-5 · Outside and overlap | Real Q insertion before NR shifted both anchors; R insertion after NR left them fixed; ordinary outside delete restored prior coordinates. The cached phrase read count stayed 1 through these and both exterior seam insertions and their replays. Inserting Z inside increased the phrase read count to 2 and changed painter→paiZnter. Native replacement ending at opening or starting at closing preserved painter. Controlled partial overlapping cut yielded native text Thinter… and captured inter, [2,7); the existing seam policy was tested only for that partial overlap. No complete-overlap authoring policy is inferred. |
| E3-6 · Actual native replay | Each of the seven seam assignments above was undone and redone using native History with unchanged effect identity. Exterior XY was coalesced to one Undo: revision 2→3, content identity 2→0; one Redo restored identity 2 at revision 4. The image lookup restored the original inside/outside affinity and visual seam, not the current caret's guess. Ordinary round insertion/Undo/Redo kept same pair IDs. Explicit opening Backspace and closing Delete retired the pair at revision 0; subsequent native Delete edited text, and Undo after dismissal did not resurrect a pair. Removing the coincident independent label kept the pair exterior side and allowed correct exterior insertion. |
| Replay before capture | A prior exterior X typed before capture was undone through an unambiguous before-range translation, then redone to the known initial content image. In a separate counterexample, native deletion of the pre-word space preceded capture of painter at gap 3; its Undo inserted the space at that same opening gap, but there was no original effect-relative seam provenance. The actual authorial Undo succeeded; this affected capture explicitly retired with the unresolved-affiliation diagnostic. Subsequent Redo did not resurrect it. Independently pending physical opener mismatch and explicit withdrawal recovery also entered native History through the actual writer. |

The actual walkthrough retained 69 observations, 67 native projection snapshots with text equal to native Text, and two controlled clipboard records. No exception or reported owner/projection error was observed. Source/anchor proof is scoped to the single fixture writer and its actual local gateway dispatch. The inspector's full native Text is a tiny fixture diagnostic; phrase observation uses bounded NR reads triggered by potential overlap, independent of the native revision alone. No Graph search was issued or qualified. The weighted projection still visits its tiny active region set, and the diagnostic redraws native highlight parts. General work bounds, actual application grants and peer edits, IME, system clipboard, bidi/touch, full source withdrawal and stock production integration remain unqualified.

### Exact replay correspondence and open design

The accepted `Receipt` at [SDK editing contract](../../../../../chrysalis-i/sdk/editing.ts#L152) supplies changed/revision and optional native selection, with no entry identity or visual-side token. `HistoryJournal` already owns unique content tokens and restores a token from its native entry on Undo/Redo; coalesced typing updates the entry's after token. The experiment exposes only a read-only current content identity from the existing journal, and observes the actual native gateway before dispatch and after receipt. During the synchronous delta, it checks scope, base revision and the actual splice against the local admitted packet; receipt revision and installed content identity then confirm the candidate mapping. It retains at most 128 pairs of UTF-16 anchor gaps with optional relative visual-side hints for the still-live effect, keyed to actual authorial content identities. This is a bounded experiment policy and stores neither text nor replay operations nor durable History entries. Non-seam replay with an unambiguous actual local splice may establish an anchor image even if it predates the effect. Ambiguous pre-capture seam replay cannot supply an original effect-relative side; the actual native edit prevails and the ineligible effect retires explicitly.

PROPOSE [ETS-SPEC-D3] Review whether a minimal owner-provided opaque content/entry observation or exact receipt could supply replay correspondence under the real occurrence lease and writer authority. A live-effect-local association with native content identity could support grouped replay without duplicating authorial History, subject to entry retention, eviction, redo branch abandonment, source withdrawal and stale/peer publication policy. The existing public receipt at accepted main does not expose that identity. The experimental getter is not a proposal to expose native journal internals generally. Review the treatment of insertion at a captured seam in a replay of an edit that predates the effect, and of ambiguous complete-overlap replacement. Preserve proven independent range lifetime and the distinction between ordinary outside input and scoped effect claims. Do not claim current production support for these decisions.

## Glossary

- [Text gap](../../../../../ontology/glossary.md#term-text-gap) — zero-based native scalar boundary; mounted DOM maps use corresponding UTF-16 gaps.
- [Content token](../../../../../ontology/glossary.md#term-content-token) — retained owner identity for the currently installed authorial state, restored by native replay.
- [Occurrence](../../../../../ontology/glossary.md#term-occurrence) — independent mounted view and lifetime.
- [Witness](../../../../../ontology/glossary.md#term-witness) — observed execution at an exact source/artifact identity and stated scope.
