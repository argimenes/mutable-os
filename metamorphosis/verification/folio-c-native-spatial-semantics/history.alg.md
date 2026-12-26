# Native Spatial Semantics · what Folio III did

[Historical Semantica](history.xml) · [Report](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/FOLIO_III_SEMANTIC_READING_IMPLEMENTATION_REPORT.md#L23-L43) · [Existing study ledger](../folio-recovery-i/repertoire.md) · [Earlier frame analysis](../folio-spatial-fidelity-i/viewports.alg.md). Every historical link pins `0638e3e20d3d0059bd2e7da9347b388e75ccf68d`. These are observations. Nothing historical was built or run.

## H1 · From mounted text to actions

[Page adapter](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/ranges.mjs#L119-L183) · [pointer and key capture](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L795-L805) · [action dispatch](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L508-L549)

~~~algorithmica
on pointer-up or key-up in the Spread
  take browser range 0 only, require nonempty endpoints on one ink sheet
  for each intersecting ink occurrence in DOM order
    require frame → mounted native node, clip the selection to its ink
    measure UTF-16 prefix and selected length with DOM Ranges
    require both endpoints at complete grapheme gaps
    add frame scalar start to each local scalar prefix length
    take a versioned editor snapshot, merge only adjacent same-content pieces
  retain ordered ranges, visible selection string and first element as popup anchor
on action
  validate ranges again in cell coordinates or report failure
  Bind entity and Scry open the same dialog
  Highlight applies style/highlight to the selected group
  Gloss requires one resulting interval and an available draft
~~~

One sweep could cross Blocks and yield separate pieces. No arbitrary multi-selection capture or cross-page lasso follows from this. Visible wording could contain layout separators. Stored identities came from the snapshots. The historical adapter trusted frame mapping and DOM order more than a current reader should.

## H2 · Two searches and one explicit binding

[Scry and transport](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/scry.jsx#L20-L183) · [Create and Bind](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/scry.jsx#L185-L290) · [controls](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/scry.jsx#L295-L435)

1. Seed LerSession with original trimmed wording, ranges and revision. Keep the original quote while the query changes. Restart both debounced searches on query, field or match change, clearing prior choices. Abort stale work and dispose TextSearch on teardown.
2. Query the Vault endpoint by All, Name, Alias or Mention. Group evidence by ID. For Mention or All, also resolve current inventory ranges and compare their actual text. Separately search the Document for annotatable occurrences. Exact requests used whole words for text. The first Entity could be nominated. Check individual contexts or select all. Context opens a transient range preview. Focus alone could close without writing.
3. The input accepts literal punctuation. Outside it @ cycles field and * toggles match. F2 focuses input, Command/Control-period changes focus, arrows cycle candidates, Command/Control-A chooses matches and Enter on the dialog binds. Escape closes. Composition bypasses commands. Creation used a name-specific attempt ID and guarded late delivery. Creating an Entity and linking its text were separate effects.
4. Validate the original. Form groups from original plus checked matches. Deduplicate exact ordered content/start/end tuples. Skip a group when every range already matches that Entity exactly, converting inclusive legacy ends by adding one. Validate remaining groups. A single group used chooseEntity and several used linkedAnnotations.createBatch with a revision. Focus the Entity and close on success. Report errors in place. This exclusion does not establish today's stricter overlap rules. Nor did editing the query retarget the original.

## H3 · Logical counts, locations and removal

[Collector](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/entity-references/document-entities.ts#L24-L71) · [DocumentEntityList subscriptions](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/entity-references/document-entity-list.ts#L73-L169) · [sort and preview](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/entity-references/document-entity-list.ts#L231-L279) · [viewer inventory](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L257-L361) · [navigation and deletion](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L362-L475)

The list opened against the publication and closed with it. It subscribed to native changes, reused summaries and asked for names by ID, with fallback. Group active references by Entity. Count linked annotation IDs once, otherwise use content plus property ID or positional fallback. Block references could count without a text location. Validate ranges separately, retain node and placement, deduplicate range keys and convert inclusive ends. The Folio inspector exposed Name and Document Mentions, reversible sort with name and ID ties. Graph count was a separate list capability.

~~~algorithmica
on row or page Entity click → focus ID and clear active reference
group focused ranges by mentionId
  resolve live Property by content and propertyId for current start/end/version
  use sole whole frame directly or intersect current extents with frame lookup
  count each Mention once per distinct page it touches
on Previous or Next → cycle modulo group count
  activate identity, validate first range, reveal first matching frame
  use separate temporary navigation and focus decorations, centre after mount
  page departure clears navigation preview
on Remove reference
  look up the live first property again
  delete linked group by annotation ID or issue the local property delete command
~~~

No frame meant a Flint notice. A hidden reader could refuse navigation. These historical first-hit shortcuts and positional fallbacks cannot authorise a modern ambiguous deletion.

## H4 · Distribution and visible connections

[Initial states](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L224-L236) · [gallery](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L717-L791) · [spine, inspector, minimap and paths](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L812-L911) · [Spotlight](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.css#L248-L250)

Inspector and minimap started visible. Gallery, filtering, Spotlight and Threads started off. The spine used per-page counts. Up to eight gallery diagrams marked occupied frames and could filter pages with Mentions. The minimap located a reference approximately by the first relevant frame's relative top. Marks could coincide. Spotlight dimmed frames without a range path, so any decoration could affect its test. A complete spatial concertina remained future work despite [continuous-list controls](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/entity-references/document-entity-list.ts#L281-L317).

[Measurement](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/geometry.jsx#L28-L121) · [scheduling and lifetime](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/geometry.jsx#L122-L288) · [resolver](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/folio/threads.ts#L59-L129)

~~~algorithmica
register mounted frame and its invalidation lifetime
on dirty layout → schedule one frame, read current decorated fragments locally
  share slice and interval reads, retain relative boxes, publish after reads
on scroll when enabled → project valid cached fragments by current origin and zoom
when focused and inspector mounted
  take inspector rectangle and focus fragments identified historically by fill
  create transient native-semantic-binding links with occurrence keys
  for each eligible pair take first positive intersection with own clip and stage
  connect facing edge midpoints by a cubic path in stage CSS pixels
otherwise withdraw paths
on teardown → release observations, font and scroll listeners and frame entries
~~~

Historical code used the inspector rectangle and a specific fill to identify focus. Neither colour nor an inspector container proves an exact current Entity endpoint. The [contribution illustration](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/thread-fixture.html) and [report](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/FOLIO_III_SEMANTIC_READING_IMPLEMENTATION_REPORT.md#L35-L43) show a synthetic unverified attribution to an actual BERT passage. No retrieval, adjudication or durable source correspondence was demonstrated.

## H5 · Gloss

[Definition model](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/gloss/model.ts#L1-L4) · [spatial entry and resolution](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/gloss/controller.ts#L37-L100) · [commit](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/gloss/controller.ts#L124-L150) · [draft controls](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/gloss/controller.ts#L152-L224)

One validated range, owned editable node, view, anchor element and enabled Gloss mode admitted a draft. Raw wording could have a type prefix before a colon. Suggestions could consume Enter first. Otherwise unshifted Enter committed, Shift-Enter permitted newlines, Escape or Close cancelled, and composition suspended commands. Save warned that the draft was outside the Document. Commit rechecked ownership, range and previous definition. One repository action created a Document definition and local anchor linked by ID, with inclusive last scalar. Edits kept identity. Existing-definition tools could choose among overlapping Glosses and mark the definition deleted. A changed definition refused overwrite and left text available to copy. Unanchored definitions and [Entity association](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/gloss/controller.ts#L93-L123) exceeded the spatial create gesture.

For reading, [III imported the II renderer](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/viewer.jsx#L33-L50). Each [marked text run](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/leaves.jsx#L614-L631) carried the annotation ID. The title preferred an Entity name over the Gloss value where they coincided. The [amber ground and dotted edge](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/ii/viewer.css#L133-L136) identified the target. A visible marker alone did not guarantee that its explanation could be read on overlap. A later reader should offer explicit choice of explanation independently of colour and pointer hover.

## H6 · Evidence boundary

[Driver](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/verify.mjs#L161-L240) created a Gloss by Enter, looked for a marker, exercised Scry creation, single bind, Undo and batch. [Distribution and geometry assertions](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/verify.mjs#L317-L385) checked gallery size, alignment, swap, zoom, disabled scroll work and Flint anchors. [Recorded output](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/experiments/folio/iii/evidence/browser.json#L1-L25) reports 118 references, five visible Threads, zero transient writes in its observation and four Flint Gloss anchors. These are historical run values only. The driver began with a collapsed source. FR3 supersedes that default. General controller editing and deletion, every multi-Block action and arbitrary rendering fidelity cannot be inferred from this run.

## Glossary

[Scalar gaps](../../ontology/glossary.md#term-text-gap) count from a Block's start. [Threads](../../ontology/glossary.md#term-thread) connect eligible mounted endpoints. A [frame](../../ontology/glossary.md#term-layout-frame) is one placement.
