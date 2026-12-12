# Semantex II-B architectural review

Experimental branch `review/semantex-iib` extends the open II-A review. Runtime and boundary-audit checkpoint `9d9ee3fc96a668cf628d9c8909fa4160b27341b5`. The placement measurements first ran at `52c31f21b036d46a8fa9b5ffe02e530680417096`, before the audit used public aliases for the same providers. Annex C and its Latest Eligible Intent pattern resolve within the isolated inventory. Its reference-only III-D.1 mirror preserves the convergence references while the production and experimental lineages are separate. The Document-listing contract has its own experimental ontology proposal. [Annex C](../../../semantica/proposals/semantex-iib-convergence-i.experimental.xml) · [Pattern](../../../semantica/proposals/semantex-iib-latest-eligible-intent.experimental.xml) · [Directory intent](../../../semantica/proposals/semantex-iib-ontology.experimental.xml)

## What the declarations replace

- `LERIIB.stx` keeps the existing LER roles, row structure, navigation, excerpts, brush, resonance, authoring and recovery. Its registered edition observation now owns admission, initial snapshot handoff, affected-key delivery and cleanup. The local snapshot is available before optional Graph qualification. When the edition rekeys a scalar UUID, the controller transfers open detail only if the qualified successor contains the same native Property. Registry and projection remain with their domain owners.
- II-B removes the redundant exact-inspection status and its requests from LER. The batched membership resolver remains the source of row details. A single Graph commit registration serves the LER owner. The historical II-A specimens remain available, with observation shared by their row and exact-read consumers.
- The Annex D directory uses the existing `ParticipantResources.list(relativeDirectory)` port through the real Document Gateway. The only binding addition to the architect's directory specimen is its explicit `CabinetDirectoryLatestIntent` dependency. A blank path names the Cabinet root. The narrow read binding follows the admitted activation and delegates path validation to the native service. Its presenter covers empty, failed and retired states separately.
- The compiler imports a registered context type by name, then emits ordinary SolidJS and source locations. Graph retains its inspected-record result type and qualified invalidation policy. Cabinet listing retains its own directory result type. Both use the same latest-request and expiry logic. Graph notices and edition membership both use the scoped observation primitive. No canonical operation is attached to a reactive read.

[LER markup](LERIIB.stx) · [Generated LER](LERIIB.generated.tsx) · [LER trace](LERIIB.trace.json) · [Directory markup](CabinetDirectoryReader.stx) · [Generated directory](CabinetDirectoryReader.generated.tsx) · [Directory trace](CabinetDirectoryReader.trace.json) · [Architect-authored specimens](evidence/ii-b/)

## Qualification and preservation

| Scenario | Evidence and limit |
|---|---|
| `Semantex.ReaderRetiresAfterDelivery` | II-A initially showed Siena as current after actual reader withdrawal. The candidate clears the current result synchronously, excludes a held reply and preserves an independent borrower. Real Cabinet activation A1 → B → A2 uses the same UUID with distinct values and fresh acquisitions. Earlier Graph reads and directory listings stay retired. Explicit clear and reopen are exercised. |
| `Semantex.CrossDomainAdapterReuse` | The deterministic compiler and TSX typecheck cover two independent domain families. The native edition publishes the real membership snapshot. The Document Gateway serves the actual Cabinet list, rejects an invalid relative path and excludes a stale earlier HTTP result. The Graph reader and observer take their real scoped paths. Malformed declaration controls cover kind, signature, output, missing dependency, lifetime, writer-as-reader and untrusted markup. |
| `Semantex.LocalCollectionPlacement` | Partial. Chrome retains native membership, row identity, focus, local navigation, brush, Undo/Redo and recovery. Direct affected-row work and zero-work typing pass. Array copies and extra unrelated DOM operations remain a placement parity gap. |
| `Semantex.AgentReviewComposition` | Blocked before construction. No combined executable qualified. The reviewed production and experimental lineages remain independent. |

