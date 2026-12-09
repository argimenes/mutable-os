# I-B qualification · 9 December 2026

The final inherited gate passed strict TypeScript compilation and 243 Node tests with zero skips or failures. The ordinary Desktop passed ten independent Chrome journeys and the additional scholarly-reading, collective-authoring and cross-application checks. These runs used an Apple M1, macOS 27.2.1, Node 22.12.0 and Chrome 158.0.8127.108. The controls identified below predate this increment. [Final full TAP](evidence/final-runtime.tap) · [New headless checks](evidence/application.tap) · [Independent journeys](evidence/independent-desktop-result.json) · [Scholarly reading and interaction measurements](evidence/reading.json)

| Workflow | What was exercised | Evidence |
|---|---|---|
| A · Ordinary Document | Opened a real Michelangelo letter, inserted native text, cancelled a dirty close, undid, redid, saved, restarted the browser and host, restored both native tabs and checked exact text. The separate media harness checked placements, header IDs, values and scalar offsets across real edit and reopen. | [Desktop review](evidence/independent-desktop-review.md) · [Michelangelo](evidence/media-regression/michelangelo/report.json) |
| B · External media | Edited an external Landucci diary, refused a destination collision, retried with a new name and verified that the installed copy included the edit and the complete original remained byte-identical. Matched asset reuse, different-byte refusal and rollback preserve the previous asset's inode. | [Desktop results](evidence/independent-desktop-result.json) · [Asset checks](evidence/application.tap) · [Landucci](evidence/media-regression/landucci/report.json) |
| C · Scholarly reading | Recorded the running editor at rest, on LER activation and on exit. Actual computed clip values advanced over multiple frames. The resting and active paths retained identity. Reduced-motion activation was immediate. A 240-character selection in the actual letter crossed existing reference lanes and spread over five physical fragments under keyboard activation. | [Screen recording](evidence/scholarly-reading.webm) · [Resting page](evidence/flint-reading.png) · [Multiline overlap](evidence/multiline-overlap.png) · [Frame samples](evidence/reading.json) |
| D · Semantic exploration | Expanded an entity, filtered groups, selected a mention and hovered LER to emphasise its references. Editing an exposed mention changed its excerpt. A closed group caused zero unrelated row mutations during the twelve-insertion check. | [LER](evidence/ler-reading.png) · [Resonance](evidence/ler-resonance.png) · [Bounded work](evidence/application.tap) |
| E · Scry authoring | Opened Scry from a directed selection, searched the source, selected both matches, resolved an alias and authored one Property with two Segments. One Undo removed both and Redo restored them. Escape returned focus to the source. | [Collective operation](evidence/collective-annotation.png) · [Driver](../../chrysalis-i/qualification/emergence-ib/reading.mjs) |
| F · Shared knowledge | Created a temporary entity in Cardex, resolved it from Scry, linked it in the demonstration Document, observed its two mentions in LER, renamed it and checked the updated group. The independent run also soft-deleted/restored a record and refused a session-only target in a real edition. Verified the fixture against the original graph exports. | [Claim inspector](evidence/cardex-claim.png) · [Provider results](evidence/knowledge-provenance.json) · [Interaction results](evidence/reading.json) |
| G · Independent occurrences | Two widths, 842 and 554 CSS pixels, presented the same authoring resource. A peer received the ordinary edit, closed independently and left the original usable. The map retained its own paths and viewport indicator and navigated to both ends in actual reading order. Workspace bounds survived restart. | [Minimap](evidence/minimap.png) · [Independent review](evidence/independent-desktop-review.md) · [Geometry oracle](evidence/gate/geometry-oracle.json) |
| H · Persistence conflict | Reproduced the accepted cross-process double acknowledgement. Current independent adapters and processes, including an alias and a terminated publisher, passed. The winner's bytes matched the acknowledged edition and the losing edit remained available. | [Original control](evidence/independent-storage-accepted.json) · [Final result](evidence/final-storage.json) |

## Work, layout and limitations

In the recorded recovered Desktop run, the first ink in the 6,232-scalar, 255-Property Michelangelo document appeared 1024 ms after the driver began the file-open interaction. The twelve inserted characters had a driver round-trip median of 2.21 ms and maximum of 20.73 ms. These times include automation transport. They do not measure physical key-to-display latency. The independent browser observer reported zero file requests. The LER and file-tree observer reported zero unrelated DOM changes. The 8-versus-4,096-header check counted zero header or Property reads for offset-only rebasing at both sizes. [Run data](evidence/reading.json) · [Counter assertions](../../chrysalis-i/test/emergence-ib.test.mjs)

