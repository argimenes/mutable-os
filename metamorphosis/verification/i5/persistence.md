# I5-A save, reconstruction and actor qualification

**AS-IS · 9 December 2026.** The accepted foundational codec reconstructed one local Mark per wire header and saved each Mark using its original target. The I5 codec admits one header with identified segments to the existing writer. Manual Save joins that writer's current inventory to the original wire strings. The saved destination survives both reassignment and restart. The read-only result index consumes the very same captured bytes. [Qualification](../../chrysalis-i/test/standoff-persistence.test.mjs)

| State and lifetime | Owner and maintenance site | Reader and observation |
|---|---|---|
| Header, value, metadata, scope, rank and current segment placement | The Document writer installs them under its revision guard. The wire adapter supplies initial records only during cold admission. | Manual capture asks the writer once for active Properties. |
| Original wire strings and extra fields | The resident adapter retains a correspondence for the load. Header strings and segment strings occupy separate namespaces. A segment's wire identity survives a change of target. | Capture combines the current header and segment images with their persistent identities. Eviction drops the correspondence. |
| Captured bytes and checkpoint | Capture pairs one owner revision with its checkpoint before storage I/O. The existing binding acknowledges only after replacement. | The later-edit witness removes the Property after capture and verifies that acknowledging the earlier image leaves the newer content dirty. |
| Actor and participants | The Resource allow-list admits semantic reads and a typed edit request. The writer prepares the affected Blocks. The lease checks each participant against the actor's edit grant before the first write. | A denied target, expired captured invocation or closed lease refuses the whole operation. The application command registry rechecks its registration and invocation at final admission. |
| Retrieved fragment | An explicit index build reads saved bytes and records their revision. The read port addresses immutable rows by key. | The independent consumer reads the moved segment and coincident point using their original strings. Both share the same retrieved header. |

## Source and failure trace

Start at `resolveWirePropertyOwner` to distinguish a legacy Block-owned range from a schema 2 explicit owner. At `decodeWireStandoff`, compare the wire string identities with the restored numeric handles. A duplicate in either namespace fails before construction. The writer checks target capability, scope, anchor kind and scalar bounds as part of the same graph admission. Break at `captureWireStandoff` after a move. Its segment target comes directly from the current image. The entire Document is traversed only at explicit capture or cold open. [Wire adapter](../../chrysalis-i/application/standoff-codec.mts) · [Manual capture](../../chrysalis-i/application/document.mts)

In `dispatchLeasedStandoff`, observe the prepared participants beneath the writer's guard. A stale or denied command leaves the revision, history, content and dirty state at their pre-command values. The undo/redo and save grants retain their existing Document scope. A captured command's final-grant test aborts the invocation while authorizing the second Block, then checks the original Property remains readable. The existing Remove Annotation command now offers one choice per logical Property at the hit. It removes the chosen header and all its extents while preserving both Blocks' text and other hits. [Restricted actor port](../../chrysalis-i/application/lease.mts) · [Contextual consumer](../../chrysalis-i/host/authoring-commands.mjs)

## Qualification and limits

All eight tests passed on Node 22.12.0. From `metamorphosis/chrysalis-i`, run `node --experimental-strip-types --test test/standoff-persistence.test.mjs`. The suite covers both envelope generations, opaque colliding field names at promotion, invalid wire anchors and ownership, inverse and redo of a move, callback admission, saved ranks and shared-header identity on retrieval. [TAP evidence](../../chrysalis-i/qualification/i5/regression/standoff-persistence.tap)

Run the existing I2, I3, I4 and application-authority suites for interrupted saves, conflicts, lifecycle, revision floors and command regression. The participant-work witness adds 128 unrelated annotated Blocks with active subscriptions. Both sizes produce two target grants, two Block deliveries, one transaction and zero whole-text or Block inventory reads. Storage bytes stay identical until explicit Save. Whole-file schema validation and the result-index build remain explicit boundary operations. [Profile](../../specifications/chrysalis-i/persistence.md)

Schema 1 retains the accepted single-Block range meaning. Schema 2 is the first admitted file generation to distinguish semantic owner and transaction authority. A version 1 range with opaque extension fields round-trips without migration until its content needs version 2. The maximum safe numeric wire ID remains admissible. Existing ranges remain editable and saveable in that exhausted namespace. A discontinuous header at the numeric limit can also reopen. Missing semantic policy on an editable cold open remains an I5-E recovery item. The accepted reader cannot open a schema 2 file. [Versioned grammar](../../chrysalis-i/application/profile.json)

The mounted I2, I3 and I4 browser journeys passed on macOS using Node 22.12.0 and Chrome 158.0.8127.108. The first host build resolved an esbuild 0.18.20 binary against a 0.25.12 JavaScript package. The initial repair used the control environment’s matching binary. A clean Node 22 install with optional platform dependencies subsequently passed the ordinary build and the mounted journeys without an override. I2 recorded zero unrelated Window mutations, zero typing file requests and zero browser errors. I3 and I4 passed their existing topology and interaction assertions. [Restart evidence](../../chrysalis-i/qualification/i5/regression/restart.json) · [I3 result](../../chrysalis-i/qualification/i5/regression/i3-browser.log) · [I4 result](../../chrysalis-i/qualification/i5/regression/i4-browser.log)

## Glossary

- [Standoff Property](../../ontology/glossary.md#term-property) — the semantic identity shared by its anchored segments.
- [Segment](../../ontology/glossary.md#term-segment) — one identified point or range targeting a Text Block.
- [Checkpoint](../../ontology/glossary.md#term-checkpoint) — acknowledgement bound to one captured content identity.
- [Lease](../../ontology/glossary.md#term-lease) — access associated with a particular actor and resident load.
