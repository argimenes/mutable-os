# I5-A consolidation and I5-B delivery

## A. I5-A correctness

Equal authored ranks exposed a dependency on numeric session handles. Saving enumerated headers in rank order, so the next admission could reserve different handles for the same opaque strings. The supplied I5-A Git snapshot reproduced the change on its first save/reopen. The corrected comparison orders headers by rank and then by position in the admitted Property sequence. Sibling Segments use their position in the admitted Segment sequence for equal ranks. This preserves the order encoded in historical arrays. A historical file whose order changed in an earlier save preserves the surviving saved sequence. [Failing witness](../../chrysalis-i/qualification/i5b/snapshot/order-witness.tap) · [Corrected witness](../../chrysalis-i/qualification/i5b/consolidated/order-witness.tap)

The catalogue retains these positions through header updates, extent transfers, retirement and inverse replay. Capture writes the ordered sequence. Cold postings carry the same precedence, and an old derived index requests reconstruction from the authoritative file. The regression compares live Block queries, whole-Block and fragment retrieval and repeated reopen cycles with mixed arbitrary and canonical IDs. [Regression](../../chrysalis-i/test/standoff-persistence.test.mjs) · [Index reader](../../chrysalis-i/application/block-index.mts)

## B. I5-A consolidation

The Document writer prepares changes, installs participant state, establishes revisions and history, and then publishes. The synchronous publication object owns all detail caches and releases them before terminal history callbacks. Only compound deliveries allocate an additional target map. The constructor binds checkpoint and authority ports independently. The catalogue owns private header, binding, type and membership indexes. Its structural planner can read a touched frozen binding and propose an additional extent. Its return path is an edit proposal admitted by the writer. [State passports](../../atlas/data-structure-passports.md) · [Independent review and caller trace](review.md)

Legacy Mark keys remain visible to the original local Editor queries, removal, inspector and highlight consumers. The compatibility allocator gives the initial extent the header handle and additional extents a disjoint local key. Public semantic commands identify Property and Segment explicitly. The inspector's numeric grouping is the remaining presentation dependency. The independent review records a migration path and a collision and replay witness. [Identity lifetimes](review.md#three-identity-lifetimes)

## C. I5-A qualification gate

The accepted foundation `c64c472f`, supplied I5-A Git snapshot `ad3940b2` and consolidated checkpoint `1dccf392` passed strict compilation and 125, 167 and 170 headless tests respectively. The frozen checkpoint passed the independent package consumer, I1–I4 browser journeys and the native rich-result journey. All 40 I1-D work rows matched. Paired dense annotation and application dispatch comparisons preserved deterministic work. The snapshot/checkpoint median dense edit cycle measured 13.86/13.62 μs. Flint typed and undid 12 characters, with snapshot/checkpoint synchronous medians of 7.4/6.3 ms. These timings describe the measured runs. Original evidence and both controls are retained separately. The named ZIP was unavailable for byte comparison. [Gate, reproducible commands and checksum manifests](qualification.md) · [Order witness](authored-order.md)

## D. I5-B architecture

A Block Property is an ordered descriptor with a persistent instance ID, versioned registered type and validated JSON value. Its owner supplies the scope. A structural Block can author a background without acquiring an editor. A Document lease authorises edits on the exact source Block, checks again after provider validation, and enters the Document writer at the expected revision. That writer installs a new direct image, records one reversible component and publishes only after its revision and history agree. H1 → H2 retains the descriptor ID, including through Undo, Redo and cold reopen. Workspace placement edits use a separately owned instance of the same writer. Each save captures only its owner's data. [Contracts](../../chrysalis-i/sdk/block-properties.ts) · [Persistence](../../specifications/chrysalis-i/persistence.md#i5-b-whole-block-descriptors-and-saved-presentation-context)

Resolution uses registered and host defaults, inheritable visual-parent contributions, intrinsic values such as heading metrics, entity descriptors, then permitted occurrence overrides. Each effective group identifies its winner and provenance. A mounted visual parent can supply occurrence-specific context. A standalone saved read carries the source Block's direct descriptors and the saved parent contributions separately. A host can supply a new occurrence context over that edition. One HTML effect implementation serves both live and detached views. The general saved descriptor query also serves structural Blocks, retaining provider settings and requiring one row. [Resolver](../../chrysalis-i/core/block-property-resolution.ts) · [Read contracts](../../chrysalis-i/sdk/retrieval.ts) · [Effect lifecycle](../../chrysalis-i/html/block-presentation.ts)

## E. Independent SDK consumer

The independent editorial consumer registers an inheritable reading status. The authoring call uses its actor's current revision. The full example also installs its disposable HTML effect, resolves a saved fragment with provenance, mounts it with the ordinary registered view and returns a release handle. It imports the public package and application entry points. [Executable consumer](../../chrysalis-i/qualification/i5b/reading-status.mjs)

