# Inline Scry · discriminating scenarios

Expected behaviours for approved intent IS-01–08 and ET-01–03; ET-05/06 extend the Cell model, with proposed implementation discriminators and qualification budget. These are documentary expectations awaiting design and separate qualification approval.

| ID | Given / action | Expected |
| --- | --- | --- |
| S1 · Empty capture | In a plain Text occurrence at end of Block, or before whitespace, actively type `[[`. | Display `[[│]]`; caret between markers. Main Stream unchanged. Both delimiter runs are ephemeral. No query until meaningful input. |
| S2 · Word start | Before the L of Leonardo, actively type `[[`. | Display `[[Leonardo]]`, initial query Leonardo. Canonical word and existing marks not destroyed. |
| S3 · Inside word | Active opener at `Leo│nardo`. | Capture historical suffix `nardo`; display `Leo[[nardo]]`. Prefix unchanged. |
| S4 · Selection | Select an eligible phrase, including reverse-directed selection, then invoke. | Preserve selected words; delimiters wrap the original extent. No premature destructive edit. |
| S5 · Native typing | Type Leonardo and a bare 1 while active; press Ctrl+1, Ctrl+Left/Right, Ctrl+Shift+8. | Bare 1 is text, chord nominates a row only, pages and case policy change only search. No Mention until eligible explicit confirmation. Physical Ctrl routes only to the eligible active scope, with the proposed mapping in IS-D3. |
| S6 · Square completion | Type Leonardo, choose exact Leonardo da Vinci, confirm. | The canonical preferred name replaces the phrase and has one Entity-reference Property for the qualified Entity. No delimiter Cells remain. One Undo restores typed wording and removes the new Mention; normal earlier typing history remains. |
| S7 · Round completion | Type the painter; nominate Leonardo through an explicitly separate query (approved IS-07), then confirm. | Preserved wording the painter has one eligible Mention; no brackets. Undo removes the Mention, preserving authored phrase. |
| S8 · Literal close | Type opening pair, text and matching physical closer at its right boundary, even with a candidate nominated. | Canonical `[[text]]` exactly once; no Mention created, Drawer closes, prior text annotations preserved. Undo literalisation removes delimiters, not the phrase or unrelated marks. Round pair equivalent. |
| S9 · Cancel | Escape after entering a phrase. | Authored phrase persists exactly; both ephemeral runs destroyed and scope released. |
| S10 · No spontaneous invocation | Paste or load `[[Leonardo]]`, redo literal punctuation, or move caret to it. | No autocomplete opens; existing canonical text unaffected. |
| S11 · Save | Save while markers surround native text. | Saved Text contains canonical phrase, no generated markers and no implicit Mention. |
| S12 · Revoked source / stale result | Hold confirmation or read; a separately admitted change withdraws source, query or comparable Entity eligibility. | No stale acceptance, no partial native edit, no outdated delivery presented as current. |
| S13 · Independent sessions | Open an eligible Inline session in each of two Document editing sessions; retire one. | The other session and its eligible input authority remain available; no duplicate registration assumption. |
| S14 · Creation recovery | Compact creation flow: retire source after confirmed Graph create, before native Link. | Entity receipt remains independently available; fresh explicit Link required; no duplicate create or editor closure. |
| S15 · Ephemeral group independence | Another presentation effect exists (e.g. a label); retire only Scry delimiters. | The other effect and all Main Stream Cells stay eligible. No requirement to construct labels in this slice. |

The commission resolves pending physical input and empty-point square completion. Their concrete discriminators are below; the proposed APIs appear in ET-D1–3 and IS-D1–6.

Reconciliation extends the discriminators below. These are documentary scenarios for a later approved budget.

| ID | Given / action | Expected |
| --- | --- | --- |
| S16 · Candidate identity across case/page | Ten folded matches precede a case-sensitive match on a later page. Nominate one of the initial results, toggle case. | The owner evaluates case before count and page, reports accurate coverage, invalidates the old cursor and nomination. Empty or unavailable coverage conveys no authority. |
| S17 · Equal content and different authority | A peer edit changes the native source A→B→A while an exact read is outstanding. | Old capture and admission retire. Matching wording at the same gap still requires a fresh eligible capture and deliberate action. |
| S18 · Two native punctuation gaps | Literal close a phrase containing an existing format mark, including a type with inclusion affinity at a seam. | One native edit preserves the interior identity, existing mark identity and approved endpoint policy. Undo removes only the inserted punctuation and replays that effect. Extents follow ordinary includeStart/includeEnd and point affinity as approved at ET-Q3. |