The early II-B recovery run exposed a real regression. An instrument could open the local UUID row before Cabinet qualification, then lose the expansion when the edition rekeyed it. The same recovery witness passed after matching the original authored Property across the transition. The tests retain an uncertain receipt through collapse and filter, recover it with an independent participant and confirm that abandonment leaves the recorded outcome and write count intact. Both original Semantex scopes and II-B navigate with Graph absent. The test copies preserved the four fingerprinted Research Cabinet files. [Reader counterexample](evidence/ii-b/reader-retirement-baseline.md) · [Borrow retirement](evidence/ii-b/graph-retirement.json) · [Actual Cabinet switch](evidence/ii-b/reactivation.json) · [Cross-domain Chrome](evidence/ii-b/cross-domain.json) · [Recovery regression](evidence/ii-b/recovery-first.log) · [Recovery retry](evidence/ii-b/recovery-retry-final.json) · [Confirmed abandon](evidence/ii-b/recovery-abandon-final.json) · [Fingerprint scope](evidence/ii-b/preservation.txt)

**Green flags.** Native listing and exact Graph inspection retain domain values and scope distinctions while sharing cancellation and delivery. Reentrant late registration release and same-intent reselection both have discriminating mutation probes. Removing the final request-generation check lets an old response overwrite a fresh equal intent. Removing late withdrawal retains one disposed registration. The package audits now explicitly recognise the experiment's composition root, restrict its dependencies and reject a production import of the lab. The shipping host dependency rules still apply. [Compiler and adapter controls](evidence/ii-b/compiler-controls.log) · [Generation probe](evidence/ii-b/omitted-request-generation-adverse.tap) · [Withdrawal probe](evidence/ii-b/omitted-reentrant-withdrawal-adverse.tap)

## Placement and computational economy

| Unrelated groups | Direct row visits | Ordering comparisons | Affected placements | Array reference copies | Unrelated DOM removal or insertion events | Row recreations / unrelated content updates |
|---:|---:|---:|---:|---:|---:|---:|
| 64 | 60 | 100 | 12 | 1,416 | 24 | 0 / 0 |
| 512 | 60 | 124 | 12 | 6,792 | 24 | 0 / 0 |
| 1,024 | 60 | 136 | 12 | 12,936 | 24 | 0 / 0 |

Qualification counts the actual DOM removal and insertion records separately. An unrelated relocation can contribute two events. Logical membership and Graph scopes stayed level throughout the measured authoring section. Each affected Entity resolution requested one identity. Across all three populations, 12 ordinary edits with the brush armed caused zero file requests, row mutations, row visits or ordering comparisons. Legacy LER's direct DOM placement recorded zero unrelated moves at 64 and 512 groups. The experimental single-row placement avoids a linear row-handle inspection, but Solid's keyed DOM ordering and the list-sized reference copy remain. [Legacy 64](evidence/ii-b/legacy-64.json) · [Legacy 512](evidence/ii-b/legacy-512.json) · [II-B 64](evidence/ii-b/ler-64.json) · [II-B 512](evidence/ii-b/ler-512.json) · [II-B 1,024](evidence/ii-b/ler-1024.json)

**Blocking red flag for placement parity.** The remaining list-sized copying and additional unrelated movement fail the comparison with legacy. Production replacement stays blocked, and no Convergence I implementation was started. A local merge preflight isolated overlaps in the Research browser harness and generated Semantica locators. A later combined candidate must also reconcile the experimental III-D.1 mirror with the adopted register before any shared authority or browser qualification. The preflight only identifies overlapping files. [Merge preflight](evidence/ii-b/merge-preflight.log)

The earlier II-A first 512-group run timed out before its qualified row appeared. Two runs of the current placement checkpoint at the same 512 workload produced the same work counts and completed browser shutdown. The native-domain diagnostics distinguish an initial Graph row failure from an actual teardown stall. The first legacy 64 pass separately timed out at the initial Scry lookup and a fresh copy passed. None of these successful runs establishes a fix for an earlier intermittent issue. [Earlier II-A timeout](evidence/iia/first-512.log) · [II-B repeat](evidence/ii-b/ler-512-repeat.json) · [Close records and legacy first attempt](evidence/ii-b/lifecycle.log)

