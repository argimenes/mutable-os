# Qualification and performance

The revised commission replay and exact executable are recorded separately. The previous qualification below preserves the initial executable and its observations. [Completion qualification and reproduction](completion/qualification.md) · [Verbatim completion specimens](completion/specimens.md)

## Initial submission

The executable comparison is `consolidation-i` at `5613cff91a39534545c60eeeef02db4536e1fe2a`. The candidate executable is `0bdecd10283e5bbc191ef2c6345cfbcd57666a6e`. The review includes a documentary overlay that does not change these executables or their fixtures. [Executable specimens](specimens.md)

## Reproduce

Run from the repository root. Run the two SQLite-backed suites sequentially. Independent processes establishing disposable Cabinets concurrently can encounter the host-wide establishment lock. The browser drivers use disposable Cabinet, settings and native Document directories.

```sh
node --experimental-strip-types --test --test-concurrency=1 metamorphosis/chrysalis-i/test/*.test.mjs
node --experimental-strip-types --test --test-concurrency=1 src/knowledge-sqlite/*.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/review_pilot.py 5613cff91a39534545c60eeeef02db4536e1fe2a 0bdecd10283e5bbc191ef2c6345cfbcd57666a6e
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/semantic-realignment-i/historical.mjs /path/to/disposable/audit-cabinet/.mutable/mutable.db
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/semantic-realignment-i/claim-work.mjs
npm --prefix metamorphosis/chrysalis-i run build:mutable
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/semantic-realignment-i/stock-browser.mjs
```

The laboratory uses its own composition. Its build writes the ignored Desktop output. Restore the stock asset after the laboratory journey.

```sh
cd metamorphosis/chrysalis-i/experiments/semantex-i
PYTHONDONTWRITEBYTECODE=1 python3 compiler.py --check
PYTHONDONTWRITEBYTECODE=1 python3 compiler.test.py
../../node_modules/.bin/tsc -p tsconfig.json
node build.mjs
cd ../../../..
REALIGNMENT_SEMANTEX=1 node --experimental-strip-types metamorphosis/chrysalis-i/qualification/semantic-realignment-i/stock-browser.mjs
npm --prefix metamorphosis/chrysalis-i run build:mutable
```

The matched Flint run uses the existing trusted typing and Undo driver against an eight-paragraph fixture with 1,001 vault rows. This workload is an editing preservation control. The separate stock Chrysalis binding and independent-view journeys exercise the changed paths directly.

```sh
BENCHMARK_SKIP_CPU_PROFILE=1 BENCHMARK_SKIP_SCREENSHOT=1 BENCHMARK_TYPING_SAMPLES=40 \
BENCHMARK_VAULT_SIZE=1000 BENCHMARK_OUTPUT=/tmp/mutable-realignment-flint \
node scripts/benchmark-flint-typing-browser.mjs
```

## Observations

Chrysalis passed 412 serial tests at `7469b95d40e14248f717c734a69e8f88815ead40`, including the six focused cases. The unchanged candidate SQLite modules passed 147 serial tests. The focused result and browser artifacts accompany the patch. The second stock native Document journey passed with unavailable Knowledge, independent typography and focus, and shared history followed by native Save/reopen. [Native Document control](stock-document.json)

