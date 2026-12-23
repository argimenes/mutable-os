# Confluence I candidate qualification witness

Tested candidate `a0a236c4185286ac159aa19bde0fe607e62a06ab`, exact verified parent `e56b118b4cd74aeba5d781dfe76d833f6dc0eb6d`. The candidate's nine changed paths contain the programme conventions, supplied commission, dispositions and archive proof. An explicit `git diff --exit-code` against the parent across `metamorphosis/chrysalis-i`, `src`, `scripts`, package metadata, `metamorphosis/semantica` and `metamorphosis/semanticon` returned zero. The complete name-only delta was inspected. Build and empirical checks below ran in the clean existing integration checkout with the installed shared dependencies. The two browser journeys ran sequentially in fresh disposable Cabinets with their own private Settings and the exact candidate revision supplied as `SCRY_EXECUTABLE`.

| Command or method | Observed result |
| --- | --- |
| `node mutable/build.mjs` (Chrysalis, Node 22.12.0) | Passed. `dist/mutable/app.js` SHA-256 `faaa9d81b7f433538c9ed9db6abab5dab166a3b1f5aef9d4105fa7f6a3ae4f01`, byte-identical to the previously tested main-line bundle. |
| `node node_modules/typescript/bin/tsc -p tsconfig.json --noEmit` (Chrysalis) | Passed. |
| `python3 metamorphosis/semantica/generate_pilot.py --check` | Generated registers agree. |
| `python3 metamorphosis/semantica/validate_pilot.py` | Passed 148 concepts, 213 assertions, 340 anchors, 246 scenarios, 246 canonical edges, 255 evidence records and 3,225 references. |
| `python3 compiler.py --check` and `python3 compiler.test.py` (Semantex I laboratory) | Generated catalogue check and seven tests passed. |
| `node --experimental-strip-types metamorphosis/chrysalis-i/qualification/scry-recovery-ii/browser.mjs toolbar` | Passed direct pointer and keyboard invocation, empty selection refusal (zero POST /file requests), active split pane selection, linking, Undo/Redo and manual Save. Zero page errors. [Browser witness](toolbar-browser.json). |
| Same browser harness, mode `linked` | Passed current unsaved/edited linked wording, distinct qualified identities, independent source, actual repeated presentations, blank Cabinet guard and saved-generation check. Fourteen physical member requests, maximum two keys and 637 bytes in the small fixture. Zero page errors. [Browser witness](linked-browser.json). |
| Private standalone bundle and independent restore | The [restore proof](archive-restore-proof.json) records 359 exact refs recreated, 809 distinct object IDs verified, 575 original unreachable objects recovered, full `git fsck` success and restored source, recovery and historical evidence files. Removing a required recovery ref from the observed head set caused the manifest completeness check to fail. |

These observations qualify the documentary candidate and its unchanged product source within the stated checks. Prior accepted qualifications remain pinned to their respective source trees. No new product requirement or adaptation enters the candidate. General empirical latency, the recovered SQLite packaging repair, other historical experimental code and private Cabinet data retain separate scope. The later gate evidence commit adds these documents only; its product source equals this tested revision.

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — actual observation at an identified source revision.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — observation of work caused by a defined operation.
