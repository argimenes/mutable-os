# Ontogenesis II · Independent Block existence

**Submitted for independent acceptance · 15 December 2026.** Capabilities II is consolidated on `main` at `b08037c9615f005cb829d38aeb7dff6c870f9dcf` and tagged `capabilities-ii`. The tested Ontogenesis II executable is `a7bfcff5d44147b4b98af0955b00cc30ad753f71`. The Human Architect approved the RequirementsReading and the small qualification budget in the supplied commission. During inspection the Architect separately answered “Approve the scoped one-way transfer” to the question recorded in the reciprocal response. [Commission](commission.smp) · [Capabilities II acceptance](../capabilities-ii/acceptance.md) · [Semanticate response](review.smp)

## What the slice does

An ordinary stock `core/text@1` Block can be admitted from a typed JSON record with `owner: null`. `createIndependentBlock` gives the caller who holds the returned handle the independent writer's scoped editor and Block-owned Standoff API. The existing editor and Standoff writer plan replacements, validate anchors and publish coherent revisions. The fixture inserts a supplementary Unicode scalar inside a bold range and deletes text before it. It reads the expected text and adjusted scalar gaps through the native catalogue, without constructing a Document, Application, Workspace, presenter or Cell projection. [Independent SDK contract](../../chrysalis-i/sdk/independent-block.ts) · [Shared admission](../../chrysalis-i/core/graph.ts#L161) · [Bound editor](../../chrysalis-i/core/document.ts) · [Headless fixture](../../chrysalis-i/test/independent-block.test.mjs)

A trusted receiving `Runtime` can explicitly adopt the handle through `adoptIndependentBlock`. It checks the independent and receiving revisions, requires the same installed vocabulary, checks the target role and accepts a final receiving admission check. It refuses a Block ID already reserved by the recipient. On success the same node gains a receiving owner-qualified address with its original Block ID. Its typology, settings, authored Block Properties, text and Block-owned Standoff move into the receiving writer. The receipt pairs previous Property and segment handles with their receiving-session handles. Previously issued independent editor, subscription and Standoff access expire at commit, and the independent history is released. Receiving Undo and Redo retire and restore membership with the receiving editor and handles. The original authority stays retired. [Adoption contract](../../chrysalis-i/sdk/runtime.ts) · [Writer admission](../../chrysalis-i/core/graph.ts) · [Membership replay](../../chrysalis-i/core/structure.ts)

## Semantic delta and authority

