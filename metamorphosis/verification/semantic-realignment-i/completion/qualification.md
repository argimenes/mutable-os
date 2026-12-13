# Completion qualification

The commission starts at reviewed PR head `c89a79add3453a9ce6cb1449a8cc895705de4623` over PR base `8f8a37bb56a5cc6ce5ef0c1eabdb95bfdd831d08`. The executable comparison is the accepted Consolidation I tag `5613cff91a39534545c60eeeef02db4536e1fe2a`. The final executable is `905e659f2d777c0384ed76846fcef4c5c1245e86`. This qualification, the protocol exchange and the generated Semantica register updates are the review overlay. [Initial exchange](initial.smp) · [Scenario dispositions](scenarios.md)

## Run from the repository root

The native suites use disposable local storage. Run them serially against the same executable because concurrent Cabinet establishment can contend for the host-wide lock.

```sh
node --experimental-strip-types --test --test-concurrency=1 metamorphosis/chrysalis-i/test/*.test.mjs
node --experimental-strip-types --test --test-concurrency=1 src/knowledge-sqlite/*.test.mjs
node --experimental-strip-types --test --test-concurrency=1 metamorphosis/chrysalis-i/test/{semantic-realignment,semantic-realignment-completion}.test.mjs
npm --prefix metamorphosis/chrysalis-i run check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/generate_pilot.py --check
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/validate_pilot.py
PYTHONDONTWRITEBYTECODE=1 python3 metamorphosis/semantica/review_pilot.py c89a79add3453a9ce6cb1449a8cc895705de4623 HEAD
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/semantic-realignment-i/claim-work.mjs
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/semantic-realignment-i/historical.mjs /path/to/disposable/audit-cabinet/.mutable/mutable.db
npm --prefix metamorphosis/chrysalis-i run build:mutable
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/semantic-realignment-i/stock-browser.mjs
REALIGNMENT_CLOSE_DIAGNOSTIC=1 node --experimental-strip-types metamorphosis/chrysalis-i/qualification/emergence-iii-b/document-browser.mjs
```

Run the close driver from the final executable and from an isolated comparison worktree. In the comparison worktree replace only the qualification driver with the exact candidate version and build its own stock asset. The adverse run uses the original comparison driver and its unchanged 12-second deadline.

```sh
for pair in '0 2' '64 2' '64 8'; do
  IFS=' ' read -r unrelated affected <<VALUES
$pair
VALUES
  REALIGNMENT_BINDING_WORK=1 REALIGNMENT_UNRELATED_BLOCKS="$unrelated" \
    REALIGNMENT_AFFECTED_BINDINGS="$affected" node --experimental-strip-types \
    metamorphosis/chrysalis-i/qualification/semantic-realignment-i/stock-browser.mjs
done
BENCHMARK_SKIP_CPU_PROFILE=1 BENCHMARK_SKIP_SCREENSHOT=1 BENCHMARK_TYPING_SAMPLES=40 \
  BENCHMARK_VAULT_SIZE=1000 BENCHMARK_OUTPUT=/tmp/realignment-completion-flint \
  node scripts/benchmark-flint-typing-browser.mjs
```

Laboratory build and browser execution use an opt-in composition. Rebuild the stock asset afterward. For isolation use the options and entry from the stock build with esbuild metafile enabled and write disabled, compare the output bytes to the restored stock asset, and inspect every input path for qualification, experiment or Solid dependencies.

```sh
(
  cd metamorphosis/chrysalis-i/experiments/semantex-i
  PYTHONDONTWRITEBYTECODE=1 python3 compiler.py --check
  PYTHONDONTWRITEBYTECODE=1 python3 compiler.test.py
  ../../node_modules/.bin/tsc -p tsconfig.json
  node build.mjs
)
REALIGNMENT_SEMANTEX=1 node --experimental-strip-types metamorphosis/chrysalis-i/qualification/semantic-realignment-i/stock-browser.mjs
npm --prefix metamorphosis/chrysalis-i run build:mutable
```

## Results

