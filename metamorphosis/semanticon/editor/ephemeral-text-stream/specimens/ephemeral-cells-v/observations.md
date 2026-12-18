# Ephemeral Cells V · observed exploratory correspondence

SEMANTICON-II-005. Reconciled Architectural Code
`845fe50f5d774603d89589ddd6c2635d5980ccde`, pinned in experiment at
`41dec4ece3213ff58a8d84e99d3e682774a293b3`. Tested source
`6d9600013c78103413de2a379f4b6525057586ed` descends from IV working
source `c98d7a7a802ffed9434826c282aa163cdfa47dcf`. All Chrysalis source
files are identical to that IV source. IV evidence remains at
`998b5dfd3a94d0947cab5fc0e66ebf8592acaff9`.

## Play

Open [Ephemeral-Cells-V.html](Ephemeral-Cells-V.html) directly in Chrome.
Select Leonardo, then type `[[` or `((`. Shift+Left/Right moves the closing
delimiter; Command+Shift+Left/Right moves the opening delimiter. Tab toggles
Word/Character. Control+Left/Right pages; Control+1–0 and Up/Down nominate a
row. Aa or physical Control+Shift+Digit8 toggles case. Enter Selects the
automatically or deliberately nominated row and records a fixture-only
intent. With no eligible nominee it is a consumed DN. The compact pointer
controls offer the same commands. Move or drag elsewhere in the same Block,
type ordinary native text, undo/redo, and dismiss with Escape or eligible
inner outward Delete. Reset restores the disposable fixture.

Standalone HTML SHA-256
`2a6b1209e79911b90681472bc01f50ecd521ea9c6fafbb7edc1cc18a1dc6284d`.
[Browser observations](walkthrough.json) SHA-256
`3fc8164fe01cc33c04d8af69f0a93e887577784a3a6c4684d83ffe980c0c9bd7`;
[preview](preview.png) SHA-256
`5047691e98ae707f228acf1aa7d99f95107eb41a3e95f803b9111b33973b6613`.
Rebuild with Node 22.12.0 and existing esbuild via [build.mjs](build.mjs);
EPHEMERAL_ESBUILD can point to the existing binary. The builder warns of the
ambient ES2023 tsconfig target; the explicit bundle target is ES2022.
No dependencies/server are required to play the HTML. Reproduce the
observations by providing EPHEMERAL_PLAYWRIGHT (Playwright Core installation)
then running `node walkthrough.cjs "$PWD/Ephemeral-Cells-V.html" preview.png walkthrough.json`
from this directory. EPHEMERAL_CHROME optionally identifies the Chrome binary.

## E5-1–6 actual browser observations

Chrome 159.0.8154.112 on macOS, headless, 1200 × 900, 18 December 2026.
45 matching observations, 45 native projection equals native Text checks,
zero owner or page errors. The walkthrough used actual trusted CDP keyboard
events and browser mouse drag/click. Programmatic setup was limited to
fixture reset, canonical range and seam positioning, and one controlled
held fixture page.

