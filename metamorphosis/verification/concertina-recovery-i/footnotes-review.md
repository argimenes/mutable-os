# Page 1 Footnotes · scroll correction

1 January 2027 · [Page Tabs review](page-tabs-review.md) at `cbccd2a826d6c2d1d2ed38dda523719b6152980d` → correction `bf19ec7515888574d5c67a1c5b0099af2e79fa2d`. Independent review and Human Approval III remain open.

**Report.** In Artists.ink, select Michelangelo in Concertina. Scroll slowly in both directions across Page 1’s Footnotes and the Workshop and Studies row. Keep Page 1 selected, cursor 1 of 4 and the visible content moving with the wheel. The ordinary view control showed no repeated Page height changes.

| Wheel movement in CSS pixels | Workshop row edge before | Expected after | Observed after |
|---|---:|---:|---:|
| Original +32 | 15.66 | −16.34 | 674.75 |
| Corrected +32 | 15.66 | −16.34 | −16.25 |
| +24 | −16.25 | −40.25 | −40.25 |
| −24 | −40.25 | −16.25 | −16.25 |
| −32 | −16.25 | 15.75 | 15.66 |

[Failing discriminator](page-tabs-evidence/footnotes/baseline.log) at `2857f607df143f2ab8895c52bd74e0259a2b2ab4` on unchanged product code · [final Chrome trace](page-tabs-evidence/footnotes/selection.log). Each animation frame sampled by the [wheel checkpoint](https://github.com/argimenes/mutable-os/blob/bf19ec7515888574d5c67a1c5b0099af2e79fa2d/metamorphosis/chrysalis-i/qualification/concertina/browser.mjs) stayed within the endpoints to one CSS pixel. This checkpoint retains the earlier upper Text expansion. In a separate diagnostic trace of the same crossing with the default closed edges, Page 1 changed from 520 to 1312 pixels once on exit. The return settled back to 520. Repeated alternation had occurred at baseline.

## Reconciliation and caller path

The previous candidate violated the [P3 landmark rule](document-scope.alg.md) preserved by [T5 and H1](page-tabs-construction.smp#M3). An unmatched authored section could be the only visible successor. With no next matching Page, no edge was offered. Expanding the outgoing Page above the pane made it visible again and eligible for compression on the next wheel step.

1. [Edition](https://github.com/argimenes/mutable-os/blob/bf19ec7515888574d5c67a1c5b0099af2e79fa2d/metamorphosis/chrysalis-i/extensions/concertina-page.mjs) uses the existing visible rows. On exit without a matching destination, preserve the leading visible row. On return through the bottom of a direct Page, use its visible neighbour when available. Tab choice and reader identity are independent.
2. [The viewport](https://github.com/argimenes/mutable-os/blob/bf19ec7515888574d5c67a1c5b0099af2e79fa2d/metamorphosis/chrysalis-i/html/block-viewport.ts) uses the current participating row’s validated resize delivery to settle the measured edge before display. Waiting until the next Layout exposed a displaced frame. The existing claim consumes its correction once, allowing for native end clamping. Demand and extent updates keep their frame queue. New input, lost ownership or a stale observer cannot replay the adjustment.
3. [Native Text clipping](https://github.com/argimenes/mutable-os/blob/bf19ec7515888574d5c67a1c5b0099af2e79fa2d/metamorphosis/chrysalis-i/extensions/concertina-bands.mjs) can finish after the initial folds. When a new crop lies wholly above the pane, the viewport measures the surviving boundary afresh for that distinct resize. Directed reveal retains its own movement.

**Disposition.** Realises the existing [viewport obligation](../../semanticon/presentation/viewport-and-demand/contract.xml#ViewportWholeBlockPresentation) and [scroll interaction](page-tabs.stx#PageTabsDefault). No changed meaning, new API, observer, persistent state, writer or Core work. No separate accepted implementation ID found. No register closure. The timing change is local to the existing resize and landmark path. Only current visible rows and the affected roots participate. The [native control](https://github.com/argimenes/mutable-os/blob/bf19ec7515888574d5c67a1c5b0099af2e79fa2d/metamorphosis/chrysalis-i/test/concertina.test.mjs) counted two landmark reads and one correction. Unrelated and stale deliveries added none. New wheel input cancelled the pending correction. The existing typing and rebase controls passed.

## Scope and checks

- [Initial locator](page-tabs-evidence/footnotes/before.log) matched a hidden heading too. Restricting the check to the exposed heading gave the failing baseline above. [First correction](page-tabs-evidence/footnotes/trial1.log) fixed exit but lost the row on return. [Second](page-tabs-evidence/footnotes/trial2.log) passed. Rechecked the same selection prefix after the final measurement and release guards. No extra Save or full journey.
- [Q1](page-tabs-evidence/footnotes/native.log), [TypeScript](page-tabs-evidence/footnotes/check.log) and [Mutable build](page-tabs-evidence/footnotes/build.log) passed. [Source drift](page-tabs-evidence/footnotes/pilot-before.log) resolved by regenerating viewport locations. [Pilot](page-tabs-evidence/footnotes/pilot.log) passed. Commands as in the prior review. Prior evidence retains its scope. No new physical trackpad, other browser, deep overshoot or specialist-role coverage.
- CodexAstra’s detached review specimen lives at `/Users/iianneill/Documents/GitHub/mutable-page-tabs-footnotes-i` to keep earlier sessions intact. PID 61762 serves port 49282 with shared dependency links, the qualified build and ephemeral Play and Play-settings in `/tmp/ptabs-jan1/Footnotes-FPQq6opK`. Served app.js SHA-256 `42f1190ebf721fe1f1bf64b51de2c58e820a4bbbf34e7d4b53e55ad6ed979bd3`. Reconsider at authorised consolidation or separate disposition.

## Glossary

- [Viewport](../../ontology/glossary.md#term-viewport) is one pane’s visible area. Row edges are CSS pixels from its inner top at the current frame.
- [Occurrence](../../ontology/glossary.md#term-occurrence) is a mounted presentation with its own input and layout lifetime.
