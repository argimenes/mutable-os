# Qualification and readiness for Emergence I-B

## Executed on this candidate

The run used macOS 27.2.1 arm64, Node 22.12.0, TypeScript 5.9.3, Chrome 158.0.8127.108 and Python 3.12.0a5. The full package run passed 239 tests with zero skips. The inherited gate also ran strict compilation, the Atlas and Desktop builds, Chromium journeys, headless SDK consumers, geometry oracles, feature-off journeys and real Flint typing. Its comparison matched 40 I1-D rows. These results were produced during I-A. The previous acceptance results remain separate historical controls. [Full suite](evidence/final-runtime.tap) · [Gate outputs](evidence/gate/) · [Comparisons](evidence/gate/comparison.json)

| Question | Executed witness |
|---|---|
| Can an external file obtain authority over its source, a sibling asset or another Cabinet? | Host-bound selection grants, released and forged tokens, no-active-Cabinet refusal, checked relative paths, symlink refusal, nested ownership, refusal of an external Save and source byte equality. [Cabinet suite](evidence/cabinet.tap) |
| Do move, copy, switch and restore preserve resource identity? | Duplicate filenames and owner IDs across Cabinets, shared native occurrences, same-owner/different-filename collision, moved-root refusal with a live lease, successful reopen after releasing it and restored-marker invalidation. An accepted Save finished in Cabinet A after selection switched to B. [Tests](../../chrysalis-i/test/emergence-media.test.mjs) |
| What happens during partial publication? | A second host and occurrence were denied a destination before verification. Tested missing grants, collision with existing bytes, pre-install failure after linking an asset, retry, lost acknowledgement, pre-manifest interruption, fresh-host refusal of a mismatched receipt and explicit recovery. [Independent recovery witness](evidence/independent-review.md) |
| Is the native conversion faithful under actual editing? | Originals, converted and edited native files, Chrome and Flint screenshots, all-header comparisons and source SHA-256s for both named witnesses. Inserted U+1D11E at scalar gap zero, undid and redid it, saved through the standard file binding, closed the final lease and reopened in a fresh Chrome page. [Executable workflow](../../chrysalis-i/qualification/emergence-ia/qualify-media.mjs) · [Browser results](evidence/browser-specimens.log) |
| What stays protected? | Earlier DTOs, unrecognised provider types, tagged authored bags, malformed ranges, opaque relocation fields and ambiguous ownership yield diagnostics or refuse destructive operations. Fresh provider registration recovered the previous native payload. Five selected outliers include the first admission refusal and actual source. [Outlier packets](specimens/outliers/) · [Census verdicts](census/admission-summary.json) |
| Does typing trigger new I/O, inventory, geometry or checkpoints? | The Cabinet edit control observed zero file-write stages during a committed edit. Existing dense/dispatch controls, frame scheduler work counts and Flint's snapshot, status-read and unrelated-row counters were rerun. The host invokes the corpus walker only from the offline tool and captures the full image only on explicit transfer or Save. [Flint counters](evidence/gate/flint.json) · [Scheduler](evidence/gate/scheduler-comparison.json) · [Paired work](evidence/gate/dense-vs-foundational.json) |

Headless and browser checks are independent of one another. A second reader compared both historical representations of the named specimens, without importing the converter's mapping rules, and ran a separate set of 31 architecture tests with no skips. During inspection the reader found a destination-publication race, nested Cabinet aliasing, a missing pre-manifest recovery path, opaque relocation fields and stale reuse after marker restoration. The implementation now fences admission, checks the nearest boundary, publishes the manifest atomically, restricts relocation and compares the marker identity on reactivation. The marker-restoration control passes in the maintained Cabinet suite. [Independent report and replay commands](evidence/independent-review.md) · [Earlier DTO, Michelangelo](specimens/michelangelo/earlier-dto.json) · [Earlier DTO, Landucci](specimens/landucci/earlier-dto.json)

## Reproduction

Overlay the supplied Metamorphosis snapshot on repository revision `7cae1cfaa3cae6321c864c901323783101290e35`. Use the repository and package lockfiles for installed dependencies, the sibling collections for the full census and local Chrome for the browser suites. For the inherited gate, use the accepted `c64c472f` foundation and `0e8254c9` corrected with the archived I5-B source patch. The same control roots used for Final Chrysalis were used here. Use a fresh output directory when repeating. The package includes the captured controls' outputs. [Control preparation](../final-chrysalis/qualification.md) · [Gate subcommands](../i5c/qualify.sh) · [Census commands](census.md)

```sh
npm --prefix metamorphosis/chrysalis-i run check
npm --prefix metamorphosis/chrysalis-i test
node --experimental-strip-types --test metamorphosis/chrysalis-i/test/emergence-media.test.mjs
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/emergence-ia/qualify-media.mjs
sh metamorphosis/verification/i5c/qualify.sh "$PWD" "$foundation" "$corrected" "$output"
```

