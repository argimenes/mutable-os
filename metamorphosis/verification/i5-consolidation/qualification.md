# I5 consolidation qualification

## I5-A checkpoint

The 9 December 2026 gate passed on Git tree `1dccf392530d2eb479a06ea3465c0a65f3f61de2` before I5-B construction started. A private index and a fresh extraction isolated the measured implementation. The patch reconstructs that tree from `ad3940b24b0210b8434d757ba84e78feb421de7c`. That starting revision matches the published I5-A source manifest. The named review ZIP was unavailable among the attachments and searchable project files, so its byte-for-byte identity could not be independently checked. The accepted foundation remains `c64c472f60e104fa613360e9fe9a8880f328c4b5`. [Checkpoint patch](../../chrysalis-i/qualification/i5b/consolidated/source.patch) · [Checkpoint checksums](../../chrysalis-i/qualification/i5b/consolidated/sources.sha256) · [Original I5-A evidence](../i5/construction.md) · [Accepted foundational evidence](../final-foundational-acceptance)

| Workload | Fresh observations |
|---|---|
| Strict and headless | All three compiled. The foundation passed 125/125 tests, the Git snapshot 167/167 and the corrected checkpoint 170/170. These suites exercise app commands, provider boundaries, wire admission, manual Save, Undo and Redo and a semantic compile with DOM and Node globals excluded. [Foundation](../../chrysalis-i/qualification/i5b/foundational/runtime.tap) · [Snapshot](../../chrysalis-i/qualification/i5b/snapshot/runtime.tap) · [Checkpoint](../../chrysalis-i/qualification/i5b/consolidated/runtime.tap) |
| Independent consumption | The cross-layer SDK exercise read scalar ranges 0–256, 512–516 and 0–256, reported one editor close and zero final Cells. All three controls returned the same result. The saved search result in fresh Chrome rendered two independently released native highlights with six keyed row reads. [Consumer](../../chrysalis-i/qualification/i5b/consolidated/consumer.json) · [Chrome](../../chrysalis-i/qualification/i5b/consolidated/rich-result.json) |
| Durable ordering | The starting revision changed equal-rank header precedence after reopen. The corrected live, saved, detached and replayed results agree. [Red and green details](authored-order.md) |
| Existing journeys | I1 browser text editing, selection, paste and IME passed. I2 reopened manual saves in a fresh host and browser and counted zero typing file requests and zero unrelated Window mutations. I3 and I4 passed their existing interaction and restart assertions. [I1](../../chrysalis-i/qualification/i5b/consolidated/i1-browser.json) · [I2](../../chrysalis-i/qualification/i5b/consolidated/restart.json) · [I3](../../chrysalis-i/qualification/i5b/consolidated/i3-browser.log) · [I4](../../chrysalis-i/qualification/i5b/consolidated/i4-browser.log) |
| Deterministic edit work | All 40 I1-D edit, query and replay rows matched accepted work fields. The million-scalar/512-annotation driver matched every shared foundational counter and every snapshot counter across five pairs of eight batches. Application and Resource routes each submitted 32,000 commands per side with zero text reads, mark reads or segment visits. I5-A retains separate 1/2,048 unrelated-Block typing and 0/1,000 unrelated-Block split/replay witnesses. [I1-D](../../chrysalis-i/qualification/i5b/consolidated/i1d.json) · [Dense](../../chrysalis-i/qualification/i5b/consolidated/dense-vs-previous.json) · [Dispatch](../../chrysalis-i/qualification/i5b/consolidated/dispatch-vs-previous.json) |

**Elapsed observations.** On Node 22.12.0, macOS arm64, the foundational/checkpoint median dense cycle took 13.59/14.36 µs. The snapshot/checkpoint pair took 13.86/13.62 µs. Editor dispatch against the snapshot took 3.17/3.29 ms per 2,000 replacements and Resource dispatch took 3.18/3.23 ms. These are local samples with scheduling and warm-up variance. The real Flint browser typed and undid 12 characters on a shared legacy source and fixture. Snapshot/checkpoint median synchronous dispatch was 7.4/6.3 ms and median frame delay was 34.9/16.6 ms. Both runs restored the source with zero snapshots, status reads, service requests and worker starts. [Paired timings](../../chrysalis-i/qualification/i5b/consolidated/comparison.json) · [Flint snapshot](../../chrysalis-i/qualification/i5b/snapshot/flint.json) · [Flint checkpoint](../../chrysalis-i/qualification/i5b/consolidated/flint.json)

