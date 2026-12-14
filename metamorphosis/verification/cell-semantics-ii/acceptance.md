# Cell Semantics II · Acceptance and consolidation

On 14 December 2026, the Human Architect accepted executable `3f190b36922d6d89f83c7b2cec06d985a98b2e7b` and the independent assessment with its qualification limits, as recorded in `CSII-CONSOLIDATION-001`. The review head was `164a568112332d01486fd10590f61577393204e4`. Merge `4f85cd5fa1db6dd65dfb87828e1a265c9a5e36b7` preserves both parents, the former trunk `50dd0656ad7d41b6b9a5f18cb63eeaa3b2de6416` and the review head. The merge has the identical full tree as the review head. Its only differences from the accepted executable are review and register documents. The `cell-semantics-ii` annotated tag names the consolidation checkpoint that records this acceptance. [Original review](review.md) · [Decision register](../../decisions/register.md#cell-semantics-ii)

The accepted evidence covers 37 affected Node checks, two mounted Chrome checks, and the measured character acquisition, typing and annotation placement workloads. Runtime cluster boundaries were observed on the recorded Node and Chrome environments. Chrome's Unicode and ICU versions were unverified. The broader parallel suite's temporary Cabinet establishment refusal passed on serial retry. The broad suite remains qualified by the disclosed [route-observer teardown defect](#route-observer-teardown). [Qualification limits](review.md#checks-and-disposition) · [Performance witness](performance.md)

## Route-observer teardown

After the 32-client ordinary typing witness completed, the route-admission test file reported late asynchronous activity and an uncaught `TypeError` reading `message` from `undefined`. The same failure reproduced at accepted baseline and candidate. Its cause remains unestablished. DW-013 records the established teardown defect and preserves the distinction between the witness's typing assertions and the later file-level failure. [Existing test](../../chrysalis-i/test/route-admission-observation.test.mjs#L235) · [Original adverse result](review.md#checks-and-disposition) · [Deferred Work Register](../../semantica/deferred.md)

## Character-view acquisition and Drawer readiness

DW-012 records the potential cost of repeated character-view acquisition during caret following. The current reader obtains the source text before comparing it with the retained table. A warmed text buffer can return its cached string, so call counts and actual assembly work are distinct measures. Reconsider during separately authorised Drawer qualification using representative caret movement, source reads, buffer assembly, segmentation requests and elapsed time in long Text Blocks. [Character view](../../chrysalis-i/sdk/character-standoff.ts#L95) · [Text buffer](../../chrysalis-i/core/text-buffer.ts#L216) · [Deferred Work Register](../../semantica/deferred.md)

MI-001 records the accepted correction at the exact executable revision and retains its original triple. DW-011 records that the character foundation is accepted and Drawer construction awaits explicit authority. [Register of Misunderstandings](../../semantica/misunderstandings.xml#MI-001) · [Reviewed Drawer design branch](https://github.com/argimenes/mutable-os/tree/docs/annotation-editing-i-design/metamorphosis/verification/annotation-editing-i-design)

## Glossary

- [Logical character](../../ontology/domain-foundations.md#cell-and-character-positions) — The unit of ordinary Standoff addressing.
- [Witness](../../ontology/glossary.md#term-witness) — An observed result or source location that supports a scoped claim.