| Discriminator | Observed |
| --- | --- |
| E5-1 | A real reverse mouse selection 53→48 stayed directed while the opening moved Leonardo da Vinci→of Leonardo da Vinci→Leonardo da Vinci and closing moved →Leonardo da→Leonardo da Vinci. Native revision 0, dirty, typed Property and History, both run IDs and the untouched counterpart were preserved. Moving from inside onard reached the strict word start and word end. Round Character movement crossed the complete decomposed e-plus-combining-mark grapheme; Tab changed unit without another fixture read or page generation. |
| E5-2 | Opening contraction to coincidence retained the between-delimiter slot; repeated contraction DN. Re-extending left restored Leonardo. Closing contraction also reached empty, further contraction DN, re-extending right restored Leonardo. Word outward movement before The and after End was DN even with trailing spaces. |
| E5-3 | Delivered Meta+Shift+ArrowLeft had Meta=true, Shift=true, Ctrl=false; delivered Ctrl+ArrowRight had Ctrl=true, Meta=false, Shift=false and advanced the results page. Both page edges were DN. Ctrl+Left returned to first page, Ctrl+0 and Up changed nomination; pointer previous page also worked. Meta+=/-, Ctrl+=/-, Ctrl+Shift+Equal and Ctrl+NumpadAdd/Subtract reached the fixture unclaimed with unchanged native/range/page state. Actual host handling remains independent. |
| E5-4 | One/multiple current results automatically nominated first (Leonardo da Vinci / Leonardo); zero Selection upon arrival. Explicit Enter recorded exact fixture identity, page generation, native source/revision, range intent and variant. Repeat Enter DN; Ctrl+2 then Enter selected row two; pointer nominee and explicit pointer Selection also worked. A controlled held page withdrew nomination and Enter was DN; after extent change the newer query nominated first and obsolete held delivery was refused. No-match and empty round Enter DN. All Selection observations left native writer count unchanged. |
| E5-5 | Folded default matched 13 Leonardo records; Aa pointer toggle restarted page one, matched 12 case-sensitive records and showed accessible pressed state. Control+Shift+Digit8 restored folded mode, 13 matches and a new page generation. A bare 8 authored text outside the phrase through the native gateway, preserving page generation, nomination and fixture search-read count. |
| E5-6 | Inner opening Delete removed L, then Shift+Right gave [[eonardo da]] [13,23). Exact native Undo restored [[Leonardo da]] [13,24), content identity 1→0, with retained opening and translated closing; Redo restored [13,23) using current run images. Mirrored round inner closing Backspace removed o; Meta+Shift+Left extended opening to of. Undo restored of Leonardo [10,21) using translated opening and retained closing, and Redo restored of Leonard. In a separate later edit, moving the opening away and back changed its own intent; insertion at that seam on native Undo lacked evidence, so the capture explicitly retired, after successful native replay. Proved pre-capture painter seam Undo/Redo still preserved exterior restored space and captured wording. Inner outward Delete dismissed the pair without a native write; independent label survived. |

This is actual Chrome-delivered keyboard evidence. CDP sends trusted renderer
events but does not exercise physical macOS shortcut routing or browser chrome
zoom precedence. Iian's physical Chrome observation that Cmd+= was claimed by
Chrome and Ctrl+Arrow produced no visible response remains separate human
feedback. The pointer equivalents work in this fixture. OS IME, system
clipboard, bidi/touch, stock application/lease integration and actual Graph
requests remain unobserved. The case-dependent 15th local fixture record,
leonardo study, supplies a discriminating folded/sensitive predicate witness;
there is no Graph lookup or write.

## Actual caller journey and per-boundary proof

1. [specimen.mjs](specimen.mjs) `offerKeyboardClaim` translates only delivered
   advertised chords and routes through III/IV's registered `inputGateway`
   frame. It records claim/delegation independently of the native writer.
   The frame checks live effect, source revision and proven authority.
   Pointer equivalents use the same claims. Consumed DN prevents competing
   default action; ordinary native input continues through the actual gateway.
2. `nextCaptureBoundary` resolves the target delimiter's strict logical
   boundary using [segmentLogicalWords](../../../../../chrysalis-i/html/cell-runs.ts)
   for starts/ends and the existing grapheme oracle for Character. Contract
   clamps to the other run. `adjustCapture` checks destination and order,
   remembers the native directed endpoints, and moves the same run through
   III's `setExperimentalRegions`. It increments overall range intent and
   the moved run's placement intent only, then restores legal native
   selection at the original canonical gaps. No native writer is invoked.
3. `readCurrentPhrase` reads the changed range, or an overlapping accepted
   native splice; the effective query comparison determines whether to scan
   the fixed fixture. `requestFixturePage` withdraws previous nomination and
   increments page generation. Normal local delivery is synchronous;
   `admitFixturePage` requires exact active session/generation and nominates
   the first eligible row. Controlled held delivery can be refused if
   superseded, without a production asynchronous reader. A current page can
   survive a changed range/revision when its query remains eligible.
   Nomination changes update existing row identities. `selectFixtureNomination`
   captures the current exact page, nominee, native source and intent in a
   detached observation. No Entity reference is written.
