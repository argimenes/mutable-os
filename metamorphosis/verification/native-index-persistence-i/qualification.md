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

The [focused correction commission](focused-correction.smp) authorises the native file lookup isolation and the full synchronous SQLite measurement. The original metrics above describe the earlier tested candidate. The 0.80 and 0.58 ms observations excluded final commit and cannot be compared directly with the corrected transaction timings.

## Glossary

- [Qualification](../../ontology/glossary.md#term-qualification) — scoped observable evidence at an exact executable.
- [Token](../../ontology/glossary.md#term-token) — exact saved-byte identity.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — work measured against the actual affected records and dependencies.
