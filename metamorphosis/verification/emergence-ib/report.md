# Emergence I-B · Mutable II Desktop

Mutable II opens a real Cabinet on a two-dimensional Desktop. Flint reads a January 1524 Michelangelo letter and a November 1515 Landucci diary through the same editor used for ordinary new Documents. LER follows authored references, Scry creates them, and Cardex manages the session's knowledge records. The accepted implementation baseline is `43c35271fe0301bef529bcae90a53dfd191e2d5c`. I-B is submitted for human review. [Application recovery inventory](recovery.md) · [Qualification and commands](qualification.md) · [Roadmap](../../specifications/chrysalis-i/roadmap.md)

## Run and use the Desktop

With Node 22.12 or compatible TypeScript-stripping Node, installed package dependencies and a current Chromium browser, run these commands from the repository root. The first installs the locked dependencies for this package. The second builds the normal application and prints a credential-bearing loopback URL. Open that exact URL. Each demonstration launch creates a new ordinary temporary Cabinet containing four writable copies. The source specimens stay in the review packet.

```sh
npm ci --prefix metamorphosis/chrysalis-i
npm --prefix metamorphosis/chrysalis-i run demo:mutable
```

Open **Michelangelo letter.ink** in Flint's Cabinet browser. Use **LER** to expand an entity and choose a mention. Hover a group to see its references, or enable **Same-entity Resonance** for direct passage exploration. **Minimap** follows the active reading pane. **New Window** opens the same Document with independent selection and wrapping. Use the corner to resize, and the title bar to move.

Select a phrase and press **Command-K** or **Control-K** to open Scry. The initial literal search keeps the directed selection. Use **Select all matches**, choose an entity using `@`, then **Link passages**. Undo removes the complete multi-segment annotation. Escape restores the source selection when its revision is still current. Open **Cabinet → Open demonstration Document** to try a newly created Cardex entity. The demo's two occurrences of “Florence” make collective linking easy to verify. **Cardex → Claims** exposes the original role qualifiers. A session-only record may be renamed, soft-deleted and restored.

For personal media, **Cabinet** opens a directory, initialises an existing folder with consent, creates a child Cabinet, reveals it in Finder or selects an external file. The macOS chooser runs on the host. Other hosts can supply explicit filesystem grants on the command line. Replace the example paths with selected local directories and files. `MUTABLE_PORT=0` chooses a free port. `CHRYSALIS_EMERGENCE_IB_ENABLED=0` disables the new entry point. The I2 Desktop has its existing `start:i2` entry point.

```sh
npm --prefix metamorphosis/chrysalis-i run start:mutable -- --cabinet /path/to/Cabinet --folder /path/to/ordinary-folder --external /path/to/source.ink
```

**Command-S / Control-S** saves the active native Document under its opened filename. **Copy to Cabinet** requires a new destination for an external or converted working copy. **Save Workspace** records tabs and layout. A Document Save also saves the arrangement. The browser remembers the selected Cabinet for the same local origin when the host grants it again. Opening that Cabinet also restores its saved arrangement. Only stored native references can be restored. A dirty-close prompt lets the reader keep editing. The host accepts one live browser session per launch.

## Reading and media compatibility

| Collection | I-A editable | I-B editable | Newly editable | Still protected |
|---|---:|---:|---:|---:|
| Landucci | 489 | 1,340 | 851 | 686 |
| Michelangelo | 50 | 71 | 21 | 165 |
| Other inventoried paths | 5 | 5 | 0 | 2,874 |

The census rechecked the SHA-256 of all 5,141 inventoried paths. Resolving whole-Block Properties admitted 872 historical Documents without losing an earlier admission. Among the secondary barriers, 229 paths next reached a TEI date, 102 a trait reference, 76 a *Standoff* font-size descriptor, and four a conflict between whole-Block page numbers. A frequency here counts the first refusal on a path. [Transitions](evidence/transitions.json) · [All refusal reasons and example paths](evidence/admission-summary.json) · [Per-file results](evidence/admission.jsonl.gz)

