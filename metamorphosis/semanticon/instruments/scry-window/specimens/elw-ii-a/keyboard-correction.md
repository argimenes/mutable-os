# Mature ELW keyboard correction · authorial play, 23 December 2026

The Human Architect observed that Up/Down operated on inputs rather than the Entity search result list and Enter appeared absent; explicitly requested fixes and Semanticon key mapping synchronisation, commit and push. The correction is prepared in an isolated worktree from historical authorial return f6296b33b1aef3e37370aa6045ffe470d7407b41; its original live specimen and historical evidence remain independently reachable. The LER integration design has its separate Human Approval II.

## Cause and scope

The historical handler guarded arrows with target equality to the query. Its Enter branch admitted only the query or a result button, with native behavior for a different focused result. Filter pointer focus remained on radio controls. Historical browser tests explicitly refocused the query before ArrowDown, masking the authorial path. The [revised mapping](walkthrough.md#authorial-keyboard-correction-december-23) states the actual narrow patch and consent rules.

Tested executable `66f75208b655976f94450ef5001aecbf7b658521`. Actual bundle SHA-256 `7e3afc8e34419eed567db15d04c220767ab06b3119afb58f48d4b3b2042851e8`, CSS `f846bcbeb64db672439b347e7ab1b51e6c211ff168b347080911089bdccf8715`. Chrome 159.0.8154.113, Node v22.12.0.

| Witness | Result |
| --- | --- |
| Original actual browser | New focused witness failed at the pointer-filter handoff: “Pointer filter did not return focus to Find Entity”. Historical source guards reproduced the observed gap. |
| Corrected actual browser | [Focused witness](evidence/keyboard-correction/keyboard.json) passed pointer filter-to-query focus without harness refocus, native radio arrows, radio Enter focus return without effect, query Up/Down, no nomination on query Enter without nominee, focused-row Up/Down and focus retention, first Enter nomination and subsequent actual Link. Zero additional Knowledge-search requests or Graph writes during navigation. No browser errors. |
| Existing actual Refinement A journey | [Regression observations](evidence/keyboard-correction/regression.json) passed all 27 recorded observations, including canonical pagination and date sort, native linked wording, held/failed search, partial zero, direct and optional creation, exact owner read, existing ordinary Link, Undo/Redo, explicit Save and compact fit. Run in this isolated checkout using the existing observe script with its artifact destination redirected to a fresh temporary directory. No browser errors. |
| Typecheck | `npm --prefix metamorphosis/chrysalis-i run check` passed under Node v22.12.0. |
| Manual authorial play | Fresh corrected historical specimen is separately available for authorial testing. Physical Mac Control-click remains a human check. |

## Design assurance

The [workstation](../../../../../chrysalis-i/mutable/providers/scry-workstation.mts) owns the presented page and choice; actual Graph exact Link admission and the source writer remain in their existing owners. Pointer focus return checks the same activated radio and current live panel at the next animation frame. Native keyboard radio navigation retains focus and does not nominate. A row position is local to the current detached displayed page, at most 20 candidate buttons; arrow navigation checks loading/draft eligibility, skips disabled rows and scrolls the nominated row. Focus alone confers no commitment. A first Enter on a different focused row explicitly nominates it; another deliberate Enter on the nominee reaches the existing exact ordinary Link operation. Repeat, IME and modifier guards precede this branch. No additional retrieval, cache, document scan, input timing work, persistence or native writer was introduced. The existing neutral typing/Undo observation charged zero optional Knowledge reads. This witness qualifies the specific historical keyboard correction; the accepted LER architecture remains the basis of the future integrated executable.

## Glossary

- [Entity](../../../../../ontology/glossary.md#concept-entity) — a qualified canonical record.
- [Bounded work](../../../../../ontology/glossary.md#term-bounded-work) — navigation uses only the current displayed page.
- [Witness](../../../../../ontology/glossary.md#term-witness) — reproducible observation against an exact executable.
