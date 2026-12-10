# Independent review of scholarly inspection

I recommend the repaired inspection boundary at `2e3d7a5eeb762a0134726407cbef315b69d6e813` for architectural review. The edition queries the selected scalar gap on an explicit inspection gesture. It deduplicates hits by Property ID, presents the date's lexical qualification as text and borrows an exact-ID Trait reader when one was supplied. Typing never enters this lookup. The Desktop constructs the optional reader, and the build projects the bundled archive into a separate file. [Edition input](../../chrysalis-i/extensions/edition.mts) · [Dialog](../../chrysalis-i/extensions/edition-scholarly-inspection.mjs) · [Archive reader](../../chrysalis-i/media/archive-traits.mjs)

## Two findings returned for repair

At `bf2fac2a`, an independent Trait provider could synchronously retire the source on its first lookup. The dialog was still detached when that happened. The loop entered a second lookup, then mounted and opened the expired dialog. My direct probe observed an aborted signal, two provider entries and an open dialog. The revised dialog constructs its rows and establishes presentation before calling a provider. It rechecks the dialog and surface before each entry and before presenting a later result. Calling Close or aborting the owner while a result was pending left the detached text unchanged. Duplicate hits for one Property produced one lookup. [Earlier failure](evidence/inspection-lifetime-before.tap) · [Retirement and cancellation tests](../../chrysalis-i/test/scholarly-inspection-lifetime.test.mjs)

A second probe supplied an object whose ID and subtype were valid but whose label getter threw. Originally, the UI read the provider's object outside the lookup's failure boundary. Node recorded an unhandled rejection, and the row kept its initial target text. At the corrected breakpoint the reader accesses the name under its existing failure handling and returns detached fields. The row now indicates catalogue unavailability and preserves the authored target. Ambiguous date metadata, including text resembling markup, was displayed literally. The same four tests passed against the corrected implementation. [Independent reader](../../chrysalis-i/media/trait-reference.mjs) · [Corrected run](evidence/inspection-lifetime-after.tap)

## Package, cost and browser checks

I imported the three public media provider functions through the published package subpath and ran the implementation TypeScript checker on Node 22.12.0. I independently filtered the tracked Claim table by Trait role and deletion status. All 1,136 keys and their label values matched the bundled JSON asset. Two concurrent first lookups shared one failing load and both reported unavailability. A later lookup issued one fresh request and resolved. The getter and retirement tests exercise independent providers beyond this static catalogue. The bundled resolver checks target identity and subtype before presenting an attribution. [Public package exports](../../chrysalis-i/media/legacy-providers.mjs) · [Build projection](../../chrysalis-i/mutable/build.mjs)

I reran the real Chrome 158.0.8127.108 journey. Two mounted occurrences retained four Trait paths. Committed input generated no requests. The two Trait inspections shared one catalogue request. The visible date for “November of 1496” was “Date · when: 1496-11 · month”. The separate Trait result displayed “Milanese” with its source Claim ID. There were zero page exceptions. This witnesses the selected scholarly cases. The controlled reentrant host and late label cases use jsdom with its two dialog transitions simulated. [Browser journey](../../chrysalis-i/qualification/emergence-ic1/scholarly-browser.mjs) · [Chrome result](evidence/inspection-browser.json) · [Headless work check](evidence/date-work.json)

Reviewed and signed by Codex, independent I-C1 engineering reviewer.

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) is the mounted Text surface whose lifetime owns this presentation.
- [Property](../../ontology/glossary.md#term-property) identifies one authored scholarly annotation.
- [Trait](../../ontology/glossary.md#concept-trait) denotes an independently identified attribution in the historical Claim catalogue.