## Design discriminators

| ID | Given / action | Expected and independent oracle |
| --- | --- | --- |
| S19 · Typed one symbol | At a reverse-directed selected phrase, type lone `[`, then a nonmatching letter. At an active right edge type lone `]`, then mismatch, Escape, Save or start IME. | Native text and Undo match ordinary eligible input for the actual physical symbols; generated partners stay noncanonical. A completed opener wraps the original selection without replacing it. No duplication after receipt. Save capture includes an eligible flushed glyph, no implicit link; IME receives the correct post-flush native baseline. |
| S20 · Physical input recovery | Reserve a first symbol, then withdraw its source, alter its revision or fail the lease. Close the source editor; later use recovery. | Exact physical glyph retained without stale write, mount/lease retention or silent eviction. Retry requires a fresh explicit native target. Copy/Discard act only on the recovery record. Run a capacity control: all 32 reservations occupied → additional punctuation goes straight to native input; unrelated active sessions preserve their reserved state. |
| S21 · Empty square and round | Invoke at an empty gap with leading/trailing marks or points. Enter independent query, nominate and confirm square; attempt round equivalent. | One checked insertion plus typed range, exact qualified reference; Undo removes both insertion and Mention, Redo restores. A collapsed round source offers no Link. Invalid grapheme/target refuses insertion and mark together. Existing unintended collapsed replacement caller still refuses. |
| S22 · Real mixed projection | Open empty and nonempty marker pairs in plain/styled wrapped text, click every marker and move caret across it, drag/select across markers, copy/cut, resize and scroll. Add an independent dummy effect through the same borrow. | DOM has separate real marker identities, hit maps to native gap/side, zero native text width, clipboard and annotation geometry exclude markers, native run text and scalar Cell identities remain valid. No invisible authored character. Cached geometry changes with actual reflow only. Retirement releases just the targeted effect; actual pointer and DOM selection witnesses. |
| S23 · Paired edit oracle | Two distant gaps in separate leaf neighborhoods, gaps sharing one leaf, coincident gap, Unicode scalar/UTF-16 divergence. Include point/range affinities at both seams and an interior mark. | Independent string/scalar array and sequential plain affinity oracle agree with final text/marks; interior native Cell and mark IDs unchanged. One owner revision, one listener cohort, one History entry, full exact before/after detail per observed mark. Replay checks both inverse coordinates. Read state from first subscriber; neither prefix nor stale Cell mapping observable. Wrong revision/authority refuses before mutation. |
| S24 · Exact eligibility | Receive current nonempty page, then Enter without navigating; repeat with page pending or empty; nominate A then B then A while exact read held, change preferred name, toggle query following/independent mode or move source while response held. | First current row auto-nominates without write; explicit Enter Selects; pending/empty Enter DN including no split. Only exact current Selection may author; stale page or A→B→A cannot inherit previous action authority. Name/source changes require fresh Selection. Independent query leaves native phrase unchanged. |
| S25 · Sensitive Unicode | Names/Aliases with compatibility characters, composed/decomposed spellings, upper/lower case, literal %, _, and case-sensitive matches behind at least ten folded matches. | NFKC with case preserved in sensitive mode, existing folded default. Exact and Contains agree with an independent normalised JS predicate; alias form and count agree, cursor cannot cross case/connection/revision. No page-local filtering or copied corpus. |
| S26 · Physical chords and IME | On actual host, Ctrl+1–0, Ctrl+Left/Right, Ctrl+Shift+Digit8, Shift+Left/Right, Meta+Shift+Left/Right, repeat, AltGraph, old Ctrl/Meta plus/equals/minus, bare digits, composition/dead key. Move focus between source, owned Drawer and another app. | Scoped claims as declared, pointer equivalents usable. Old special plus/equals/minus bindings withdrawn, no Ctrl/Command conflation or input theft. Report actual reserved host chords; genuine IME, caret and native Undo remain ordinary. |
| S27 · Shared receipt | Begin Create and Link in Inline, hold host acknowledgement; close its source, inspect receipt from full Workstation, retry uncertain request, recover confirmed Entity using fresh source. Also attempt overlapping creation from both. | Both use same one-per-Cabinet recovery owner and immutable operation identity; no duplicate Entity or automatic stale Link. Native Undo never deletes the Entity. Helper can retire after settlement, unrelated editor remains live. Source-intent change after creation invokes fresh deliberate Link only. |
| S28 · Normal typing and growth | Compare same trusted normal editor typing with no Inline session at small/large unrelated Document/Explorer/Property populations, then with Inline active and independent query held, follow-source typing burst, resize and retirement. | No unrelated scans, snapshots, requests, row refresh or per-scalar DOM materialisation. Local native work bounded by affected records, actual reflow and bounded query intent. Independent query produces no repeated request on unchanged source-following state; burst at most one in flight plus newest pending, no stale page visible. Measure local range/layout/DOM work and count active listeners/handles after retirement. |