## I5-B qualification

The final source tree is `e7ad2dc3a03b20bad8dd1e09ca839d61a935f983`. All 191 headless tests passed under Node 22.12.0, including the external consumer compiled without Node or DOM globals. Chrome 158.0.8127.108 passed the I1–I4 journeys and the rich search exercise. In a cold desktop restart two Windows showed distinct colours for the same source. Chrome also rendered an H2 fragment at 24px with inherited ink, an externally registered reading status and two independently released native highlights in 6 keyed reads. The structural saved reader retrieved a non-text Document Block with its Properties in one row. [Headless suite](../../chrysalis-i/qualification/i5b/candidate/runtime.tap) · [Consumer](../../chrysalis-i/qualification/i5b/candidate/consumer.json) · [Desktop restart](../../chrysalis-i/qualification/i5b/candidate/restart.json) · [Rich result](../../chrysalis-i/qualification/i5b/candidate/rich-result.json)

**Deterministic work.** All 40 I1-D rows and every common dense work counter matched the accepted controls. Local typing performed identical measured work beside zero and 512 unrelated Blocks carrying directly authored Block Properties. It made zero Block reads, Property schema calls, Property observer calls or semantic inventory scans. Detached and live presentation tests ran with zero and 600 unrelated Blocks. An ancestor change masked by an occurrence override left that occurrence's placement read count unchanged. An origin-only change to an equal-valued colour produced zero style mutations. The registry tested 512 unrelated registered defaults without invoking their schemas during resolution. [Authority work witness](../../chrysalis-i/test/block-property-authority.test.mjs) · [Occurrence work witness](../../chrysalis-i/test/block-property-presentation.test.mjs) · [Resolver and admission](../../chrysalis-i/test/block-property-resolution.test.mjs) · [Paired counters](../../chrysalis-i/qualification/i5b/candidate/dense-vs-previous.json)

The paired application driver issued 32,000 commands per route and side and recorded zero text reads, mark reads and segment visits. The real Flint driver restored its letter after 12 character/Undo cycles with zero snapshots, status reads, service requests and worker starts. Its median synchronous dispatch was 6.2 ms and its median frame interval was 17.3 ms. This native workload uses separate legacy editor code. [Application counters](../../chrysalis-i/qualification/i5b/candidate/dispatch-vs-previous.json) · [Raw Flint observations](../../chrysalis-i/qualification/i5b/candidate/flint.json)

| Pair | Dense cycle, µs | Cached editor, ms / 2,000 | Resource, ms / 2,000 |
|---|---:|---:|---:|
| Accepted foundation / I5-B | 16.70 / 15.95 | 3.33 / 3.30 | 3.19 / 3.28 |
| Consolidated I5-A / I5-B | 15.21 / 15.07 | 3.18 / 3.25 | 3.18 / 3.15 |

Each pair shows its control and candidate median from that run. Timings vary with local scheduling and have no hard latency threshold. [Calculation and raw comparison](../../chrysalis-i/qualification/i5b/candidate/comparison.json)

**Failure and recovery.** A preliminary run identified an ambiguous refusal reason for a Workspace heading override. The final registry reports the exact disallowed scope. Independent review also found a risk when a provider became available for a descriptor held opaque since opening. The final suite checks this transition on both owner types, along with re-entrant command input, Workspace target type admission, explicit Save and group replacement. Historical control evidence remains separate. [Persistence witnesses](../../chrysalis-i/test/block-property-persistence.test.mjs)

**Source verification.** The SHA-256 of the 158-entry source manifest is `6900e4973f9e417a272f8b31297560c265bca458a93874f1a3ee71ecc6e7fa57`. It covers the semantic and application sources, HTML providers, host, frozen tests, independently registered reading-status consumer, benchmark scripts and locked package configuration. The source tree starts from the I5-A Git snapshot and overlays these measured paths. The rest of the original tree provides the common Atlas and Flint host. Source checksums were rechecked against the frozen extraction and the delivered working tree. [Measured source paths and SHA-256](../../chrysalis-i/qualification/i5b/candidate/sources.sha256)