The CLI exercised exclusive create, inspect, individual and batch conversion, listing, receipts and an existing-name collision. The image witness admitted a v1 Image Block and mounted and released the native caption without creating a fetchable DOM source. [CLI results](evidence/cli.json) · [Image provider result](evidence/image-provider.log)

The real Flint control recorded 12 typing samples, zero repository snapshots, zero status reads and zero unrelated Vault rows. Its historical counter name remains in the raw evidence. The two specimen-specific legacy runs used two samples each to establish view and editability. The inherited run's median synchronous input was 15.5 ms and median frame interval was 61.6 ms, with a 2,454.2 ms maximum frame sample. A separate repeat with the same 12-sample arguments gave medians of 6.6 and 18.9 ms respectively, with a 573.6 ms maximum frame sample and the same zero-work counters. These outliers prevent a claim of consistently low frame latency. [Independent rerun of the Flint workload](evidence/flint-repeat/results.json) These runs measure actual work and reconstruction. Human evaluation of daily editing, physical power loss, hostile local filesystem mutation and Windows filesystem behaviour remain unqualified.

## Design and legibility review

| Responsibility | Owner, state and useful failure breakpoint |
|---|---|
| Selection and lifecycle | `selectLocalFile` owns a bounded selection of one file. `openCabinetDirectory` verifies the captured root/marker. `activateCabinet` distinguishes a switched, moved, copied or restored directory before assigning the active pointer. The host owns grants, active/pinned resolvers and the count of outstanding transfers. |
| Publication and recovery | `selectedDependencies` maps known wire locators to individually granted bytes. `adoptDocument` owns the reservation and private stage. `reconcileStagedAdoption` compares digest or inode before releasing authority or removing an ordinary link. Ambiguity stops at the receipt. |
| Interpreting media | `interpretDocument` owns cold admission. Break at `requireOwnedLocalTargetId` for ownership, `convertLegacyAnchor` for scalar units and `requireMediaProviders` for unavailable semantics. The first refusal preserves original bytes and avoids allocating a writer for the caller. |
| Semantic state and presentation | Provider registration declares anchor kinds and shaping rules independently of the core. The image presenter renders authored caption and locator text without a network or filesystem capability. The browser harness mounts normal provider views and uses the standard editor/Save path. |
| Corpus observation | The walker and its sparse file rows own filesystem inspection. The separate admission probe checks source digests and shares identical conversion results. Both run offline. Type proportions include duplicate paths and benchmark fixtures. There is no corpus index on the runtime typing path. |

The converter uses the established native relationship factory with seven positional arguments. Its caller passes the placement ID, relationship kind, role, subject, semantic owner, target and sibling rank together at the mapping site. No new runtime contract needs a longer signature. The host factory captures several independent lifetimes. The directory capability, transfer journal and resident resolver each keep their own mutation boundary. Glossaries and field contracts were checked alongside the independent source reading. [Passports](../../atlas/data-structure-passports.md) · [Contract audit](evidence/source-contracts.log)

## I-B readiness

The existing Desktop host already mounts independent application Windows and occurrences. The Workspace owns saved placement, the resolver owns Document leases, the input gateway routes commands and the native views support caret, selection, reversible edits and manual Save. A trusted application shell can now select a Cabinet, enumerate ordinary folders, open native members, acquire external files and invoke explicit Adoption. I-B still needs its user-facing picker/command integration and a destination/close interaction for dirty external drafts. The qualified CLI and narrow renderer are the current entry points. [Desktop implementation](../../chrysalis-i/host/desktop.mjs) · [Cabinet host](../../chrysalis-i/host/cabinet.mjs)

The old Flint screenshots show compact scholarly layout and coloured reference decoration. The native reading harness renders the actual authored text in source order, including italic ranges, with its laboratory controls hidden for the visual comparison. Font metrics, spacing, semantic colouring, scholarly signs, line styling and superscripts still differ. Semantic IDs and manuscript annotations remain available to future instruments. The matrix makes whole-Block Properties, TEI and additional semantic types, inline assets and composite ownership concrete next targets. [Visual pairs and files](report.md) · [Prioritised matrix](census/compatibility.md)

There is no demonstrated foundational blocker to starting the Desktop and Flint integration. The separately briefed I-B work will decide which Cardex, Scry, Linked Entity References Window and Minimap frontends to recover and whether a temporary knowledge provider is needed. This delivery provides the stored identifiers and the application access boundary. I-C expands media coverage and I-D qualifies actual use. [Authoritative sequence](../../specifications/chrysalis-i/roadmap.md)

## Glossary

- [Cabinet](../../ontology/glossary.md#concept-cabinet) — the directory owning the writable copy under test.
- [Control](../../ontology/glossary.md#term-control) — a pinned source or workload used for comparison.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — work measured as unrelated data grows.
