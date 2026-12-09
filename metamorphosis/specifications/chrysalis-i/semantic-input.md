---
id: CHR-I-SEMANTIC-INPUT
model: TO-BE
status: contract-only-implementation-deferred
---
# SemanticInput

SemanticInput lets a host edit one expression as plain or annotated text. For example, a name field can preserve “Leonardo di ser Piero da Vinci” exactly as entered while a name analyser suggests a patronymic on “di ser Piero”. Accepting the suggestion authors one Standoff Property. Submitting the form gives the host the expression and its accepted annotations. Only the host decides whether to create or update a person.

## Architectural assessment

| Review question | Existing Chrysalis contract | Smallest refinement for CI-F33 |
|---|---|---|
| Can a Document live in memory? | DOC owns text, Standoff records, revisions and history. The persistent construction path asks for a destination and pins dirty owners. [Services](services.md) | Give the host a private lease on an in-memory DOC with one owned TEXT. Storage binding, resolver discovery, Document manager registration and saved-state pins apply only to hosts that use persistence. |
| Can the editor mount directly? | OCC observes a Block and reconciles deltas. APPSESSION can already take a supplied surface, but the described launch path acquires the Document through an Application. [Types and lifetimes](types.md) | Accept a pinned TEXT target, a surface and its input context directly. A form provides focus and lifetime without constructing Workspace, Window, Application Block or application session. |
| Can services attach to one editor? | Command dispatch, queries, subscriptions and layer leases already have bounded targets. [Command gate](transactions.md) · [Layers](sdk.md) | Give each attachment a restricted view of those ports, an attachment generation and a cancellation signal. |
| Can a host constrain annotations? | Registered types validate their values. The command gate admits mutations and the layer port checks its source. [Three SDKs](sdk.md) | Intersect these checks with the field profile on every ingress, including service commands and paste. Scope presentation capabilities separately. |
| Does compact presentation require new editor logic? | TEXT supplies the semantic engine. OCC supplies Cells, logical selection, glyphs, geometry and frame cadence. INPUT routes editing, clipboard and IME. [Rendering](algorithms.md) | Select compact chrome and line, overflow and key policies at the mount. Initialise optional capabilities when demanded. |
| Can the host extract a value? | Standoff headers and ordered segments have an existing wire vocabulary. [Wire types](types.md) | Project one canonical string and its authored Properties, with the field as the implicit segment target. |
| Can everything be released? | Client and layer disposal, cancellation and epoch checks already exist. [Text Layers](text-layers.md) | Tie private owner, service leases and mount to host lifetime. Distinguish detaching the surface from destroying the field. |
| Can full and compact editors use one service? | The same logical queries and registered operations work headlessly or with clients. | Bind both hosts to the same capability-scoped port. Qualify one unchanged autocomplete service in both. |

## Host interface and value

Proposed TypeScript pseudocode. The ordinary component selects plain text by default. A host can use `<SemanticInput placeholder="Title" value={title()} onChange={setTitle} />` with no registrations. Annotated mode returns an immutable field value.

```ts
type FieldProperty = PropertyValue & {
  segments: readonly Pick<Segment, "id" | "anchor">[]
}
type AnnotatedValue = { text: string; annotations: readonly FieldProperty[] }
type FieldValue = string | AnnotatedValue
type FieldBinding<V> = { value: V; at?: Version; defaultValue?: never } |
                       { defaultValue?: V; value?: never }
type FieldProps<V extends FieldValue> = FieldBinding<V> & {
  placeholder?: string
  label?: string
  multiline?: boolean
  readOnly?: boolean
  disabled?: boolean
  profile?: FieldProfile
  services?: readonly TextEditorService[]
  onChange?(value: V, at: Version): void
  onEdit?(delta: BlockDelta, at: Version): void
  onCommit?(value: V, reason: CommitReason, at: Version): void
}
interface FieldHandle<V extends FieldValue> {
  read(): V
  replace(value: V, expected: Version): Result<Version>
  reset(value: V): Result<Version>
  commit(reason: CommitReason): Result<Version>
}
```

The annotated projection retains Property IDs, versioned type keys, JSON value, metadata, application order and ordered Segment IDs. A range uses half-open Unicode scalar gaps. An intentional point retains its affinity. For example, one Property on “Leonardo da Vinci” could have two segments, [0,8) and [12,17). Import supplies the private Block target and validates all IDs, anchors and registered values together. Matching IDs in another field are scoped to that owner. An import adapter presented with an external Block target reports it as unrepresentable. Preserving a cross-Block assertion requires its full Document context.

