# Mutable Classic I · Construction review

Classic I is ready for independent visual review on `feature/mutable-classic-i`. The qualified executable is `5d02cfbf5887952dea5da9ee3a4a7ef7f28994de`. Annotation Editing I is consolidated on remote `main` at `c783945ce630c2f31b6ebafc1d2d18eb48fd1ebc`, marked by `annotation-editing-i`. Its accepted executable is `13a4ef3ca701dbafc3f9510d3ec647cb952f6aae`. [Acceptance and correspondence](../annotation-editing-i/acceptance.md) · [Commission and original sources](sources.md) · [Reciprocal review](review.smp)

## Stock visual witness

The stock 1,500 × 960 view shows Flint’s Georgia-based 19 px reading, 32.3 px line height, warm paper, charcoal text and muted sage focus. Lucide glyphs accompany visible Flint and CARDex command labels. Drawer glyphs use their existing names and tooltips. The mounted Drawer shows Bold, Italic, a scholarly Entity underline and a separate selected-label indicator. The stock CARDex opened the selected Entity from the Drawer and showed its independent catalogue and record form. [Flint and Drawer](annotation-drawer.png) · [CARDex](classic-cardex.png) · [Approved reference](../../specifications/metamorphic-interface/reference/mutable-classic-approved.webp)

The constrained 620 × 600 view exposed an offscreen dock when the existing Flint Window kept its original height after resize. Rebuilding Classic with the baseline placement function reproduced a docked DOM whose close control failed the visible hit test. The correction intersects the existing scrollport rectangle with the browser’s layout viewport in the Drawer’s existing measurement frame. The docked close control passed the hit test and the scrollport client height was the same on dismissal. The dock can overlap the footer at this forced window position while its controls remain in the visible viewport. [Constrained stock view](annotation-drawer-docked.png) · [Placement](../../chrysalis-i/mutable/annotation-drawer/placement.mts) · [Baseline observations](baseline.md)

The [Semantex specimen](ClassicSpecimen.stx) compiled against the existing catalogue at 17 source sites. The [specimen rendering](specimen.png) illustrates one contextual surface. The mounted views give the production comparison. The reference’s Mustering Point is retained for Ovid I in DW-014. [Roadmap](../../specifications/metamorphic-interface/roadmap.md) · [Deferred Work Register](../../semantica/deferred.md)

## Defaults and theme cadence

A stock guest opened in Classic paint and reading. In two mounted occurrences of the same file, explicit Contemporary survived a profile change that applied Venetian to the default reading. A Slate paint change requested zero `Range.getClientRects()` reads across four animation frames and kept the two reading choices intact. Personal magnification to 125% changed the peer’s measured Text height. The original reader retained its 19 px size. Restoring defaults reapplied Classic for the guest, and one reader’s retirement left one Classic reading stylesheet serving the peer. The saved fixture bytes matched exactly and the document tab stayed clean after preference changes. The historical Slate stylesheet ID still falls through the existing resolver when found in stored settings. [Mounted output](mounted.json) · [Semantic Delta Review](reconciliation.md)

## Native input and bounded work

Native Shift+Arrow selected the expected character in Flint. Computed native caret paint was `rgb(82, 116, 105)` and the selection background mixed Classic sage with the paper colour. Closed-Drawer insertion and Undo/Redo used the existing paths. The insertion interval produced zero Document-file requests and zero stylesheet-head mutations, with no mounted Drawer. Repeated edits retained the exact active mark after Drawer focus, the native colour field accepted an IME sequence, and manual Save and reopen preserved the authored point anchor. [Native selection](classic-native-selection.png) · [Mounted runner](../../chrysalis-i/qualification/annotation-editing-i/browser.mjs) · [Mounted output](mounted.json)

The Desktop reads paint at startup and on explicit settings changes. Flint’s edition reads typography when it mounts or an applicable preference changes. The existing edition installer invalidates the affected mounted roots on a metric change. Component glyphs borrow the existing button and carry no input or command subscription. The new Drawer viewport reads are scoped to an open session in its existing frame. No new text-edit path reaches theme discovery, Document snapshots, validation, indexing or repository scans. The native projection test directly checks that an inactive Text never restores selection over a focused control. [Theme composition](../../chrysalis-i/mutable/app.mjs) · [Typography install](../../chrysalis-i/extensions/reading-typography.mts) · [Projection tests](../../chrysalis-i/test/text-run-projection.test.mjs)

## Qualification scope and review

TypeScript, 15 affected Node tests, the independent theme package witness, Semantica generation and validation, and the existing generated Semantex check passed. The six submitted payload checksums matched the preserved sources. The mounted evidence used Node 22.12.0 and Chrome 158.0.8127.108 on macOS with a disposable Cabinet. It establishes the observed browser paths, computed styles and deterministic work counts. Typing latency and cross-browser rendering remain unmeasured. DW-012 retains its existing reconsideration trigger. DW-013 remains the independent route-observer teardown defect. [Baseline and procedure](baseline.md) · [Deferred Work Register](../../semantica/deferred.md)

Independent acceptance requires the Human Architect’s comparison with the visual reference. Classic’s integration and milestone remain pending that decision. Context Menu I is the next waypoint and has its own requirements and design gate. [Roadmap](../../specifications/metamorphic-interface/roadmap.md)

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) — One mounted reading with its own effective typography and layout.
- [Viewport](../../ontology/glossary.md#term-viewport) — The browser-visible rectangle. Drawer placement uses CSS pixels from its top-left origin.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — A count of work attributed to the named operation and fixture.
- [IME composition](../../ontology/glossary.md#term-ime) — Native provisional text maintained by the platform until an edit is committed.