New Standoff authoring and conversion use versioned `mutable/` keys. The provider recognises the earlier `legacy/` keys on native files. Original Property identity, source type, payload, flags, order, affinities and half-open scalar anchors are retained. Rewriting only the type prefix in the I-A primary native witnesses produces the complete I-B native records, including all 407 Properties. The new whole-Block mappings cover page and manuscript line numbers, language, supported alignment, italics and validated CSS sizes. A preserved descriptor retains its original metadata and spelling. Bindings are direct to the source Text Block. Authored overrides take precedence over the edition defaults. Unqualified structures, units, retired entries and conflicting groups remain protected. [Converter](../../chrysalis-i/media/convert.mjs) · [Native vocabulary](../../chrysalis-i/media/vocabulary.mjs) · [Definitions and effects](../../chrysalis-i/media/scholarly.mjs) · [Executable comparison](../../chrysalis-i/test/emergence-ib.test.mjs)

| Witness | Text Blocks | Standoff Properties | Inspect |
|---|---:|---:|---|
| Michelangelo, January 1524 | 12 | 255 | [Source](specimens/michelangelo-primary/source.ink) · [Native](specimens/michelangelo-primary/native.ink) |
| Landucci, 30 November 1515 | 199 | 152 | [Source](specimens/landucci-primary/source.ink) · [Native](specimens/landucci-primary/native.ink) |
| Michelangelo, June 1508 note | 1 | 18 | [New admission and provenance](specimens/michelangelo-expanded/conversion.json) · [Native](specimens/michelangelo-expanded/native.ink) |
| Landucci, 1 May 1478 | 1 | 12 | [New admission and provenance](specimens/landucci-expanded/conversion.json) · [Native](specimens/landucci-expanded/native.ink) |

Four reference types receive independent colours and overlap lanes. Bold and italic use native shaping. Superscript raises the native run. A point hyphen adds a presentation glyph. Whole-Block page and line numbers receive edition labels. Some Standoff language, uppercase, manuscript and pagination conventions still require editorial interpretation. Images retain their locator and caption. Flint reports partial fidelity. Opening a protected resource gives a refusal reason while preserving its bytes. The converter's diagnostic list also serves headless hosts, which can install a different set of visual providers. [Historical style definitions](../../../src/library/original/tags/style.js) · [Semantic providers](../../chrysalis-i/mutable/ink.mjs)

## Cabinet and persistence

The browser owns the editable resident, writer, history and synchronous input. Each native tab holds an application lease from the Cabinet's resolver. Several occurrences of a binding share this writer. The filesystem host supplies selected bytes, enumeration, conditional storage and verified publication. It checks selected directory and marker identity, accepts only scoped grants, and revokes each activation's route on close. Accepted file work retains its original root through browser disconnect. Reconnecting starts a new browser session. The wire gate permits only the two named Workspace system files and validated Cabinet-relative media bindings. [File service](../../chrysalis-i/mutable/cabinet-service.mjs) · [Local server](../../chrysalis-i/mutable/server.mjs) · [Browser composition](../../chrysalis-i/mutable/app.mjs)

Participating writers reserve the destination's direct parent on this machine before comparing the generation and hold it through atomic installation and directory acknowledgement. The reservation uses an exclusive loopback listener keyed by parent device and inode. Directory scope covers filesystem-specific filename aliases. Concurrent sibling saves can require a retry. A collision in the finite port space or another listener can also refuse an operation. The OS releases the reservation when a process dies. The content digest detects changes visible at comparison. External applications and writers on another machine do not participate in this protocol. Identical bytes have identical tokens. Physical power loss and network volumes need separate qualification. [Reservation](../../chrysalis-i/host/write-reservation.mjs) · [Independent control and failure analysis](evidence/independent-storage-review.md) · [Final directory-scoped rerun](evidence/final-storage.json)

Adoption captures the draft through its resolver, explicitly selects any local dependencies, journals their hashes and installs a new native image with exclusive creation. It verifies the completed bytes before replacing the draft tab. An existing direct, singly linked asset with matching bytes can be reused. Different bytes or a pending linked publication refuse reuse. Rollback removes only names still referring to that receipt's staged inode. An interrupted acknowledgement requires verification. Conflicting native filenames keep the draft editable. Manual saves, Adoption and explicit Workspace writes are the only paths that persist authored content or layout. [Publication and recovery](../../chrysalis-i/host/cabinet-adoption.mjs) · [Asset regression](evidence/application.tap)

