# Flint Viewport Scroll I · Acceptance and consolidation

On 16 December 2026, the Human Architect reported “I've tested it and it looks great!” in response to the requested physical trackpad and last-visible-line Arrow Down acceptance of candidate `4d437f707a867576494dd815cfb1177c1c779965`. The Architect then answered “Yes, please” when asked to prepare the consolidation commission. The commission records Human Approval III. The reported result closes [DW-039](../../semantica/deferred.md#dw-039-flint-trackpad-witness) within that practical scope. The report establishes practical acceptance. Device and browser coverage, physical momentum timing, OS-level IME composition and perceived latency remain unmeasured. [Human Approval III](consolidation.smp) · [Requested demo procedure](qualification.md#disposable-mac-trackpad-check)

Merge `cffba43799d64990ad2a458d211345c931478519` preserves prior main `c1576a2236c59b7c0bbffbe689cb1f878e885b3a` and review head `592943eaa6b820bc83d67a01589ac12b60b07d2c` as parents. Its tree matches the review head. Executable and witness sources match the tested candidate. The annotated milestone `flint-viewport-scroll-i` identifies the consolidated baseline with this acceptance record. [Construction review](construction-review.smp) · [Implementation walkthrough](implementation.md)

The accepted viewport keeps retained wrappers in physical place during demand changes and preserves the still-eligible reading edge after preceding layout growth. The original qualification records its pending physical status at the time of automation. Its evidence covers the stock synthetic wheel and same-Block Arrow Down cases with unchanged specimen bytes, interior gap creation and retirement with zero retained-row moves and 14 mounted rows against a bound of 17, and restoration of the idle reading edge after 81 CSS pixels of preceding growth. The existing Viewport I and Split View I results and 17 focused regressions were reused at their pinned revision. Independent architectural review used the pinned source and evidence. [Viewport obligations](../../semantica/revisions/viewport-i.xml#ViewportWholeBlockPresentation) · [Historical qualification](qualification.md) · [Human report evidence](../../semantica/evidence.xml#FlintViewportScrollI-PracticalAcceptance)

Integration checks cover the stock build, Chrysalis and repository TypeScript, Semantica register agreement and validation, and Git and local links. Stock builds of the tested executable and the merge in the same isolated checkout produced byte-identical assets. The compared browser bundle SHA-256 was `42c4781c703de9f80f917756515ff673464508d29ecd6bd365f694f6a97f23dd`. Consolidation reused the pinned behavioral qualification and human confirmation.

## Green flag · Investigate before repair

Both synthetic reversals persisted with corrective writes suppressed. Keeping the trailing spacer at the role end eliminated both reversals and kept the focused occurrence in place. This localized the repair to viewport placement and provided a discriminating counterfactual for Semanticate’s `investigate` disposition. The accepted implementation generalizes the proven placement boundary to leading, trailing and interior gaps. [Causal investigation at `d25070de650b7df8bf648cb79b46203869ac176c`](investigation.md) · [Assessment disposition](../../semanticate/README.md#assessment-disposition)

Palette I retains its annotated acceptance. Ovid I remains an open design waypoint, with production detachment, arrangement and motion deferred. [Metamorphic Interface roadmap](../../specifications/metamorphic-interface/roadmap.md#transition-from-persistence)

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) — The exact mounted wrapper and registered view in one pane.
- [Viewport](../../ontology/glossary.md#term-viewport) — The visible pane rectangle in CSS pixels from its inner top.
- [Witness](../../ontology/glossary.md#term-witness) — Evidence of a particular observation and its scope.
