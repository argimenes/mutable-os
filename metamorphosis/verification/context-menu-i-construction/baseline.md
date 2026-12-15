# Context Menu I · Controls and reproduction

The accepted Classic build at `ede572fb38d17f03c10ab765df1f889ce9e0c960` completed the same closed-menu typing fixture with the unrelated CARDex view mounted. During one native insertion and two animation frames it recorded zero unrelated row mutations, popup mounts, popup rectangle measurements, popup listener registrations and `/file` requests. This baseline has no Context Menu discovery entry point. [Classic acceptance](../mutable-classic-i/acceptance.md)

The discriminating writer tests were run against the accepted APIs before implementation. The retained discovered request had no installation handle. The Ink assembly witness refused `ink/compose-grid@1` as unknown. Current tests also distinguish explicit control priority from equal-label distinct controls and exercise a labelled Tab Row with native history. [Focused cases](../../chrysalis-i/test/context-menu-i.test.mjs)

For the browser probe a temporary counter was inserted at entry to `discoverContextControls` in `mutable/providers/context-menu.mts`. With `CMI_DISCOVERY_PROBE=1` the runner initialised `globalThis.__cmiDiscovery` and cleared it at the start of the typing interval. The probe observed no discoveries on closed typing or on explicit CARDex opening. The temporary counter was removed and the uninstrumented build reran the journey for the published captures. The browser observer separately counts mounted menu roots, rectangle reads on menu surfaces, registrations on those roots and their descendants, and `/file` requests. The analysis makes no timing inference from animation frames. [Mounted journey](../../chrysalis-i/qualification/context-menu-i/browser.mjs)

The saved-projection test matched its existing cross-resource collision refusal. This qualifies the incompatibility report and ordinary projection atomicity at the accepted SQL boundary. It does not witness a Save As. [SQL fixture](../../../src/knowledge-sqlite/saved-projection.test.tsx) · [Identity assessment](identity.md)

## Glossary

- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — Work measured for the named operation and observation window.
- [Witness](../../ontology/glossary.md#term-witness) — An observation scoped to a fixture and revision.
