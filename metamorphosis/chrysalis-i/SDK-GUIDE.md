# Using the Chrysalis SDK

For Desktop providers, use the public Application grant for resource acquisition, a captured command target for delayed addressed execution, and a scoped capability for operational cooperation. The hosting and resource specifications include lifetime policies, refusal cases and storage compatibility. [Desktop authority](../specifications/desktop-authority.md) · [Resource participation](../specifications/resource-route-ownership.md)


A Document owns its revision, history and authored content. A Block reference identifies a target within that owner. A mounted view supplies presentation and receives only the capabilities its host lends to it. An independently written semantic client can run with no DOM. An HTML provider can receive an editor that expires at unmount. [Public entry](index.ts) · [Independent provider test](test/external.test.mjs)

## Choose an entry point

| Package entry | Caller and contract |
|---|---|
| `@metamorphosis/chrysalis-i1` | A host creates a registry, admits a graph and owns its disposal. An independent headless consumer can use a narrower editor, Document authority, topology reader or Cell projection. |
| `/foundation` and `/topology` | Built-in providers install Block definitions through the same registry and navigation callbacks available to external providers. |
| `/navigation` | Resolves traversal within the presentation root through registered policies and topology reads. A policy nominates immediate children or delegates. The host decides actual focus. |
| `/html`, `/foundation/html` and `/topology/html` | Register and mount presentation providers. A provider's ViewPort scopes access to one occurrence. Use its onClose hook for locally owned resources. |
| `/application` | Acquire a Resource lease, discover command offerings and capture invocations. Providers contribute definitions, vocabulary, input modes or lookups. The Resource checks identity, epoch, revision and grants at dispatch. |
| `/folder` | Local storage adapter for explicit reads, creation and verified replacement. Manual save captures a content identity before I/O. |

The package export map is the supported import surface. The domain links below lead to the definitions that explain it. Implementation files in core, html and application can evolve independently of these imports. Historical proposals in the [extension specification](../specifications/chrysalis-i/sdk.md) identify additional contracts for later increments. [Export map](package.json) · [Import boundary tests](test/boundaries.test.mjs)

## Register and use a capability

```ts
import { createRegistry, createRuntime, createCellProjection } from '@metamorphosis/chrysalis-i1';
import { installFoundation, trialGraph, refs } from '@metamorphosis/chrysalis-i1/foundation';

const registry = createRegistry();
installFoundation(registry);
registry.install({
  annotations: [{ key: 'notes/source@1', label: 'Source', includeStart: false, includeEnd: false }],
});
const runtime = createRuntime(registry, trialGraph('A🌱B'));
const editor = runtime.editor(refs.text);
const owner = runtime.documentAuthority(refs.document);
const cells = createCellProjection(editor);
try {
  const end = editor.scalarAt(3); // UTF-16 gap after 🌱 maps to scalar gap 2.
  editor.dispatch({ kind: 'annotate', type: 'notes/source@1', start: 1, end }, owner.revision);
  const identity = cells.at(1); // First demand can materialise the containing page.
  owner.replay('undo', owner.revision);
  if (identity !== cells.at(1)) throw Error('Scalar occurrence unexpectedly changed');
} finally {
  cells.dispose();
  runtime.dispose();
}
```

This host owns the runtime. A tool operating through an application lease uses command discovery and a captured invocation so execution rechecks its grants. A discovered command can be unavailable or withdrawn before activation. A direct Editor is already an authority-bearing port. [Provider definitions](sdk/registration.ts) · [Command contracts](application/command-contracts.mts) · [Captured tool example](host/interaction-lab.mjs)

### Admit provider settings and edit a draft

A Block type can declare `validateData: settings => settings.language === 'grc'`. Creation and cold restoration pass the same deeply frozen JSON configuration. Return the same Boolean for equal configuration under the same provider version. A false result or exception refuses the Block before publication. A Text Block supplies its editable string in the admission record’s separate `text` field. The application maps that field to and from `data.text` on disk. A structural Block can use a setting named `text`.

A provider that previously inspected editable text in `validateData` must migrate its rule. The writer enforces well-formed Unicode and valid scalar gaps at edit admission. A completeness or spelling rule can report a diagnostic to its consumer while an empty draft remains editable and saveable. The present SDK offers no continuing provider-defined text invariant or diagnostic registration through this hook. A future hard rule needs an explicit owner, a bounded dependency set and a defined commitment point. [Validation contract](../verification/final-foundational-acceptance/validation.md)