## Reproduce

Pass the candidate checkout, foundational checkout, immediately preceding checkout and empty evidence directory as the driver’s four positional arguments. Use Node 22.12.0, the repository compiler, Chrome and the locked platform dependencies for the root, Atlas viewer and Chrysalis packages. The I1-D driver needs access to Git history. The real Flint uses the repository's untracked local fixture `vaults/imported/documents/michelangelo-letters/1507-02-13-[a7a41cd3].ink`, SHA-256 `d4d3546c61429a6ddef068a551670a65b1a0d73fb2592dee42a7711aede6ade8`. Copy or link that exact file into a fresh checkout, or set `BENCHMARK_DOCUMENT_PATH` to its absolute filename. An initial unpacked candidate lacked this fixture. Rerunning the Flint step with the verified bytes produced the recorded output.

From the worktree with this delivery, replace the temporary paths with private, available names. Use the checkpoint patch in a clean checkout so that local changes remain isolated.

```sh
repo=$(pwd)
root=$(mktemp -d)
git worktree add --detach "$root/foundation" c64c472f
git worktree add --detach "$root/snapshot" ad3940b2
git worktree add --detach "$root/consolidated" ad3940b2
git -C "$root/consolidated" apply --index "$repo/metamorphosis/chrysalis-i/qualification/i5b/consolidated/source.patch"
git -C "$root/consolidated" write-tree
for tree in "$root/foundation" "$root/snapshot" "$root/consolidated"; do
  ln -s "$repo/node_modules" "$tree/node_modules"
  ln -s "$repo/atlas-viewer/node_modules" "$tree/atlas-viewer/node_modules"
  ln -s "$repo/metamorphosis/chrysalis-i/node_modules" "$tree/metamorphosis/chrysalis-i/node_modules"
done
export BENCHMARK_DOCUMENT_PATH="$repo/vaults/imported/documents/michelangelo-letters/1507-02-13-[a7a41cd3].ink"
sh "$root/consolidated/metamorphosis/verification/i5-consolidation/qualify.sh" "$root/consolidated" "$root/foundation" "$root/snapshot" "$root/A-evidence"
(cd "$root/consolidated" && shasum -a 256 -c "$repo/metamorphosis/chrysalis-i/qualification/i5b/consolidated/sources.sha256")
```

The historical application and dense comparison drivers and their original evidence remain available. The reconstructed checkpoint reproduced the recorded Git tree ID and all 140 entries in the measured source manifest passed SHA-256 verification. The runner copies the dense driver before applying the three previously documented I5 counter checks for a foundational comparison. All common work counters must agree. The snapshot comparison uses the unmodified dense driver. [Runner](qualify.sh) · [Deterministic assertions and elapsed arithmetic](check-measurements.mjs)

The following commands reproduce the final I5-B source identity from the delivered worktree. The private index contains the snapshot plus only the manifest paths, so the normal staging area stays intact. With the prerequisite worktrees and dependencies above, the same runner accepts the delivered checkout as its candidate.

```sh
manifest="$repo/metamorphosis/chrysalis-i/qualification/i5b/candidate/sources.sha256"
shasum -a 256 "$manifest"
(cd "$repo" && shasum -a 256 -c "$manifest")
cut -c 67- "$manifest" > "$root/I5B-paths"
GIT_INDEX_FILE="$root/I5B-index" git read-tree ad3940b2
GIT_INDEX_FILE="$root/I5B-index" git add --pathspec-from-file="$root/I5B-paths"
GIT_INDEX_FILE="$root/I5B-index" git write-tree
sh "$repo/metamorphosis/verification/i5-consolidation/qualify.sh" "$repo" "$root/foundation" "$root/consolidated" "$root/B-evidence"
```

## Glossary

- [Control](../../ontology/glossary.md#term-control) — the pinned implementation receiving the identical command stream.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — a comparison of counted operations as unrelated content grows.
- [Cold restart](../../ontology/glossary.md#term-cold-restart) — a fresh host and browser reopen explicitly saved data.
- [Block Property](../../ontology/glossary.md#term-block-property) — an ordered descriptor belonging to a whole Block or an authorised placement, independent of text coordinates.