4. Native replay proceeds through the real gateway's pre-dispatch admission,
   synchronous installed native delta, projection placement and receipt.
   [HistoryJournal.recordCommit](../../../../../chrysalis-i/core/history-journal.ts)
   assigns entry.after the commit revision (including coalesced typing).
   Undo leaves that token; Redo restores it. The exact transition and
   activation revision prove genuine pre-effect origin for ET-16.
   `resolveReplayBoundary` independently checks the actual target content
   identity, surviving run ID and current placement-intent generation. For
   the moved run the historical generation fails eligibility. An exact splice
   outside its gap or reaching a surviving cut edge can translate it without
   a saved image. Insertion at a later seam without applicable evidence
   remains unresolved. Genuine pre-effect insertion at a nonempty pair
   seam takes the approved exterior affiliation.
5. `prepareRegionRenewal` combines both outcomes, checks ordered native
   scalar and logical grapheme gaps via `legalReplayPair`, then supplies one
   coherent placement map to III's projection. Unresolved/misordered placement
   records an invalid admission; the actual native replay completes, and
   `beginLocalAdmission` retires the effect at receipt. On a matching
   receipt both current-intent anchor images are recorded for the installed
   content identity. Selection side hints are separately fenced by overall
   range intent; stale hints do not replace the native receipt's selection.

The minimum change is an effect-local two-field image in the existing bounded
map, tagged with run identity and per-boundary intent, alongside overall
source intent. The IV counterexample and mirror are resolved without Core,
SDK, Standoff, native History entry or owner changes. V deliberately
disqualifies an old same-gap image after moving that very run, even if the
same content token/range is visited. Production correspondence must still
consider exact receipt/entry identity, eviction or branch abandonment,
coalescing, occurrence/lease withdrawal, complete overlap and real IME.
The proposed ET-20 mechanism and actual Entity Selection remain at their
separately scoped gates.

## Economic and human-legibility inspection

The changes are limited to the new specimen and imported/reconciled architecture.
Existing native writer and RunDirectory continue to handle ordinary typing.
The scoped adapter adds no vault discovery, unrelated Document scan, native
snapshot, change tracking service, network or file access to typing.
The IV inspector reads the tiny one-Block fixture on a frame and paints
existing diagnostic highlights; this instrumentation provides no production
workload claim. Explicit Word/Character adjustment may segment the one
small Block; replay jointly checks its logical gaps. Query scans are bounded
to 15 detached fixture records and happen only on a changed nonblank
effective query; pagination slices the resident matches. Page delivery and
nomination never invoke the writer. Observed Tab, DN and exterior native
editing had the expected query cadence. The bounded map retains at most
128 native content identities, each at most two run placements plus optional
relative selection hints; inactive intent generations are ineligible even
if still stored until eviction or retirement. No native payload is copied
into the map. One controlled held delivery releases on explicit delivery or
effect retirement/reset. Native changed gateway receipt count excludes DN,
presentation and Selection; Selection count charges each explicit eligible
non-repeating intent only.

Source reading followed the editor and owned Drawer key paths, the generic
boundary relocation, actual receipt/renewal and fixture delivery. The
significant additions use one to three parameters and borrow only this
fixture's active session or native owner. Breakpoints at gesture admission,
destination selection, per-run intent advancement, page delivery generation,
replay image eligibility, joint gap check and receipt retirement distinguish
the intended success/refusal boundaries. Field declarations distinguish
overall range intent, run placement intent, page generation, fixture search
and native writer receipts. The actual snapshots establish preserved native
state and scoped query cadence in the exercised small fixture. Independent
architectural review and formal qualification remain pending.

## Glossary

- [Text gap](../../../../../ontology/glossary.md#term-text-gap) — zero-based native boundary, UTF-16 units in this fixture's HTML projection and scalar gaps for its owner.
- [Content token](../../../../../ontology/glossary.md#term-content-token) — native History identity restored by actual replay.
- [Occurrence](../../../../../ontology/glossary.md#term-occurrence) — separately mounted presentation lifetime.
- ACMS — independently anchored autocomplete source extent.
- ACMSU — logical Word or Character unit of boundary adjustment.
- Nomination — highlighted current eligible Entity row; Selection — explicit intent to apply the variant action to that nominee.
- DN — consumed no-operation.