Use `captureInvocation` for a separately presented tool. Supply the preparation signal to `invoke` when a lookup result can expire. Either source can cancel through the final synchronous grant, including while a structural plan is prepared. For direct Resource dispatch an optional callback can refuse during preparation. A platform AbortSignal expresses a lifetime that must survive the final grant. [Invocation qualification](../verification/final-foundational-acceptance/invocation.md)

## Mount a navigable edition

An Application using `mountEditionOccurrence` receives the default scholarly navigation composition. A custom HTML composition can supply `(graph, root) => navigatorFor(registry, graph, root)` to `createViews` and pass its scrolling element as `navigationScrollport` to `installFoundationViews`. The policy decides which neighbouring Block may receive focus. The native Text gateway decides whether the current shaped line has reached that boundary. The destination reuses its own measured geometry and native hit-testing to place the caret at the preferred horizontal CSS-pixel column. A caller omitting the scrollport keeps the established scalar-gap entry behaviour. [Edition composition](extensions/edition.mts) · [HTML text contracts](html/text-view.ts)

A presenter that mounts only part of a composite can register `port.navigation.gate((child, signal) => ...)`. Materialise the approved child before completing the gate, honour its signal, and register the child’s caret receiver through its own ViewPort. During an async reveal, new input or unmount cancels the pending transfer. The broker rechecks the live ownership path before delivering focus. Ordered role presenters can reuse the mounted role order through the solver’s lazy `following` operation. The ordinary foundation provider obtains this index automatically at structural reconciliation. [Existing gate example](extensions/topology-html.ts) · [Activation and cancellation](html/navigation.ts) · [Integrated witnesses](../verification/authority-coherence/flint.md)

## Records, authority and events

| Value | Meaning and lifetime |
|---|---|
| BlockReference | Owner and local ID, valid to persist. Resolution requires current membership. Reopening can produce a different resident object for the same reference. |
| GraphAdmissionRecord, BlockAdmissionRecord, RelationshipAdmissionRecord | Input to admission. Block types and endpoint rules validate membership. Settings are copied. Independently known content and relationship clocks may be supplied at or below the initial owner revision. Unknown clocks remain absent. Durable file envelopes have their own schema and compatibility floor. |
| RegistrationBatch, NavigationStep | A proposed set of type declarations, or an outcome returned to a navigation caller. Installed semantic types live for their registry's lifetime. Duplicate type keys reject atomically across both families. |
| Runtime, DocumentAuthority, Editor | A runtime manages graph residency. Its Document authority serves every active Block of that owner, including a root with no text. An editor addresses one active text-bearing Block. Reversible retirement suspends that editor until replay. Permanent retirement and disposal end subscriptions. |
| WriterPrimitive, Receipt, Delta | A revision-checked request, its synchronous outcome and a published Block change. A no-op can return an unchanged receipt. One owner commit can affect both relationships and a text Block. Block, structure and owner observers see installed state. Delta detail is available through the last synchronous owner observer, then expires. |
| PropertySegmentSnapshot | Numerical image of a particular nonempty Block-local, half-open scalar interval at one revision. Query the editor again by ID to resolve current bounds. Ordinary suffix movement is implied by the splice. Explicit exceptions carry reversible images. |
| RuntimeWork and Diagnostics | Snapshot of cumulative work and current retention gauges. Consult each field's charging point. Read them around the operation being qualified. |

Legacy type names Ref, Block, Graph, Edge, Batch, Step, Command, Mark and Work remain exported. The public materialiseCells spelling names the same factory as createCellProjection. Imports remain source-compatible. [Records](sdk/records.ts) · [Authority](sdk/runtime.ts) · [Editing and history](sdk/editing.ts) · [Diagnostics](sdk/diagnostics.ts)

## Choose coordinates and projection lifetime

Use `readCharacterStandoff(editor)` for ordinary annotation. Its count, character positions and legal gaps use default extended grapheme clusters measured from the current Block's start. Read a saved anchor through `readAnchor`, which can report an interior endpoint. To place or deliberately retarget a mark, pass a character range or point to `toScalarAnchor` and give the existing writer the view's revision. For a native gesture captured in source offsets, validate it with `requireCharacterAnchor`. Construct or reuse a view only when the operation needs it. [Character-facing contract](sdk/character-standoff.ts)