## Authored and executable cost

| Artifact | II-A | II-B |
|---|---:|---:|
| LER markup / active generated TSX lines | 55 / 51 | 55 / 51 |
| Exact Record markup / generated TSX lines | 19 / 30 | 19 / 30 |
| Directory markup / generated TSX lines | 0 / 0 | 22 / 30 |
| LER controller and row support lines | 447 | 535 |
| Graph adapters, scoped primitives, edition adapter lines | 90 / 0 / 0 | 93 / 96 / 73 |
| Directory adapter and presenter lines | 0 | 71 |
| Composition and definitions lines | 234 | 306 |
| Compiler and catalogue lines | 479 / 337 | 496 / 459 |
| Compiler, primitive and standalone browser test lines | 502 | 714 |
| Browser bundle bytes / gzip bytes | 1,148,254 / 258,963 | 1,164,217 / 261,516 |

Counts include source comments and the qualification-only Cabinet switch control in the lab bundle. The legacy LER has 400 lines and is behaviourally richer than an isolated benchmark. The marginal Cabinet consumer consists of its 22-line declaration, typed listing adapter, text presenter, catalogue registration and the normal application definition. It changes neither grammar nor shared request machinery. The larger LER controller records placement accounting and rekey continuity as well as its domain orchestration. The shared admission sequence replaces the prior handwritten registration path, but the measurements establish neither a net source-size reduction nor productivity or user-visible latency gains. [Original II-A bundle](evidence/iia/bundle.json) · [II-B bundle](evidence/ii-b/bundle.json)

## Reproduction and code inspection

Use Node 22.12 and Chrome 158. Run `compiler.py --check`, `compiler.test.py`, `primitives.test.py`, the isolated TSX check and `node --conditions=browser --experimental-strip-types --test primitive-controls.test.mts`. Build with the isolated `build.mjs`, then run `browser.mjs` with `SEMANTEX_IIB=1` or `SEMANTEX_PRIMITIVES=1 SEMANTEX_READER_RETIREMENT=1`. Use `SEMANTEX_CABINET_REACTIVATION=1` for the anonymous disposable Cabinet pair. The recovery witness uses `INSTRUMENT_LER_NAME='LER · Semantex II-B'`, `SEMANTEX_RECOVERY_ROW_CONTROLS=1` and optionally `SEMANTEX_ABANDON_RECOVERY=1`. The editor workload uses the same title, `INSTRUMENT_QUALIFIED_GROUPS=1` and populations 64, 512 and 1,024. In the isolated checkout, 405 Chrysalis tests and 147 SQLite tests passed. Building the existing native Knowledge worker and relocation helper resolved the SQLite setup failures on the clean worktree. The first full suite exposed the old dependency audit’s treatment of the lab as shipping code and the standalone worktree’s missing ignored Landucci fixtures. The final run used explicit isolated dependency rules and local copies of the two existing fixtures. [First suite disposition](evidence/ii-b/suite-first.log) [Suite counts](evidence/ii-b/suite-counts.txt) · [SQLite setup](evidence/ii-b/sqlite-setup.log)

Follow the generated declaration into the narrow admitted port, scoped read and the native Document Gateway listing. Follow authoring separately from the unchanged human command through captured selection and the established native lease and writer. Normal typing continues through the existing input and renderer. Approved links use the existing writer schema. Independent architectural acceptance remains pending.

## Glossary

- [Acquisition](../../../ontology/glossary.md#concept-service-capability-acquisition) is one independently scoped provider borrow.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) is the mounted instrument or the source it borrows.
- [Bounded work](../../../ontology/glossary.md#term-bounded-work) here distinguishes examined row handles, copied references, comparisons and measured DOM changes.