## Exploratory additions · II (not additional production qualification authority)

| ID | Gesture or contrast | Intended observation |
| --- | --- | --- |
| E2-1 | Arrow across a multi-glyph ephemeral region in either direction, including inside ↔ outside of a generated pair. | One traversal, no interior caret, legal side positions at the same canonical gap; no extra neighbouring canonical character skipped. An independent label uses the same traversal machinery. |
| E2-2 | Mouse hover/click individual markers; compare default marker, native text and optionally actionable label. | Ordinary arrow for non-interactive marker; geometry and local event identity still live. No deliberate interior native caret. For an intentional snap use a checked adjacent position. |
| E2-3 | Backspace at inner opening seam; forward Delete at inner closing seam; repeat for both pairs. | First gesture dismisses mode and removes generated pair, without adjacent native character loss or new History entry. Then ordinary native deletion. Contrast deletion within the phrase and unclaimed outside input. |
| E2-4 | Empty pair at a shared canonical gap, type; select across marker; inspect native Text and typed Standoff. | Real caret slot; typed text belongs to native source, marker not part of canonical text, authored extent or clipboard. Native owner and History retain authority. |
| E2-5 (historical experiment) | Traverse a delimiter to its exterior at the same gap. | A/B observed in Ephemeral Cells II; superseded by the approved IS-Q6 disposition. E3-1 states current intent. |
| E2-6 | Invoke square and round in equivalent fixture/position, style and retire a sibling label, undo/redo actual authored input. | Same effect machinery, independent membership; history deals with authorial operations only. No Graph, creation, literal-pair compound edit or Entity writes in specimen. |

These questions belong to [Ephemeral Cells II](../../editor/ephemeral-text-stream/specimens/ephemeral-cells-ii/brief.md).
The following previously proposed budget is still **not authorised**. No automatic
expansion merely because a prototype raised these UX questions.

## Exploratory additions · III (not production qualification)

| ID | Exercise | Intended observation |
| --- | --- | --- |
| E3-1 | Open both pair types around a word and an empty range; Arrow beyond both seams then elsewhere in the same Block and back. | Pair survives. Selection has no interior marker stop; focus and native position move normally. Explicit Escape or eligible inner outward Delete still dismisses. |
| E3-2 | Historical III mapping: Shift+Left/Right and actual mouse press-drag in each direction across either/both markers; reverse drag at a seam, and try a marker-only visual span. | Neither endpoint settles inside a run; traversal/snap treats the region as indivisible. Directed native extent and copied text exclude generated glyphs. No mode retirement merely because selection extends beyond phrase. |
| E3-3 | Edit text before, after and within captured word; compare identical native insertion gaps on opposing visual sides at each seam; repeat three sides of empty pair. | Anchored region persists with correct inside/outside affiliation, native Text and Standoff rebase normally, unchanged phrase makes no new follow-source query intent. |
| E3-4 | Wrap an existing word, type inside, Cmd/Ctrl+Z then Redo while AM stays open. Repeat exterior seam insertion/replay, notably a coalesced typing group if native History coalesces. | Actual native replay reverses/replays authored input, rebase still-live effect correctly, no mode history entries or preemptive retirement. Report exact replay provenance limitations instead of manufacturing success. |
| E3-5 | After editing elsewhere, return, perform ordinary inside deletion and explicit dismissal. Undo/Redo after dismissal, and compare independent label. | Canonical text/history correct; no effect resurrection, unaffected label survives, first outward delete dismisses without deleting surrounding native word. |
| E3-6 | Inspect controlled stale/missing side token or ineligible receipt at a changed cluster/occurrence; optional overlapping native selection replacement. | No stale input authority or silent capture recreation; report minimal boundary. Do not change native owner policy for a presentational ambiguity. |

