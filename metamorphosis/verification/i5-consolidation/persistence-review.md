# I5-B persistence and retrieval review

The saved Document stores only the direct ordered descriptors of each Block. A Document's writer admits known values and retains history for that Block. The application retains the original wire slots, including opaque types and extension fields. On manual capture it joins the installed descriptor by stable ID, preserving a replacement's original slot, metadata and extra fields. A structural Block records its own component revision even when it has no editor. The feature-off reader preserves the original arrays. [Document codec](../../chrysalis-i/application/document.mts) · [Wire merge](../../chrysalis-i/application/block-property-codec.mts)

## Compatibility finding

A separate trial opened a file with one unknown size descriptor, installed its provider, authored a new size through the live Resource, then saved and reopened. The original candidate wrote both descriptors, and the next open refused the conflicting group. The correction indexes the initially opaque types on each affected Block. The actor's final admission callback checks a set command against these types under the writer guard. Reopening binds the original descriptor and restores same-group replacement with its existing identity. A provider can also appear after an otherwise valid edit. Manual Document and Workspace capture now check group claims before replacing bytes. These capture checks read registration metadata and invoke no providers. Tests preserve the previous bytes after refusal and exercise recovery through Undo. [Lease admission](../../chrysalis-i/application/lease.mts) · [Compatibility witnesses](../../chrysalis-i/test/block-property-persistence.test.mjs)

## Saved presentation context

The builder validates direct Properties in owned-parent traversal order and gives each Block the inheritable winners of its saved parent. During presentation the ordinary resolver checks the target's capabilities and applies its own descriptors and occurrence overrides. Ancestor provenance retains the source Block and descriptor ID. Structural settings remain provider data even when named `text`. A descriptor-only lookup reads one row. The text and clipped-fragment exercises with 0 and 192 unrelated annotated siblings each read one descriptor and one text page. An old snapshot retained its original foreground after a new edition incorporated a changed ancestor. No live Document, editor, Cell, external source request or ancestor lookup participated in any of those reads. [Construction](../../chrysalis-i/application/saved-block-properties.mts) · [Reader and storage contracts](../../chrysalis-i/application/block-index.mts)

The host publishes a fresh immutable storage namespace after the full build. The current evidence measures read counts. It does not establish production build-memory limits, SQLite layout, incremental refresh costs or browser paint latency. A full refresh can rewrite every descendant's descriptor even when its own authored value is unchanged. [Storage follow-up](review.md)

## Workspace ownership and history

Each external placement owns its qualified target and its own override array. The shell caches its own Window and Application types with the structural placement index. An independent consumer reproduced an invalid Window override by supplying a matching ID and the type of a Text Block. The corrected path refuses disagreement with the owning shell on read and mutation, including after removal and restoration. An edit checks the actual source type, the registered occurrence scope, the expected Workspace revision and the eligible group. A new immutable override array updates one addressed placement and its Window projection. The shell submits its reversible image to the shared writer protocol. Only that placement's subscribers receive the committed revision. Removing a placement closes its subscriptions. A separate Document lease retains its previous revision and dirty state. The Workspace's explicit save acknowledges its own content token. Undo after a later override edit returns the shell to its acknowledged state. Cold reconstruction retains the opaque slots and the identified overriding descriptor. [Workspace](../../chrysalis-i/application/workspace.mts) · [Shell authority](../../chrysalis-i/core/workspace-authority.ts)

Structural Workspace commands already validate shell routes and derive Window records. Their replay captures changed slices of the shell collections and trims shared prefixes and suffixes. A structural batch can span intervening unchanged shell records. Formatting one placement bypasses that operation. The Workspace can check scope, type schema and exclusive groups for an offline external placement at cold open. It checks actual target applicability when the caller supplies the live source or its owner-qualified saved descriptor.

## Qualification

The 42 focused tests cover application restart, file binding, explicit save, full and clipped independent reads, equal Standoff ranks, unknown Block Property data, changed source revisions and Workspace history. From `metamorphosis/chrysalis-i`, run the command below with Node 22.12.0 and the locked dependencies. [TAP evidence](../../chrysalis-i/qualification/i5b/candidate/application-persistence.tap)

```sh
node --experimental-strip-types --test test/block-property-persistence.test.mjs test/independent-block-retrieval.test.mjs test/i2.test.mjs test/standoff-persistence.test.mjs
```

## Glossary

- [Block](../../ontology/glossary.md#concept-block) — the identifiable source of a direct whole-entity descriptor.
- [Placement](../../ontology/glossary.md#term-placement) — the independently authored appearance of a Block within a Workspace.
- [Content token](../../ontology/glossary.md#term-content-token) — the owner's history identity compared with a manual save checkpoint.
- [Wire record](../../ontology/glossary.md#term-wire-record) — a persistent source record carrying identity, value and opaque fields.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — measured operation costs as unrelated saved or live content grows.
