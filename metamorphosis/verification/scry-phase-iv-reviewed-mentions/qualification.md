# Scry IV · Reviewed Mentions I · implementation review

[IMP-I-019](../../semantica/implementation-register.xml#IMP-I-019) · [DW-057](../../semantica/deferred.md#dw-057-scry-source-and-reviewed-mentions) · [mounted ELW](mounted.png) · [approved presentation with D1 and D2](presentation.stx)

Human Approval III is pending. The candidate covers review from one selected passage and an existing qualified Entity in the live invoking Document. One explicit decision produces independent Mentions. No other Document or Graph record is edited.

| Boundary | Exact revision |
| --- | --- |
| Approved requirements | c199bbd2dc1dd930fa43a314675a7404f8a63fbd |
| Reviewed design before D1 and D2 | 340d561e22e81f5b5362925e83a1beac81d38c46 |
| [Construction and qualification authority](approval-ii.smp) | e4b4042aaae1bbfc16456f9d67f08504cd9c596a |
| [Accepted corrected integration](../elw-cabinet-search-fix/acceptance.md) | 57ee0a30e555de4d24eb74f0f5a5ba7419be8992 |
| Corrected design branch before tests and construction | 1bd265a8f2c644cc9d46a328881bd0e995ea1493 |
| Missing-operation discriminator | a78c9dd1b329bceaa3bf511ae63db2a2c8dd3abd |
| Qualified executable, tests and generated source correspondence | 3b0c3dca895010c47d352ec116e389b4a7c0a167 |

The earlier correction dispatch file was inaccessible here. A2 explicitly identified the accepted correction and instructed its prior consolidation. The verified correction review was integrated separately. Flint Feedback, Facta, publication and existing authorial specimens remain separate.

## What the author can check

Open Florentine notes.ink in the fresh specimen. Select the first Leonardo, press Shift+F10 and choose Link to Entity…. Nominate Leonardo da Vinci and choose Review other mentions. Use Find & select all eligible, uncheck the occurrence about the notary, and Reveal the closing paragraph. Confirm **Link 3 mentions to Leonardo da Vinci**. The working Document becomes dirty. Try Undo and Redo, then save manually. The disposable authorial specimen starts from the fixture before this decision.

## Observations and limits

- [Chrome trajectory](browser.json) · [reproducible witness](../../chrysalis-i/qualification/scry-reviewed-mentions/browser.mjs). Two Flint panes displayed the same source. The closing Block was initially unmounted. The live Document fallback found six unique passages, including the pinned original once. Two longer reference intersections were disabled and the notary was excluded by choice. Replacing the nominee and returning via double-click restored zero checks. Another Find restored no excluded checks. Cancel left a clean Document. Preview visibility did not change the three choices.
- Confirmation preserved the earlier file until Save. The initial development run exposed focus loss when disabling the focused final button. Transferring focus within the ELW before disabling now allows the existing restoration path to return focus to Flint. One keyboard Undo restored clean state. Redo restored dirty state. Manual Save retained both original references and the ordinary bold Property exactly. The three new headers each had a separate segment. A cold resolver found all three by saved identity and verified target, Block and interval. The local SQLite index then held five extents and CARDex showed four Mentions for the artist, including the earlier one.
- [Native controls](native.tap) · [source](../../chrysalis-i/test/reviewed-mentions.test.mjs). The [baseline](baseline.tap) failed because the method was absent. Refusal at an invalid last placement, stale revision, denied final Block or expired final grant left zero changes and no Undo entry. Success used two participant grants for three handles and one revision. One Undo removed all three and Redo restored their authored IDs. An inaccessible peer was simulated through the walk adapter. Partial results disabled bulk selection and allowed an exact manual choice. Duplicate, empty, overlapping, split-Character, cancelled, superseded and stale selections were refused.
- D2 had one functional counterexample. A complete generation with 501 additions and the original selected 502 targets including the last Block. This exercises the shared selection calculation spanning 26 logical pages. There was no mass write or resource-limit benchmark. A native edit outside Find caused zero calls to the injected traversal. That counter measures review demand only.
- The mounted journey exercised Document fallback. Page and Container ancestry, hidden lanes, unsupported external sources and compact presentation were inspected in source without separate mounted runs. Preview of a destination that cannot safely be borrowed uses contextual text. No independent measurement of highlight geometry or unexpected installation faults was made. Authorisation is decided at final participant admission. A search result cannot guarantee a future grant. Prior single Link, inline, Save and CARDex witnesses retain their original scope.

## Semantic reconciliation and caller path

The scoped diff from the corrected design baseline to the executable realises [Approval II](approval-ii.smp) with its two refinements. The [contract](../../semanticon/instruments/entity-linking/contract.md), [Algorithmica](../../semanticon/instruments/entity-linking/behaviour.alg.md) and [scenarios](../../semanticon/instruments/entity-linking/scenarios.md) record the additive meaning. No adoption or further construction follows from this report.

| Classification | Decision site and consequence |
| --- | --- |
| Preserved ownership | [Edition](../../chrysalis-i/extensions/edition.mts) factors the original authored-role walk. [Flint tabs](../../chrysalis-i/mutable/providers/flint-tabs.mts) lend that iterator and the existing surface lookup to [Flint capture](../../chrysalis-i/mutable/providers/flint-context-menu.mts). Mounted duplicates do not create topology edges. |
| Realised review obligation | [Scry entry and confirmation](../../chrysalis-i/mutable/providers/scry-workstation.mts) gate ordinary actions and retain exact Entity resolution and scoped observation checks. [Review state](../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts) owns generation, nominee, selection, pagination and one borrowed preview. A double-click in review changes nomination only. Losing it revokes checks, including the original. |
| Materialisation | [Live recognition](../../chrysalis-i/mutable/providers/flint-reviewed-mentions.mts) uses Unicode literal matching, logical words, editor scalar conversion and Character boundaries. Exact owner, epoch and revision pin the case variant and scope. Only current immutable hit objects and the captured original can pass to final grouped revalidation. The owner alone supplies Block-local scalar gaps. |
| Approved native extension | [SDK](../../chrysalis-i/sdk/standoff.ts) and [leased authority](../../chrysalis-i/application/lease.mts) detach the batch and admit every participant. [Catalogue](../../chrysalis-i/core/standoff.ts) stages one plan using ordinary active text policy. [Document](../../chrysalis-i/core/document.ts) installs and publishes once. Separate IDs survive replay and manual persistence. The receipt follows input order without adding a wire invariant. |

The legibility review followed the source, caller and failure paths at these sites. Search and preview are private demand. Scope traversal, Block text and intersections dominate discovery. A cooperative pause every 64 visits or hits is a scheduling choice. A large Block or role snapshot can still take synchronous work. The result retains compact intervals, conflict keys and selection proportional to matches. Rendering borrows up to 20 additional excerpts and the original. Bulk ambiguity and admission sort intervals, then compare adjacent ranges. Final admission revisits touched Blocks and selected ranges. There is no per-keystroke review scan, new store, background Save or whole-owner clone. No new semantic premise or blocking conflict was found in this diff.

## Reproduction

From metamorphosis/chrysalis-i at the executable revision with the existing dependencies and Chrome installed, the following checks passed.

~~~sh
npm run check
npm run build:mutable
node --experimental-strip-types --test test/reviewed-mentions.test.mjs
node --experimental-strip-types qualification/scry-reviewed-mentions/browser.mjs
~~~

The last command uses an isolated temporary Cabinet and profile. Add `--serve` for a fresh independent specimen. The review worktree at ../mutable-scry-phase-iv hosts the authorial session and reuses existing dependencies. Preserve it while the specimen is active. Structural checking uses `python3 metamorphosis/semantica/validate_pilot.py` at repository root. It checks source correspondence and inventory only.

## Glossary

[Document](../../ontology/glossary.md#concept-document) means one live owner. [Text gaps](../../ontology/glossary.md#term-text-gap) are Block-local scalar boundaries. A [Standoff Property](../../ontology/glossary.md#concept-standoff-property) identifies one authored reference. [Qualification](../../ontology/glossary.md#term-qualification) covers the observations above.