Each stored tab has its own SDK Workspace route with unique placement depth. A separate Desktop resource groups routes in physical panes and retains the active tab, pane stacking and scroll position. At restart each restored filename must still identify its recorded Document owner. Temporary selections, open queries, CSS animations and geometry caches expire. Workspace and Desktop metadata are individually conditional files. A crash between those two writes can leave an earlier grouping alongside newer routes. [Independent restart screenshot](evidence/independent-desktop-restart.png)

## Knowledge Service and extension cost

One in-memory service exposes asynchronous `resolve`, paged `search` and scoped `observe` to readers. Cardex additionally gets mutation authority. Queries return detached records. The local fixture contains 116 entities, 28 relationships and 20 claims with 24 role qualifiers. It was selected from the sibling `codex-data/graph` exports. Entity rows retain original GUIDs and available names and types. Relationship names/endpoints come from meta-relation records, types and agent edges. Claim roles come from `acted_in_claim`. Some genuine upstream rows are named “Test”. Missing names, aliases, historical descriptions or links remain unknown. Local mention counts come from the open Document. They do not estimate graph-wide frequency. [Fixture with provenance](../../chrysalis-i/mutable/knowledge-fixture.json) · [Service](../../chrysalis-i/mutable/knowledge.mjs)

Edits to fixture records last for the live Desktop session. New records receive session-scoped identifiers. A real Document can refer to an existing historical identifier, including one the fixture cannot resolve. New temporary targets can be bound only in the unsavable demonstration Document. Renaming a record preserves its identity and publishes its kind and ID. A future persistent implementation can supply the same read contract, stable IDs and change feed. It will also need durable write outcomes before the frontend can promise persistence. [Cross-application evidence](evidence/reading.json) · [Cardex claim](evidence/cardex-claim.png)

| Consumer | Reused capability | Added code and cost |
|---|---|---|
| Desktop and Flint | Workspace routes, application sessions, resolver leases, input gateway, native editing and history | Local Cabinet transport, grouped physical panes, file browser and restoration glue. The shell carries most of the new lifecycle complexity. |
| LER | Type-indexed headers, segment lookup, editor deltas | A membership index per open instrument and batched knowledge resolution. Pure offset rebasing performs zero header/property reads in the bounded-work check. |
| Minimap | I5-C observation, shared frame scope and independently retained paths | The existing diagram now has a public package entry. The text presentation callback supplies its Block identity. A scroll measurement updates one viewport indicator. |
| Scry | Captured invocation, cancellable lookup registrations, input routing, temporary highlights, leased semantic operations | Literal passage, entity and command registrations. One native multi-segment Property supplies collective Undo and Redo. |
| Cardex | Shared knowledge reader and scoped notifications | A temporary administration view, forms and pagination. The optional Document inspector consumes a source summary on request. |
| Ink and editorial styles | Shared occurrence geometry, overlap allocation and native run projection | An optional retained low/high ink pair on the drawing port, plus a superscript run option. The renderer computes fragment timing when geometry changes. CSS interpolates it. |

Examples from the application show the boundaries. A query session owns cancellation. The authoring call checks its captured revision. Minimap subscribes to the same presentation the edition has already measured.

```js
const lookup = providers.session(signal);
lookup.search(key, query, publish, report);
view.lease.semantics.dispatch(propertyCreation, capturedRevision);
const diagram = mountAnnotationMinimap(presentation, svg);
```

The editor's authoritative core required no modification. Presentation and host changes are concentrated in named contracts. The shell still coordinates focus, root changes, two persistence resources and last-client decisions. Those interactions produced two reproducible defects during review, both now covered by the independent browser journey. [Review findings](evidence/independent-desktop-review.md) · [Contracts and bounded work](qualification.md)

## Glossary

- [Cabinet](../../ontology/glossary.md#concept-cabinet) — ordinary selected filesystem directory containing media and a private system directory.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — mounted presentation with its own selection and geometry.
- [Segment](../../ontology/glossary.md#term-segment) — identified, Block-local extent of one semantic Property.
