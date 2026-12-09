# I5-B consolidation and I5-C qualification

## Consolidated I5-B

The 9 December 2026 checkpoint passed on Git tree `bfb4de492480cf7635404c5f948458a6882d3d02`. The named review archive `metamorphosis(20261209-062411).zip` was unavailable in the attachments and searchable project files. Git revision `0e8254c932d6d442bd5e334eb8bba164a478c3cb` reproduced the original defects and matched all 158 published I5-B source checksums. ZIP byte identity remains unverified. The original I5-B measurements are preserved. [Historical evidence](../i5-consolidation/qualification.md) · [Frozen checkpoint patch](../../chrysalis-i/qualification/i5c/consolidated/source.patch) · [Checkpoint source hashes](../../chrysalis-i/qualification/i5c/consolidated/sources.sha256)

**Admission and failure.** Known entity descriptors validate every intrinsic value under its target's installed schema before revision, dirty state, history or observer delivery changes. A missing target, a target restricted to occurrence scope, malformed JSON or a throwing provider refuses the operation. A well-formed output for an inapplicable capability contributes nothing on this Block. Explicit placement overrides are terminal. Replay retains admitted immutable source images. Reading them can reuse their exact installed schema identity. A late intrinsic failure withdraws that provider's entire implied list. An HTML binding failure retires only the affected value, preserving the passage, native selection surface and healthy effects. A failing diagnostic observer also remains confined. A new cold admission or index build evaluates the installed definitions before publishing its resource or rows. [Baseline failures](../../chrysalis-i/qualification/i5c/control/reproduced.tap) · [Original HTML effect failure](../../chrysalis-i/qualification/i5c/control/effect.tap) · [Corrected paths](../../chrysalis-i/qualification/i5c/consolidated/intrinsic.tap)

**Regression gate.** Strict compilation and all 196 headless tests passed. The public SDK consumer, live and saved cascade oracles, I1 native text interaction, I2 desktop cold restart and Save race, I3 topology, I4 commands and detached rich-result Chrome journeys passed. The Git control's exact public export inventory needed one additional entry for the shared inheritable selector. The expectation was updated and the full gate reran on the frozen source. [Package tests](../../chrysalis-i/qualification/i5c/consolidated/runtime.tap) · [SDK consumer](../../chrysalis-i/qualification/i5c/consolidated/consumer.json) · [Restored desktop](../../chrysalis-i/qualification/i5c/consolidated/restart.json) · [Detached Chrome](../../chrysalis-i/qualification/i5c/consolidated/rich-result.json)

All 40 I1-D rows matched the accepted deterministic edit, query and replay measurements. Every common counter matched for the million-scalar/512-annotation and 32,000-command application routes against the foundation and the preceding I5-B candidate. Median dense cycle time was 13.31/13.99 µs for foundation/checkpoint and 15.64/15.36 µs for previous I5-B/checkpoint. Native Flint typed and undid 12 characters in the real letter, restored the original text and recorded no snapshots, status reads, worker starts or service requests. Its median synchronous dispatch and frame interval were 6.5/19.9 ms. These timings are local scheduling observations. [Runtime work](../../chrysalis-i/qualification/i5c/consolidated/i1d.json) · [Paired comparisons](../../chrysalis-i/qualification/i5c/consolidated/comparison.json) · [Flint](../../chrysalis-i/qualification/i5c/consolidated/flint.json)

## Reproduce the checkpoint

