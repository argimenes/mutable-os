# Deferred findings

These findings are submitted for architectural triage. The audit preserves the observed behaviour.

| ID | Evidence and impact | Candidate verification for a separately authorised change |
|---|---|---|
| DF01 · structural publication lifetime | In the public trial graph, create a second text Block and assemble it with a truncation of the original. After `Runtime.assemble` returns, the original editor still returns the delivered delta from `publishing` and accepts a late `detail` call. The SDK describes a synchronous delivery lifetime. Reproduced on clean `7580ab5` and audited source. The structural path in `DocumentWriter.move` clears the busy flag on exit. | Observe the same accepted delta during block delivery and query it after structural dispatch, ordinary dispatch and a failing subscriber. |
| DF02 · inactive editor on owner close | Subscribe to the new text Block, materialise a Cell, undo the creation, then dispose the owner. Its close callback runs zero times. Reading the retained Cell projection throws “disposed owner”. Deactivation removes the state from the writer's active set, which disposal traverses. Reproduced on both revisions. | Exercise deactivate, redo, eviction and final owner close. Count releases and check that surviving client projections are cleared according to the chosen lifetime rule. |
| DF03 · truncated replacement acknowledgement | The desktop RPC catches fetch rejection. Parsing an incomplete successful JSON response occurs outside that catch. In a transport simulation using the actual RPC and file binding, replacement installed, no read-back or checkpoint acknowledgement occurred, and retry conflicted. Code inspection and a simulated response establish this path. A real network truncation was not injected. | Inject a truncated HTTP 200 after real folder replacement. Check whether the caller reconciles the installed bytes, respects a competing writer and advances the captured save checkpoint once. |
| DF04 · Folio Thread projection identity | The III reader emits focus ranges with fill `#79a889`, and geometry uses that value to identify mention endpoints. Keys concatenate the decoration runtime key and frame ID. The existing browser journey checks mounted endpoints, but duplicate occurrences and restyling are not qualified. Enabled-scroll glyph-read counts also lack a dedicated assertion. | Mount two occurrences of one content fragment, change focus styling, scroll and count glyph measurements separately from endpoint transforms. Decide the required occurrence identity before changing the scheme. |
| DF05 · exact tuning provenance | Historical workloads support bounded leaves and pages. They do not isolate an optimum for the 1,024-argument spread cutoff, leaf occupancy or anchor packing thresholds. The audit names the inherited policies and preserves their values. | If tuning becomes necessary, vary one parameter on the same engine, compare memory and edit distributions, and retain the correctness oracle. |
| DF06 · Folio browser bootstrap | Some runs lost the Folio global or timed out during startup or Save. The successful isolated III journey logged an HTTP 500 on native vault establishment before completing the asserted edit, save and reopen. Its response body and authority path were not captured. | Correlate the request with the selected vault, response and fallback. Reproduce with cold and warm Vite caches before attributing product impact. |

## Open Knowledge observation defects · 11 December 2026

**DF07 · High priority · committed write reported as failed.** The session Knowledge service owns the record tables. Cardex can write, and independent readers receive the changed family and ID synchronously. After installing a new entity, `write` calls external observers before returning its detached receipt. A reader throw escapes to the writer's caller. Creating again without an ID can install another entity. The defect concerns authority over the *reported outcome* of the write. The reader received no write capability. [Knowledge writer](../../chrysalis-i/mutable/knowledge.mjs) · [Public ports](../../chrysalis-i/mutable/knowledge-contracts.mts)

**DF08 · Withdrawn Knowledge reader enters an active publication.** A callback can withdraw a later peer after the service copies its listener set. The loop enters the withdrawn peer from that copy. LER and Scry tie their stop handles to source expiry, and Cardex ties its handle to Application expiry. Retired consumers can consequently receive a fresh entry during the same write. [Instrument callers](../../chrysalis-i/mutable/instruments.mjs) · [Cardex](../../chrysalis-i/mutable/cardex.mjs)

Both probes below were executed against `5e1f1111cc0d41df0bcda65c84b6bfaff356dd79` with Node 22.12.0 on Darwin arm64. Run from Chrysalis with `node --input-type=module`. Each uses a separate in-memory provider. DF07 returned the observer error and a query count of one. DF08 recorded one entry into the withdrawn peer.

```js
import { createKnowledgeService } from './mutable/knowledge.mjs'
const writes = createKnowledgeService()
writes.reader.observe(() => { throw Error('observer') })
try { writes.write('entities', { name: 'trial-only-x' }) }
catch (error) { console.log(error.message) }
console.log((await writes.reader.search('entities', { term: 'trial-only-x' })).total)

const notices = createKnowledgeService()
let withdrawPeer
let peerEntries = 0
notices.reader.observe(() => withdrawPeer())
withdrawPeer = notices.reader.observe(() => peerEntries++)
notices.write('entities', { name: 'probe' })
console.log(peerEntries)
```

**Disposition.** Open for independent architectural investigation immediately after Programme IV review. Establish who owns each registration and its lifetime, including duplicate callbacks, instrument replacement and direct reader clients. For DF07, require the ordinary writer to return the installed record once despite synchronous, asynchronous and diagnostic failures, then query by its ID and check a healthy peer. Distinguish an actual refused write with zero installations. For DF08, withdraw before a peer's turn, reactivate at the same logical address and require zero withdrawn entries and a functioning new reader. Compare unrelated writes and ordinary Document editing. Any future conformance to lifetime-scoped observation requires its own contextual binding and witnesses.

## I-B Final disposition · 11 December 2026

DF01 and DF02 have qualified corrections. DF03 recurred in the shipping Mutable transport. I-B Final repairs its receipt and read-back boundary. DF04–DF06 retain their separate research or evidence requirements. The final Knowledge repairs address DF07, DF08 and independent duplicate registrations. The historical observations above remain attached to their original revisions. [Deferred triage and pinned HTTP witnesses](../emergence-ib-final/deferred-review.md) · [Final qualification](../emergence-ib-final/report.md)

## Glossary

- [Save checkpoint](../../ontology/glossary.md#term-checkpoint) — A captured content identity that can later be acknowledged by the manual-save path.
- [Folio](../../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Projection](../../ontology/glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Correctness oracle](../../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Vault / Cavern / Space](../../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