```js
const type = 'scholar/reading-status@1';
registry.install({blockProperties: [{
  key: type, group: 'reading-status', appliesTo: ['visual.surface'],
  scopes: ['entity', 'occurrence'], inherit: true, invalidates: ['style'],
  validateValue: value => value === 'unreviewed' || value === 'reviewed',
}]});
resource.changeBlockProperty(ref, {kind: 'set', type, value: 'reviewed'}, resource.revision);

const saved = await retrieveAnnotatedBlock(reader, ref, {interval, expectedRevision});
if (saved) {
  const winners = resolveBlockProperties(registry, {
    target: ref, blockType: saved.type, entity: saved.blockProperties,
    inherited: saved.inheritedBlockProperties,
  });
  const statusOrigin = winners.find(winner => winner.type === type)?.provenance;
  const release = views.mountRetrieved(saved, surface);
  // The host can inspect statusOrigin while displayed and call release() on removal.
}
```

## F. I5-B qualification

**Final candidate.** Frozen source tree `e7ad2dc3a03b20bad8dd1e09ca839d61a935f983` passed strict compilation, 191/191 headless tests, the independent SDK consumer and the I1–I4 and rich-result Chrome journeys. All 40 historical edit-work rows matched. Paired dense and application runs matched the common deterministic counters against both the accepted foundation and consolidated I5-A. Consolidated A/B dense-cycle medians were 15.21/15.07 μs. The final Flint run measured synchronous/frame medians of 6.2/17.3 ms, restored the source, and recorded zero snapshots, status reads, background service requests and worker starts. [Raw comparison](../../chrysalis-i/qualification/i5b/candidate/comparison.json) · [Reproduction](qualification.md) · [158-source SHA-256 manifest](../../chrysalis-i/qualification/i5b/candidate/sources.sha256)

The headless authority tests compare all existing graph and editor counters for a local insertion with zero and 512 unrelated annotated Blocks. Both runs caused zero descriptor validator calls, descriptor notifications, graph lookups and semantic inventories. Separate mounted exercises use zero and 600 unrelated annotated Blocks. They check source updates, inherited and masked contributions, two independent occurrences, effect release and bounded saved fragment reads. The native Chrome journey checks accessible H2, computed typography and inherited colour beside native Standoff highlights. The desktop cold-restart journey checks that two Windows retain different computed foreground colours through Workspace route repair. [Authority tests](../../chrysalis-i/test/block-property-authority.test.mjs) · [Independent presentation](review.md) · [Desktop journey](../../chrysalis-i/test/i2-browser.mjs) · [Comparative gate](qualification.md)

The persistence exercises check known and opaque descriptors together, component revision stamps, undo across save, source and placement histories, validation before installation, refreshed saved editions, feature disablement and a structural Block with its own provider-defined text setting. [Persistence exercises](../../chrysalis-i/test/block-property-persistence.test.mjs)

Independent review reproduced three failure paths during qualification. A late provider registration could assign the same group to an opaque wire slot and a new descriptor. Admission now checks the affected wire scope after the actor grant, and capture checks for competing groups before storage replacement. Undo remains available after a refused save. A caller-supplied Window bounds getter could also interleave an override edit while the shell was preparing older placement data. Shell candidate preparation now runs under the owner's revision guard and reads each bounds field once. The Workspace also resolves the types of its own Window and Application Blocks from its local index. A supplied source claiming a different type refuses before the placement changes. [Storage review](persistence-review.md) · [Persistence and reentrancy regressions](../../chrysalis-i/test/block-property-persistence.test.mjs)

## G. Architectural leverage

The extension needed a registered value schema, a group, a precedence policy and an occurrence-owned effect. Source edits reused the existing revision guard, dirty checkpoint, journal, subscriber lifetime and manual save. Placement history reused the same writer through a narrow shell capability. The new reversible component carries its own install, restore, publication and retention charge. A simple text replacement still follows the existing buffer and endpoint path. Rich retrieval reused the keyed edition reader and ordinary registered views. The independent provider required no changes to the transaction, storage or HTML dispatch code. [Data structure passports](../../atlas/data-structure-passports.md) · [Workspace writer](../../chrysalis-i/core/workspace-authority.ts)

## H. Outstanding matters

- The qualified group policy admits one member per scope. Returning the winning provenance supports the inspection exercised here. Additional composition policies, a full trace of losing contributions or different heading metrics can be reviewed against a concrete consumer. The foundation's H1/H2 intrinsic metrics are 32/24 CSS px.
- The independently indexed ancestry is the saved source's owned ancestry. A mounted occurrence can contribute different visual ancestry and overrides. A new saved edition must refresh its derived context before readers switch to it. The builder's peak memory, storage amplification and incremental refresh remain open for scholarly workloads such as Hildegard.
- Block-owned Standoff split refusal remains an interim restriction. Registered transformation proposals and provenance belong to future structural work with I7. Persistent-to-live correspondence belongs to I5-D. Shared annotation geometry belongs to I5-C. Provider withdrawal and restoration belong to I5-E. [Boundary review](review.md)
- The implementation and evidence are submitted for independent review and human architectural assessment. [Qualification and reproduction](qualification.md)

## Glossary

- [Standoff Property](../../ontology/glossary.md#term-property) — authored meaning identified independently of its anchored extents.
- [Publication](../../ontology/glossary.md#term-publication) — synchronous observation of a coherent installed revision.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — an individual presentation of a source Block.
