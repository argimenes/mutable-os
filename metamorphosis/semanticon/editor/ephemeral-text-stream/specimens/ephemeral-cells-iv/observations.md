# Ephemeral Cells IV · observed exploratory correspondence

SEMANTICON-II-004. Architecture pin `5344ec6f13bc2cff969a3b5591caab95873b3580`;
tested source `c98d7a7a802ffed9434826c282aa163cdfa47dcf`, descended from III
working source `7418a068c972565cf1c2eca1c86e84bb5515338c`. III's experiment
and evidence retain their original pins. Every file under Chrysalis is byte
identical to III working source.

## Play

Open [Ephemeral-Cells-IV.html](Ephemeral-Cells-IV.html) directly in Chrome.
Select Leonardo and type `[[` (or `((`). Shift+Right/Left adjusts the phrase,
Tab toggles Word/Character, and Command+=/- provides adjustment aliases.
Control+=/- pages, Control+Shift+8 changes case, Control+1–0 or Up/Down
nominates a row. Enter observes one deliberately nominated fixture intent or
consumes a DN. Click or drag elsewhere in the Block while the phrase is open.
The compact controls offer pointer equivalents. Escape or the eligible inner
outward deletion dismisses. Reset restores the disposable fixture.

The generated HTML is standalone, with SHA-256
`23270f979b795e416abcd4963f38d60a7b376619e97b1a760503fd458bea257b`.
[Browser observations](walkthrough.json) SHA-256
`55df643d85745e0ee7939820ce64247412c00075aa49adf732875aa8c7deb6be`;
[preview](preview.png) SHA-256
`265906437e4ba1ffe5994bbf74b23c6371595c0ba6c401d1205f578ec95371c9`.
Build using Node 22.12.0 and existing esbuild via [build.mjs](build.mjs).
An older esbuild warns of the ambient ES2023 tsconfig target; the explicit
bundle target is ES2022. To repeat the observations, pass a Playwright Core
installation via EPHEMERAL_PLAYWRIGHT, then run
`node walkthrough.cjs "$PWD/Ephemeral-Cells-IV.html" preview.png walkthrough.json`
from this directory. EPHEMERAL_CHROME can name an alternative Chrome binary.

## Executed E4 walkthrough

Chrome 159.0.8154.112 on macOS, headless, 1200 × 900, 18 December 2026.
41 matching scenario observations, zero page errors. Trusted Chrome keyboard
events and actual reverse mouse drag used CDP; controlled fixture reset and
directed range setup are identified in [walkthrough.cjs](walkthrough.cjs).
The initial headed attempt did not reliably establish the selection/activation
setup. The retained run used headless Chrome with settled fixture setup.

| Scenario | Observed outcome |
| --- | --- |
| E4-1 | Inside and exterior Enter with default highlight, no matches or empty source consumed DN. Deliberate Ctrl+1 and Enter emitted one qualified fixture confirmation intent at unchanged native revision 0. No native Property or History change. |
| E4-2 | Reverse mouse selection 53→48 held through Shift+Right twice (Leonardo da; Leonardo da Vinci), Shift+Left, Meta+= and Meta+-. Opening and closing region identities persisted; native text/revision/dirty/History/Property matched. |
| E4-3 | Tab toggled unit without a search. Character movement included whitespace; separate round capture of Café retracted to Caf and returned across the complete e-plus-combining-mark grapheme. Word retract clamped to empty, subsequent retract was DN, extension revived the extent in the same effect. At End, Word extension into trailing whitespace was DN; Character included both spaces and then DN at end. |
| E4-4 | Ctrl+= and Ctrl+Shift+Equal (delivered key +) paged 12 Leonardo matches, Ctrl+- returned; Ctrl+0 nominated tenth row. Control paging and pointer equivalent held ACMS. Down nominated. Bare 1 before the phrase authored text and shifted the capture without another fixture query; case toggle made one new read. Escape left independent label, and inactive Shift+Right made native selection. Inner outward Delete dismissed round with unchanged native state. |
| E4-5 | Deleted the space in The painter, activated square around painter, then native Undo. Actual content token 1→0, activation revision 1: original space remained outside opening, painter range 50–57→51–58. Redo restored 50–57 and the same wording. Mirrored closing seam with round also preserved painter. Phrase read count remained one on the opening replay. |
| E4-6 | Typed X before Leonardo, extended to Leonardo da, then native Undo/Redo retained current extent rather than the old Leonardo image. Later inner opening insertion X followed by adjustment also replayed: actual partial deletion is unambiguous, and Redo used the current-range image. Counterexample: later inner seam deletion followed by adjustment then Undo restored native text, but insertion at the seam lacked applicable correspondence; the effect retired with an explicit unresolved diagnostic. |

Chrome reported true trusted key packets, with Meta=true/Ctrl=false for
Command aliases and Ctrl=true/Meta=false for page/row gestures. Control+
arrived as key +, code Equal, Shift=true. This proves delivered browser
events in the tested environment; physical macOS shortcut routing and browser
chrome zoom interception require hands-on play. Pointer controls remain
available. OS IME, clipboard, bidi/touch, live application grants and real
Graph requests remain outside this exploratory run. The observed reader is
a fixed list of 14 fixture Entities with names/aliases, 10-row pages and
NFKC/case comparison. It issued zero physical Graph requests.