The native writer, exact compatibility paths and saved editions use `BlockScalarGap`. Both zero and the final gap are valid. A `BlockScalarIndex` addresses an existing scalar and excludes the final gap. `BlockUtf16Gap` describes a native offset. A supplementary scalar occupies two UTF-16 units. Converting the middle of a surrogate pair fails. Native selection stores anchor and moving head in order, including backward selections. Viewport hits enter in CSS pixels and the mounted surface resolves them to Block-local gaps. The SDK has no universal Document-wide text offset. [Coordinate types](sdk/text-coordinates.ts) · [Static oracle](test/semantic-sdk.compile.mts) · [Occurrence selection adapter](html/occurrence-selection.ts)

The type distinctions are erased at runtime. Existing raw numeric callers and arithmetic results still require an explicit choice of unit. Conversion and range admission validate the position against the current Block. Persist a semantic reference and a suitable revision when a delayed operation depends on these positions. [Buffer conversions](core/text-buffer.ts) · [Gap and interval qualification](test/delta.test.mjs)

A Cell identifies one scalar occurrence inside one projection. Independent projections have independent identities. A surviving scalar keeps its Cell across offset shifts. Undo of deleted text can produce the same value with a new Cell identity. Reading length allocates no Cells. A first index read may fill nearby slots from one bounded slice. A retained, reversibly retired editor rejects projection reads until it revives. Permanent writer closure, failed subscription or explicit disposal releases the directory. Thereafter length is zero and at returns undefined. When borrowing a mounted editor, call `port.onClose(cells.dispose)` so unmount releases the consumer-owned directory even if its writer remains resident. No persistent Cell ID or reverse-position index is part of this contract. [Cell contracts](sdk/cell-projection.ts) · [Projection implementation](core/cells.ts) · [Page allocation measurements](qualification/i1c/cell-compare.mjs)

## Provider ownership and withdrawal

| Provider | Discovery and activation | Conflict, replacement and release |
|---|---|---|
| Semantic type and navigation policy | Host installs definitions, a Block names its registered key, admission checks its type and bilateral role capabilities. The navigator uses the policy in scope. | Static within this registry. Create a fresh registry for different semantics. Unknown types fail admission. Live semantic provider replacement, opaque cold reopen and missing-provider recovery need an explicit compatibility policy in I5. |
| View and annotation style | Host registers a presenter or style by type. Mount supplies a scoped ViewPort. A headless editor needs no presenter. | Duplicate keys reject. Disposing an occurrence tears down DOM and borrowed port subscriptions. A separately constructed view registry can present the same authored resource differently. Current view registration has no per-provider uninstall. |
| Command, vocabulary and input mode | A descriptor supplies action and applicability. Discovery consults vocabulary. Dispatch resolves a versioned target, actor and current grant. A mode handles physical input in its own scope. | Versioned command/gesture registration and withdrawal apply to the installing handle. Closing a parent unwinds its nested frames. Revalidate at execution, including after async discovery. |
| Lookup | Register a keyed async provider, open a scope-bound session, choose a provider and publish detached rows with the request signal. | Withdrawal, supersession and scope closure invalidate the row. A nested menu releases its frame, DOM and action listeners on that signal. A new provider can reuse the same key with a fresh lifetime. |
| Cell projection | A consumer lends a bounded reader and subscription for one text Block. A renderer can use the structural CellProjection interface or work directly with text. | Disposal affects that projection alone. Canonical text and other projections survive. There is no global projection registry or durable Cell format. |

The bilateral tests exercise independent semantic and HTML providers, targeted command rejection, generic lookup substitution, withdrawal and retained menu actions. The headless compile excludes DOM and Node globals. [Public semantic tests](test/external.test.mjs) · [Headless compiler and import checks](test/boundaries.test.mjs) · [Application and lookup providers](test/i4.test.mjs) · [Nested lookup withdrawal](test/lookup-result-menu.test.mjs)

## Independent annotated results

A storage provider can explicitly build an immutable retrieval edition from saved Mutable JSON using `indexSavedTextBlocks`. A result consumer uses `retrieveAnnotatedBlock` with a Block reference and an optional half-open source interval, then `views.mountRetrieved` with its ordinary view registry. This supplies the original semantic headers, full source anchors and clipped text independently of a resident Document. [SDK example, storage contract and qualification](../verification/i5/independent-retrieval.md)