| Decision | Evidence and consequence |
|---|---|
| **Introduced · independent existence** | The direct probe confirmed that stock Text's four declared incoming ownership roles each have a minimum of zero. The unmodified graph rejected null ownership during identity admission, then rejected a string-owner Text singleton during the ownership-root check. The same Text admitted and read correctly under an actual Document. The independent singleton path now checks its installed definition and genuine role minima without changing the owned forest rules. [Baseline probe](baseline.txt) · [Foundation role declaration](../../chrysalis-i/extensions/topology.ts#L27) · [Owned forest](../../chrysalis-i/core/graph.ts#L104) |
| **Introduced · one-way transfer** | The previous receiving assembly could stage a new node or an existing local node. Its Standoff seeds allocated receiving handles without a source correspondence. The separate receiving operation now stages the existing independent node as new to this Document's membership. A conflicting local Block ID is refused, while equal numeric mark handles across writers remain legal because the receiving writer allocates new handles. The final refusal case preserves both live writers and revisions. [Existing structural staging](../../chrysalis-i/core/structure.ts) · [Standoff preparation](../../chrysalis-i/core/standoff.ts) |
| **Preserved · one authoritative publication** | The independent writer's revision guard holds while the receiver prepares. The receiver stages roles, text and Standoff under its own revision. First installation seals the source before any receiving observer. Terminal source callbacks run after receiving publication. Normal preparation failure restores the independent node's unpublished staging state. An internal installation fault still uses the writer's existing sealing boundary. No prior source write grant follows the Block. [Writer revision and publication](../../chrysalis-i/core/document.ts) |
| **Preserved · presentation lifetime** | State I is typed JSON. State II is the live individual under its writer. State III would add a presentation with its own scope. Existing low-level `views.mount` borrows a runtime editor and retires only its occurrence. It still consumes the owned `Ref`/editor contract. Stock Edition mounts from a Document resource lease. Connecting a still-unowned Block to these presenters and observing multiple simultaneous presentations were outside the headless slice. No Document is manufactured to make that connection. [Views](../../chrysalis-i/html/views.ts#L273) · [Occurrence cleanup](../../chrysalis-i/html/views.ts#L350) · [Edition mount](../../chrysalis-i/extensions/edition.mts#L457) |

The authorisation boundary is possession of the explicit independent handle and, for adoption, an already trusted receiving runtime. The receiving post-transfer editor is acquired through that runtime. The independent handle can report the new address without lending the receiving writer. This adds no command to resident Application leases and grants no automatic agent or external access. A destination with a different registry instance, unknown type or ineligible role has no admission under this slice. Existing native documents retain their string-qualified addresses, formats, history and grants.

### Registry and writer state

The runtime owns the active qualified map and reservations. The independent factory initially holds one node and one writer whose Standoff scope is explicitly null. Its private acquisition table recognises issued handles and drops entries on transfer or disposal. There is no address lookup service for independent subjects. The receiving transaction installs the same node using the existing relationship/history preparation. It binds a new editor to the receiving authority and imports the prepared text and current Standoff through native validation. The new editor's lifetime is separate from the node's identity. Adoption work follows the one subject's text, properties and anchors, plus the affected destination relation and its ancestry. It introduces no discovery, subscription or traversal on ordinary typing. [Graph authority](../../chrysalis-i/core/graph.ts) · [State topology](../../atlas/data-structure-passports.md#chrysalis-state-topology)

**Source inspection.** The public ownership state is inspectable at the SDK boundary.

```ts
/** Current qualified address. Before transfer its domain owner is null. */
readonly reference: BlockAddress;
```

In the first-install callback the source retires through the actual independent acquisition.

```ts
source.commitAdoption(reference);
adopted = true;
```

The first breakpoint for an ordinary rejection is the receiver's ID/role/revision check or its final admission callback. Inspect the first-install hook for authority transfer and the receiving writer's installed publication before observing the returned receipt. At `a7bfcff5`, the new public admission and transfer operations name their targeted unit, carry explicit revision inputs where relevant and keep provider policies on the existing writer path. One-way retirement and receiving membership replay are inspectable at separate decision sites. The existing growth witness checks typing and Property work. Independent human source review is pending. [SDK declarations](../../chrysalis-i/sdk/independent-block.ts) · [Transfer decision](../../chrysalis-i/core/graph.ts) · [Executable evidence](candidate.tap)

## Qualification

Node 22.12.0. Both public fixtures were red on the accepted baseline because it lacked the independent factory. The direct graph probe isolated the earlier identity and ownership-root failures. The baseline TAP has trailing whitespace normalised. On the candidate the two new fixtures and nine existing checks passed. The existing witnesses cover type discovery, native package exports, owned admission, same-owner semantic editing and split, and bounded typing work. TypeScript and generated-register and semantic-reference checks passed. [Baseline TAP](baseline.tap) · [Candidate TAP](candidate.tap) · [Semantica scenarios](../../semantica/revisions/ontogenesis-ii.xml)

```sh
npm --prefix metamorphosis/chrysalis-i run check
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='ordinary independent|adoption admits|the semantic entry point|independent extension typologies|a root with no text|admission rejects ill-formed|cold admission checks restored|both ownership scopes use|protected final segment|typing and header publication|a split preserves shared' \
  metamorphosis/chrysalis-i/test/{independent-block,external,document-graph,semantic-authority,semantic-split}.test.mjs
python3 metamorphosis/semantica/generate_pilot.py --check
python3 metamorphosis/semantica/validate_pilot.py
```

**Green flag.** The approved transfer reuses one receiving structural publication and the existing text and Standoff machinery. The test distinguishes equal session-local marks without introducing a global address. **Boundary requiring separate authority.** Forwarding a retired writer or reconstituting an independent presenter through a surrogate owner would breach the approved model. No such violation was established in the candidate's sampled paths. A future unowned presentation adapter, residency integration, standalone persistence and broader identity or Graph projection work retain their own scopes. Save As remains in DW-015. The bounded qualification supplies no browser or performance timing result. [Deferred Work Register](../../semantica/deferred.md)

## Glossary

- [Ontogenesis](../../ontology/glossary.md#concept-ontogenesis) — Admission of a runtime individual from a typed description.
- [Block adoption](../../ontology/glossary.md#term-block-adoption) — Ownership transfer of the same individual to a receiving Document.
- [Hoisting](../../ontology/glossary.md#term-hoisting) — A host connects an already-admitted individual to a presentation.
- [Scalar gap](../../ontology/glossary.md#term-text-gap) — A boundary counted in Unicode scalars from one Block's own text start.