[Ephemeral Cells III](../../editor/ephemeral-text-stream/specimens/ephemeral-cells-iii/brief.md)
is the scoped experimental vehicle. Earlier E2 evidence retains actual revision
and A/B policies; the following old qualification budget remains unauthorised.

## Historical exploratory additions · IV (not production qualification)

The IV keymap and default-highlight-without-nomination exercise retain their original scope. V supersedes their mapping and nomination policy below.

Historical IV mapping (superseded by V for auto-nomination, special chords, left-boundary adjustment and replay refinement). These superseded the *ACM mapping* in E3-2 for Shift+horizontal arrows
only; native mouse-drag, ordinary arrows and unclaimed native shifts retain ET-12.
The previous native selection witness remains historical, as does the III
pre-capture replay retirement.

| ID | Exercise | Intended observation |
| --- | --- | --- |
| E4-1 | Empty/no-result query: press Enter at an inner caret and at an exterior same-Block caret; also with automatic highlight but no deliberate nomination. | Handled DN. No Block split, newline, focus/selection change, query, nomination or native revision/History change. With deliberate eligible result, Enter emits exactly one explicit confirmation intent to IV's non-writing sink; no implicit row selection or authorial write. |
| E4-2 | Wrap Leonardo in "The works of Leonardo da Vinci are remarkable."; Shift+Right twice, then Shift+Left; use Cmd+=/Cmd+- for the same operations. Put native caret or a reverse-directed selection elsewhere in the Block first. | ACMS first extends to Leonardo da, then Leonardo da Vinci; retracts to Leonardo da. RECB alone moves; same effect/run, native Text/Property/revision/History and canonical directed selection unchanged. |
| E4-3 | Toggle Tab to Character, retract or extend across whitespace and a multi-scalar grapheme; toggle back. Retract to empty, repeat; re-extend; attempt forward extension beyond last applicable word end / character. | One legal unit (never split Unicode cluster); no further range move is DN, empty effect stays live. Tab changes unit only, preserves query and native selection; no focus jump. |
| E4-4 | Distinguish Meta+=/- and Ctrl+=/plus/minus; navigate locally supplied candidate rows, page and case-toggle when feasible, type a bare digit, and dismiss. Compare inactive shortcut path. | Same range command via aliases, Control pages without changing ACMS; query update only on meaningful changed phrase, old nomination withdrawn. Unclaimed digits author normally. Claims released on dismissal. Report actual host zoom delivery limitation; no global capture. |
| E4-5 | Reproduce III pre-capture deletion of space before painter then Undo and Redo; contrast prior insertion at closing gap and proven later inside/outside edit. | Where genuinely pre-effect and uniquely preservable, restored space stays outside. Both native replays succeed; same live pair rebases. Later missing evidence cannot be silently treated as pre-capture. |
| E4-6 | Perform actual native edit, then deliberately expand/retract pair and replay native edit; test a known applicable non-seam replay and inspect any ambiguous seam. | Current extent intent survives replay with exact mapping; old image for same native content cannot undo a deliberate range change. No presentation History, incorrect silent snap-back or fabricated provenance. Explicit diagnostic for unresolved case. |

[Ephemeral Cells IV](../../editor/ephemeral-text-stream/specimens/ephemeral-cells-iv/brief.md)
scopes one small follow-source, non-writing candidate exercise. E4-1–6 are
interactive discriminators, not additional stock qualification authority.

## Exploratory additions · V (not production qualification)