## Author a discontinuous Property

Given an active text Block `letter` and another named `note` in the same `resource`, this command makes one shared assertion. Install the annotation definition in the registry before acquiring the resource. Both target Blocks use local Unicode scalar gaps.

```ts
registry.install({ annotations: [{
  key: 'edition/reference@1', label: 'Reference', includeStart: false, includeEnd: false,
  anchorKinds: ['range', 'point'],
  validateValue: value => value !== null && typeof value === 'object' &&
    'person' in value && typeof value.person === 'string',
}] });

const semantics = resource.semantics;
const receipt = semantics.dispatch({
  kind: 'createProperty', type: 'edition/reference@1', owner: { kind: 'document' },
  value: { person: 'Ada' },
  segments: [
    { block: 'letter', anchor: { kind: 'range', start: 0, end: 3 } },
    { block: 'note', anchor: { kind: 'point', at: 0, affinity: 'after' } },
  ],
}, resource.revision);

const property = receipt.property;
semantics.dispatch({ kind: 'updateProperty', property, value: { person: 'Ada Lovelace' } },
  resource.revision);
const hit = semantics.query('note', { kind: 'at', at: 0 })[0];
semantics.dispatch({ kind: 'setAnchor', property, segment: hit.segment.id,
  block: 'letter', anchor: { kind: 'point', at: 3, affinity: 'before' } }, resource.revision);
```

Use `owner: { kind: 'block', block: 'letter' }` to confine all placements to that authored Block. A second occurrence of the same Block sees the same Property. The Document writer checks each affected target through the lease and records one reversible operation. The `headers(type)` query examines only registered-type membership. The `segment(id)` query resolves one extent and its shared header. Use `properties()` when a full authored inventory is required. An application save remains explicit.

The value predicate receives immutable JSON during creation, value replacement and cold admission. Endpoint movement and replay reuse the admitted value. Narrow `anchorKinds` to one shape for a type that admits only ranges or only points. The default admits both. [Provider qualification](test/semantic-policy.test.mjs)

The runtime option `semanticAuthoring: false` disables enriched admission and semantic writes. The historical editor's range commands remain available. [Public package examples](test/semantic-authority.test.mjs) · [Independent read-only results](../verification/i5/independent-retrieval.md)

## Whole-Block Properties

Install a versioned definition with `registry.install({blockProperties:[definition]})`. The definition supplies the group, eligible Block capabilities, permitted scopes, inheritance and a JSON validator. Supply an HTML effect through `views.registerBlockEffect` to interpret the same resolved value wherever the Block is presented. Return a disposer restoring the previous presentation. [Complete independent registration and retrieval example](qualification/i5b/reading-status.mjs)

Use `resource.changeBlockProperty(ref, {kind:'set', type:'core/heading@1', value:2}, resource.revision)` to author through a lease. `resource.blockProperties(ref)` returns the direct records. The stable descriptor ID can be passed to a remove command. A headless host can call `resolveBlockProperties` with the target, Block type, direct descriptors, applicable visual-parent winners and an optional occurrence. Read each winning contribution's provenance to identify the layer, source Block, descriptor and placement where available. [Public contracts](sdk/block-properties.ts)

Workspace hosts use `changePlacementProperties` and `subscribePlacementProperties` with the placement's client ID. The Workspace owns replay and explicit save of this durable override. A transient view can supply its own occurrence context to `mount` or `mountRetrieved`. The local desktop enables this capability by default. Set `CHRYSALIS_I5B_ENABLED=0` to disable it. Headless runtime and resolver construction accept `blockProperties: false`. [Workspace](application/workspace.mts) · [Actor-scoped authoring](application/lease.mts)

## Present a Standoff Segment

Install a semantic type in the semantic registry and its visual interpretation in the HTML view registry. A drawn provider receives the same `RenderSlice` for a live or independently retrieved occurrence. Its Segment uses full source coordinates. Its `coverage` uses the visible source interval. Each fragment supplies local geometry and its shared stroke lane. For clipped ranges, `startX` and `endX` appear only on fragments containing a true logical endpoint. A provider uses `drawing.path(key, d, colour)` or `drawing.label(key, at, text)` inside its callback. The runtime retains matching keys, removes omitted keys and withdraws all resources on retirement. For native weight or emphasis, register `{run: {fontWeight: 'bold'}}` or `{run: {fontStyle: 'italic'}}`. [Complete independent bracket](qualification/i5c/proof-bracket.mjs) · [Four foundation registrations](extensions/foundation-html.ts)

