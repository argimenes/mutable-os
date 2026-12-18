# Ephemeral Cells IV · independently adjustable autocomplete selection

Status: **authorised exploratory realisation** (SEMANTICON-II-004).
Production design, canonical adoption, construction and qualification remain
pending. This brief scopes a playable increment, not a new specification
authority.

## Architectural question

Can the native-backed editor preserve an ordinary native caret/selection
and History while an active completion mode manipulates an independent
source extent and owns a compact candidate-selection cadence?

The decisions are in [ET-16–18](../../intent.md#iteration-iv--explicit-range-adjustment-and-historical-affinity),
[IS-13–18](../../../../instruments/inline-scry/intent.md#iteration-iv--authorial-operations-on-acms)
and [Algorithmica](../../../../instruments/inline-scry/behaviour.alg.md#independent-acms-operations--iv).
The [proposed Semantex](../../../../instruments/inline-scry/presentation.stx)
and [E4-1–6](../../../../instruments/inline-scry/scenarios.md#exploratory-additions--iv-not-production-qualification)
express the compact presentation and discriminating interactions. IS-13
refines III's input scope. The native selection invariant is unchanged.

## Start from III

- Accepted main: `2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85`.
- III architectural review: `efb16167ec9e16ae7682b400adba56cf400cd07f`,
  branch `review/semanticon-ii-iteration-3`.
- III working source: `7418a068c972565cf1c2eca1c86e84bb5515338c`.
- III evidence / portable HTML: `7d60354a4af87d8f0dc4bb68e50568e25dbd215e`.
- [Iteration III record](../ephemeral-cells-iii/brief.md) gives the exact
  observed results and limits; 67 matching native snapshots plus two
  controlled clipboard records. This is historical experimental evidence.

Reuse the actual Chrysalis-backed fixture, native DocumentAuthority,
TextBuffer, typed Standoff, HistoryJournal, sparse Cells, weighted native
RunDirectory, adapted HTML projection and registered input arbitration.
Reuse logical word segmentation from the existing Cell Run capability
(e.g. `segmentLogicalWords` in the HTML cell-runs module); no need to
measure Cells for this word-end operation unless demanded by presentation.
No new editor surrogate or general-purpose prototype framework. Keep original
fixtures and pins. Use a separate disposable experiment branch beginning at
III source, pinning the imported/reconciled new Architectural Code.

## Playable environment

Keep one editable Text Block with an actual native Property, including
"The works of Leonardo da Vinci are remarkable." and a second example
with Unicode graphemes (e.g. letter plus combining mark). Allow freely typing,
clicking, dragging and moving outside the current ACMS in that Block while
ACM remains live. Both square and round delimiters should use the same range
and input operations. The opening remains fixed under explicit adjustment;
move only the closing run. Preserve canonical endpoints and direction of
native selection. A moving marker may physically reflow the text.

Place a small candidate list next to the captured phrase. Reuse the
compact presentation/control machinery if practical; show actual source
query, numbered rows and a subtle Word/Character indicator. Use modest
disposable local Entity-shaped records (including overlapping names/aliases,
more than one page for a broad query, and a no-match case). **Label the reader
and confirmation as fixture-only**: no Cabinet/Graph access or Entity writes.
Do not introduce a second search framework; the actual search and confirmation
capabilities remain independently owned and their production integration is
a later decision. A current eligible deliberate nomination and Enter emits
an observable, non-writing confirmation intent with qualified fixture identity,
current range and variant; no replacement/annotation, no claim that Link
succeeded. Keep the specimen readily playable after the observation.
No nomination/empty results means DN. Empty query must not list the entire
fixture as if it were an unrestricted search. Clear old nomination when the
effective query changes. Use a compact test control or inspector for
pointer-equivalent adjustment if necessary; no new production toolbar.

Retain diagnostic display of native text/revision, directed selection,
current independently anchored ACMS and ACMSU, native Property/History,
effect/run IDs, query read/refresh counts, last claimed action and confirmation
intent count. No diagnostic text in the canonical Block. Clearly distinguish
fixture search count from physical Graph requests (none). Distinguish actual
keyboard events from programmatic setup and DOM inspection.

## Input bindings (eligible ACM frame)

| Gesture | Operation |
| --- | --- |
| Enter | Confirm eligible deliberate nomination; otherwise consumed DN (no Block split or newline). |
| Shift+Right or Cmd+= | Extend RECB one ACMSU. |
| Shift+Left or Cmd+- | Retract RECB one ACMSU, clamped to LECB. |
| Tab | Word ↔ Character, no focus jump. Default Word per activation. |
| Up/Down; Ctrl+1–9/0 | Deliberate candidate nomination. |
| Ctrl+plus/equals; Ctrl+minus | Next/previous ESR page (not ACMS adjustment). |
| Ctrl+Shift+8 | Toggle case sensitivity (fixture comparison). |
| Esc; inner outward Delete | Explicit dismissal under previous policy. |
| Plain Left/Right; mouse-drag; ordinary input and native Undo/Redo | Native legal-position law and actual native History. |

These declared search and range operations belong to the active eligible
originating Block/main Drawer context even with caret elsewhere in that
Block. Do not assert global claims over unrelated input or composition.
Any no-op on a claimed gesture preserves native and presentation state; it
does not delegate to an incompatible native or shell action. Distinguish
actual Meta and Control. Delivery of browser zoom shortcuts is a meaningful
question, not a reason to revise global browser shortcuts. If a host prevents
delivery, report it explicitly and expose an equivalent local control. No
broader platform matrix or production keybinding rewrite.

## Small exploratory walkthrough

Exercise E4-1–6 together, not a fresh elaborate qualification suite:

1. No results and no nomination: press Enter with caret inside and outside
   the pair in the same Block; contrast an actual nominated result. Observe
   a single confirmation intent with no native write.
2. Select/wrap Leonardo, extend twice and retract, including Command aliases,
   with caret or reverse-directed selection elsewhere. Toggle unit and
   move one Character; contract to empty and try another retract, then
   re-extend. Exercise Unicode, last-word/trailing-space and end-of-Block
   DN. Verify native text/revision/History and canonical selection held.
3. Compare Ctrl paging and row nomination to Command range adjustment,
   bare-number native typing, natural mouse selection, explicit dismissal
   and unclaimed editor keys outside mode. Only real phrase/query changes
   renew fixture search; tab/no-op/outside edit do not.
4. Reproduce III's genuine pre-capture seam replay: delete the space in
   "The painter", activate around painter at gap 3, Undo (space returns
   outside opening; capture stays painter), Redo (space removed, capture
   stays painter). Where feasible mirror at closing seam. Distinguish
   established later side affiliation; an absence of old images isn't
   enough to assert pre-capture origin.
5. Native edit followed by deliberate RECB move then native Undo/Redo.
   Check at least one unambiguous rebase and inspect any affected seam;
   no older same-content anchor image may override current range intent.
   If the exact correspondence cannot be obtained economically, report
   the actual limitation and stop rather than invent a second History.

Keep a light control for square/round sharing, independent label and earlier
inner-seam dismissal. No need to re-run all 69 III observations. Complete
overlap replacement, compound literalisation, production Entity lookup,
link/replace, creation, independent query UI, real Graph paging/case
predicate, empty-point typed write, stock integration and new material
qualification remain separate. Source/History and composition authority
are not broadened; report browser/IME/system clipboard coverage honestly.

## Return and stop

Return the source-led reconciliation in place and a directly playable
`Ephemeral-Cells-IV.html` (or one simple launch recipe if portable bundling
is impracticable), exact architecture / experiment / artifact / evidence
pins, a concise actual browser walkthrough and remaining design questions.
Document source reuse, test-only substitutions and shortcuts that really
reach the host. Preserve previous versions and main. Stop for Iian's
hands-on review. Human Approval II and qualification are not authorised.

QUESTION(Astra) [ETS-SPEC-4] What is the smallest admitted boundary-relocation
and input-dispatch extension to III, and what existing native logical
boundary capability can it use? How does actual replay establish genuine
pre-effect origin, and how do current extent adjustments constrain historical
anchor images without changing native History? Answer with exercised source
correspondence rather than treating the proposed API as a construction order.