| ID | Exercise | Intended observation |
| --- | --- | --- |
| E5-1 | Start with [[Leonardo da Vinci]]; Cmd+Shift+Left extends LECB to previous word start, Cmd+Shift+Right retracts it; Shift+Left/Right moves RECB. Use Character mode on whitespace and combining-mark grapheme. Use native reverse selection elsewhere in Block. | Only targeted delimiter moves, same effect/run IDs; other boundary fixed on adjustment. Native Text, Property, revision, dirty, native directed selection and History unchanged; strict word starts vs ends and legal character gaps. |
| E5-2 | Contract from left all the way to RECB; attempt another contraction. Re-extend left; contract from right; re-extend right. Try outward movement with no earlier word start / later word end. | Ordered extent incl. coincidence, empty mode remains live; unavailable motion DN, no query, selection or History mutation. Re-extension from either side works. |
| E5-3 | Ctrl+Left/Right on first/next page and at terminal page; Ctrl+row-number and Up/Down; try previous plus/equals/minus aliases as supplied to frame. | Only Ctrl+horizontal pages; old chord claims released (native or actual host behaviour). Shift and Cmd+Shift manipulate boundaries, not page. No page where unavailable is DN. Preserve bare digits, normal arrows, mouse selection and explicit dismissal. Actual host delivery reported, no global capture. |
| E5-4 | New eligible page with one/multiple results, no navigation; inspect highlighted first nomination, press Enter once. Navigate/pointer nominate another, then Enter; contrast pending/no matches/empty source, repeat Enter, obsolete page after boundary change. | Arrival nominates first without Selection or write; deliberate Enter emits one fixture Selection intent for exact current source and row, even without preceding navigation. DN when ineligible. Nomination persists through unrelated rendering; no stale nomination or implicit authorial intent. |
| E5-5 | Ctrl+Shift+8 or Aa pointer equivalent from folded default (case-dependent fixture matches), contrast page pending and first eligible page. Toggle twice and type a bare 8. | Identical semantic case toggle; reset page and withdraw previous nomination; first eligible delivered row nominated; no native write, no unit/caret change. Folded default; actual pointer indicator shows active case, bare digit ordinary text. |
| E5-6 | Reproduce IV later inner opening deletion of L in Leonardo then extend RECB to da and native Undo/Redo; mirror by deleting last letter from inner closing seam then moving LECB backward, Undo/Redo. Contrast proved pre-capture replay and truly unavailable current affiliation. | Retain the applicable unmoved run evidence, translate moved counterpart; Undo restores deleted letter inside current expanded range, does not undo adjustment. Mirror verifies no opening-only special case. Native Replay stays authoritative even when exact affiliation unavailable; diagnose/retire in that case. No second History or stale old extent restoration. |

[Ephemeral Cells V](../../editor/ephemeral-text-stream/specimens/ephemeral-cells-v/brief.md)
is the scoped interactive vehicle; the following separate production budget
remains unauthorised.

## Inline Scry I · exploratory existing-Entity linking (not production qualification)

| ID | Exercise | Intended observation |
| --- | --- | --- |
| L1-1 | Actual admitted disposable Cabinet supplies two same-name Entities with distinct descriptions and an alias with another preferred name. Invoke current folded follow-source query, page/navigate if eligible; inspect nomination then select exact row. | Real qualified target with Cabinet, family, id; owner current page/coverage, first row nominated without a native authorial operation. No Graph mutation at lookup, nomination or linking. |
| L1-2 | Square over nonempty alias (e.g. Florentine painter) with typed formatting outside/containing it. Enter explicitly on nominated existing Leonardo da Vinci. | Exact admitted source replaced with observed canonical name and one qualified Entity-reference Property over that exact installed wording. One native receipt/History entry; ordinary prior marks follow existing endpoint affinity, unaffected content remains unchanged. Only owned pair retires on success; no generated delimiters in native Text. Undo/Redo replay replacement+reference together and never resurrect ACM. |
| L1-3 | Round over same alias in a different passage (or same disposable Document after reset); nominate same exact Entity, native caret elsewhere in originating Block. Also square with exact unchanged preferred name if cheap. | Round writes one actual qualified reference over preserved wording, not the native caret selection. Equal wording square uses annotation-only. Native History undoes/redoes reference; no authoring replacement text for either. Preserve independent label. |
| L1-4 | Hold one genuine current Entity read at an existing test seam; while pending adjust boundary or change nominee (prefer A→B→A) then release. Contrast deliberate cancellation/ineligible Enter and fresh eligible Selection. If cheap change preferred name in isolated seed using actual owner. | Stale action cannot write, even if still-alive rebased query/ACMS; ordinary native edits not blocked. New explicit Selection after current eligibility can succeed. For square name drift require new displayed preview and Selection, no silent insertion. No duplicate pending writes; clear diagnostics. Record exact control, don't claim unexercised variants. |
| L1-5 | Explicitly save linked native Document using actual existing file owner after successful real linking; close/reopen using ordinary binding, inspect serialized text and typed reference identity. | Durable native Text/qualified reference matches actual owner receipt. No generated marker characters, fixture identity or implicit Save. Reopen does not invoke ACM. No new index correctness claim. |