With layout settled, LER hover kept all 259 high-opacity paths and produced zero browser Range rectangle reads during the recorded animation. There were 16 distinct recorded clip states including inactivity and 19 distinct dissolve opacity samples. The theme defines the approximately 35% resting opacity, 220 ms activation and 300 ms dissolve. The renderer derives fragment delay, duration and origin from already measured widths in reading order. A Chrome-emulated touch tap activated the multiline annotation. The explicit selection remained active after pointer capture ended. Physical touchscreen and assistive-technology trials are still open. [Theme](../../chrysalis-i/mutable/style.css) · [Effect provider](../../chrysalis-i/mutable/ink.mjs) · [Recording](evidence/scholarly-reading.webm)

The inherited gate separately ran the original Flint typing benchmark. This run's synchronous median was 12.6 ms and p95 was 21.2 ms. The archived I-A control recorded 15.5 ms and 96.8 ms respectively. The current frame samples had a 53.9 ms median and a 681.5 ms maximum. Host load and headless scheduling make these poor evidence of perceived latency. Snapshot, status and vault-row counters were zero. The I1-D comparison matched 40 rows. The shared-frame workload coalesced 256 submissions into 32 callbacks on one host frame. The independent geometry oracle exercised wrapping, RTL, fonts, transforms, scrolling, empty text, coincident ranges and multiple widths. [Original Flint measurements](evidence/gate/flint.json) · [Earlier control](../emergence-ia/evidence/gate/flint.json) · [Comparison](evidence/gate/comparison.json) · [Scheduler](evidence/gate/scheduler-comparison.json)

The operational distributions cover the principal reading and editing path. We have no production-scale SQLite, multi-machine locking, exhaustive corpus rendering, sustained human usability study or physical touchscreen timings. Opening still mounts every supported Text Block. Explicit literal search reads the selected Document, and its result list can grow with the number of matches. The distinct reading measures and stable query lifetimes are qualified here. Larger collections and extreme documents remain candidates for I-C and I-D.

## Reproduction

From the repository root, install locked dependencies for Chrysalis and Atlas. The inherited gate also needs root dependencies and Git history. The local Chrome channel and Playwright's video encoder are needed for the recorded journey. The full census uses the actual inventoried sources, and the graph provenance check needs the sibling data export. The packaged launch uses only the supplied fixture and media. A fresh test Cabinet is used by each browser driver.

```sh
p=metamorphosis/chrysalis-i
r=metamorphosis/verification/emergence-ib
node --experimental-strip-types "$p/qualification/emergence-ia/probe-corpus.mjs" "$PWD/$r/evidence"
node --experimental-strip-types "$p/qualification/emergence-ib/specimens.mjs"
node --experimental-strip-types "$p/qualification/emergence-ia/qualify-media.mjs" "$PWD/$r/evidence/media-regression"
python3 "$p/qualification/emergence-ib/verify-fixture.py" ../codex-data/graph
node --experimental-strip-types "$p/qualification/emergence-ib/independent-storage.mjs" --baseline
node --experimental-strip-types "$p/qualification/emergence-ib/independent-storage.mjs"
npm --prefix "$p" run build:mutable
node --experimental-strip-types "$p/qualification/emergence-ib/independent-desktop.mjs"
node --experimental-strip-types "$p/qualification/emergence-ib/reading.mjs"
sh metamorphosis/verification/i5c/qualify.sh "$PWD" "$foundation" "$corrected" "$PWD/$r/evidence/gate"
```

The storage baseline retrieves the accepted I-A adapter from Git. The inherited gate's two control variables refer to the accepted foundation and the corrected I5-B checkout prepared as recorded in Final Chrysalis. Its I2, I3, I4, geometry, feature-off and independent consumer commands are listed in the script. I-A historical screenshots and results remain separately identified. [Control preparation](../final-chrysalis/qualification.md) · [Inherited driver](../i5c/qualify.sh) · [Fresh media results](evidence/media-regression.log)

## Human legibility and independent findings

The review traced four ownership transitions in real callers: source selection to draft lease, manual Save to conditional install, semantic creation to local mention projection, and tab closure to presentation release. Independent testing exposed a duplicate Workspace route depth and a Minimap ordered by mount callbacks. The corrections preserve the SDK's depth invariant and use actual reading order. The publication critical section outlives its initiating occurrence. A query scope ends with its source, and an expired provider result cannot publish or revive that source. Declaration and glossary checks supplement the behavioural evidence. [Independent review](evidence/independent-desktop-review.md) · [Mechanical audit](evidence/legibility.txt) · [Foundational passports](../../ontology/runtime-passports.md)

## Glossary

- [Bounded work](../../ontology/glossary.md#term-bounded-work) — measured work caused by one operation as unrelated data grows.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — independently mounted presentation of one source.
- [Storage token](../../ontology/glossary.md#term-token) — identity of the bytes expected at a compare-and-replace destination.