## Coordinate independent deferred reactions

A registered view has `port.frame`. A Text host can acquire the same scheduling environment in its `presentation` callback. Acquire a child scope for each independently removable consumer. Enqueue into Layout to change metrics, Measure to read layout, or Paint to draw. A geometry consumer can use the already measured fragments and skip its own native reads.

For two registries in the same Desktop, create one `const environments = createRenderingEnvironments()` from the public HTML package and pass `{ environments }` as the third argument to both `createViews` calls. Standalone registries still provision their own environment. The geometry port exposes `observeCurrent` for an initial mounted inventory followed by ordered changed rows and removals.

```ts
// Keep this standalone component's view of the mounted source current.
function observePassage(presentation: PresentationInspection, show: (notice: GeometryNotice) => void) {
  const component = presentation.frame.reactions();
  presentation.observeCurrent(component, show);
  return component.dispose;
}
```

A reset replaces the consumer’s inventory. Deltas name the preceding sequence and the same occurrence. A delayed Paint should recheck `presentation.slice(id)` before drawing. `requestCurrent(id)` asks for a recovery notice when physical repair is pending and the new rectangles may compare equal. `snapshot()` and `slice(id)` only read. A component that needs an arbitrary point or interval calls `requestFragments(component, {start, end}, changed)`. Supply half-open scalar gaps within the visible source Block. Its `read()` returns local boxes, `update(interval)` pins it to the current revision, and `release()` ends it. Its optional synchronous callback runs in Paint after installation. The readout exercises this case. [Minimap](qualification/i5c/minimap.mjs) · [Readout](qualification/i5c/source-readout.mjs)

Use `component.own(unsubscribe)` for owned subscriptions and disposable resources. A failed callback retires the same resources as ordinary disposal. Async acquisition can happen outside the phases. Before installing its result, check the owning lifetime and source revision, then offer a synchronous callback. A returned Promise or thenable is diagnosed. Detached work, raw DOM references and capabilities obtained elsewhere remain the caller’s responsibility.

Start the desktop with `npm run start:i2` in this package and open `/geometry-lab`. The registry option `semanticPresentation: false` and desktop setting `CHRYSALIS_I5C_ENABLED=0` disable the new semantic renderer bindings. The ordinary editor's text and existing Highlight presentation remain available. The lab uses an in-memory resource and captures its next saved edition only when requested.

## Application discovery, input and resource retirement

Build launcher controls from `ctx.discover()` and call `ctx.launch(description.key)` when the user chooses one. Use the host’s exact command target for work that spans an await. A browser Component gains input ownership through confirmed focus. Its Application may release its Window, continue headlessly and mount a ready replacement using the same context. For a scoped capability, prepare asynchronous work first and commit a visible write only while the supplied signal and resource revision permit it. [Desktop authority and delivery contract](../specifications/desktop-authority.md)

A resource-backed shell connects `abandonRoutes: resources.abandonRoutes` when constructing its host and binds the verifier with `resources.bindHost(host.authenticate)`. Delegate `resources.participants` to providers. A provider can consume the installed vocabulary, acquire and release a live resource, or abandon an admitted unresolved reference. The composition root retains installation and Cabinet administration. [Resource lifecycle and installation contract](../specifications/resource-route-ownership.md)

## Glossary

- [Document](../ontology/glossary.md#concept-document) — Owns the active revision, history and saved content identity.
- [Ref](../ontology/glossary.md#term-ref) — Qualifies a Block ID by its semantic owner.
- [Projection](../ontology/glossary.md#term-projection) — Is a consumer-owned representation of authoritative state.
- [Occurrence](../ontology/glossary.md#term-occurrence) — Is one mounted presentation with its own selection and lifetime.
- [Cell](../ontology/glossary.md#term-cell) — Identifies one scalar occurrence in one ephemeral projection.
- [Scalar gap](../ontology/glossary.md#term-text-gap) — Is a boundary between Unicode scalars within a Block.
- [UTF-16 gap](../ontology/glossary.md#term-utf16-unit) — Is a boundary measured in native code units.
- [Invocation](../ontology/glossary.md#term-invocation) — Carries a scoped, revision-checked command target.