- **Baseline failures.** The exact role query and scoped Claim write were absent. W09 conversion refused at the unknown historical property. The native writer refused a binding because its command was absent. Local absolute paths in TAP logs were shortened to `<workspace>`. [Claim](claim-baseline.tap) · [W09](citation-baseline.tap) · [Binding](binding-baseline.tap)
- **Native application.** In stock Chrome, Create Claim and role inquiry exercised real Cabinet admission, a declared local Actor and the canonical SQLite ledger. The passage-origin operation made a separate native citation and its removal left the Claim. For Relationships the selected ID alone persisted, despite a neighbouring Graph record with identical endpoints, type and direction. Undo and Redo changed the native citation. Native bindings shared the source edit, authored bold and source history across distinct mounts. The receiver retained both identities with a missing source, saved unrelated edits and reopened after source rename. An independent second Flint Window served the same Document through its existing resident writer. [Stock browser](stock-browser.json)
- **Historical input.** The Graph backup retained the Cardinal’s five participant roles, the goldsmith Trait, two distinct Savonarola speakers and the exact W09 direction. The Cabinet refused to substitute either an ordinary Entity or a canonical Relationship for W09’s imported identity. The Document test opened W09 through the public media interpreter, inserted one scalar before the citation, saved a separate native copy and observed the same mark ID, value, metadata, other mark IDs and shifted anchor `[34, 50)`. The historical input bytes and database digest matched before and after. The browser citation fixture and historical W09 qualification use separate stores. [Historic Cabinet copy](historical.json) · [Focused tests](native-targeted.tap)
- **Cabinet admission.** A reader and Entity writer cannot commit a Claim. A different Cabinet with the same Claim GUID resolves independently. The wrong Cabinet request returns unavailable, a retired ticket refuses, and equivalent retry issues no duplicate notice. Native suite evidence covers registered SDK boundaries, malformed media refusal, history, persistence and presentation isolation. [Focused tests](native-targeted.tap)
- **Explicit query work.** Each of 60 observations per population queried the same 24 matches and requested eight rows at a time. With 0, 2,000 and 20,000 unrelated Claims the actual SQL plan used indexed role/Entity incidence lookups and a keyed Claim lookup in all three cases. No plan scanned the Claim table. Time measurements are process-local SQLite measurements. They do not cover popular predicates matching most of the graph. [Query plan and samples](claim-work.json)
- **Typing and presentation.** The matched real-Flint benchmark produced zero snapshots, worker starts and service requests, with 40 status reads, and trusted Edit/Undo restored the original text. Headless timings cannot support a perceived-latency conclusion. Stock Chrysalis recorded zero Graph or file requests and zero mutations in the unrelated receiving Text Block during the scoped bound edit. The independent two-Window edit also made zero Graph requests. Whole-Chrysalis snapshot and geometry scaling with many bindings remains unmeasured. The Consolidation I close-pane deadline failures and successful fresh diagnostic replay are still part of the qualification. Candidate fixture attempts also waited at Close tab after observing saved bytes. The passing native replay waits for acknowledged Save and uses a browser reload to exercise persistent bindings. The historical close-pane delay remains undiagnosed. [Matched Flint](flint.json) · [Consolidation I acceptance](../consolidation-i/acceptance.md) · [Historical stock attempts](../../chrysalis-i/experiments/semantex-i/evidence/gate-a/browser-attempts.txt)
- **Semantex and isolation.** The four supplied texts compiled with the existing grammar, checked their generated TSX/traces and type-checked as separate components. The live experimental Claim inquiry issued one actual scoped semantic page read and one exact inspection through the Graph Gateway. An earlier candidate pulled Solid through the shared topology view module. The native Container presenter moved into a dependency-independent module, and the rebuilt stock dependency list contained no Solid, experiment or qualification inputs. Generated authoring, citation and binding remain unqualified as runtime workflows. [Laboratory browser](semantex-browser.json) · [Stock composition](stock-isolation.json)

## Human legibility and admission

The native Claim translation is owned by the Cabinet. Its ledger retains existing record and incidence identities, Actor attribution, revision checks and atomic failure. CARDex owns only local draft and recovery intent. The native association adapter has a single import family and explicit direction check.

Each receiving Block owns its placement and a small immutable address. The Flint directory is per Window and indexes admitted source tabs by Cabinet and Document owner. Tab membership and structural transitions may reconcile source mounts. Text edits reach existing source editor subscriptions for the edited Block. Receiving presentation state is independent. Placement lookup and source wording survive different path choices under the witnessed local Cabinet. The native structural writer does not stage copied Property headers and segments alongside new Blocks. This is the admission boundary for annotated detach. [Binding contracts](../../chrysalis-i/extensions/block-binding.mts) · [Lifetime owner](../../chrysalis-i/mutable/providers/flint-block-bindings.mts)

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — scoped evidence for a defined requirement and source revision.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — work measured against a fixed requested change while unrelated data grows.
- [Text gap](../../ontology/glossary.md#term-text-gap) — a Block-local Unicode scalar boundary. Native ranges here include the start boundary and exclude the end.
