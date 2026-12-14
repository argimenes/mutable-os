# Cell Semantics II · Character Abstraction

## Authority and baseline

The Human Architect's “Read and execute” submitted the approved requirements and bounded qualification in `CELL-SEMANTICS-II-001`. Both local and remote `main` pointed to `50dd0656ad7d41b6b9a5f18cb63eeaa3b2de6416`, the approved runtime checkpoint. Branch `feature/cell-semantics-ii` descends directly from the accepted documentation-only review `3e0a1ecaf3058fa411e37557801d93201086210a`, whose executable tree matches that checkpoint. The implementation under review is `3f190b36922d6d89f83c7b2cec06d985a98b2e7b`. The decision and revised assertions govern intended behaviour. Runtime acceptance belongs to the independent review. [Commission](commission.smp) · [Approved Semantica](../../semantica/revisions/cell-semantics-ii.xml) · [Decision](../../decisions/register.md#cell-semantics-ii)

## Direct character addressing

An SDK consumer can read the second character with `view.characterAt(1)` and target it with the character range `{ kind: 'range', start: 1, end: 2 }`. The consumer passes `view.toScalarAnchor(range)` and `view.revision` to the existing writer. `adjacentGap` provides a character step for a range endpoint or a point. For each input below, the test reads the second character directly and moves an authored range and a point by one character while checking the writer result independently. The storage offsets appear here only to make the expected translation inspectable. [Shared capability](../../chrysalis-i/sdk/character-standoff.ts) · [Direct addressing test](../../chrysalis-i/test/character-standoff.test.mjs)

| Input | Second logical character | Independent scalar range for that character |
| --- | --- | --- |
| `AX` | `X` | `[1,2)` |
| `éX` | `X` | `[1,2)` |
| `e\u0301X` | `X` | `[2,3)` |
| `𝄞X` | `X` | `[1,2)` |
| `👩‍💻X` | `X` | `[3,4)` |

**Separate mounted witness.** The accepted Atlas baseline advanced to “Revision 12 · Modified” when an ordinary Mark action received a backward selection over the base letter of `e\u0301`. The candidate reported an interior endpoint, kept the selection directed, and accepted the deliberate whole-character selection. The mounted test also exercised native IME, Undo and joined-character deletion. Stock Flint independently created and retargeted a note point at an explicit caret, saved the same authored Property and segment IDs with the original affinity, then completed its normal Save and cold reopen journey. [Atlas browser test](../../chrysalis-i/test/browser.mjs) · [Flint browser test](../../chrysalis-i/qualification/repertoire-recovery-ii-vincent-price/browser.mjs)

## Preservation and ownership

