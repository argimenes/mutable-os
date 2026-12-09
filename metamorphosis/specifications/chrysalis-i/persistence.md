---
id: CHR-I-F
model: TO-BE
status: proposed-for-review
---
# F · Filesystem persistence and restart

The proposed Chrysalis profile of Mutable JSON stores Blocks and edges as flat collections. The owner root determines what belongs in the file. A Workspace may contain two Windows onto one Document and saves no copy of its text. Explicit Document Save captures every owned Block even if its clients are closed.

A host may also create a transient Document without binding it to storage. Its field value is an explicit projection of authored text and Standoff records. Opening, editing, committing and disposing that field perform zero file operations. [SemanticInput](semantic-input.md)

## Emergence I · approved storage boundary

The Cabinet and Adoption contract governs the next storage increment. The current folder adapter uses relative binding names and explicit version-checked replacement. It can host the existing Chrysalis profile. Emergence adds external viewing, safe adoption of files and dependent assets, Cabinet selection and portability checks. Legacy media needs version-aware admission or conversion. Unknown or unsafe material stays preserved or explicitly read-only. [Cabinet and adoption contract](roadmap.md#cabinet-and-adoption-contract) · [Readiness evidence](../../verification/final-chrysalis/readiness.md)

## Two files from the same session

The short IDs are distinct within their declared scopes. The folder contains the Workspace and a Document at `Letters/folio.ink`. Reopen either independently. The Workspace's root provides the implicit parent for P1. The Document's owned content role is the route to P4. Bounds describe the spatial Window. Other placements use host layout.

```json
{
  "format":"mutable.chrysalis",
  "schema":1,
  "kind":"document",
  "owner":"D",
  "root":"doc",
  "rev":12,
  "blocks":[
    {"id":"doc","type":"core/document@1","rev":2,"data":{},"properties":[]},
    {"id":"t","type":"core/text@1","rev":7,"data":{"text":"abcde"},"properties":[{"id":"h","type":"core/heading@1","value":1,"meta":{}}]},
    {"id":"u","type":"core/text@1","rev":1,"data":{"text":"ink"},"properties":[]}
  ],
  "relations":[
    {"id":"e1","kind":"owned","role":"core/content@1","subject":"doc","object":{"owner":"D","id":"t"},"order":0},
    {"id":"e2","kind":"owned","role":"core/content@1","subject":"doc","object":{"owner":"D","id":"u"},"order":1}
  ],
  "standoff":[
    {"id":"R","type":"core/underline-red@1","value":true,"meta":{},"segments":[{"id":"r1","block":"t","anchor":{"kind":"range","start":1,"end":3}},{"id":"r2","block":"u","anchor":{"kind":"range","start":0,"end":2}}]},
    {"id":"B","type":"core/underline-blue@1","value":true,"meta":{},"segments":[{"id":"b1","block":"t","anchor":{"kind":"range","start":2,"end":4}}]},
    {"id":"I","type":"core/italic@1","value":true,"meta":{},"segments":[{"id":"i1","block":"t","anchor":{"kind":"range","start":0,"end":5}}]},
    {"id":"P","type":"example/bookmark@1","value":"return","meta":{},"segments":[{"id":"p1","block":"u","anchor":{"kind":"point","at":3,"affinity":"after"}}]}
  ]
}
```

```json
{
  "format":"mutable.chrysalis","schema":1,"kind":"workspace",
  "owner":"W","root":"ws","rev":4,
  "blocks":[
    {"id":"ws","type":"core/workspace@1","rev":2,"data":{},"properties":[]},
    {"id":"win","type":"core/window@1","rev":1,"data":{},"properties":[]},
    {"id":"app","type":"core/application@1","rev":1,"data":{"definition":"core/editor@1"},"properties":[]}
  ],
  "relations":[
    {"id":"ew","kind":"owned","role":"core/window@1","subject":"ws","object":{"owner":"W","id":"win"},"order":0},
    {"id":"ea","kind":"owned","role":"core/application@1","subject":"ws","object":{"owner":"W","id":"app"},"order":0},
    {"id":"show","kind":"reference","role":"core/presents@1","subject":"win","object":{"owner":"W","id":"app"},"order":0},
    {"id":"open","kind":"reference","role":"core/opens@1","subject":"app","object":{"owner":"D","id":"doc"},"order":0}
  ],
  "locations":[{"owner":"D","path":"Letters/folio.ink"}],
  "placements":[
    {"client":"P1","parent":null,"via":"ew","target":{"owner":"W","id":"win"},"bounds":{"x":20,"y":40,"width":720,"height":450,"z":0},"overrides":[]},
    {"client":"P2","parent":"P1","via":"show","target":{"owner":"W","id":"app"},"overrides":[]},
    {"client":"P3","parent":"P2","via":"open","target":{"owner":"D","id":"doc"},"overrides":[]},
    {"client":"P4","parent":"P3","via":"e1","target":{"owner":"D","id":"t"},"overrides":[{"id":"view-size","type":"core/font-size@1","value":18,"meta":{}}]}
  ]
}
```

## Illustrative JSON Schema

The following single schema specifies both envelopes. The discriminator selects the Document or Workspace profile. Offsets count Unicode scalars. Nonempty ranges are half-open. A point names a scalar gap and affinity. The text data grammar and Property value/metadata schemas are selected by type. JSON Schema checks structure; the second admission pass enforces identity, ownership, ranges, file binding and type-specific invariants.

```json
{
  "$schema":"https://json-schema.org/draft/2020-12/schema",
  "type":"object",
  "additionalProperties":false,
  "required":["format","schema","kind","owner","root","rev","blocks","relations"],
  "properties":{"format":{"const":"mutable.chrysalis"},"schema":{"const":1},"kind":{"enum":["workspace","document"]},"owner":{"$ref":"#/$defs/id"},"root":{"$ref":"#/$defs/id"},"rev":{"$ref":"#/$defs/n"},"blocks":{"type":"array","minItems":1,"items":{"$ref":"#/$defs/block"}},"relations":{"type":"array","items":{"$ref":"#/$defs/edge"}},"locations":{"type":"array","items":{"type":"object","required":["owner","path"],"additionalProperties":false,"properties":{"owner":{"$ref":"#/$defs/id"},"path":{"type":"string","minLength":1}}}},"placements":{"type":"array","items":{"$ref":"#/$defs/place"}},"standoff":{"type":"array","items":{"$ref":"#/$defs/standoff"}}},
  "if":{"properties":{"kind":{"const":"workspace"}}},
  "then":{"required":["placements","locations"],"properties":{"standoff":false}},
  "else":{"properties":{"placements":false,"locations":false},"required":["standoff"]},
  "$defs":{
    "id":{"type":"string","minLength":1},
    "n":{"type":"integer","minimum":0,"maximum":9007199254740991},
    "ref":{"type":"object","required":["owner","id"],"additionalProperties":false,"properties":{"owner":{"$ref":"#/$defs/id"},"id":{"$ref":"#/$defs/id"}}},
    "prop":{"type":"object","required":["id","type","value","meta"],"properties":{"id":{"$ref":"#/$defs/id"},"type":{"$ref":"#/$defs/id"},"value":true,"meta":{"type":"object"}}},
    "props":{"type":"array","items":{"$ref":"#/$defs/prop"}},
    "range":{"type":"object","required":["kind","start","end"],"additionalProperties":false,"properties":{"start":{"$ref":"#/$defs/n"},"end":{"$ref":"#/$defs/n"},"kind":{"const":"range"}}},
    "standoff":{"allOf":[{"$ref":"#/$defs/prop"},{"type":"object","required":["segments"],"properties":{"segments":{"type":"array","minItems":1,"items":{"$ref":"#/$defs/segment"}}}}]},
    "block":{"type":"object","required":["id","type","rev","data","properties"],"additionalProperties":false,"properties":{"id":{"$ref":"#/$defs/id"},"type":{"$ref":"#/$defs/id"},"rev":{"$ref":"#/$defs/n"},"data":{"type":"object"},"properties":{"$ref":"#/$defs/props"}},"if":{"properties":{"type":{"const":"core/text@1"}}},"then":{"properties":{"data":{"type":"object","required":["text"],"properties":{"text":{"type":"string"},"standoff":false}}}}},
    "edge":{"type":"object","required":["id","kind","role","subject","object","order"],"additionalProperties":false,"properties":{"id":{"$ref":"#/$defs/id"},"kind":{"enum":["owned","reference"]},"role":{"$ref":"#/$defs/id"},"subject":{"$ref":"#/$defs/id"},"object":{"$ref":"#/$defs/ref"},"order":{"$ref":"#/$defs/n"}}},
    "place":{"type":"object","required":["client","target","parent","via","overrides"],"additionalProperties":false,"properties":{"client":{"$ref":"#/$defs/id"},"target":{"$ref":"#/$defs/ref"},"parent":{"anyOf":[{"$ref":"#/$defs/id"},{"type":"null"}]},"via":{"$ref":"#/$defs/id"},"overrides":{"$ref":"#/$defs/props"},"bounds":{"type":"object","required":["x","y","width","height","z"],"additionalProperties":false,"properties":{"x":{"type":"number"},"y":{"type":"number"},"width":{"type":"number","exclusiveMinimum":0},"height":{"type":"number","exclusiveMinimum":0},"z":{"$ref":"#/$defs/n"}}}}},
    "point":{"type":"object","additionalProperties":false,"required":["kind","at","affinity"],"properties":{"kind":{"const":"point"},"at":{"$ref":"#/$defs/n"},"affinity":{"enum":["before","after"]}}},
    "segment":{"type":"object","additionalProperties":false,"required":["id","block","anchor"],"properties":{"id":{"$ref":"#/$defs/id"},"block":{"$ref":"#/$defs/id"},"anchor":{"oneOf":[{"$ref":"#/$defs/range"},{"$ref":"#/$defs/point"}]}}}
  }
}
```

**Semantic admission.** Reject duplicate JSON keys, nonrepresentable numbers and conflicting IDs. Require the expected root type and sole reachable ownership root, all local subjects, one incoming owned edge per nonroot, zero for the root, no owned cycles or cross-owner owned targets. Validate finite dimensions, unique ordering within each subject/role, unique client and locator keys, acyclic placement parents and unique bounds stacking within a spatial parent. Confirm each placement edge's source and target at its owner's available revision. A previously saved route into a missing/changed external Document becomes an unresolved occurrence, retaining both route and target. Local ownership corruption blocks publication. For each understood registered component validate schema, reciprocal roles, property applicability/group, range units and bounds. Require unique Document-wide Standoff IDs and Segment IDs, a single semantic owner per segment, same-Document text-capable targets and a nonempty segment list. Verify range start < end ≤ target scalar length or 0 ≤ point.at ≤ length. Restore Block buckets from these canonical records. Unknown semantic renderers can be absent while their qualified wire anchors remain inspectable. No per-Block descriptor copy belongs in Block.data. Save excludes ephemeral session/client layers, query results, line geometry, viewport placeholders and derived indexes. Preserve stable appearance order and exact JSON values, including opaque extension fields. Verify saves by semantic round-trip; whitespace and object key order are free.

**No recursive serialisation of references.** Emit owned records once using their owner membership. Emit references with scoped targets, retaining broken external links. No Cell, SPAN, SVG, geometry, browser selection, history, subscription, lock, file token or mount generation is a wire value. One Workspace may save placement changes while its Document is dirty. On restart it reopens the last saved Document generation. A referenced newly created Document needs a successful explicit first save and location binding before Workspace Save can promise recovery; otherwise return an unresolved-target warning and retain the reference.

## Repository operations and failure modes

1. Bind the Workspace path explicitly at launch or use the last user-selected path in local configuration. A standalone Document opens directly by filename. Resolve member IDs using owner ID → verified file binding → Block table. Prefer Workspace-relative locators, normalised under the chosen root. Permit external paths only through an explicit local file binding. A stored path is a hint. Check embedded identity on every fresh read. If missing, offer locate/retry, retain the reference and never silently choose an identically named file. A file with the same ID at two independently selected paths is ambiguous until the user selects the authoritative binding.
2. On explicit Save capture a consistent owner image, its history token, destination generation, revision and expected on-disk file token. Materialise all owned records at that capture or pin an immutable generation until encoding finishes. A later edit proceeds normally. Serialise saves per binding in request order so an older capture never overwrites a newer one. The owner serialises JSON only for manual save or an explicit export.
3. Repository.replace delegates to the storage port for the bound opaque key and expected token. In the local-folder adapter the writer creates a unique sibling temporary file on the same filesystem, writes and flushes all bytes, closes it, verifies the expected destination, then atomically replaces the opened filename and syncs the parent directory where supported. Use create-if-absent for a new destination. Use a single local writer/conditional replacement capability on supported storage. A token precheck followed by ordinary rename alone has a race against an uncooperative external writer. Surface that platform limitation at open/save; no guarantee of cross-process compare-and-swap follows from rename. Refuse a detected conflict and retain the dirty generation. Check uncertain results by reopening the target and comparing its captured identity and bytes before acknowledging or retrying.
4. Advance the saved token to the **captured** history state only after confirmed success for the same binding generation. Current edit after capture remains dirty. Failure or cancellation before replacement retains the old file and saved token. After a crash, open the complete old or new target. An abandoned temporary file is a recovery candidate only after validation and explicit selection. Filesystems without qualified replacement semantics need an explicitly supported adapter before claiming crash-safe Save there.
5. A newer envelope version or invalid graph opens in diagnostic/read-only recovery with source bytes intact. Support version migration by pure, version-specific decode to a staged graph and revalidation. Retain unrecognised records of a supported envelope verbatim as JSON values. If policy for an unknown Standoff is unavailable, decline splices whose boundary or semantic outcome could depend on that policy. An unqualified type may allow safe unrelated sibling edits and lossless resave. Reinstalling a compatible provider revalidates and reconstructs its binding.
6. The approved Chrysalis wire profile has its own discriminator and version. An earlier design example was never a released profile. This schema describes version 1. Unknown envelope versions are preserved for diagnostic recovery. A legacy Mutable or academic Codex file is outside this reader/writer's contract. Never overwrite it by implicit conversion. A future converter can create a new Chrysalis file explicitly.

## Restart witnesses

Open the example by Workspace path, move P1, change P4's size, type in t, save only D, quit after declining to keep Workspace changes. Reopen and compare the new text with the old placement. Repeat saving only W, then both in the opposite order. Test missing Document, stale route, unknown Standoff, disabled Block type, external modification, failed flush, crash before/after rename, and concurrent edit while saving. Assert one verified owner per ID, no duplicate content, correct dirty state and no automatic Markdown sidecar. [Sequences](sequences.md) · [qualification](experiments.md)

## Implemented I2 profile

**AS-IS · 8 December 2026.** Admission uses the version 1 schema above and validates graph identities, ordered relations, reciprocal Block roles and registered text/annotation policies before publishing a resident owner. A registered Block can validate its additional data at cold admission. Single nonempty range Properties are editable. Unknown Block or Standoff types, points, multi-segment Properties and external Document relations produce a diagnostic and leave the original bytes available for recovery. Supported records retain opaque JSON data, Property values, metadata and appearance order. Duplicate JSON fields and numbers that would lose precision on resave are refused. [Wire schema](../../chrysalis-i/application/profile.json) · [Document codec](../../chrysalis-i/application/document.mts)

New authored Property and Segment IDs use the strings `pN` and `sN` for their positive I1 handles. Reopening reserves those handles, including sparse IDs. Other valid strings receive free session handles in input order and retain their original wire strings. The writer allocates new handles above the restored maximum across both namespaces. The embedded owner revision survives restart. Undo history, saved-state tokens and occurrence selections start a fresh session. [Round-trip tests](../../chrysalis-i/test/i2.test.mjs)

The local host reserves one writer per folder and admits one connected desktop. It uses a SHA-256 content token, same-directory staging, file sync, exclusive creation or rename, and directory sync. When a replacement acknowledgment is uncertain, the SDK compares captured bytes with a fresh read. It can repeat that verification on the next explicit Save after a read failure. An identical read-back establishes verified content. A successful directory sync provides the stronger durability receipt. Uncooperative external writers can race the final comparison and rename. Qualification covers process interruption on local APFS. [Provider and restart evidence](../../chrysalis-i/I2.md)

**Foundation consolidation, 9 December 2026.** A file may contain a Document with no editable Block when the registered graph satisfies its role minima. Save captures the owner’s revision and checkpoint directly. Content and relationship edits carry their own runtime clocks. The current wire format stores a combined Block revision, so a cold load can establish a conservative revision floor without recovering a separate historical edit timeline. The captured bytes and the opaque provider token determine the outcome of an interrupted HTTP response. [Cold reconstruction](../../chrysalis-i/test/application-authority.test.mjs) · [Interrupted response](../../chrysalis-i/test/folder-transport.test.mjs)

## I5-A Standoff records

The schema 2 Document envelope gives each Standoff header an explicit semantic owner. The owner is either `{"kind":"document"}` or `{"kind":"block","block":"t"}`. The latter confines every segment to Block `t`. Both use the same header and segment records, public writer and owner checkpoint. The optional nonnegative `order` on a header or segment preserves its authored rank. An omitted rank uses array position. Equal ranks preserve the source array’s relative order across admission, capture, independent reads and history replay. A segment's `block` always names its current target. The file stores each header once, including value, metadata and opaque extension fields. Workspace files continue to use schema 1. [Wire grammar](../../chrysalis-i/application/profile.json)

A previously admitted schema 1 header denotes one Block-owned range. A schema 1 Document can continue to save in that generation while its authored records fit the historical single-range profile. A Document-owned header, an intentional point, a sparse authored rank or additional segments require schema 2 on capture. Once reopened from schema 2, saves retain that generation. If upgrading an older opaque header would collide with its new `owner` or `order` fields, the original colliding fields move under `legacyFields`, including any original value of that name. Original string IDs survive session handle allocation, segment movement and cold reconstruction. [Codec](../../chrysalis-i/application/standoff-codec.mts) · [Headless qualification](../../chrysalis-i/test/standoff-persistence.test.mjs)

## I5-B whole-Block descriptors and saved presentation context

The existing Mutable profile stores a Block's ordered direct descriptors in `blocks[].properties` and authored occurrence overrides in `placements[].overrides`. Each wire descriptor has a local ID, registered type, JSON value and metadata. Additional extension fields survive manual capture. A Document admits the registered subset against the target's capabilities. Capture merges surviving IDs into their original slots, drops removed known descriptors, preserves unknown records and appends new descriptors in authored order. A same-group replacement keeps its ID and slot. Newly installed providers are interpreted on fresh admission. An edit targeting a group newly claimed by a previously opaque slot requires reopening that Document before authoring. If a provider claims a competing slot after a valid edit, manual capture refuses before writing. Undo or removal can recover the preceding valid state. Workspace captures also verify group uniqueness against the current registry before replacing their own file. The combined wire Block revision covers edits to its descriptors, text and relationships. A disabled Document reader keeps the original payloads on save. [Codec](../../chrysalis-i/application/block-property-codec.mts) · [Document reconstruction](../../chrysalis-i/application/document.mts)

The Workspace owns each placement's overrides and uses its own revision, checkpoint and history. `changePlacementProperties(client, source, command, expectedRevision)` checks the actual source Block type through the live topology or a saved descriptor with the matching reference. Cold Workspace open can validate stored values and groups while an external source is offline. Binding verifies the remaining target eligibility. Local Window and Application types come from Workspace membership; a source reporting a different type refuses on read or edit. `subscribePlacementProperties` delivers only the designated placement's edits and replay, after the shell is coherent. Removing the placement withdraws its subscriptions. WindowRecord.documentClient identifies its default Document appearance. An explicitly authored source surface carries its own client ID. [Workspace API](../../chrysalis-i/application/resource-contracts.mts) · [Owner implementation](../../chrysalis-i/application/workspace.mts)

A host can build a private edition with `indexSavedBlocks(bytes, registry, writer)` and publish the namespace after the build succeeds. `retrieveSavedBlockDescriptor(reader, ref)` reads one row for any indexed Block. It returns type, original provider settings, source revision, direct descriptors and a distinct list of inheritable contributions from its saved owned parent. Contributor provenance includes the originating Property and Block when available. A structural provider can use a setting called `text` without acquiring text semantics. `retrieveAnnotatedBlock` adds whole or clipped lexical text and matching Standoff Segments for text-capable Blocks. The existing `indexSavedTextBlocks` entry point limits descriptor coverage to those Blocks. Both builders admit direct descriptors on structural ancestors and derive inherited context once during edition construction. Passing that context to the ordinary resolver allows a consumer to replace the visual parent or overlay its own occurrence policy without consulting a live Document. [Index and reader](../../chrysalis-i/application/block-index.mts) · [Resolution contract](../../chrysalis-i/sdk/block-properties.ts)

Each revision-pinned namespace derives its context from the same source bytes as its textual pages. An ancestor edit can affect multiple saved descendants, and a full rebuild constructs a new edition before publication. Older pinned snapshots retain their original values. A mixed set of row generations refuses. The current implementation writes this context in descriptors. Production incremental refresh, storage growth and mixed-workload performance remain part of the storage qualification obligation. [Independent qualification](../../chrysalis-i/test/block-property-persistence.test.mjs)

## Emergence I-A filesystem binding

The host now supplies the local Cabinet, external selection and Adoption boundary. The resolver captures a resident wire image explicitly for transfer. The ordinary conditional file adapter still owns generation validation, installation and Save acknowledgement. An external draft cannot save to its source. [Identity, failure and recovery policy](../../verification/emergence-ia/report.md)

## Glossary

- [Filesystem directory](../../ontology/glossary.md#term-folder) — A folder containing named filesystem entries.
- [Standoff](../../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Placement / occurrence](../../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