Canonical managed text appears once in the string. Service-owned tokens, diagnostics, selections, delimiters, unaccepted suggestions, template previews and presentation bindings are excluded. Services may derive dates, query plans, bibliographic records or, later, Claims from the field. Those interpretations have their own consumers. [Canonical participation](text-layers.md) · [Ephemeral Standoff Layers](sdk.md#syntax-layers)

| Host action | Semantic result and observable behaviour |
|---|---|
| Initialise or read | Validate the initial value atomically before attaching services. Establish a local history baseline. Read the projection at one published revision. An uncontrolled field retains its draft between reads. |
| Edit or reflect a controlled value | One accepted command publishes one local change. Notify subscribed hosts after publication, including authored annotation-only changes in annotated mode. A reflected emitted string or immutable value with the same identity/version acknowledges that edit, preserving caret, history and service leases. An older acknowledged revision is stale. A host transforming values asynchronously uses version-checked replacement. |
| Replace | Validate a genuinely external value and apply one undoable change to the existing owner. An annotated value specifies the complete desired authored set. In plain mode replace text through ordinary range maintenance. Map and clamp selection using the accepted splice, invalidate dependent service results, and continue attached services on the new revision. An equal current value is a no-op. An invalid or stale replacement leaves the draft intact. |
| Reset | Restore the supplied baseline (or the host supplies its initial value), clear local Undo/Redo, collapse the caret at the start and invalidate pending results, composition and transient layers. Renew the session generation and rebind configured services. A plain reset starts with zero authored annotations. |
| Commit | Enter, blur, form submit, explicit confirmation or a host call may request commitment. Check the current revision, focus/composition policy and host validation policy. Deliver one accepted value for the gesture. Commit neither saves the field nor updates an entity by itself. A refusal retains the draft. |

Construct the full annotated value only for an explicit read, commit or subscribed value consumer. A host needing per-edit notifications without copying annotations uses the delta callback. Memoise same-revision reads. Preserve the receipt/version on controlled echoes where a repeated scalar string would otherwise obscure a stale update. Reconciliation of an independently supplied complete value may inspect that field on the explicit replacement path. Ordinary typing touches only affected text, annotations and subscribed dependencies.

## Admission, services and lifetime

The host creates a fresh owner identity and epoch and receives the private lifetime lease. Its Document allocates the Block and Property IDs and admits ordinary reversible edits. The field owns its draft and optional local history until the host destroys it. A transient owner's history can survive surface unmount. It cannot pin the owner after host disposal. Save is unavailable on this owner. An explicit transfer of the field value to a persistent Document goes through the destination's own command admission and manual Save contract.

A field profile names registered authored types and separately grants types for initial values and paste/import within that authored set. It also grants service-specific ephemeral types, presentation effects and, when needed, Text Layer operations. Plain setup accepts text without semantic extensions. Creation, editing, paste, programmatic input, service acceptance and canonical promotion all check the same owner policy with a trusted origin. Reject inadmissible annotated input atomically with a reason. A host may explicitly offer a plain-text paste. A whole-field invariant such as a required name part can be checked at commitment so the user can type an incomplete draft. Hard type, value, cardinality, overlap or coverage restrictions validate the proposed change and its affected dependencies at admission. Use registered validators and the local segment queries.

Proposed service interface, composing the existing query, command and layer ports:

```ts
interface TextEditorService {
  requires: readonly TypeKey[]
  attach(editor: TextEditorPort): Lease<void>
}
interface TextEditorPort {
  readonly target: BlockRef
  readonly signal: AbortSignal
  has(capability: TypeKey): boolean
  read(): TextEntity
  query: SegmentQueries
  observe(): Observation
  selection?(): SelectionState | undefined
  interactions?(interest: InteractionInterest, listener: InteractionListener): Lease<void>
  propertyLayer?(type: TypeKey): Result<Lease<Layer>>
  textLayer?(type: TypeKey): Result<Lease<TextLayerPort>>
  suggest?(items: readonly Suggestion[], stamp: InteractionStamp): Result<void>
  validate?(report: ValidationReport, stamp: Stamp): Result<void>
  submit(request: Request): Result<CommandReceipt>
}
```

The host checks required capabilities before attach and reports an unavailable requirement for that service. Other services and plain editing continue independently. The observation supplies a coherent initial Block image and a cursor for subsequent deltas. The bound port limits reads, interests, layer grants and submitted commands to the target and caller authority. A headless validator needs only logical text, range queries and relevant changes. Optional presentation ports use the occurrence's shared geometry and cadence. In a full Document, a Block-scoped query returns only the authorised segments of a multi-Block Property. The service must acquire an explicit wider scope to read its other segments. A service can use in-memory entity lookup in a form and a host-supplied authority lookup in Flint through the same interface.

Stamp work with owner, epoch, target revision(s), attachment generation and request generation. For interactive results also capture origin client/mount and the selection, focus or active mode that made the request eligible. Check at delivery and recheck on acceptance. Moving focus dismisses or suspends suggestions and cancels interaction-bound work. A logical validator may finish after blur for the same live field and revision. Detach invalidates the lease first, aborts outstanding work and releases owned subscriptions, layers, suggestions, diagnostics and frame handles. Partial attachment failure unwinds acquired leases. Host destruction revokes all ports, unmounts the occurrence and releases owner/history even with a dirty draft. Repeated teardown is harmless. A late response cannot attach to a later field at the same form position.

Validation reports are revision-scoped and attributed to their provider. A host may show warnings, errors, pending results and suggested corrections. It chooses which states block commitment. If commitment waits for validation, an intervening edit or disposal invalidates the pending request. Applying a correction is an explicit registered command. Detached providers withdraw their reports.

## Compact presentation and input

The host configures label, description, placeholder, fixed or growing height, maximum visible height, single- or multiline layout, overflow, typography, focus and validation indicators, and optional leading/trailing icons. An empty placeholder is presentation text. Default Enter requests commit in single-line mode and inserts a break in multiline mode. A single-line profile must also define its newline policy for paste and external input. Escape dismisses the active suggestion or mode. Tab ordinarily advances native form focus. A host can override these intents through the Universal Input Gateway. Composition retains first claim on IME confirmation. Focused Undo/Redo targets the field's owner.

Expose one named accessible editing control with canonical text, multiline/read-only/disabled state, associated description and validation announcements. A keyboard-operated suggestion list exposes its expanded state and active option while retaining the text caret. Read-only allows navigation and copy. Disabled removes the field from ordinary focus traversal and rejects user edits. Keep native grapheme-safe movement, directed selection, clipboard and composition through the common editor. Substitutive glyphs preserve logical text and use the established first-applicable priority. Paint-only lozenges and diagnostics reuse shared measurements. Layout-changing labels or delimiters invalidate the affected lines. [Standoff rendering](sdk.md#glyph-substitution) · [Geometry](algorithms.md#glyph-damage)

A tag service may select a lozenge as a unit and submit a registered removal of its text and annotation in one undoable transaction. An explicit edit action can enter the label. Compare this with ordinary grapheme navigation and range selection before choosing default Backspace, arrow and boundary behaviour. Both policies must permit keyboard exit, editing and recovery with Undo.

## Qualification and open decisions

CX17 specifies the future standalone form, service portability test and twenty-field workload. Use the same engine and registered Text Block as the full editor for all six configurations. Decide tag navigation with keyboard and assistive-technology trials. Compare compact mount and service costs before choosing eager capabilities or memory budgets. Qualify controlled-value reconciliation under IME, including whether to defer or explicitly cancel an active composition on authoritative external replacement. Implementation and qualification are deferred from Chrysalis I.1. [Experiment](experiments.md#cx17) · [Question register](../../progress/open-questions.md#q55)

## Glossary

- [Managed Text Range / Text Layer](../../ontology/glossary.md#concept-text-layer) — A managed range can contribute characters at a mutable placement. A Text Layer groups those ranges for bulk changes to their text or presentation.
- [Attachment](../../ontology/glossary.md#concept-attachment) — Bind a thing to a declared owner or target.
- [Command](../../ontology/glossary.md#term-command) — A request to perform an operation.
- [Standoff](../../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Surface / Face](../../ontology/glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Selection / caret](../../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [SemanticInput](../../ontology/glossary.md#term-semantic-input) — The proposed field for editing a single expression as plain or annotated text.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
- [Ephemeral Property layer](../../ontology/glossary.md#term-property-layer) — A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session.
