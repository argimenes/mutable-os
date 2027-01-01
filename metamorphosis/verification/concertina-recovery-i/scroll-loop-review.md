# Page 4 · continuous scrolling from the bottom

2 January 2027 · [previous Rome check](rome-review.md) on `e030b07ec3777fd8e405e1e1ba87074ea99e6da6` → corrected executable `f6b590a4423c9463ccf118f233a0d571d09e038b`. Independent review and Human Approval III remain open.

Open Artists.ink, select Michelangelo in Concertina and choose Page 4. Scroll through Rome to the bottom of the Document and come back up in one continuous gesture. Try a larger return movement as well. The view should progress towards the top with Page 4 still selected and the reader at 1 of 4.

## What the short crossing missed

A large upward step could land inside Rome with its end below the pane. Clipping then moved the entire excerpt above the pane. The next upward step could re-expand the Page and move the reader back down. Separately, after the Page shrank, the browser could clamp the position to a fractional limit. Comparing this position exactly with the difference of two rounded heights discarded a valid correction. The same return could then repeat.

The [Chrome checkpoint](https://github.com/argimenes/mutable-os/blob/f6b590a4423c9463ccf118f233a0d571d09e038b/metamorphosis/chrysalis-i/qualification/concertina/browser.mjs) now checks both paths. A 90% CSS zoom on the test pane makes the rounding case reproducible. The driver restores the previous setting. This is a diagnostic choice. The author's actual zoom and gesture were not established.

| Observation | [Baseline](page-tabs-evidence/loop/baseline.log) | [Correction](page-tabs-evidence/loop/selection.log) |
|---|---:|---:|
| Rome visible after one large upward step at normal scale | No | Yes |
| Downward reversals exceeding one CSS pixel during 42 upward wheel steps | 8 | 0 |
| Final distance from top in pane CSS pixels | 1432.22 | 0 |

Both [native baseline](page-tabs-evidence/loop/native-baseline.log) and browser baseline use `4751c5f105cc83f284df5eeee5a031d4cfd9245c` with unchanged product sources. The [corrected native check](page-tabs-evidence/loop/native.log) simulates a 30.75 position against an integer limit of 30. An 18-pixel measured change at 90% requires a 20-pixel local adjustment. A position away from the limit was left alone. New input, stale measurement and bounded read controls also passed. The browser retained the previous short Page 1 and Page 4 checks, cursor, tab choice and peer controls.

## Semantic Reconciliation

The loop violated the approved [P3 reading rule](document-scope.alg.md) under [T5](page-tabs-construction.smp#M2). The correction realises the existing [viewport contract](../../semanticon/presentation/viewport-and-demand/contract.xml#ViewportWholeBlockPresentation) and [interaction](page-tabs.stx#PageTabsDefault).

- [Text clipping](https://github.com/argimenes/mutable-os/blob/f6b590a4423c9463ccf118f233a0d571d09e038b/metamorphosis/chrysalis-i/extensions/concertina-bands.mjs) compares the projected excerpt bottom with the pane top even when the natural paragraph extends below the pane. A new crop that would disappear requests the existing landmark. Directed movement keeps priority.
- [The viewport](https://github.com/argimenes/mutable-os/blob/f6b590a4423c9463ccf118f233a0d571d09e038b/metamorphosis/chrysalis-i/html/block-viewport.ts) records effective CSS zoom with the existing short-lived landmark. It discards a changed scale and converts measured displacement once into local scroll units. A shrinking end can qualify within one CSS pixel because scrollHeight and clientHeight each round. The previous position must exceed that end. Fresh input and other movement retain their veto.
- Only the affected crop and live landmark participate. One scalar per pending correction, no new observer, scan, writer, persisted view state or shared interface. No change of meaning or separate accepted implementation ID identified. No register closure.

[TypeScript](page-tabs-evidence/loop/check.log), [Mutable build](page-tabs-evidence/loop/build.log) and [pilot validation](page-tabs-evidence/loop/pilot.log) passed after refreshing the [viewport source locations](page-tabs-evidence/loop/pilot-before.log). Commands as in the [Page Tabs review](page-tabs-review.md). Only the affected selection prefix of the Chrome journey was rerun. No Save. The results cover simulated wheel movement in Chrome, with physical trackpad momentum and other zoom or platform combinations unverified.

## Authorial play

The earlier live session remains available. CodexAstra owns the isolated sparse checkout `/Users/iianneill/Documents/GitHub/mutable-page-tabs-scroll-i` with shared dependency links and the copied build. PID 66019 serves loopback port 53775 using ephemeral Play and Play-settings under `/tmp/ptabs-jan1/Scroll`. Served app.js SHA-256 `04a472268902e72bb28341726d08f89d6fad50f43674070368bc828668c44a5a`. Reconsider at separately authorised consolidation or disposition.

## Glossary

- [Viewport](../../ontology/glossary.md#term-viewport) is the visible pane. Its scroll position counts local CSS pixels downwards from the beginning of its content.
- [Occurrence](../../ontology/glossary.md#term-occurrence) is one mounted presentation with its own position and input lifetime.
