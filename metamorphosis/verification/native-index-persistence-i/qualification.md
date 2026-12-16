# Native Index Persistence I · qualification for independent review

**Tested executable** `6927b84e640fdda85b552cc69d80c427fef8f096`. The approved design is `bd95cc2b571f4392802e30bbf235470b303ed093`, and the earlier Standoff executable is `3ceb2c3e6b2f0e41272a2f1a1de5e7807d972c97`. Candidate behaviour below comes from the tested executable. [Implementation and legibility walkthrough](implementation.md) · [Exact qualification transcript](qualification.tap) · [Approved scope](focused-construction.smp)

## Three approved scenario families

1. **Small Save and ordinary reopen.** The Flint command captured a 2,201-byte native image with two marks in one disposable Cabinet. Its native owner was `2f269573-05ce-4d9b-b9c3-f60e6cae6a61`, with Property IDs `p1` and `p2`. After ordinary reopen, Florence included the exact native `p1` and retained historical Resource `2f006e9a-7fce-4b67-8771-3a0ba9d26d4e`. The unmarked root descriptor omitted text. The qualified scalar fragment returned “Florence”. The reopen/first reads did no candidate enumeration, recovery read or preparation. The initial establishment had enumerated one entry. The Entity and range plans selected `IX_NativeStandoff_Entity` and `IX_NativeStandoff_Block_Range`, respectively. Stock Chrome displayed Codex and native membership after process restart without opening the native sources. Original Codex bytes, native Save As/Adoption identity, nullable Actor, full Property JSON and deferred multi-extent data were conserved.
2. **Sparse anthology Save.** The headless stock Cabinet received one 3,537,900-byte replacement image of a 1,200-Block fixture (previous image 3,537,563 bytes). It changed `chapter-0` and inserted an earlier mark that shifted the wire ordinal of the mark on `chapter-1100`. There was one conditional predecessor read, zero rereads or parses of the newly installed image for publication, and 2,406 scoped comparison rows. The worker resolved zero unchanged property contexts. The delta recorded six derived row operations including the head, one Block update and one mark insert, plus two FTS operations for the changed lexical row. The unrelated Block and original mark rows compared equal including identity. FTS still found the unchanged Block. This measures one real delta, with no claim of a capacity bound for dense or much larger deltas.
3. **Intent failure and interruption.** With the private intent area unavailable, native Save installed and acknowledged 1,676 bytes with exact token `41e51fcac116759e1661812052597aa2cd393f4b311bab753ac1acb24447732e`. The next edit remained dirty. An empty CARDex result reported partial coverage and the newer exact Block read withheld the old generation. Recovery published the captured image and preserved independent Graph enrichment through mark withdrawal. The witness also interrupted post-commit cleanup and then found no duplicate SQL delta on reopen. Two controlled Save processes were killed after durable file receipt. The surviving-intent case recovered just the recorded binding. The no-intent case retained the prior indexed token and rejected a request for the newer exact token until a targeted actual load accounted for the binding. The test makes no exhaustive freshness claim about unrecorded paths.

## Initial candidate measurements

Apple M1 arm64, macOS 27.2.1, Node 22.12.0, packaged SQLite migration 18, disposable local filesystem. Times are one recorded run, in milliseconds. The small and sparse file writes use stock Flint/Cabinet routes in a headless service. Stock Chrome separately verifies restart discovery over the actual HTTP route.

| Stage | Small first Save | Sparse replacement |
| --- | ---: | ---: |
| Save to file receipt at caller | 39.17 | 132.34 |
| Host submitted-image admission | 1.25 | 28.30 |
| Private intent write/sync | 22.55 | 13.10 |
| Host installer to returned receipt, including the intent | 34.35 | 83.99 |
| Preparation wall time including clone/dispatch and cold acquisition where applicable | 316.36 | 21.43 |
| Worker scoped comparison and plan | 1.56 | 15.74 |
| Original SQL callback-body elapsed time, before final commit | 0.80 | 0.58 |
| Save to observed exact Block readiness | 370.25 | 178.80 |

