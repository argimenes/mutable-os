# Document Caching and Semantic Prefetch I · Bounded baseline evidence

**AS-IS** at `2f1a458cdfa19d577324365b9f96beb16e81399d`. Apple M1 arm64, macOS 27.2.1 (26B131), Node 22.12.0, headless Chrome 159.0.8154.59, 1510 × 990 CSS pixel viewport, loopback server. Stock browser bundle built with `npm --prefix metamorphosis/chrysalis-i run build:mutable`, SHA-256 `6cb1dffc5ecf5fb474535a9f236562afeff89f89eb7622b2136609237398873b`. All observations used disposable Cabinets and a disposable identity/settings directory. The executable was unchanged. Temporary probes observed timings, calls and data sizes outside the production bundle.

## Native file reuse and publication

| Stock Flint from Explorer | Native file bytes, Blocks | First visible DOM, first/reopen ms | Two animation frames from click, first/reopen ms | Native response body bytes per open |
| --- | ---: | ---: | ---: | --- |
| [Landucci expanded](../emergence-ib/specimens/landucci-expanded/native.ink) | 7,223, 2 | 49 / 32 | 71 / 51 | 8,224 inspect + 8,158 read |
| [Landucci primary](../emergence-ib/specimens/landucci-primary/native.ink) | 167,472, 200 | 64 / 55 | 80 / 76 | 186,012 inspect + 185,945 read |

