# Concertina Recovery I · Construction review

**Q1–Q3 passed within the observations below. Independent review and Human Approval III are pending.**

[Approval II and scope](construction.smp) · [Design](design.md) · [Algorithmica A–E](recovery.alg.md) · [Semantex](presentation.stx#ConcertinaI) · [Qualification plan](qualification.md)

| Revision | Role |
| --- | --- |
| `842e69a0336e371a95e02b67ced0df6b494ee11d` | Accepted integration used to establish ordinary behaviour |
| `13c48d228aa66c8bcb3f6386e2b1435032adf0f1` | Approved Design Revision II, returned at `15427a9448c560776f82c7b9f9ae8889b82d134e` |
| `45e5032285604887f5e9b67c6d520c7151a9d86c` | D5–D7, initial discriminators and baseline with unchanged product |
| `c75d54ce243fe42f66ef77c8dfd58378ac77ce22` | Tested executable, final drivers and source correspondence |

## Try it in Flint

Open **Artists.ink**, click a passage on the first Page and choose **Entity List** on the toolbar. Press **Concertina** beside Michelangelo (A) and Andrea (B). Use **Next occurrence** and **Previous occurrence**. One “Michelangelo” is linked to Andrea. Turn B off to see the difference. Click in a visible passage, type and try Undo. **Full view** clears both choices and keeps the Window open.

## Correspondence and limits of change

| Obligation | Implementation and review |
| --- | --- |
| A · D5 | [Entity List](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/mutable/entity-list.mjs) uses live group size for Frequency. Each nominated Property counts once. Knowledge supplies names. [Edition](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs) checks row capability identity and resolves the current Segment against the Property and referent. The invoking occurrence owns the claim. LER retains its Segment count. |
| B · order | [Page](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/concertina-page.mjs) admits ordinary Text through principal content paths. Selected contributions retain distinct Segment identities in authored order, even at the same gap. Empty, outside and unsupported locations have separate status. The Window receives no writer. |
| C · D7 | [Bands](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/concertina-bands.mjs) use native fragments and clip the existing presentation. [BlockViewport](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/block-viewport.ts) alone owns heights. `beginTransientExtent` lends one row. A new observer registration distinguishes successive phases even for one wrapper. Delivery and Measure check both identities. Layout rejects an obsolete generation. After invalidation a provisional estimate serves until a fresh natural measurement arrives. A touched wrapper keeps its own ordinary registration until retirement. |
| D · D6 | Navigation changes the representative passage. Native pointer and input handling temporarily protect the affected Text and path. Removal of its last match can leave that Text open until input moves. No click replay or saved caret. |
| E · change and release | [Edition](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition.mts) separates placement damage from membership. [Flint tabs](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/mutable/providers/flint-tabs.mts) can read the ordinary offset. Voluntary withdrawal restores the old scroll only while eligible. Departure removes effects and retains checks while the source lives. |

**Semantic delta review.** Checked the [accepted assertions](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/semantica/assertions.xml) for `MentionProjectionConsumerIndependence`, `SemanticReferentIdentity`, `InstrumentPresentationIndependence` and `ViewportWholeBlockPresentation`. Shared nomination, independent presentation and native authoring remain in their existing owners. One Property with two Segments defeats an interchangeable count. A delayed ordinary sample for the same wrapper defeats a wrapper-only guard. D5 and D7 address those cases. The Edition borrow and the approved R1 extension realise the commission. No Core, public SDK or other shared extension. No separate accepted Concertina Implementation Register ID identified. No acceptance or register closure. [DW-054](../../semantica/deferred.md#dw-054-pivot-historical-authoring) remains a distinct Pivot investigation.

**Cost and inspectability.** Reviewed the caller path from toolbar discovery through the borrowed reader, Page, native geometry and release. The closures retain occurrence-local hosts, live keys, selected contributions and cancellable work. Initial derivation follows one mounted Page. Rebase resolves selected placements on damaged Text. Membership changes can revisit one group and shift the ordered array. Structural changes can rerank retained paths and placements. Existing topology subscribers may do broader work. No new Document inventory on typing, per-keypress storage or label query in this path. Q1 samples specific work below. No general cost bound measured.

**Provisional defaults.** One band per long Text with about two lines of context on each side, natural short Text, endpoint stops, whole Text and gap report when a point lacks a box, deliberate rebinding after Page departure. Pageless, cross-Page compression, specialist roles and other producers remain unfinished.

## Focused observations

[Native baseline](evidence/native-before.log) recorded A with five Properties and six Segments before the missing borrow failed. [Chrome baseline](evidence/chrome-before.log) established seven native marks and ordinary geometry without an Entity List entry.

**[Q1](evidence/native-7.log) · [One native case](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/test/concertina.test.mjs).** Two real Edition occurrences. A gave five Page locations and one outside. A+B gave six here, B alone one. Checked ordered Segment IDs and anchors including a point, coincident and discontinuous references, an outside-only choice, foreign handle refusal and folds. Insertion moved the current anchor by one with zero changed rows. Removal updated only A. Two deliberate transactions, zero counted root/Page traversals and zero synchronous bounds reads on the instrumented unrelated peer element during those edits. Abort drained two frames without further reports.

Controlled observer and frame delivery on the real viewport used 300 → 67 → 420 CSS px. Delayed pre-isolation ordinary and transient samples after 420 left the retired prefix and rebuilt estimate at 622 including the 202 neighbour. Retirement before fresh restoration gave 246 (44 provisional + 202). Fresh remount and delayed delivery returned 622.

**[Q2](evidence/chrome-6.log) · [One integrated journey](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/qualification/concertina/browser.mjs).** Chrome 159.0.8154.113, headless, 1710 × 1050. Measurements in CSS pixels, rounded here.

| State | Separation | Short Text | Long Text | Page |
| --- | ---: | ---: | ---: | ---: |
| Ordinary | 495.50 | 32.30 | 1291.88 | 1803.50 |
| A | 143.59 | 32.30 | 151.00 | 302.66 |
| Full after editing | 495.50 | 32.30 | 1388.77 | 1900.39 |
| Edited peer | 495.50 | 32.30 | 1388.77 | 1900.39 |

Frequency put A (4) first, Name put B (1) first. Checked native Bold and Italic, A+B ordinals, distant visible bands and independent deselection. One click and 126 inserted characters moved the A anchor from 15 to 141. Both row elements stayed connected. Undo returned clean, Redo restored the edit. Removing the short reference reduced A to three Mentions and two Page locations. The passage folded only after input moved. Undo recovered the reference. Full view matched the edited peer. The original wrapper disconnected on departure. On return, natural Page height matched within one pixel, scroll was zero and A remained checked without folds.

**Observed boundaries.** DevTools paused on Edition creation to obtain the real lease. Fixed reads compared content tree identities, types, settings, text, Standoff records, revision, dirty state and transaction count. No geometry measurement during a pause. Five transactions corresponded to insertion, Undo, Redo, removal and Undo. No additional observed state changes from projection. After fixture setup the captured `/file` requests were two Knowledge acquisitions, one reference lookup and two releases. The opened file stayed byte-identical.

**Unproved.** No independent observation of internal disk, index or Workspace writes or numeric Workspace offset. No exhaustive inventory of arbitrary roles, Block properties or affinities beyond this fixture. Exact ordered anchor comparison was native. Chrome checked owner data, visible bands, ordinals and the insertion caret, without tracing each internal navigation key or every later caret position. No separate label race against a successor, complete geometry or derivation counters, IME, drag, zoom, Tab, Save, performance or browser campaign. The debugger run supplies no latency evidence.

## Checks and corrections

**Q3.** Node 22.12.0. From `metamorphosis/chrysalis-i` the [native test](evidence/native-7.log), [npm run check](evidence/check-3.log) and [npm run build:mutable](evidence/build-6.log) passed. Q2 above is the single browser journey. From the repository root [pilot validation](evidence/pilot.log) passed all 3,264 references.

| Earlier attempt | Correction and affected rerun |
| --- | --- |
| [Native 1](evidence/native-1.log), [2](evidence/native-2.log), [3](evidence/native-3.log), [4](evidence/native-4.log) | Distinguished the peer from nested drawer markup and compared the guarded anchor’s own fields. [5](evidence/native-5.log) passed. [6](evidence/native-6.log) and 7 exercised the tightened local work checks. |
| [TypeScript 1](evidence/check-1.log) | Used the Document view where navigation is needed, typed keys and narrowed the wrapper. [2](evidence/check-2.log) and 3 passed. |
| [Chrome 1](evidence/chrome-1.log), [2](evidence/chrome-2.log) | Opened the annotation actions first, closed the drawer and targeted a visible native gap instead of the centre of the clipped Text. |
| [Chrome 3](evidence/chrome-3.log), [4](evidence/chrome-4.log) | Hover passed an iterator across the capability boundary. Passed the row’s Property keys as an array and corrected a shadowed binding. [5](evidence/chrome-5.log) and 6 passed after corrections and final reconciliation changes. |
| [Pilot drift](evidence/pilot-before.log) | Refreshed generated `locations.xml` for changed sources. Validation passed. |

[Logs](evidence/native-7.log) retain failures and affected reruns. Numbering is local to each check. Terminal styles, trailing whitespace and incidental fixture excerpts were trimmed. The drivers use `node --experimental-strip-types`. Run `--test test/concertina.test.mjs` for Q1. For Q2 seed a fresh Cabinet with `qualification/concertina/browser.mjs seed "$cabinet"`, start `mutable/server.mjs --cabinet "$cabinet"` with separate settings and run `qualification/concertina/browser.mjs run "$cabinet" "$localLaunchUrl"` against that bundle.

## Authorial play

CodexAstra maintains the detached tested checkout at `/Users/iianneill/Documents/GitHub/mutable-concertina-i` to isolate the running specimen from branch changes. Local port 63102. The private launch link is delivered directly. The checkout borrows the existing root, Chrysalis and atlas-viewer dependency links from `speedy-ts-reactive`. The copied `dist/mutable` bundle matches Q2. The served SHA-256 values are `0aa98320030b103fea16232c71b8b4904fd8da6109659ca13718b1ee2694c9a5` for app.js and `18dee3ffc4d4034943932ae7c2822216db8aef1051772d923bfaaae2368f544e` for style.css. Temporary Cabinet, settings and logs live under `/tmp/concertina-i.iO14wYVe`. Keep the executable available pending separate disposition. Reconsider the checkout at authorised consolidation or explicit retirement, subject to safety checks. All product data is ephemeral.

## Glossary

An [occurrence](../../ontology/glossary.md#term-occurrence) is one mounted view. A [Segment](../../ontology/glossary.md#term-segment) is one identified annotation extent. A [gap](../../ontology/glossary.md#term-text-gap) counts scalars from the current Text start. [Qualification](../../ontology/glossary.md#term-qualification) refers only to the observations reported here.