- **Native preservation.** At the final executable, 416 Chrysalis tests and 147 SQLite tests passed in sequence. The focused native replay includes the historical W09 input and the native copy, source lifetime and evidence tests. The guard regression during integration invalidated an in-flight Save with a pending writer. Restricting discard retirement to actual readers preserved the established writable residency during Save. The first full integration run also observed an Application-sovereignty gate failure and a broader passage capability shape than the mounted Edition needed. The corrected candidate passes those controls. [Suite outcomes](suites.txt) · [Focused native output](native.tap) · [Adverse integration observations](integration-adverse.txt)
- **Discriminating baselines.** The reviewed executable lacked assembly of new authored segments, a demand-scoped reader separate from a source tab, and canonical admission of optional evidence amendments. Baseline results arose through the real native command and Graph writer or, for source access, the absent resolver operation. [Copy](copy-baseline.tap) · [Read](read-baseline.tap) · [Evidence](evidence-baseline.tap)
- **Stock and experimental browsers.** Chrome 158.0.8127.108 exercised annotated detach and duplicate, exact Redo, real source-tab closure after Save, read-only input refusal, rename recovery, exact association navigation, and an actual saved quotation attached to a Graph Claim. The isolated build exercised generated inquiry, Trait create/edit, association citation/reassignment, and bind/detach/duplicate/unlink. The restored stock bundle was reproduced byte-for-byte and included zero laboratory, qualification or Solid inputs. These journeys use disposable Cabinets and the actual production authority paths. [Stock](stock.json) · [Laboratory](lab.json) · [Stock isolation](stock-isolation.json)
- **Historical identities.** The actual Cabinet reader ran on a disposable SQLite backup. It recovered Cardinal, Savonarola, the goldsmith and W09 as qualified identity and incidence records. The copied Cabinet input digest was unchanged. The focused native W09 test is separate from the current browser association fixture. [Historical read](historical.json) · [Native media replay](native.tap)
- **Explicit query work.** Sixty observations each at 0, 2,000 and 20,000 unrelated Claims held the matching set at 24 and page size at eight. Tested plans used indexed role/Entity participant and qualifier searches, keyed Claim lookup and temporary page sorting. The driver covered continuation in one snapshot. It did not measure predicates matching a large share of Claims or browser delivery under mutation. [Plans and timings](claim-work.json)
- **Binding growth.** The measurements at the final executable used 0 and 64 unrelated Blocks at two bound occurrences, then eight occurrences at 64 unrelated Blocks. All runs recorded one source revision and one Undo restoring the original, zero typing Graph or file requests, and zero mutations in unrelated receiving text. The affected update count rose from two to eight. No Documents/views, subscriptions, geometry, snapshots or frame work counters were added to this matched browser run. [0 and 2](binding-0-2.json) · [64 and 2](binding-64-2.json) · [64 and 8](binding-64-8.json)
- **Real Flint ordinary typing.** The earlier matched workload and this run used the same 40 trusted edits, eight paragraphs and 1,001 vault rows. The measured candidate had zero snapshots, zero worker starts, zero service requests, 40 status reads and restored text after trusted Undo. The final executable was checked out for this run. Frame observations are headless process-local timings. [Matched previous run](../flint.json) · [Candidate samples](flint.json)
- **Close after Save.** The unmodified comparison timed out waiting for the peer Window locator to detach. The matched diagnostic replay observed a 200 file replace, visible native Save acknowledgement and zero dirty tabs, then explicit close gestures and disposal of both the peer Window and the surviving Document tab, on both comparison and final executable. The final replay opens through Explorer and verifies the persisted text. The cause of the original timeout is unresolved. The matched replay does not independently observe all guard, recovery and pending-lifetime states. [Unmodified adverse log](close-original-adverse.log) · [Comparison replay](close-baseline.json) · [Final replay](close-candidate.json)

## Glossary

- [Qualification](../../../ontology/glossary.md#term-qualification) — scoped evidence for a stated behaviour and executable.
- [Bounded work](../../../ontology/glossary.md#term-bounded-work) — work measured with fixed requested work and controlled unrelated growth.
- [Cabinet](../../../ontology/glossary.md#concept-cabinet) — a local directory with its own verified system marker.