The initial anthology installation acknowledged at 68.51 ms and reached Block readiness at 465.00 ms. The sparse headless run measured 12 overlapping loopback HTTP requests through the same Graph read dispatch, with a maximum of 18.46 ms. That includes transport/scheduling and supplies no independent worst-case delay claim. At the sparse sample the host heap was 54.5 MB and the preparing worker heap 39.5 MB. These are point samples of whole heaps, not retained index bytes or peaks. The work queue admits one active and one waiting native snapshot, each bounded by the stock request cap. Durable pending records contain no image bytes. The whole Save still carries its complete native image. Frontend capture, network transfer, directory sync in isolation, exact native heap retention and maximum FTS blocking were not measured separately. No previous executable stage timings exist for a comparable before/after latency claim.

## Review checks and limitations

- Stock Mutable build, Chrysalis TypeScript and repository TypeScript passed. Generated Semantica registers agreed with the adopted inputs and structural validation passed. [Command record](checks.txt)
- The selected run passed 50 of 51 existing and updated checks, including all three scenario families. The late CARDex Claim-notice test reached an absent UI button and failed on both the isolated candidate rerun and the unmodified approved design baseline. Preserve the failure at both revisions. This commission changes neither its test nor the Claim panel. [Candidate rerun](candidate-claim.tap) · [Baseline control](baseline-claim.tap) · [DW-037](../../semantica/deferred.md#dw-037-claim-detail-witness)
- SQLite preparation yields before commit, but the actual delta still occupies Node’s writer thread. Cold worker startup dominated the small case. The current installer attempts a private intent even on a byte-identical Save, then the matching complete head settles without another SQL delta. This leaves the small intent cost on that file path.
- The previous coverage witness with three inventory reads, one build and one traversal belongs to the corrected Standoff path and is retained as a compatibility regression. That historical run establishes neither the new locality metrics nor full production Cabinet qualification. [Correction evidence](../standoff-persistence-i/correction-review.smp)

## Legibility check

The review follows the real browser checkpoint caller, Node installer, typed worker request and existing SQLite commit rather than describing the stages in isolation. The scheduler’s closure owns a single worker borrow and one waiting job. The corpus’s broader closure owns pending metadata, bounded retries, the Cabinet path guard and calls into the single writer. These dependencies are named at that owner. Important breakpoints are the conditional predecessor comparison, intent write failure, final root check, indexed-head compare before commit, and attempt-matching cleanup. The exact Block reader supplies both origin and unit for scalar offsets and pins the generation across descriptor and page demands. The measured sparse witness and coverage controls check the associated preservation and work boundaries.

## Focused correction

**Tested correction:** `f2df9cea9d3c212ba804c9936b578235f85e00d4`. [Focused commission](focused-correction.smp) · [Implementation walkthrough](implementation.md#native-load-and-save-as-during-index-unavailability) · [Correction transcript](focused-qualification.tap)

**Before and after in scenario 3.** On the exact reviewed executable `6927b84e640fdda85b552cc69d80c427fef8f096`, with only the witness extended, temporarily moving the already-open SQLite file caused both native load and otherwise eligible Save As to reject with `ENOENT`. With the correction, the same control returned the admitted source bytes and token, and Save As returned a durable receipt for a distinct owner with qualified source provenance. The original bytes, owner and checkpoint were unchanged. The source's later edit remained dirty. Derived coverage reported pending/unavailable. Actual canonical Graph access failed during the outage. A stale source token, an occupied destination and a successfully identified competing source path still refused derivation. After the same database file was restored, the existing targeted retry published the derivative and the source again gave an exact result. The independent Graph enrichment survived. [Baseline failure](focused-baseline.tap) · [Candidate control](focused-qualification.tap)

A development run that waited for background publication without requesting a targeted retry timed out after both file operations succeeded. This correction's qualified route explicitly requests the existing retry after restoration. Commission 007 subsequently isolated and corrected a shared wake defect. [Development observation](focused-retry-observation.tap) · [DW-038](../../semantica/deferred.md#dw-038-native-index-automatic-retry)

**Remeasurement within scenarios 1 and 2.** Same fixture, Apple M1 arm64, macOS 27.2.1, Node 22.12.0 and local disposable SQLite migration-18 Cabinet. Timings below are milliseconds. The timer starts immediately before invoking the synchronous SQLite transaction and stops after the successful return from commit. The original 0.80 and 0.58 ms samples above ended inside the callback and cannot support a before/after improvement or regression claim.

| Stage | Small first Save | Sparse replacement |
| --- | ---: | ---: |
| Save to file receipt at caller | 28.85 | 129.31 |
| Host submitted-image admission | 1.26 | 27.77 |
| Private intent write/sync | 12.54 | 13.97 |
| Host installer to returned receipt, including intent | 23.96 | 81.43 |
| Preparation wall time including clone/dispatch and applicable cold acquisition | 342.44 | 20.27 |
| Worker comparison and plan | 1.65 | 15.38 |
| Full synchronous transaction through final commit | 1.47 | 1.03 |
| Save to observed exact Block readiness | 382.77 | 173.94 |

The small case recorded eight derived writes, two Block writes, two mark writes and one FTS operation. The sparse case used the same 1,200 Blocks and 3,537,900-byte replacement image. It recorded one predecessor read, no routine reread of the installed file, 2,406 scoped comparison rows, six derived writes, one changed Block, one mark insertion and two FTS operations. The unchanged Block and mark remained identical. Eleven overlapping loopback HTTP/Graph samples peaked at 18.61 ms. At the sparse sample, host and worker heap snapshots were 49.9 and 39.7 MB. These observations do not establish network latency, peak or retained memory, or a worst-case bound on commit time. Separate frontend capture, transfer and final SQLite sync costs were not isolated. The recorded transaction duration includes sync if SQLite performed it on return.

**Checks.** Stock build, Chrysalis and repository TypeScript, generated Semantica register agreement and structural validation passed. The same 51-check regression selection passed 50 checks, including the three approved families and stock Chrome CARDex. The previously reproduced late CARDex Claim-detail failure repeated. Leave its separate investigation under DW-037. [Focused command record](focused-checks.txt) · [Correction transcript](focused-qualification.tap)

## Known pending retry

The tested correction is `0951b19be55ee14a484f8ed2b6402c9b40837203`. The control uses the same interruption witness on the exact previously tested runtime `f2df9cea9d3c212ba804c9936b578235f85e00d4`. The only baseline overlay is that witness. It advances the host retry clock while using the real Cabinet file routes, disposable SQLite store and worker. The elapsed milliseconds below are simulated eligibility and wake times. [Commission 007](retry-correction.smp) · [Retry walkthrough](implementation.md#automatic-retry-for-known-pending-bindings)

| Simulated time | Observation |
| --- | --- |
| 0 and 250 ms | Native load and eligible Save As completed while the same established SQLite file was parked. The two background attempts failed independently with `ENOENT` and remained pending. A canonical Graph read failed. |
| 1,000 ms | After restoring the same database file, the first shared wake let the source verify its existing exact generation. The derivative remained pending with no recovery read, and empty discovery was partial. Its deadline was 1,250 ms. |
| 2,000 ms on the baseline | No second recovery read started and the derivative still reported unavailable. The source completion returned through selection after the timer handle was cleared. Because the only remaining attempt was still deferred at selection, that branch left no next wake. A subsequent wall-clock timeout confirmed the withheld edition. No second job reached the worker. |
| 2,000 ms on the correction | The ordinary next wake offered the derivative. One targeted file read, one worker preparation and one SQL publication settled its exact receipt. Both recorded editions were current and the empty discovery result became current. |

After restoration, the control observes readiness through saved Block and Graph reads. It uses no actual Document load or explicit retry until both exact generations are current. The subsequent explicit call accepts the same derivative owner and token. Original bytes, the source checkpoint and later dirty edit, distinct derivative owner and provenance, refusal guards and independent Graph enrichment all hold. The interruption cases retain surviving-intent recovery and targeted recovery when all tracking evidence is lost. [Uncorrected control](retry-baseline.tap) · [Corrected transcript](retry-qualification.tap)

The repair adds one local flag to selection across at most 32 existing pending records. The existing single timer and one active plus one waiting scheduler slot remain the work limits. The outage segment observed only its two named file recoveries. The test confirms one specific staggered interleaving and accounts for the stalled outcome under that control. The exact sequence in the earlier development timeout and production retry latency remain unknown. The earlier small and sparse performance qualification remains attributed to its original tested revisions.

The stock build, Chrysalis and repository TypeScript checks, generated register agreement and Semantica validation passed. The selected regression suite passed 50 of 51, including all three scenario families and stock Chrome CARDex. The same late Claim-detail failure repeated. Its isolated baseline control was retained at its original revision. [Commands](retry-checks.txt) · [DW-037](../../semantica/deferred.md#dw-037-claim-detail-witness)

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — scoped observable evidence at an exact executable.
- [Token](../../ontology/glossary.md#term-token) — exact saved-byte identity.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — work measured against the actual affected records and dependencies.