## Actual caller journey and design question

1. The originating Block's keyboard listener translates the exact delivered
   chord and offers it through III's registered `inputGateway` frame. The
   frame checks session, current source revision and proven eligibility.
   Consumed DN stops competing native/browser actions. The Drawer admits
   owned button gestures and pointer equivalents through that same frame.
2. For extent change, [specimen.mjs](specimen.mjs) `nextCaptureBoundary`
   uses the existing `segmentLogicalWords` from
   [cell-runs.ts](../../../../../chrysalis-i/html/cell-runs.ts) for strict
   word ends, and the III grapheme oracle for Character. No Cell geometry
   is needed to derive the destination. `adjustCapture` checks the current
   pair and destination, remembers directed native selection, moves the live
   closing region through III's `setExperimentalRegions`, and restores each
   native endpoint and eligible visual side. Its range-intent counter
   advances only on actual relocation. Earlier anchor images are removed;
   the current content identity receives the new range image. The native
   owner, TextBuffer, typed Standoff, History and SDK remain unchanged.
3. The new native phrase is read only on actual adjustment or a potentially
   overlapping accepted native splice. Current effective query comparison
   controls a detached fixture scan, resets page and nomination, and clears
   old results. Page changes slice resident fixture matches; no new query
   or transport. Enter checks current deliberate nomination and emits the
   variant, fixture-scoped identity, current Block and UTF-16 extent, native
   revision and range intent to a non-writing observation list. Selection,
   authored Text and Property remain the native owner's responsibility.
4. Native replay continues through the actual local gateway admission,
   synchronous delta, projection placement and receipt. The current
   History content token is observed on both sides. In
   [HistoryJournal.recordCommit](../../../../../chrysalis-i/core/history-journal.ts),
   entry.after is assigned the monotonically increasing publication
   revision, even for coalesced typing. On exact Undo the prior token is
   that entry.after; on exact Redo the installed token is that entry.after.
   Comparing it with the activation revision establishes whether the
   operation genuinely predates the capture. ET-16 exterior placement
   applies to proved pre-capture insertion into a nonempty seam. An
   ambiguous later seam is refused capture renewal after native replay.
   No inference of pre-capture origin follows from a missing map entry.

The smallest extension here is specimen-local. Existing projection relocation,
registered routing, original owner receipt and token observation are sufficient
for the exercised E4-1–6. The candidate ET-18 mechanism deliberately discards
older extent images at a move. A later partial deletion with either surviving
cut edge can be translated and an image established for the new range intent.
A subsequent insertion at a seam without applicable current-range evidence
remains unresolved. For production review, determine whether an exact owner
receipt can carry just enough entry provenance and retained side affiliation
to preserve the adjusted range across that counterexample. Empty pre-effect
coincident seams and complete overlap remain unresolved. No native History
extension is called for by this specimen.

## Economic and legibility inspection

Changes are confined to the new specimen directory and architectural records.
Ordinary typing delegates to the actual native gateway and affected native
splice. There is no vault discovery, unrelated Document scan, native snapshot
for typing, persistence/network activity or new Core data store. The III
inspector still reads the entire single small fixture on a frame and paints
its existing diagnostic highlight; no production cost bound follows from
that instrumentation. Word and character seeking may read/segment the one
small Block on explicit action; the extent read follows only its changed
range or overlapping native edit. Search scans at most 14 local records for
a nonblank changed query. Tab, DN, page and outside edit did not renew the
fixture query. The map keeps III's at-most-128 two-anchor/side images, with
release on adjustment, retirement and reset. Placement groups only the
existing tiny active region set. Counters report local query intents and
fixture scans, independent of Graph calls.

The scope review traced actual callers in `offerKeyboardClaim`,
`handleCompletionGesture`, `adjustCapture`, `prepareRegionRenewal` and
`beginLocalAdmission`. Significant added operations take one or two arguments;
the new functions borrow the single fixture editor and current mode state.
Breakpoints are at current-session admission, logical destination comparison,
selection capture, range image invalidation, receipt identity check and
unresolved replay retirement. Field comments distinguish owner revisions,
local range intent, and query/scan counts. The recorded interaction witnesses
preserved native state and exposed the later seam failure boundary. This
source reading and exploratory check leave independent architectural review
and formal qualification pending.

## Glossary

- [Text gap](../../../../../ontology/glossary.md#term-text-gap) — zero-based native boundary, UTF-16 units in the fixture projection and scalar gaps for the native owner.
- [Content token](../../../../../ontology/glossary.md#term-content-token) — owner identity restored by actual native History replay.
- [Occurrence](../../../../../ontology/glossary.md#term-occurrence) — independently mounted projection lifetime.
- ACMS — autocomplete source extent from opening to closing native gap.
- ACMSU — logical Word or Character unit of explicit range adjustment.
- DN — consumed no-operation, preserving native and current effect state.
