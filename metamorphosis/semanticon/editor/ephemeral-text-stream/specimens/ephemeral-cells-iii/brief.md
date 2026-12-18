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