The ordinary view reads an unchanged source and translates new commands at the captured owner revision. It reports an interior endpoint without rewriting the anchor. The insertion witness confirms that a before-affinity point and base-only range can remain interior while the after-affinity point moves to the next exact boundary. Undo derives the original character images, Redo re-creates the interior condition, and native capture and reconstruction conserve the original target and identities. The test also exercises an admitted value edit, removal and explicit point retarget. Exact source rendering and navigation continue to use their established scalar inputs. [Preservation test](../../chrysalis-i/test/character-standoff.test.mjs) · [Native wire](../../chrysalis-i/application/wire.mts#L77)

The Atlas toolbar, Flint Ink ranges and note points, and Edition's selection and lexical-hit authoring use the shared view. An Edition batch with an interior endpoint is refused before the writer call. Explicit scalar SDK commands, headless host primitives, saved retrieval, geometry, legacy converters and exact navigation remain available under their existing contracts. The new export is the narrow public capability approved by the commission. No Core addition was required. [Atlas placement](../../chrysalis-i/html/text-view.ts#L516) · [Flint placement and point retarget](../../chrysalis-i/mutable/providers/flint-ink-authoring.mts) · [Edition placement](../../chrysalis-i/extensions/edition-context.mts) · [SDK guide](../../chrysalis-i/SDK-GUIDE.md#choose-coordinates-and-projection-lifetime)

## Demand, work and legibility

A cold request segments the entire requested Block with the runtime's `Intl.Segmenter` so it can see a character crossing a TextBuffer leaf. The view stores one monotonic scalar gap per character boundary and uses binary search for the exact reverse lookup. One weakly keyed entry per requested editor retains its last source string and table. Identical text reuses the table even after an annotation-only revision, while every view checks its captured owner revision before conversions. Changed text replaces the entry on the next request. There is no subscription, timer or eager invalidation pass. The long-Text test counts zero extra full reads from the edit and rejects the stale view. [Data passport](../../atlas/data-structure-passports.md) · [Bounded-work test](../../chrysalis-i/test/character-standoff.test.mjs)

| Workload | Typing per edit, baseline → candidate median and p95 | Cold annotation placement, baseline → candidate median and p95 |
| --- | --- | --- |
| ASCII, 235 scalars | 0.003 / 0.005 → 0.003 / 0.006 ms | 0.010 / 0.116 → 0.101 / 0.210 ms |
| Multi-scalar, 14,401 scalars | 0.009 / 0.012 → 0.009 / 0.012 ms | 0.009 / 0.040 → 3.269 / 3.689 ms |

On the long Block, 20 requests backed by one warmed table took a median of 0.036 ms, compared with 68.664 ms when the same source was freshly segmented for each request. This isolates the repeated demand of inspections or batch placement. The table retained 10,802 gap entries plus the last source string for that Block. Heap use was not instrumented. Retaining one derived table on demand was justified by this comparison. These measurements support keeping segmentation out of typing and expose the cold annotation cost. They give no timing guarantee for arbitrary Text sizes. [Method and reproduction](performance.md)

The ownership review traced the ordinary decision from `prepareCharacterPlacement` or Edition's `characterPlacement` to `requireCharacterAnchor`, then to the existing revision-checked writer. The first useful breakpoints are the revision guard for a stale view and the exact reverse lookup for an interior gap. An admitted mutation enters native history through the original writer. The character port captures one narrow read source and one immutable table. The changed entry points take at most four parameters. Geometry, selection, editor publication, graph validation, Save and replay internals were outside the mutation. The review sampled the point label, the close/lifetime check on the borrowed editor, and the directed selection refusal. [Source contracts](../../chrysalis-i/sdk/character-standoff.ts) · [Atlas witness](../../chrysalis-i/test/browser.mjs)

## Checks and disposition

- TypeScript and the 37 directly affected Node checks passed, with the three optional source specimens enabled. The Semantica inventory, typed references, locations and fingerprints validated.
- Both mounted Chrome checks passed. Node 22.12.0 reported Unicode 16.0 and ICU 76.1. Chrome 158.0.8127.108 produced the same five sample boundaries as Node. Their resolved locales were en-GB and en-US respectively under the same `und` request. Chrome's Unicode and ICU versions were not independently determined. The policy uses the supported runtime segmenter without application tailoring. [Unicode segmentation annex](https://www.unicode.org/reports/tr29/) · [Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter)
- The broader parallel Node run hit one temporary Cabinet establishment refusal. The serial retry passed that case and reported a route-observer teardown exception after the typing test had completed. The same teardown exception reproduced at accepted baseline and candidate. The 37 affected checks and actual mounted runs are the scoped qualification evidence. No cross-platform Unicode sweep was performed.

The full Cell Semantics I trace remains in Semantic Residue and the original MI-001 triple is unchanged. Its resolution record points to this review candidate. The standing Semanticate chat directive is recorded and the actual construction exchange used semantic acts. DW-011 keeps the Annotation Drawer held pending independent acceptance and explicit construction authority. [Register of Misunderstandings](../../semantica/misunderstandings.xml) · [Chat directive](../../semanticate/README.md#chat-exchanges) · [Deferred Work Register](../../semantica/deferred.md)

## Glossary

- [Logical character](../../ontology/domain-foundations.md#cell-and-character-positions) — One extended grapheme cluster under the supported runtime's default segmentation policy.
- [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary counted from the start of the target Block in the declared unit.
- [Affinity](../../ontology/glossary.md#term-affinity) — The side of inserted text that a coincident point follows.