[Inline Scry I](specimens/inline-scry-i/brief.md) scopes these observations
through an actual disposable owner. No additional production qualification
authority. Earlier fixture results remain historical at their exact pins.

## Inline Scry II · exploratory real Create and Link and direct Selection

Earlier E4/E5/L1 and S24 exact-read/zero-result witnesses retain their
historical scope; new II behaviour supersedes only those specific
obligations. One concise disposable browser journey:

| ID | Authorial play | Discriminator |
| --- | --- | --- |
| L2-1 | Existing candidate square and round (or equal-name) Selection, with caret elsewhere if convenient. | Actual checked native replacement/reference or annotation-only, no additional exact Entity retrieval after eligible page. One receipt, native source checks, no Graph mutation. |
| L2-2 | Novel nonblank phrase, real successful zero-result search, plain Enter. Try pending/no current result and blank source controls. | Exact one new Entity from captured search term, qualified native reference on original wording, no unnecessary dialog or post-create read, retire own ACM/IM on changed receipt. Pending or blank Enter DN. |
| L2-3 | Existing same name has results, Command+Enter; exercise other delimiter variant. | Deliberate distinct new Entity, selected wording intact, exact new qualified target not nominee, no duplicate created on held/repeated Enter or Command+Enter while pending. Repeat actual gesture and optional pointer equivalent; physical Mac routing reported honestly. |
| L2-4 | Hold actual creation acknowledgement via an existing real seam, change source intent or Escape, release; inspect recovered confirmed target. | No stale Link, no duplicate creation, no editor closure; existing receipt independently survives and explicit fresh Link recovers. If cheap use existing uncertain-retry path; no new witness framework. |
| L2-5 | Undo/Redo a new link, explicitly Save/reopen. | Entity survives Undo, only Document annotation replays, exact qualified reference and authored wording stored, no generated delimiter; no implicit Save or Graph lookup on Save for reference validity. |

Count actual search/creation/exact reference requests separately from seed
and explicit recovery. Do not reproduce I's artificially held existing-Entity
read when it is removed: exercise genuine creation wait, native authority
and actual receipt. Record observed result/coverage and limitations; no
general latency, failure probability, physical shortcut or production
qualification claim.

## Proposed qualification budget

