# Page 4 · scroll return with Michelangelo

2 January 2027 · correction `e030b07ec3777fd8e405e1e1ba87074ea99e6da6` on `review/concertina-recovery-i` · awaiting independent review and Human Approval III

The [Footnotes correction](footnotes-review.md) at `bf19ec7515888574d5c67a1c5b0099af2e79fa2d` missed a second case. On Page 1 the long Text ends before Footnotes. On Page 4 the Rome paragraph itself ends the Page. When scrolling back from Workshop, the last lines could already be visible. The old check then skipped preserving the following row even though clipping would move the entire excerpt above the pane.

## Reproduction and evidence

Open Artists.ink, select Michelangelo in Entity List and choose Page 4 manually. Scroll down past Rome to Workshop and Studies, then slowly back up. Page 4 should remain selected with the reader at 1 of 4. Repeat at Page 1’s Footnotes.

[Chrome baseline](page-tabs-evidence/rome/baseline.log) at `224df246f646f89e4a69306f5c15209e5481d085` uses unchanged product code. The [existing selection checkpoint](https://github.com/argimenes/mutable-os/blob/e030b07ec3777fd8e405e1e1ba87074ea99e6da6/metamorphosis/chrysalis-i/qualification/concertina/browser.mjs) now samples the same boundary on both Pages. In the [corrected run](page-tabs-evidence/rome/selection.log) each sampled frame stayed within the start and intended end positions to one CSS pixel across four wheel steps per Page.

| Return by 32 CSS pixels | Workshop start | Expected end | Observed end |
|---|---:|---:|---:|
| Page 4 before | −15.125 | 16.875 | Reached −376.547 then lost the row |
| Page 4 corrected | −15.125 | 16.875 | 16.453 |
| Page 1 corrected | −16.250 | 15.750 | 15.656 |

The [native case](page-tabs-evidence/rome/native.log) retained two landmark reads, one correction, cancellation on newer wheel input and zero extra root or Page walks on the rebase control. [TypeScript](page-tabs-evidence/rome/check.log), [Mutable build](page-tabs-evidence/rome/build.log) and [pilot validation](page-tabs-evidence/rome/pilot.log) passed. Commands and fixture follow the [Page Tabs review](page-tabs-review.md). Only the affected Chrome selection prefix was rerun. No additional Save. No physical trackpad, deep overshoot or browser matrix claim.

## Semantic Reconciliation

The earlier omission violated [P3](document-scope.alg.md) on return. [Text clipping](https://github.com/argimenes/mutable-os/blob/e030b07ec3777fd8e405e1e1ba87074ea99e6da6/metamorphosis/chrysalis-i/extensions/concertina-bands.mjs#L97-L124) now compares the planned excerpt bottom against the pane top when the original end is visible. It also preserves the prior wholly offscreen case. Only a pending first crop that actually shortens a Text qualifies. The calculation reuses the measured rectangle, scale and open-edge choices. [Edition](https://github.com/argimenes/mutable-os/blob/e030b07ec3777fd8e405e1e1ba87074ea99e6da6/metamorphosis/chrysalis-i/extensions/concertina-page.mjs) requests a surviving landmark. The [viewport](https://github.com/argimenes/mutable-os/blob/e030b07ec3777fd8e405e1e1ba87074ea99e6da6/metamorphosis/chrysalis-i/html/block-viewport.ts) still measures the actual displacement, honours clamping and rejects stale input. Directed reveal and explicit edge actions retain precedence.

This realises the existing [viewport obligation](../../semanticon/presentation/viewport-and-demand/contract.xml#ViewportWholeBlockPresentation) and [Page Tabs interaction](page-tabs.stx#PageTabsDefault). One local height test, no added observer, scan, retained directory, writer or shared interface. No new semantic disposition or dedicated accepted implementation ID identified. Earlier evidence retains its original scope.

## Live specimen

CodexAstra owns the isolated sparse checkout `/Users/iianneill/Documents/GitHub/mutable-page-tabs-rome-i` to preserve ongoing authorial play in earlier builds. The copied build and shared dependency links serve loopback port 53081 (PID 64777) with temporary Play and Play-settings under `/tmp/ptabs-jan1/Rome`. Served app.js SHA-256 `8133b6b67fce51f5765d9cd61345f5a985ac7b560817d54de62f5a737595a4bb`. Reconsider at separately authorised consolidation or disposition.

## Glossary

- [Viewport](../../ontology/glossary.md#term-viewport) is the visible pane. Edges are CSS pixels measured down from its inner top in the sampled frame.
- [Occurrence](../../ontology/glossary.md#term-occurrence) is one live presentation with its own scroll position.
