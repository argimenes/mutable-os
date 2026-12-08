---
id: CHR-I-F
model: TO-BE
status: proposed-for-review
---
# F · Filesystem persistence and restart

The proposed Chrysalis profile of Mutable JSON stores Blocks and edges as flat collections. The owner root determines what belongs in the file. A Workspace may contain two Windows onto one Document and saves no copy of its text. Explicit Document Save captures every owned Block even if its clients are closed.

## Two files from the same session

The short IDs are distinct within their declared scopes. The folder contains the Workspace and a Document at `Letters/folio.ink`. Reopen either independently. The Workspace's root provides the implicit parent for P1. The Document's owned content role is the route to P4. Bounds describe the spatial Window. Other placements use host layout.

```json
{
  "format": "mutable.chrysalis", "schema": 1, "kind": "document",
  "owner": "D", "root": "doc", "rev": 12,
  "blocks": [
    {"id":"doc","type":"core/document@1","rev":2,"data":{},"properties":[]},
    {"id":"t","type":"core/text@1","rev":7,
     "data":{"text":"abcde","standoff":[
       {"id":"R","type":"core/underline-red@1","value":true,"meta":{},"range":{"start":1,"end":3}},
       {"id":"B","type":"core/underline-blue@1","value":true,"meta":{},"range":{"start":2,"end":4}},
       {"id":"I","type":"core/italic@1","value":true,"meta":{},"range":{"start":0,"end":5}}
     ]},"properties":[{"id":"h","type":"core/heading@1","value":1,"meta":{}}]}
  ],
  "relations":[{"id":"e1","kind":"owned","role":"core/content@1","subject":"doc","object":{"owner":"D","id":"t"},"order":0}]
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

The following single schema specifies both envelopes. The discriminator selects the Document or Workspace profile. All offsets in schema 1 are Unicode scalars and half-open. The text data grammar and Property value/metadata schemas are selected by type. JSON Schema checks structure; the second admission pass enforces identity, ownership, ranges, file binding and type-specific invariants.

```json
{
  "$schema":"https://json-schema.org/draft/2020-12/schema",
  "type":"object","additionalProperties":false,
  "required":["format","schema","kind","owner","root","rev","blocks","relations"],
  "properties":{
    "format":{"const":"mutable.chrysalis"},"schema":{"const":1},
    "kind":{"enum":["workspace","document"]},"owner":{"$ref":"#/$defs/id"},"root":{"$ref":"#/$defs/id"},
    "rev":{"$ref":"#/$defs/n"},"blocks":{"type":"array","minItems":1,"items":{"$ref":"#/$defs/block"}},
    "relations":{"type":"array","items":{"$ref":"#/$defs/edge"}},
    "locations":{"type":"array","items":{"type":"object","required":["owner","path"],"additionalProperties":false,
      "properties":{"owner":{"$ref":"#/$defs/id"},"path":{"type":"string","minLength":1}}}},
    "placements":{"type":"array","items":{"$ref":"#/$defs/place"}}
  },
  "if":{"properties":{"kind":{"const":"workspace"}}},
  "then":{"required":["placements","locations"]},
  "else":{"properties":{"placements":false,"locations":false}},
  "$defs":{
    "id":{"type":"string","minLength":1},
    "n":{"type":"integer","minimum":0,"maximum":9007199254740991},
    "ref":{"type":"object","required":["owner","id"],"additionalProperties":false,
      "properties":{"owner":{"$ref":"#/$defs/id"},"id":{"$ref":"#/$defs/id"}}},
    "prop":{"type":"object","required":["id","type","value","meta"],
      "properties":{"id":{"$ref":"#/$defs/id"},"type":{"$ref":"#/$defs/id"},"value":true,"meta":{"type":"object"}}},
    "props":{"type":"array","items":{"$ref":"#/$defs/prop"}},
    "range":{"type":"object","required":["start","end"],"additionalProperties":false,
      "properties":{"start":{"$ref":"#/$defs/n"},"end":{"$ref":"#/$defs/n"}}},
    "standoff":{"allOf":[{"$ref":"#/$defs/prop"},{"type":"object","required":["range"],"properties":{"range":{"$ref":"#/$defs/range"}}}]},
    "block":{"type":"object","required":["id","type","rev","data","properties"],"additionalProperties":false,
      "properties":{"id":{"$ref":"#/$defs/id"},"type":{"$ref":"#/$defs/id"},"rev":{"$ref":"#/$defs/n"},"data":{"type":"object"},"properties":{"$ref":"#/$defs/props"}},
      "if":{"properties":{"type":{"const":"core/text@1"}}},"then":{"properties":{"data":{"type":"object","required":["text","standoff"],"properties":{"text":{"type":"string"},"standoff":{"type":"array","items":{"$ref":"#/$defs/standoff"}}}}}}},
    "edge":{"type":"object","required":["id","kind","role","subject","object","order"],"additionalProperties":false,
      "properties":{"id":{"$ref":"#/$defs/id"},"kind":{"enum":["owned","reference"]},"role":{"$ref":"#/$defs/id"},"subject":{"$ref":"#/$defs/id"},"object":{"$ref":"#/$defs/ref"},"order":{"$ref":"#/$defs/n"}}},
    "place":{"type":"object","required":["client","target","parent","via","overrides"],"additionalProperties":false,
      "properties":{"client":{"$ref":"#/$defs/id"},"target":{"$ref":"#/$defs/ref"},"parent":{"anyOf":[{"$ref":"#/$defs/id"},{"type":"null"}]},"via":{"$ref":"#/$defs/id"},"overrides":{"$ref":"#/$defs/props"},
      "bounds":{"type":"object","required":["x","y","width","height","z"],"additionalProperties":false,
        "properties":{"x":{"type":"number"},"y":{"type":"number"},"width":{"type":"number","exclusiveMinimum":0},"height":{"type":"number","exclusiveMinimum":0},"z":{"$ref":"#/$defs/n"}}}}}
  }
}
```

**Semantic admission.** Reject duplicate JSON keys, nonrepresentable numbers and conflicting IDs. Require the expected root type and sole reachable ownership root, all local subjects, one incoming owned edge per nonroot, zero for the root, no owned cycles or cross-owner owned targets. Validate finite dimensions, unique ordering within each subject/role, unique client and locator keys, acyclic placement parents and unique bounds stacking within a spatial parent. Confirm each placement edge's source and target at its owner's available revision. A previously saved route into a missing/changed external Document becomes an unresolved occurrence, retaining both route and target. Local ownership corruption blocks publication. For each understood family validate schema, reciprocal roles, property applicability/group, range units and bounds. Preserve stable appearance order and exact JSON values, including opaque extension fields. Verify saves by semantic round-trip; whitespace and object key order are free.

**No recursive serialisation of references.** Emit owned records once using their owner membership. Emit references with scoped targets, retaining broken external links. No Cell, SPAN, SVG, geometry, browser selection, history, subscription, lock, file token or mount generation is a wire value. One Workspace may save placement changes while its Document is dirty. On restart it reopens the last saved Document generation. A referenced newly created Document needs a successful explicit first save and location binding before Workspace Save can promise recovery; otherwise return an unresolved-target warning and retain the reference.

## Repository operations and failure modes

1. Bind the Workspace path explicitly at launch or use the last user-selected path in local configuration. A standalone Document opens directly by filename. Resolve member IDs using owner ID → verified file binding → Block table. Prefer Workspace-relative locators, normalised under the chosen root. Permit external paths only through an explicit local file binding. A stored path is a hint. Check embedded identity on every fresh read. If missing, offer locate/retry, retain the reference and never silently choose an identically named file. A file with the same ID at two independently selected paths is ambiguous until the user selects the authoritative binding.
2. On explicit Save capture a consistent owner image, its history token, destination generation, revision and expected on-disk file token. Materialise all owned records at that capture or pin an immutable generation until encoding finishes. A later edit proceeds normally. Serialise saves per binding in request order so an older capture never overwrites a newer one. The owner serialises JSON only for manual save or an explicit export.
3. The writer creates a unique sibling temporary file on the same filesystem, writes and flushes all bytes, closes it, verifies the expected destination, then atomically replaces the opened filename and syncs the parent directory where supported. Use create-if-absent for a new destination. Use a single local writer/conditional replacement capability on supported storage. A token precheck followed by ordinary rename alone has a race against an uncooperative external writer. Surface that platform limitation at open/save; no guarantee of cross-process compare-and-swap follows from rename. Refuse a detected conflict and retain the dirty generation. Check uncertain results by reopening the target and comparing its captured identity and bytes before acknowledging or retrying.
4. Advance the saved token to the **captured** history state only after confirmed success for the same binding generation. Current edit after capture remains dirty. Failure or cancellation before replacement retains the old file and saved token. After a crash, open the complete old or new target. An abandoned temporary file is a recovery candidate only after validation and explicit selection. Filesystems without qualified replacement semantics need an explicitly supported adapter before claiming crash-safe Save there.
5. A newer envelope version or invalid graph opens in diagnostic/read-only recovery with source bytes intact. Support version migration by pure, version-specific decode to a staged graph and revalidation. Retain unrecognised records of a supported envelope verbatim as JSON values. If policy for an unknown Standoff is unavailable, decline splices whose boundary or semantic outcome could depend on that policy. An unqualified type may allow safe unrelated sibling edits and lossless resave. Reinstalling a compatible provider revalidates and reconstructs its binding.
6. Current Mutable JSON and the proposed profile have different field grammars. Detect the outer format before decoding. Never overwrite an existing Mutable file with this proposed profile as a side effect of open. For an existing format, same-filename editable Save requires a qualified lossless reader **and writer for that format**, including UTF-16 versus scalar and inclusive endpoint conversion where the source declares them. Otherwise offer read-only/diagnostic access and explicit conversion to a new file. The first Chrysalis acceptance fixture starts in its own profile. Native interoperability and the preferred long-term envelope are decisions for review. [Current native encoder](../../../src/persistence/native-resource.ts) · [Compatibility recogniser](../../../src/persistence/compatible-document.ts)

## Restart witnesses

Open the example by Workspace path, move P1, change P4's size, type in t, save only D, quit after declining to keep Workspace changes. Reopen and compare the new text with the old placement. Repeat saving only W, then both in the opposite order. Test missing Document, stale route, unknown Standoff, disabled Block type, external modification, failed flush, crash before/after rename, and concurrent edit while saving. Assert one verified owner per ID, no duplicate content, correct dirty state and no automatic Markdown sidecar. [Sequences](sequences.md) · [qualification](experiments.md)
