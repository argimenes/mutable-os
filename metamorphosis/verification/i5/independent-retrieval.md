# Independent Block and fragment retrieval

**AS-IS · I5-A · 9 December 2026.** A search hit identifies a saved Document revision, a Block and an optional context interval in source scalar gaps. The result consumer opens one immutable index reader, retrieves the text and its matching Standoff segments, then mounts the Block through the host's registered presentation. Both Block-owned and Document-owned headers use this path. The consumer holds no Document lease. [External consumer](../../chrysalis-i/qualification/i5/rich-result.mjs)

## SDK example

The indexing host calls `indexSavedTextBlocks(savedBytes, registry, writer)` once when explicitly importing a saved edition into search storage. The writer addresses rows by opaque string keys. The host publishes its completed edition atomically and supplies readers pinned to it. A failed import can discard its unpublished namespace. Search indexing has no subscription to the editor or manual save. [Storage port and implementation](../../chrysalis-i/application/block-index.mts)

```js
import { retrieveAnnotatedBlock } from '@metamorphosis/chrysalis-i1/application';

const result = await retrieveAnnotatedBlock(reader, hit.ref, {
  expectedRevision: hit.revision,
  interval: hit.context,
  signal: query.signal,
});
if (result) {
  const release = views.mountRetrieved(result, resultElement);
  query.signal.addEventListener('abort', release, { once: true });
}
```

Omit the interval to read a whole Block. Opaque persistent IDs survive retrieval. The `SegmentHit<string>` representation has the same header and segment fields as live `SegmentHit<number>` queries. Each segment retains its target Block and full source anchor. Its header retains the Document ID, semantic owner and payload. Cold ingestion applies the codec's live identity tie-breaks when authored ranks coincide. A custom Block view can inspect `port.retrieved` and `port.settings()`. The foundation Text view projects the requested text into one native Text node and uses the host's registered highlight styles. The example consumer handles cancellation during lookup and mounting. [Public model](../../chrysalis-i/sdk/retrieval.ts) · [View registration](../../chrysalis-i/html/views.ts) · [Text presentation](../../chrysalis-i/html/text-view.ts)

## Ownership and work

| Data | Owner and lifetime | Access and failure boundary |
|---|---|---|
| Authored text, semantic header and original anchors | Saved Mutable JSON at a captured revision | Explicit ingestion parses the profile and resolves version-specific semantic ownership. Structural records with a setting named `text` are excluded unless their registered type supplies the text capability. |
| Text descriptor, pages, postings and header rows | Derived immutable storage edition | One descriptor read identifies the Block. Only intersected text pages, matching dense-page posting buckets and selected headers are read. Every row carries a build stamp and its expected address. Missing, mismatched or malformed rows refuse the result. Hosts control storage authenticity. |
| Retrieved snapshot | Caller, independently of any live Document | Frozen JSON and source coordinates can survive release of the storage reader. A stale requested revision fails at the descriptor. Query abort during an outstanding storage operation prevents delivery and subsequent reads. |
| Browser range and style contribution | One mounted occurrence | A registered Text view shares the same highlight allocator with the live editor. It clips each visible range to the occurrence's source interval and translates the clipped gaps to UTF-16. Release removes only the occurrence's owned ranges. |

Each text page contains up to 512 scalars. This uncalibrated size bounds excess text decoded at a fragment's edges. Range selection is half-open. A whole Block includes its EOF point. An empty interval requests points exactly at that gap. A long range contributes one posting per covered page during ingestion. A sparse page carries at most 32 inline candidates. A dense page lists at most 1,536 occupied interval or point addresses. Its separate posting rows group segments by exact aligned coverage, so reads of those rows are restricted to matching intervals and points. Both thresholds are fixed storage policies. [Dense page representation](../../chrysalis-i/application/fragment-postings.mts) The edition stores each semantic payload once. Storage ingestion requires the source's registered Block capabilities. An existing edition can be read headlessly after presenters withdraw. Mounting requires a registered view for the source Block type. The present CSS highlight mechanism paints range contributions; intentional point identities remain inspectable through the read port. Search scoring, production index refresh, composite child expansion and future custom drawing effects are outside this qualification.

## Executable evidence

- The filesystem test closes the indexing path and opens a fresh keyed reader. A six-scalar fragment across two pages requires exactly six file reads, comprising a descriptor, two pages and three distinct headers. Repeated segments of one Property share a header. The exact key sequence remains equal after adding 128 unrelated Blocks, 128 more Properties targeting those Blocks and 128 distant Properties in the selected Block. A second witness increases the number of ranges starting one scalar past the hit from 64 to 2,048 on the same text page. The five row keys and every byte count stay identical. A public live-lease query and a detached read return the same header and segment order on deliberately coincident authored ranks. Stale revision, cancellation, missing page, row from another edition at the same revision, incorrect address, malformed anchor and incorrect scalar length all have executable refusal checks. [Independent tests](../../chrysalis-i/test/independent-block-retrieval.test.mjs)
- Chrome 158.0.8127.108 on macOS with Node v22.12.0 presented a whole Block and its four-scalar fragment in two independent occurrences. Both ranges occupied positive browser geometry and resolved the registered highlight colour. Removing the full result preserved the fragment's native highlight. Closing both released all ranges. The two mounts together performed six row reads. [Browser runner](../../chrysalis-i/test/independent-block-browser.mjs) · [Recorded output](../../chrysalis-i/qualification/i5/rich-result-chrome.json)
- Reproduce from `metamorphosis/chrysalis-i` using `node --experimental-strip-types --test test/independent-block-retrieval.test.mjs` and `node --experimental-strip-types test/independent-block-browser.mjs`. The first browser launch encountered a mismatched esbuild binary in the local installation. The successful run used the matching 0.25.12 binary already installed under `atlas-viewer/node_modules/@esbuild/darwin-arm64/bin/esbuild` via `ESBUILD_BINARY_PATH`.

## Glossary

- [Standoff Property](../../ontology/glossary.md#term-property) — identified semantic meaning shared by the extents returned for a result.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted read-only presentation of a selected Block or fragment.
- [Scalar gap](../../ontology/glossary.md#term-text-gap) — boundary measured in Unicode scalars from the source Block's start at its saved revision.
- [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — browser range offsets count these units from the beginning of the result's Text node.