Each named open and reopen issued `inspect → release-source → read` and obtained the full native file twice. The release response was four bytes. Both reads are source-traced storage reads, not measurements of physical disk traffic. Browser body lengths are decoded HTTP response bytes with JSON escaping and envelope. Chrome saw five Document-producing `JSON.parse` calls per acquisition of either fixture. Source tracing identifies media detection, native profile parsing in interpretation, the temporary Resolver verification, browser fidelity parsing and final Resolver parsing. Node host admission is additional. Discarding clean views before reopening did not avoid any of the acquisition steps. [Acquisition timeline](as-is.md#native-open-close-and-save)

A separate Node caller used the same two files, five passes each, calling `localFolder.read`, fidelity parsing, `parseFile` and `reconstruct` in order and disposing the runtime each time. Milliseconds below give first pass and median of the following four. Browser rendering is outside these phase timings. Host-side reading includes full read/hash/decode and can benefit from the OS page cache.

| Stage | Expanded first / later median | Primary first / later median |
| --- | ---: | ---: |
| Targeted local storage read | 2.60 / 0.54 | 2.28 / 1.82 |
| Fidelity parse and projection | 0.42 / 0.10 | 1.14 / 1.01 |
| Native lexical/schema/topology admission | 9.07 / 1.26 | 11.31 / 6.31 |
| Fresh runtime reconstruction | 9.59 / 0.91 | 9.27 / 6.18 |

Two simultaneous Resolver opens per file shared one physical provider call and one epoch. Closing both leases and acquiring again raised the lifetime read count from one to two and issued a different epoch. The browser data demonstrates a separate Explorer-level admission cost even where the underlying Resolver already coalesces correctly.

A second isolated browser run inserted a text marker into a disposable copy of the larger Document and explicitly saved it. The actual file contained the edit and 242,974 UTF-8 bytes. The observed requests were one native `replace` (84 ms browser network duration), then `system-write` for `workspace.json` and `desktop.json` (14 and 16 ms). The saved notice was observed at 324 ms for that automation action, including locator/wait scheduling. The native receipt was separate from both arrangement writes and the size change includes existing native reserialization. No write outage, lost acknowledgement or concurrent edit was injected. The [accepted native persistence controls](../native-index-persistence-i/qualification.md) remain the evidence for those preservation boundaries.

## Shared reads and endpoint scope

The fixture's native references had six and 43 distinct local Entity IDs, two shared, 47 in the union. Seed one plain canonical Entity per distinct ID in the disposable store, with a short name, using `openCabinetKnowledge.write`. Create one canonical Event Claim whose Subject is one of the shared reads, through the existing Claim writer with a disposable Actor. Apply two complementary observations.

| Journey | Physical requests and value |
| --- | --- |
| Stock LER launched on primary, expanded, primary again | Each launch resolves its actual membership and renders 43, six and 43 labelled rows. The three `knowledge-references` responses contain 43, six and 43 IDs and 22,957, 3,199 and 22,957 decoded bytes. Corresponding browser network durations were 10.16, 2.13 and 3.46 ms. The first LER also observed a cold `knowledge-acquire` at about 53 ms. Later acquires were about 1.4–2.5 ms. |
| Headless real Application Host, Graph Gateway and Cabinet foundation with timed transport adapter | Sequential requests for six and 43 use two physical batches and look up the two shared identities twice. Holding both eligible requests in flight together results in one batch of 47. After completion a six-ID request causes another batch. An exact Entity inspection and an Event Claim inspection each make a separate request. The Claim Subject returned target, status, name, optional Time, role and incidence, without an Entity row revision. |
| SQL and thread placement | Headless elapsed host resolve (including query and mapping) was 0.75 ms for six IDs, 1.83 ms for 43 and 1.91 ms for the joined 47 in the final sample. Source shows one synchronous indexed Entity lookup per ID and a separate indexed alias lookup per present Entity. A temporary compiled general Worker with all current migration sidecars read the same 47 IDs. Start took 70–83 ms across two attempts, first read about 4.1 ms and next three reads 2.0–2.5 ms. The selector-specific role rejected exact `entities:resolve`. The packaged launcher rejected the schema-v18 Cabinet with `Unsupported mutable schema version`. |

The headless adapter preserves real Gateway grants, reference coalescence and SQLite values. It omits HTTP and allows a gate before retrieval so overlap is discriminating. Worker readings include message dispatch and clone in the diagnostic harness. They describe no end-to-end renderer or queue behavior under contention. The baseline Claim observation used the checked exact-reader path; it does not close [DW-037](../../semantica/deferred.md#dw-037-claim-detail-witness).

## Workspace Save and cold browser restore

With one visible Flint route, explicit Save Workspace wrote `workspace.json` (1,391 bytes) and then `desktop.json` (444 bytes), one successful write each. Browser network durations were 19.1 and 17.1 ms. Automation observed “Workspace saved” at 78 ms, including wait scheduling. The Workspace file had `kind: workspace` and root `ws`. A fresh browser context using the saved Cabinet called the two system reads, listed the root folder for Flint and obtained exactly one native `read` for the retained primary file. The list was the normal visible Explorer refresh. Automation observed “Cabinet open” at about 236 ms from navigation and a visible native Text flow. The saved route avoided the extra Explorer inspect. The observed Save and restore traffic contained no manifest operation. [Workspace timeline](as-is.md#workspace-restore-and-publication)

## Conditions and reproduction

1. Build stock Mutable. Copy the pinned native fixtures to a new temporary directory with an empty `.mutable`. Start the stock server with the disposable Cabinet, ephemeral loopback port and separate `MUTABLE_SETTINGS_DIR`. Reuse the [Workspace browser setup](../../chrysalis-i/qualification/sovereignty/review-restoration.mjs#L77) for browser launch and the [Flint close](../../chrysalis-i/mutable/providers/flint.mts#L274) control.
2. Record `/file` request operation, key and ID count and response body length. Observe Document-producing JSON parse calls locally, then a visible `article.folio .flow` and two animation frames after click. Open, close the last tab for that file, and reopen. Where a source grant operation is present, count it separately. Save Workspace and restore with a new browser context. For the Save observation, edit a second disposable copy and verify the bytes on disk. Report the two system-file writes separately from the native receipt.
3. For the host comparison, reproduce the Application Host reader registration from the [Gateway witness](../../chrysalis-i/qualification/resident-services/gateways.test.mjs#L16), feeding it the actual [Cabinet foundation](../../chrysalis-i/host/cabinet-knowledge.mjs). Time each real `resolve` or `inspect` at the adapter boundary. Compile `worker-entry.mjs` with the standard build flags and copy all current SQL migrations beside its temporary bundle for the read-only comparison. The packaged launcher was sampled separately. Close both store and worker before removing the test directory.

These are observations on two specimens, with a few software-rendered frame samples and no forced OS page-cache flush. The visible DOM and frame callbacks are first-paint proxies. Heap and transient memory were not instrumented, actual SQL statement counts were inferred from source, and no p95 or physical user-visible latency is estimated. The estimates and limits in the design require candidate measurements. The probe was temporary and did not change the accepted runtime, test suites or build recipe.

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — An observation tied to its fixture, environment and executable.
- [Retention](../../ontology/glossary.md#term-retention) — Bytes and structures held beyond the operation that produced them.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — A mounted presentation of a native Block or Document, independent of the underlying source.