Use Node 22.12.0, Chrome and installed locked packages. The original [gate instructions](../i5-consolidation/qualification.md#reproduce) identify the native compiler, application dependencies, Flint fixture and its checksum. From the delivered repository, create detached worktrees and apply the checkpoint patch to the clean I5-B Git control. The private temporary paths in this example are caller-owned.

```sh
repo=$(pwd)
run=$(mktemp -d)
git worktree add --detach "$run/foundation" c64c472f
git worktree add --detach "$run/i5b" 0e8254c9
git worktree add --detach "$run/consolidated" 0e8254c9
git -C "$run/consolidated" apply --index "$repo/metamorphosis/chrysalis-i/qualification/i5c/consolidated/source.patch"
git -C "$run/consolidated" write-tree
for source in "$run/foundation" "$run/i5b" "$run/consolidated"; do
  for package in node_modules atlas-viewer/node_modules metamorphosis/chrysalis-i/node_modules; do
    ln -s "$repo/$package" "$source/$package"
  done
done
export BENCHMARK_DOCUMENT_PATH="$repo/vaults/imported/documents/michelangelo-letters/1507-02-13-[a7a41cd3].ink"
(cd "$run/consolidated" && shasum -a 256 -c "$repo/metamorphosis/chrysalis-i/qualification/i5c/consolidated/sources.sha256")
sh metamorphosis/verification/i5-consolidation/qualify.sh "$run/consolidated" "$run/foundation" "$run/i5b" "$run/evidence"
```

## I5-C candidate and temporal addendum

The frozen tree `2fb17270b53492d7258d27cd42f0f77960609a0b` passed under Node 22.12.0 and Chrome 158.0.8127.108. All 188 SHA-256 entries matched the independent archive and the delivered workspace. The manifest digest is `372d783185061d9f123a3cf5cbf323ec77d8d1e0dab613b2399bb522d2ee9862`. Strict TypeScript and all 220 headless tests passed. The legibility checker covered 350 files, including the package files changed from I5-B, and verified 1,806 local links. The public SDK probe, I1–I4 Chrome journeys, detached rich results, native geometry oracle, hosted laboratory and feature-off I2/I4 journeys passed. [Source manifest](../../chrysalis-i/qualification/i5c/candidate/sources.sha256) · [Tests](../../chrysalis-i/qualification/i5c/candidate/runtime.tap) · [Source check](../../chrysalis-i/qualification/i5c/candidate/legibility.log) · [Feature-off desktop](../../chrysalis-i/qualification/i5c/candidate/feature-off-i2.log) · [Feature-off interactions](../../chrysalis-i/qualification/i5c/candidate/feature-off-i4.log)

**Native text and geometry.** The registered bold and italic effects overlapped in Chrome while the independent legacy highlight still read its original substring. A backward selection copied and cut the expected text. Native IME committed Japanese input after two provisional revisions, and Undo restored the original passage. The standalone oracle covered twelve geometric cases. The hosted oracle compared five mounts, including three clipped fragments in the saved excerpt and one point on the empty surface. An invalid renderer retired independently. Two registrations sharing one range observed one cache miss, one hit and one measurement pass. [Native input](../../chrysalis-i/qualification/i5c/candidate/i1-browser.json) · [Standalone geometry](../../chrysalis-i/qualification/i5c/candidate/geometry-oracle.json) · [Hosted measurements](../../chrysalis-i/qualification/i5c/candidate/laboratory.json) · [Laboratory screenshot](../../chrysalis-i/qualification/i5c/candidate/laboratory.png)

**Temporal and local work.** The deterministic comparison submitted 256 offers across two synchronous channels to 32 consumers. Independent subscribers already coalesced each consumer's work and requested 32 clock callbacks. The shared coordinator requested one, coalesced 224 offers and executed the same 32 reactions with identical accumulated damage. Chrome recorded one native request for the first two-occurrence burst. A second semantic burst ran two layout, two measure and four paint operations in one frame. Late style changes offered during measure and paint returned pending geometry, then installed their new layout with zero stale deliveries. All queues became empty. This counts callbacks and service operations. The browser's internal reflow count was unmeasured. [Deterministic comparison](../../chrysalis-i/qualification/i5c/candidate/scheduler-comparison.json) · [Browser cadence and lifetimes](../../chrysalis-i/qualification/i5c/candidate/laboratory.json)

Adding 256 unrelated annotated Blocks left every measured local-edit counter unchanged. In each live occurrence, inserting at the front of this wrapped passage cost one measurement pass and 64 layout reads. The detached excerpt did zero work. A paint-only burst made five SVG updates with no geometry reads and no SVG allocation or removal. These counts describe the tested layout and its reflow dependencies. [Browser work](../../chrysalis-i/qualification/i5c/candidate/laboratory.json)

**Historical controls.** All 40 I1-D rows matched. Every common deterministic counter matched the foundation and the corrected I5-B checkpoint for dense million-scalar text and both 32,000-command dispatch routes. Median dense cycle times were 25.17/26.01 µs for foundation/candidate and 16.42/16.55 µs for corrected I5-B/candidate. The twelve-character native Flint run restored its original passage with zero vault rows, Document snapshots, status reads, service requests or worker starts. Median synchronous dispatch/frame interval was 10.6/21.7 ms, compared with 6.5/19.9 ms in the earlier checkpoint run. Individual candidate frame intervals ranged from 15.5 to 668.9 ms. Timings describe individual local runs and do not establish an interactive latency bound or a causal regression. [Paired timings](../../chrysalis-i/qualification/i5c/candidate/comparison.json) · [Runtime comparison](../../chrysalis-i/qualification/i5c/candidate/i1d.json) · [Flint samples](../../chrysalis-i/qualification/i5c/candidate/flint.json)

## Reproduce the I5-C candidate

Use the same checkout, dependency links, environment and corrected I5-B prepared above. In the delivered repository, verify the manifest and reconstruct the candidate tree in a private Git index. This procedure selects executable package, fixture, browser, test and gate inputs independently of later evidence and documentation revisions. It leaves the repository's normal index untouched.

```sh
manifest="$repo/metamorphosis/chrysalis-i/qualification/i5c/candidate/sources.sha256"
expected="$repo/metamorphosis/chrysalis-i/qualification/i5c/candidate/source.tree"
(cd "$repo" && shasum -a 256 -c "$manifest")
cut -c 67- "$manifest" > "$run/candidate-paths"
(
  export GIT_INDEX_FILE="$run/candidate.index"
  cd "$repo"
  git read-tree 0e8254c9
  git add --pathspec-from-file="$run/candidate-paths"
  test "$(git write-tree)" = "$(cat "$expected")"
)
git worktree add --detach "$run/candidate" 0e8254c9
git -C "$run/candidate" read-tree --reset -u "$(cat "$expected")"
for package in node_modules atlas-viewer/node_modules metamorphosis/chrysalis-i/node_modules; do
  ln -s "$repo/$package" "$run/candidate/$package"
done
sh "$run/candidate/metamorphosis/verification/i5c/qualify.sh" \
  "$run/candidate" "$run/foundation" "$run/consolidated" "$run/i5c-evidence"
```

## Glossary

- [Bounded work](../../ontology/glossary.md#term-bounded-work) — counted operations as unrelated input grows.
- [Control](../../ontology/glossary.md#term-control) — pinned comparison implementation receiving the same commands.
- [Block Property](../../ontology/glossary.md#term-block-property) — a directly authored or placement-owned whole-Block descriptor.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — an independently retained rendering of one source.