Authorisation requested together with Human Approval II, as a separately stated decision. Methods and deliverables below apply after approved construction. Candidate design links to paired [native owner algorithms](../../editor/ephemeral-text-stream/behaviour.alg.md#native-literalisation), [input and lifecycle](behaviour.alg.md#occurrence-admission-pending-input-and-freshness), [canonical policy](behaviour.alg.md#canonical-case-policy-and-query-cadence) and [timeline](behaviour.alg.md#architectural-walkthrough-and-timelines).

| Method / finite extent | Discriminators, prior evidence and output |
| --- | --- |
| One focused native owner suite | Add independent scalar/UTF-16 string and affinity oracles for shared/separate leaf groups, two-gap publication, empty-point typed insertion, failure, replay and history charges (S8, S18, S21, S23). Before implementing, retain baseline failures for unsupported paired atomic edit and collapsed typed insertion; existing refused collapsed path is a preservation witness. Reuse the [delta tests](../../../chrysalis-i/test/delta.test.mjs), [semantic authority tests](../../../chrysalis-i/test/semantic-authority.test.mjs), relevant native Cell and history tests and existing Scry suite. Record tests, exact executable, baseline outputs, actual counters, listener coherence and assertions. |
| One focused input/projection/controller fixture | S1–5, S9–13, S15, S17, S19–22, S24, S26: deterministic event/receipt and held response controls, actual mounted DOM positions and independent marker group, stale source/retirement and recovery slot capacity. Baseline evidence of no eligible mixed-marker mapping and modified occurrence route at accepted main; preserve actual baseline discriminator before construction. Exercise both real native and controlled composition routes, including incomplete symbol transitions. Record accepted/refused packets, exact native edits, UI/DOM observations and resource release. |
| One canonical owner/receipt suite | S14, S16, S25, S27. Use disposable SQLite Cabinet and existing [Scry recovery tests](../../../chrysalis-i/test/scry-recovery.test.mjs) with independent predicate, cursor invalidation, folded preservation, held and uncertain create receipts. Two synthetic Cabinet populations (e.g. 100 and 10,000 Entities plus aliases) compare sensitive/folded row coverage, SQL work/duration and transported rows. Preserve baseline case-policy failure before implementation. No index or migration authorised by qualification results. |
| One stock Flint browser journey in a disposable Cabinet | Start at ordinary editor, actively invoke both pairs, editable native phrase, geometric caret/selection/hit and real shortcut checks, independent query, automatic and changed nomination, explicit Selection, square/round/empty completion, literal close, physical pending recovery, Create and Link then Workstation receipt observation, native Undo/Redo, explicit Save and reopen. Record screenshots at empty/wrapped marker and compact drawer states, native file bytes and qualified Entity reference, saved reopen and receipt status. Use trusted events and the actual host/browser for Ctrl/browser zoom and IME where available. Report any OS-native IME/platform gesture that cannot be observed as a specific coverage limitation, with controlled fixture evidence at its own scope. Browser/OS-wide compatibility is excluded. |
| Bounded-work regression and matched Flint typing benchmark | S28; fixed affected text and vary unrelated Blocks and annotation/Explorer population. Count writer transactions, whole-text reads, snapshots, Property/Cell visits, layout/Range reads, unrelated DOM mutations, Graph/file requests, marker handles and listener retention. Confirm ordinary typing outside mode sends zero new Graph/file requests, no unrelated row refresh and no new content snapshots. Compare baseline and candidate using actual [Flint benchmark](../../../../scripts/benchmark-flint-typing-browser.mjs), 12 trusted edits per matched run and the existing benchmark workload; record input/event and frame tails, environment and samples without treating headless timing as user-visible. Include one bounded active-mode burst/independent query control. |
| Existing verification and human legibility | Run affected Chrysalis core/HTML/edition/Scry test and type/build commands, canonical register and link validation, Git correspondence. Independently trace ordinary input, paired prepare/install/publish/replay, fresh query/confirmation, and source withdrawal/settlement through actual caller and owner. Sample field declarations and significant signatures, glossaries, invariants, cost counters and one random affected function. Compare design to actual code at exact executable pin and disclose differences, limitations or unresolved claims before Human Approval III. |

Use the accepted Phase II executable `80118e385f1b6c60910b98d90cf36a4933db4c3f` and evidence `fec831326c5ee02201aede3a02b193d5656deefb` for historical comparison only. The actual baseline control is accepted main `2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85`. Deliver reproducible baseline and candidate observations plus independent review, exact tested executable and evidence revisions in the existing Semanticon capability home or linked verification evidence. Preserve the original source and adopted contracts. No canonical adoption, production Cabinet, external provider, indexing redesign, broader Workstation polish, bulk Mention authoring, label/footnote consumer, all-platform matrix, long soak or crash/restart recovery qualification is included. Any material design departure or expanded testing needs its applicable approval. Documentary validation alone has no runtime evidentiary scope.

## Glossary

- [Witness](../../../ontology/glossary.md#term-witness) — an observed source/evidence record. These scenarios express proposed expectations.
- [Text gap](../../../ontology/glossary.md#term-text-gap) — a native Block-local scalar boundary at the current eligible revision.
