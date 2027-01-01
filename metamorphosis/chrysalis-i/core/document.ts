/** Admit and publish changes for one Document, including an owner with no Text Blocks. Editors are bound views.
 * TextBuffer and Properties own block-local content. This writer alone admits a
 * command, installs its change, advances owner history, and delivers the resulting
 * delta. No whole-document snapshot is required to test the dirty state.
 *
 * Glossary
 * [Document owner](../../ontology/glossary.md#term-owner) — The scope used to resolve local Block IDs and share a writer, revision and history among that Document’s text editors.
 * [Owner revision](../../ontology/glossary.md#term-revision) — In Chrysalis the number of an accepted owner publication.
 * [Content token](../../ontology/glossary.md#term-content-token) — The writer’s identity for a content state.
 * [Save checkpoint](../../ontology/glossary.md#term-checkpoint) — A captured content identity that can later be acknowledged by the manual-save path.
 * [Committed delta](../../ontology/glossary.md#term-delta) — The change published for one accepted revision.
 * [Text splice](../../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
 * [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
 * [Admission](../../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
 * [Publication](../../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
 */
import type {
  Diagnostics,
  EditOrigin,
  Mark,
  History,
  OwnerState,
  Command,
  BlockAddress,
  Editor,
  AnnotationType,
  PropertyChange,
  InstalledVocabulary,
  RuntimeAdmissionBaseline,
  ReplacementAnnotationCommand,
  Splice,
  Work,
} from '../sdk.ts';
import { BlockPublication } from './block-publication.ts';
import { Channel } from './subscriptions.ts';
import { TextBuffer } from './text-buffer.ts';
import { StandoffCatalogue } from './standoff.ts';
import type { StandoffProperty } from '../sdk.ts';
import { Properties } from './properties.ts';
import { requireAdmittedAnchorKind, requireAdmittedPropertyValue } from './registry.ts';
import { prepareSplitSegmentEdits } from './semantic-split.ts';
import { segmentLogicalCharacters } from '../sdk/character-standoff.ts';

import type { DocumentAuthority, Receipt } from '../sdk.ts';
import { HistoryJournal } from './history-journal.ts';
import {
  invertEditForUndo,
  type Edit,
  type OwnerComponentEdit,
  type BlockEdit,
  type RelationshipEdit,
  type TextState,
} from './document-edit.ts';
export type { RelationshipEdit } from './document-edit.ts';

type CommitKind = Command['kind'] | 'move' | 'semantic' | 'component';

interface TextTruncation {
  /** Bound editor supplying the text that is shortened as part of the ownership transaction. */
  editor: Editor;
  /** Block-local scalar gap after the last surviving scalar. The suffix beginning here is removed. */
  at: number;
  /** After structural staging, check the new seed against the removed suffix and
   * bind it privately. The graph closes the staged port if admission fails. */
  prepareSplitDestination?: (suffix: string) => Editor;
}

interface PlannedTextEdit {
  /** Reversible change description for history and publication, measured against the installed text. */
  edit: BlockEdit & {
    /** Required here because this planning path records a change to authoritative text. */
    splice: Splice;
  };
  /** Single-use buffer action that makes the described replacement visible to the writer. */
  prepared: ReturnType<TextBuffer['prepareTextReplacement']>;
}

/** Check a retained handle at the point of use. Only history can restore a temporarily
 * inactive Block. Terminal release keeps its handle revoked even if callers retain it. */
function requireActiveTextState(state: TextState) {
  if (state.lifetime === 'closed') throw Error('Permanently retired Text Block');
  if (state.lifetime === 'retained') throw Error('Retired Text Block');
}

/** Admit mutations for all text ports of one Document and issue one coherent
 * revision per commit. Block states own the buffers, Properties and local
 * listeners. The writer owns replay, save checkpoints and delivery order. A
 * revision orders deliveries while the saved/current content tokens answer the
 * dirty question. HistoryJournal maintains the two stacks and their retained-size gauges. Restored-ID sets are needed only at admission, while the
 * publishing delta and its lazy ID index serve synchronous detail requests.
 * [State topology](../../atlas/data-structure-passports.md#chrysalis-state-topology).
 * A receipt is issued after synchronous delivery. All ordinary reads and writes
 * through a bound editor must first establish that its owner and Block are live. */
export class DocumentWriter<Scope extends string | null = string> {
  /** Borrowed type registry used to admit annotation policies before the writer installs ranges. */
  #registry: InstalledVocabulary;
  /** Runtime-wide action and delivery counters shared by all its Document writers. */
  #work: Work;
  /** Monotonic owner publication number; replay increments it even when returning to previously
   * saved content. */
  #revision = 0;
  /** Next owner-local numeric identity for a new Property and its segment. Restored identities
   * advance the allocator past their maximum. */
  #nextId = 1;
  /** True during admission, installation or synchronous delivery, including save acknowledgements;
   * blocks reentrant writes. */
  #busy = false;
  /** All Block delta and detail state expires together after owner publication. */
  #publication: BlockPublication;
  /** Target lookup scoped to this writer; retained states are rejected at the public read boundary. */
  #statesById = new Map<string, TextState>();
  /** Canonical semantic headers and membership shared by both ownership scopes. */
  #catalogue: StandoffCatalogue;
  /** Runtime admission policy for I5 authoring. Legacy range commands retain their previous defaults. */
  #semanticAuthoring: boolean;
  /** Permanent disposal flag checked by retained editor and history handles before they access the
   * owner. */
  #closed = false;
  /** An unexpected internal installation error makes this owner unreadable until disposal.
   * Ordinary admission errors leave this field empty and the prior revision usable. */
  #installationFault?: Error;
  /** Separate owner channels for every committed revision and for changes of the dirty bit. */
  #meta = {
    /** Every installed owner edit publishes its new revision to these subscribers. */
    revision: new Channel<OwnerState>(),
    /** A content edit, replay or acknowledged save delivers here when the owner's dirty bit changes. */
    dirty: new Channel<OwnerState>(),
  };
  /** True while the owner is admitting or publishing a change. Graph disposal consults this guard. */
  get busy() {
    return this.#busy;
  }
  /** Admitted annotation type policies retained by key for creating or reinstating endpoints during
   * history replay. */
  #policies = new Map<string, AnnotationType>();
  /** Replay and content identity of this Document, shared by every editor and headless caller. */
  #journal: HistoryJournal;
  /** Manual-save state. Acknowledging an older disk write cannot displace a newer checkpoint. */
  #save = {
    /** Content token of the last confirmed capture, or -1 for an initially unsaved owner. */
    contentToken: 0,
    /** Highest issued capture sequence, including pending and failed writes. */
    issued: 0,
    /** Highest successfully confirmed capture sequence. */
    confirmed: 0,
  };
  /** Restored Property IDs seen during graph admission. Cleared after initial duplicate checks
   * finish. */
  #ids = new Set<number>();
  /** Restored segment IDs seen during graph admission, checked separately from Property IDs and
   * cleared after admission. */
  #segments = new Set<number>();
  /** All active or replay-retained editors. Last inactive retention release removes the state. */
  #states = new Set<TextState>();
  /** Weak lookup associating each bound editor with its Block state through deactivation and
   * replay. */
  #byEditor = new WeakMap<Editor<BlockAddress>, TextState>();
  /** Borrowed runtime diagnostics for indexing, history retention and subscriber eligibility. */
  #detail: Diagnostics;
  /** Frozen owner-scoped view for querying replay availability and capturing manual-save
   * acknowledgements. */
  readonly history: History;
  /** Public owner port, stable through all changes in Block membership. */
  readonly authority: DocumentAuthority<Scope>;
  /** Admit the initial publication revision and history policy. Counters are borrowed from the runtime. A restored unsaved owner starts with a distinct saved token. */
  constructor(
    document: Scope,
    registry: InstalledVocabulary,
    work: Work,
    detail: Diagnostics,
    baseline: RuntimeAdmissionBaseline,
    resolveLocalType?: (id:string)=>string,
  ) {
    this.#publication = new BlockPublication(work, detail);
    this.#journal = new HistoryJournal(detail, baseline.historyLimit);
    this.#revision = baseline.revision ?? 0;
    if (!Number.isSafeInteger(this.#revision) || this.#revision < 0) {
      throw Error('invalid revision');
    }
    if (baseline.unsaved) {
      this.#save.contentToken = -1;
    }
    this.#semanticAuthoring = baseline.semanticAuthoring ?? true;
    this.#detail = detail;
    this.#registry = registry;
    this.#work = work;
    this.#catalogue = this.#createSemanticCatalogue(document,resolveLocalType);
    this.history = this.#createHistoryPort();
    this.authority = this.#createDocumentAuthority();
  }
  /** Bind indexed Block lookup, ID reservation and registered type policy to this writer's catalogue. */
  #createSemanticCatalogue(document: Scope,resolveLocalType?: (id:string)=>string) {
    return new StandoffCatalogue(
      document,
      {
        requireActiveTextBlock: (block) => {
          this.assertReadable();
          const state = this.#statesById.get(block);
          if (!state) throw Error('Unknown text target');
          requireActiveTextState(state);
          return state;
        },
        isTextBlockActive: (block) => this.#statesById.get(block)?.lifetime === 'active',
        allocateSemanticId: () => {
          if (!Number.isSafeInteger(this.#nextId + 1)) throw Error('Semantic identity exhausted');
          return this.#nextId++;
        },
        resolveLocalType,
        resolveAnnotationPolicy: (type) => {
          const policy = this.#registry.annotation(type);
          this.#policies.set(type, policy);
          return policy;
        },
      },
      this.#detail,
    );
  }
  /** Expose replay availability and manual-save checkpoints for this owner residency. */
  #createHistoryPort(): History {
    const owner = this;
    return Object.freeze({
      get oldestUndoableRevision() {
        owner.assertReadable();
        return owner.#journal.oldestUndoableRevision;
      },
      get canUndo() {
        owner.assertReadable();
        return !!owner.#journal.peek('undo');
      },
      get canRedo() {
        owner.assertReadable();
        return !!owner.#journal.peek('redo');
      },
      /** Capture content identity for a manual save. Confirmation can arrive after another edit. Ignore acknowledgements older than the last confirmed capture.
       *
       * Pseudocode
       * Capture the content state represented by this save and end its typing group.
       * When the save succeeds, remember the captured state, even if the writer has moved on.
       * Example: if the save captures “cat” and the author types “s” before it finishes,
       *   “cats” stays dirty. Undoing back to the saved “cat” makes it clean.
       * Ignore a completion older than the last acknowledged save. Tell dirty listeners
       *   only when the current content changes between saved and unsaved.
       */
      /* <site id="history.capture-checkpoint" contributes="assertion:NativeCheckpointAuthority"/> */
      checkpoint() {
        owner.assertReadable();
        const token = owner.#journal.contentToken;
        const sequence = ++owner.#save.issued;
        owner.#journal.endTypingGroup();
        /** Acknowledge this capture under the publication guard. Only a transition of the dirty flag wakes dirty observers. */
        return () => {
          owner.assertReadable();
          if (sequence <= owner.#save.confirmed) {
            return;
          }
          if (owner.#busy) {
            throw Error('save acknowledgment during publication');
          }
          owner.#busy = true;
          try {
            const wasDirty = owner.#hasUnsavedChanges();
            owner.#save.contentToken = token;
            owner.#save.confirmed = sequence;
            if (owner.#hasUnsavedChanges() !== wasDirty) {
              owner.#notifyDirtyStateListeners();
            }
          } finally {
            owner.#busy = false;
          }
        };
      },
    });
  }
  /** Expose the revision-checked command and query ports shared by every Block under this owner. */
  #createDocumentAuthority(): DocumentAuthority<Scope> {
    const owner = this;
    // The catalogue captures this writer's scope once and checks it for every
    // admitted header. Its private history accepts either scope for replay.
    return Object.freeze<DocumentAuthority<string | null>>({
      get revision() {
        owner.assertReadable();
        return owner.#revision;
      },
      get dirty() {
        owner.assertReadable();
        return owner.#hasUnsavedChanges();
      },
      history: this.history,
      semantics: Object.freeze<DocumentAuthority<string | null>['semantics']>({
        headers: (type) => {
          this.assertReadable();
          return this.#catalogue.listHeadersOfType(type);
        },
        openHeaderTraversal: (type, revision) => {
          this.assertReadable();
          if (this.#revision !== revision) throw Error('Owner revision changed');
          const traversal = this.#catalogue.openHeaderTraversal(type);
          let active = true;
          let release: (() => void) | undefined;
          const close = () => {
            if (!active) return;
            active = false;
            traversal.close();
            release?.();
          };
          // A cursor is the only new observer; retirement removes it before
          // any subsequent owner revision can be read through this iterator.
          release = this.#meta.revision.registerListener(close, close, close);
          return {
            next: budget => {
              this.assertReadable();
              if (!active || this.#revision !== revision) {
                close();
                throw Error('Header traversal revision expired');
              }
              const step = traversal.next(budget);
              if (step.done) close();
              return step;
            },
            close,
          };
        },
        inspectPropertyExtents: (id, revision) => {
          this.assertReadable();
          if (this.#revision !== revision) throw Error('Owner revision changed');
          return this.#catalogue.inspectPropertyExtents(id);
        },
        segment: (id) => {
          this.assertReadable();
          return this.#catalogue.resolveActiveSegment(id);
        },
        property: (id) => {
          this.assertReadable();
          return this.#catalogue.property(id);
        },
        properties: (type) => {
          this.assertReadable();
          return this.#catalogue.properties(type);
        },
        query: (block, query) => {
          this.assertReadable();
          return this.#catalogue.query(block, query);
        },
        // The complete candidate stays detached until every participant has passed admission.
        /* <site id="document.commit-independent-ranges" contributes="assertion:StandoffPluralityAndDomainSovereignty concept:DocumentSessionAuthority"/> */
        createRangeProperties: (batch, revision, admitTargets) =>
          this.#atRevision(revision, () => {
            if (!this.#semanticAuthoring) throw Error('Semantic authoring disabled');
            const { edit, properties } = this.#catalogue.prepareRangeProperties(batch);
            admitTargets?.(Object.freeze([edit.text!.state.ref.id,
              ...(edit.participants ?? []).map(p => p.state.ref.id)]));
            this.#installAndPublishEdit(edit, 'semantic');
            return { revision: this.#revision, changed: true, properties };
          }),
        applyPropertySet: (batch, revision, admitTargets) =>
          this.#atRevision(revision, () => {
            if (!this.#semanticAuthoring) throw Error('Semantic authoring disabled');
            const { edit, properties } = this.#catalogue.preparePropertySet(batch);
            // All participants see the same old revision until the final
            // grant succeeds. The owner installs exactly one history item.
            admitTargets?.(Object.freeze([edit.text!.state.ref.id,
              ...(edit.participants ?? []).map(p => p.state.ref.id)]));
            this.#installAndPublishEdit(edit, 'semantic');
            return { revision: this.#revision, changed: true, properties };
          }),
        dispatch: (command, revision, admitTargets) =>
          this.#atRevision(revision, () => {
            if (!this.#semanticAuthoring) throw Error('Semantic authoring disabled');
            const candidate = command.kind === 'replaceAndAnnotate'
              ? this.#prepareReplacementWithAnnotation(command)
              : { ...this.#catalogue.prepareSemanticCommand(command), prepared: undefined };
            const { edit, property, changed, prepared } = candidate;
            if (admitTargets) {
              const blocks = [
                edit.text!.state.ref.id,
                ...(edit.participants ?? []).map((p) => p.state.ref.id),
              ];
              admitTargets(Object.freeze(blocks));
            }
            if (changed) this.#installAndPublishEdit(edit, 'semantic', prepared);
            return { revision: this.#revision, changed, property };
          }),
      }),
      replay: (direction, revision, origin) =>
        this.#atRevision(revision, () =>
          this.#replayHistory(direction, this.#captureOrigin(origin)),
        ),
      subscribeOwner: (field, receive, close, fail) => {
        this.assertReadable();
        return this.#meta[field].registerListener(receive, close, fail);
      },
    }) as DocumentAuthority<Scope>;
  }
  /** Reject a request made through a retained public view after its owner has been disposed. */
  assertReadable() {
    if (this.#installationFault) throw this.#installationFault;
    if (this.#closed) {
      throw Error('disposed owner');
    }
  }
  /** Compare the current content identity with the most recently acknowledged save, including after undo. */
  #hasUnsavedChanges() {
    return this.#journal.contentToken !== this.#save.contentToken;
  }
  /** Deliver the current revision and dirty bit on a save transition without issuing a content revision. */
  #notifyDirtyStateListeners() {
    this.#detail.eligibleOwnerListeners += this.#meta.dirty.size;
    this.#meta.dirty.notifyEligibleListeners(
      Object.freeze({ revision: this.#revision, dirty: this.#hasUnsavedChanges() }),
      () => {
        this.#detail.ownerDeliveries++;
      },
      () => {
        this.#work.listenerFailures++;
      },
    );
  }
  /** Bind a stable Editor to one Block. Validate restored nonempty scalar ranges and owner-wide IDs while populating its indices. Admission errors abort the caller’s admission. */
  bindTextBlockEditor<Address extends BlockAddress>(
    ref: Address,
    text: string,
    marks: readonly Mark[] = [],
    contentRevision?: number,
  ): Editor<Address> {
    const state: TextState = {
      lifetime: 'active',
      ownerSubscriptions: new Set(),
      contentRevision,
      ref,
      buffer: new TextBuffer(text, this.#detail),
      properties: new Properties(this.#work, this.#detail),
      listeners: new Channel(),
    };
    this.#statesById.set(ref.id, state);
    for (const supplied of marks) {
      const mark = Object.freeze({ ...supplied });
      this.#requireOrderedScalarRange(state, mark.start, mark.end);
      if (
        (mark.pointAffinity === undefined
          ? mark.start === mark.end
          : !this.#semanticAuthoring ||
            mark.start !== mark.end ||
            !['before', 'after'].includes(mark.pointAffinity)) ||
        !Number.isSafeInteger(mark.id) ||
        mark.id < 1 ||
        !Number.isSafeInteger(mark.segment) ||
        mark.segment < 1 ||
        this.#ids.has(mark.id) ||
        this.#segments.has(mark.segment)
      ) {
        throw Error('invalid restored mark');
      }
      const policy = this.#registry.annotation(mark.type);
      requireAdmittedAnchorKind(policy, mark.pointAffinity ? 'point' : 'range');
      requireAdmittedPropertyValue(policy, true);
      this.#ids.add(mark.id);
      this.#segments.add(mark.segment);
      this.#nextId = Math.max(this.#nextId, mark.id + 1, mark.segment + 1);
      this.#policies.set(mark.type, policy);
      const properties: PropertyChange[] = [{ kind: 'created', after: mark }];
      state.properties.installPropertyChanges(properties, undefined, this.#policies);
      this.#catalogue.installSemanticPatch(
        this.#catalogue.prepareLocalMembershipChanges({ state, properties })!,
      );
    }
    this.#states.add(state);
    const owner = this;

    /** Reject both a disposed owner and a structurally retired editor. Undo can reactivate the latter. */
    function requireActiveBlock() {
      owner.assertReadable();
      requireActiveTextState(state);
    }
    const editor = Object.freeze<Editor<BlockAddress>>({
      get target() { return state.ref; },
      get publishing() {
        requireActiveBlock();
        return owner.#publication.currentDeltaForBlock(state);
      },
      get revision() {
        requireActiveBlock();
        return owner.#revision;
      },
      get dirty() {
        requireActiveBlock();
        return owner.#hasUnsavedChanges();
      },
      get length() {
        requireActiveBlock();
        return state.buffer.scalarLength;
      },
      readRange: (startScalarGap, endScalarGap) => {
        requireActiveBlock();
        return state.buffer.readScalarRange(startScalarGap, endScalarGap);
      },
      read: () => {
        requireActiveBlock();
        this.#work.textReads++;
        return state.buffer.readWholeText();
      },
      marks: () => {
        requireActiveBlock();
        this.#work.markReads++;
        return state.properties.snapshotAllProperties();
      },
      mark: (id, expectedRevision) => {
        requireActiveBlock();
        if (expectedRevision !== undefined && expectedRevision !== this.#revision) {
          throw Error('stale revision');
        }
        this.#detail.propertyLookups++;
        return state.properties.snapshotPropertyById(id);
      },
      /** Only the current target publication can supply a reversible per-ID detail. Index changed IDs lazily on the first request. */
      detail: (delta, id) => {
        requireActiveBlock();
        return this.#publication.describePublishedMark(state, delta, id);
      },
      boundaries: (at) => {
        requireActiveBlock();
        state.buffer.blockScalarGapToUtf16Gap(at);
        return state.properties.findPropertyIdsAtGap(at);
      },
      intersect: (start, end) => {
        requireActiveBlock();
        this.#requireOrderedScalarRange(state, start, end);
        return state.properties.snapshotOverlappingProperties(start, end);
      },
      unitAt: (gap) => {
        requireActiveBlock();
        return state.buffer.blockScalarGapToUtf16Gap(gap);
      },
      scalarAt: (unit) => {
        requireActiveBlock();
        return state.buffer.blockUtf16GapToScalarGap(unit);
      },
      dispatch: (command, expectedRevision, origin, revalidateAnnotation) =>
        this.#dispatchEditorCommand(state, command, expectedRevision, origin, revalidateAnnotation),
      subscribe: (fn, close, fail) => {
        requireActiveBlock();
        return state.listeners.registerListener(fn, close, fail);
      },
      subscribeOwner: (field, fn, close, fail) => {
        requireActiveBlock();
        // The owner channel is shared. A terminal editor must release only its own registrations.
        const withdraw = this.#meta[field].registerListener(fn, terminate, (reason) => {
          state.ownerSubscriptions.delete(terminate);
          fail?.(reason);
        });
        function terminate() {
          if (!state.ownerSubscriptions.delete(terminate)) return;
          withdraw();
          close?.();
        }
        state.ownerSubscriptions.add(terminate);
        return () => {
          state.ownerSubscriptions.delete(terminate);
          withdraw();
        };
      },
    });
    this.#byEditor.set(editor, state);
    // Every delivery for this editor is addressed to its captured state.ref.
    return editor as Editor<Address>;
  }
  /** Switch a bound editor between live membership and history retention without changing its object identity. */
  setEditorActive(editor: Editor<BlockAddress>, active: boolean, activation?: BlockAddress<null>) {
    const state = this.#byEditor.get(editor)!;
    // An independent member's native delta must carry its current issued
    // address. Replaying retention preserves the Block ID and its buffer but
    // must never make a previously withdrawn address valid again.
    if (activation) {
      if (!active || state.ref.owner !== null || state.ref.id !== activation.id)
        throw Error('Invalid independent activation');
      state.ref = activation;
    }
    if (state.lifetime === 'closed') throw Error('Cannot restore permanently retired Text Block');
    state.lifetime = active ? 'active' : 'retained';
  }
  /** Return the authoritative last content change without subscribing to publication. */
  getEditorRevision(editor: Editor) {
    return this.#byEditor.get(editor)?.contentRevision;
  }

  /** A structural history entry released its last claim on an inactive editor. */
  closeInactiveEditor(editor: Editor<BlockAddress>) {
    const state = this.#byEditor.get(editor);
    if (state?.lifetime === 'retained') this.#closeBlockState(state);
  }

  /** Detach before running close hooks so reentrant release is idempotent. */
  #closeBlockState(state: TextState) {
    if (!this.#states.delete(state)) return;
    state.lifetime = 'closed';
    state.listeners.withdrawAndCloseListeners(() => {
      this.#work.listenerFailures++;
    });
    for (const close of state.ownerSubscriptions) {
      try {
        close();
      } catch {
        this.#work.listenerFailures++;
      }
    }
    if (!this.#closed) this.#catalogue.discardRetiredBlockBindings(state);
    this.#statesById.delete(state.ref.id);
    state.properties.discardPropertiesAndIndices();
    state.buffer = new TextBuffer('');
  }
  /** Reserve restored positive handles before subsequent authoring. A maximum safe ID remains readable and exhausts fresh identity allocation. */
  reserveRestoredIdentity(id: number) {
    if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid semantic identity');
    this.#nextId = Math.max(this.#nextId, id + 1);
  }
  /** Rebuild cold indexes without recording history or publishing a revision. Graph admission is private. */
  restoreSemanticProperty(record: StandoffProperty) {
    if (!this.#semanticAuthoring) throw Error('Semantic authoring disabled');
    const edit = this.#catalogue.preparePropertyCreation(record, 'restoration');
    for (const block of [edit.text!, ...(edit.participants ?? [])]) {
      block.state.properties.installPropertyChanges(block.properties, undefined, this.#policies);
    }
    this.#catalogue.installSemanticPatch(edit.semantics!);
  }
  /** Discard duplicate-ID tables after initial graph admission. New identities use the monotonic allocator. */
  releaseRestoredIdChecks() {
    this.#ids.clear();
    this.#segments.clear();
  }
  /** Validate an ordered pair of block-local scalar gaps by translating each into a UTF-16 gap. Conversion performs end checks. */
  #requireOrderedScalarRange(state: TextState, start: number, end: number) {
    const startUnit = state.buffer.blockScalarGapToUtf16Gap(start);
    const endUnit = state.buffer.blockScalarGapToUtf16Gap(end);
    if (endUnit < startUnit) {
      throw Error('reversed range');
    }
  }
  /** Require the caller’s base revision and a live idle owner. Guard admission and publication until all observers have returned. */
  #dispatchEditorCommand(
    state: TextState,
    command: Command,
    expectedRevision: number,
    origin?: EditOrigin,
    revalidateAnnotation?: () => void,
  ) {
    return this.#atRevision(expectedRevision, () => {
      requireActiveTextState(state);
      const request = { ...command };
      const captured = this.#captureOrigin(origin);
      if (request.kind === 'undo' || request.kind === 'redo') {
        // A graph borrow carries authority over the entire journal or none.
        // Capture untrusted origin fields before the last withdrawal check.
        if (this.#catalogue.document === null) revalidateAnnotation?.();
        return this.#replayHistory(request.kind, captured, state);
      }
      return this.#resolveAndCommitCommand(state, request, captured, revalidateAnnotation);
    });
  }

  /** Detach view metadata before installation. Accessors may throw, and later host mutations
   * must not alter saved selection endpoints. Scope and group are opaque identity tokens. */
  #captureOrigin(origin?: EditOrigin): EditOrigin | undefined {
    if (!origin) return;
    const { occurrence, scope, typingGroup, before, after, beforeFocus, afterFocus } = origin;
    return {
      occurrence,
      scope,
      typingGroup,
      before: before && Object.freeze([before[0], before[1]] as const),
      after: after && Object.freeze([after[0], after[1]] as const),
      beforeFocus: beforeFocus && Object.freeze({ ...beforeFocus }),
      afterFocus: afterFocus && Object.freeze({ ...afterFocus }),
    };
  }

  /** Sole entry for new edits and replay. The last owner subscriber may still resolve
   * Block detail. Terminal resource callbacks run after detail expires, under the same guard.
   *
   * Pseudocode
   * Refuse a command based on a stale revision, or one submitted while another edit publishes.
   * Keep the writer reserved from admission until the last synchronous observer returns.
   * If preparation refuses the command, restore the available semantic IDs.
   * Expire per-Block change details before releasing resources dropped from history.
   * Example: a listener may inspect a moved mark while handling the edit. A later close
   *   callback runs after that lookup has expired.
   */
  /* <site id="document.admit-revision" contributes="concept:DocumentSessionAuthority"/> */
  #atRevision<R extends Receipt>(expected: number, operation: () => R): R {
    this.assertReadable();
    if (this.#busy) throw Error('mutation during admission or publication');
    if (expected !== this.#revision) throw Error('stale revision');
    if (expected === Number.MAX_SAFE_INTEGER) throw Error('revision exhausted');
    this.#busy = true;
    const nextAvailableId = this.#nextId;
    try {
      return operation();
    } catch (error) {
      // Refused preparation creates no visible identity. A sealed owner cannot be retried.
      if (this.#revision === expected && !this.#installationFault) this.#nextId = nextAvailableId;
      throw error;
    } finally {
      this.#publication.expireBlockDetails();
      try {
        this.#journal.releaseDiscardedEntries();
      } finally {
        this.#busy = false;
      }
    }
  }
  /** Admit a reversible owner component under the same revision guard as text and
   * structural edits. A caller's final grant may refuse after schema validation
   * and before the journal or any observable descriptor is changed. */
  commitComponentEdit(
    revision: number,
    prepare: () => OwnerComponentEdit | undefined,
    admit?: () => void,
  ) {
    return this.#atRevision(revision, () => {
      const component = prepare();
      admit?.();
      if (component) this.#installAndPublishEdit({ component }, 'component');
      return { revision: this.#revision, changed: !!component };
    });
  }
  /** Stage authored extents for detached new editors in this writer. Existing
   * live Text Blocks cannot receive extents through structural seed admission. */
  prepareAssemblyStandoff(
    drafts: readonly import('../sdk.ts').AssemblyPropertySeed[],
    findNewEditor: (block: string) => Editor | undefined,
    recordHandles?: Parameters<StandoffCatalogue['prepareAssemblyStandoff']>[2],
    first?: import('../sdk.ts').AssemblyPropertySeed,
  ) {
    // An unformatted joint point still authors Standoff on the active source.
    if (!this.#semanticAuthoring && (drafts.length || first?.owner.kind === 'block')) throw Error('Semantic authoring disabled');
    return this.#catalogue.prepareAssemblyStandoff(drafts, block => {
      const editor = findNewEditor(block);
      const state = editor && this.#byEditor.get(editor);
      if (!state || state.lifetime !== 'retained') throw Error('Standoff seed requires a new Text Block');
      return state;
    }, recordHandles, first);
  }
  /** Stage only proved changes to active sources. Plain structure edits
   * have no reference patch and keep their existing admission path. */
  prepareReferencePatch(stage: import('./local-references.ts').ReferenceStage) {
    if (!this.#semanticAuthoring) throw Error('Semantic authoring disabled');
    return this.#catalogue.prepareReferencePatch(stage);
  }
  /** Hold one independent writer's expected revision through receiving admission.
   * Reentrant writes cannot race the snapshot or the one-way authority transfer. */
  runIndependentTransferAtRevision<Result extends Receipt>(expectedRevision: number, transfer: () => Result): Result {
    if (this.#catalogue.document !== null) throw Error('Expected an independent writer');
    return this.#atRevision(expectedRevision, transfer);
  }
  /** Admit a graph-owned relationship edit against the owner revision. A split may also truncate a Text Block. Plan both halves before installing either.
   *
   * Pseudocode
   * Prepare the topology change and any accompanying text or mark changes at the same revision.
   * For a split, stage the left Block without the suffix and check that the new right Block
   *   contains that exact suffix. Prepare the annotation segments that cross or follow the cut.
   * After the caller’s final admission check, commit everything as one undoable change.
   * Return the owner revision and whether an edit was installed.
   */
  commitStructuralEdit(
    revision: number,
    prepareRelationshipEdit: () => RelationshipEdit | undefined,
    prepareTruncation?: () => TextTruncation | undefined,
    origin?: EditOrigin,
    validateAdmission?: () => void,
    prepareAuthoredStandoff?: () => ReturnType<StandoffCatalogue['prepareAssemblyStandoff']>,
    /** Optional one-shot private witness for a protected first placement. */
    installation?: import('./local-references.ts').Installation,
  ) {
    return this.#atRevision(revision, () => {
      const captured = this.#captureOrigin(origin);
      const truncate = prepareTruncation?.();
      const relationship = prepareRelationshipEdit();
      const authored = relationship && prepareAuthoredStandoff?.();
      // The callback is now supplied before any caller plan is read. Only
      // an actual semantic patch would compete with split preparation.
      if (truncate && authored) throw Error('Cannot seed authored Standoff during a split');
      let edit: Edit | undefined = authored && relationship ? { ...authored, relationship } : undefined;
      let prepared: PlannedTextEdit['prepared'] | undefined;
      if (truncate) {
        const source = this.#byEditor.get(truncate.editor);
        if (source?.lifetime !== 'active') throw Error('foreign text target');
        const plan = this.#planTextReplacement(source, {
          kind: 'replace',
          start: truncate.at,
          end: source.buffer.scalarLength,
          text: '',
        });
        const destination = truncate.prepareSplitDestination?.(plan?.edit.splice.removed ?? '');
        const right = destination && this.#byEditor.get(destination);
        const transfers = prepareSplitSegmentEdits(
          this.#catalogue.splitPlanning,
          plan?.edit ?? { state: source, properties: [] },
          right,
          truncate.at,
        );
        if (relationship) {
          edit = transfers ? { ...transfers, relationship } : { text: plan?.edit, relationship };
        }
        prepared = plan?.prepared;
      }
      validateAdmission?.();
      if (relationship)
        this.#installAndPublishEdit(edit ?? { relationship }, 'move', prepared, captured, installation);
      return { revision: this.#revision, changed: !!relationship };
    });
  }
  /** Prepare the local buffer or Property change for a bound editor. An equal replacement preserves its revision. */
  #resolveAndCommitCommand(
    state: TextState,
    command: Command,
    origin?: EditOrigin,
    revalidateAnnotation?: () => void,
  ) {
    this.assertReadable();
    let edit: BlockEdit | undefined;
    let prepared: ReturnType<TextBuffer['prepareTextReplacement']> | undefined;
    if (command.kind === 'replace') {
      const plan = this.#planTextReplacement(state, command);
      edit = plan?.edit;
      prepared = plan?.prepared;
    } else if (command.kind === 'surroundRange') {
      const { start, end, prefix, suffix } = command;
      this.#requireOrderedScalarRange(state, start, end);
      if (typeof prefix !== 'string' || typeof suffix !== 'string' ||
          !prefix || !suffix || !prefix.isWellFormed() || !suffix.isWellFormed())
        throw Error('invalid surrounding text');
      if (start === end) {
        const plan = this.#planTextReplacement(state, { kind: 'replace', start, end, text: prefix + suffix });
        edit = plan?.edit;
        prepared = plan?.prepared;
      } else {
        // Stage two insertions against the same native preimage. Descending
        // order means neither remaining seam moves before its insertion.
        const insertion = (at: number, inserted: string): Splice => ({
          at, unit: state.buffer.blockScalarGapToUtf16Gap(at), removed: '', removedScalars: 0,
          inserted, insertedScalars: [...inserted].length,
        });
        const splices = [insertion(end, suffix), insertion(start, prefix)] as const;
        prepared = state.buffer.prepareSurroundSplices(splices);
        edit = { state, splices, properties: [] };
      }
    } else if (command.kind === 'annotate' || command.kind === 'annotateMany') {
      const policy = this.#registry.annotation(command.type);
      requireAdmittedAnchorKind(policy, 'range');
      const ranges =
        command.kind === 'annotate'
          ? [command]
          : Array.from(command.ranges, ({ start, end }) => ({ start, end }));
      if (!ranges.length) {
        throw Error('Expected at least one range');
      }
      for (const range of ranges) {
        this.#requireOrderedScalarRange(state, range.start, range.end);
        if (range.start === range.end) {
          throw Error('range must contain text');
        }
      }
      if (!Number.isSafeInteger(this.#nextId + ranges.length)) {
        throw Error('mark identity exhausted');
      }
      if (policy.validateValue) {
        // The compatibility primitive supplies true for every created header.
        // A provider can close its invoking tool while checking this value.
        // Recheck the captured grant before assigning IDs or installing content.
        requireAdmittedPropertyValue(policy, true);
      }
      if (policy.validateValue || this.#catalogue.document === null) revalidateAnnotation?.();
      const properties = ranges.map(({ start, end }): PropertyChange => {
        const id = this.#nextId++;
        return {
          kind: 'created',
          after: Object.freeze({ id, segment: id, type: command.type, start, end }),
        };
      });
      this.#policies.set(command.type, policy);
      edit = { state, properties };
    } else if (command.kind === 'remove') {
      const before = state.properties.snapshotPropertyById(command.id);
      if (!before) {
        throw Error('unknown local property');
      }
      if (!this.#catalogue.permitsLegacyRemoval(before.segment))
        throw Error('Use identified semantic removal for a shared Property');
      edit = { state, properties: [{ kind: 'retired', before }] };
    } else {
      throw Error('unknown command');
    }

    if (!edit) {
      return { revision: this.#revision, changed: false };
    }
    // Annotation admission already rechecked after its provider callback.
    if (this.#catalogue.document === null && command.kind !== 'annotate' && command.kind !== 'annotateMany')
      revalidateAnnotation?.();
    this.#installAndPublishEdit({ text: edit }, command.kind, prepared, origin);
    return { revision: this.#revision, changed: true };
  }

  /** Replay the owner entry regardless of active text capabilities. A bound editor can
   * recover native selection only for an entry affecting its own occurrence and Block.
   *
   * Pseudocode
   * Read the next owner-wide history entry in the requested direction. If there is none, report no change.
   * Use the inverse edit for undo or the saved forward edit for redo. Publish it as a new revision.
   * Return saved focus only to the originating scope, or selection to the matching Block and occurrence.
   * Example: undo can restore a retired paragraph even when invoked by a different panel.
   *   That panel receives saved focus only if it shares the original scope.
   */
  #replayHistory(direction: 'undo' | 'redo', origin?: EditOrigin, state?: TextState) {
    if (direction !== 'undo' && direction !== 'redo') throw Error('unknown replay direction');
    const entry = this.#journal.peek(direction);
    if (!entry) return { revision: this.#revision, changed: false };
    const edit = direction === 'undo' ? invertEditForUndo(entry) : entry;
    const source = entry.origin;
    const selection =
      source && state && entry.text?.state === state && source.occurrence === origin?.occurrence
        ? source[direction === 'undo' ? 'before' : 'after']
        : undefined;
    const focus =
      source && origin?.scope && origin.scope === source.scope
        ? source[direction === 'undo' ? 'beforeFocus' : 'afterFocus']
        : undefined;
    this.#installAndPublishEdit(edit, direction, undefined, origin);
    if (focus) {
      return { revision: this.#revision, changed: true, focus };
    }
    if (selection) {
      return { revision: this.#revision, changed: true, selection };
    }
    return { revision: this.#revision, changed: true };
  }
  /** Compare the requested scalar slice, retaining removed text for undo. Stage new text coordinates and exceptional Property images against the same old state. */
  #planTextReplacement(
    state: TextState,
    command: Extract<
      Command,
      {
        /** Select the SDK command carrying a half-open scalar range and replacement text. */
        kind: 'replace';
      }
    >,
  ): PlannedTextEdit | undefined {
    const { start, end, text } = command;
    const startUnit = state.buffer.blockScalarGapToUtf16Gap(start);
    const removed = state.buffer.readScalarRange(start, end);
    if (removed !== text) {
      const prepared = state.buffer.prepareTextReplacement(start, end, text);
      const splice: Splice = {
        at: start,
        unit: startUnit,
        removed,
        inserted: text,
        removedScalars: end - start,
        insertedScalars: prepared.insertedScalarCount,
      };
      return {
        edit: {
          state,
          splice,
          properties: state.properties.planPropertyChangesForReplacement(splice),
        },
        prepared,
      };
    }
  }
  /** Retire or copy an exact passage for the registered command. Preparation is
   * private until the last participant grants succeed. A detached retirement
   * changes only topology. An attached one also retires its actual point.
   * For an interior cut, prove the removed wording and lost mark identities,
   * combine their inverse with the new arrivals and publish the owner once. */
  commitRetainedPassage(
    revision: number,
    prepare: () => {
      passage: import('./retained-passage.ts').PassageImage;
      relationship?: RelationshipEdit;
      staged?: Editor;
    },
    origin?: EditOrigin,
    admit?: () => void,
  ) {
    return this.#atRevision(revision, () => {
      const captured = this.#captureOrigin(origin);
      const {passage, relationship, staged} = prepare();
      const {effect, plan} = passage;
      if (!!relationship !== (effect.kind !== 'copy')) throw Error('Missing passage effect');
      if (!this.#semanticAuthoring && (effect.kind !== 'remove' || effect.point))
        throw Error('Semantic authoring disabled');
      let edit: Edit;
      let prepared: PlannedTextEdit['prepared'] | undefined;
      if (effect.kind === 'remove') {
        edit = {relationship: relationship!};
        if (effect.point) {
          const removal = this.#catalogue.prepareSemanticCommand({
            kind:'removeProperty',property:effect.point.property,
          }).edit;
          if (!removal.text || removal.text.state.ref.id !== effect.point.block || removal.participants?.length)
            throw Error('Changed passage association');
          edit = {...removal, relationship};
        }
      } else {
        const state = this.#statesById.get(effect.block);
        if (!state) throw Error('Missing passage Text');
        requireActiveTextState(state);
        const {start, end, text, losses} = effect;
        this.#requireOrderedScalarRange(state,start,end);
        const cut = effect.kind === 'cut';
        const splice = this.#planTextReplacement(state, {
          kind:'replace',start,end,text:cut?'':text,
        });
        if (!splice || splice.edit.splice.removed !== (cut?text:''))
          throw Error('Changed passage wording');
        const expected = new Set(losses);
        for (const change of splice.edit.properties) {
          if (change.kind !== 'retired' || !expected.delete(change.before.id))
            throw Error('Unexpected passage mark change');
        }
        if (expected.size) throw Error('Missing passage mark retirement');
        prepared = splice.prepared;
        const retained = staged && this.#byEditor.get(staged);
        if (retained && retained.lifetime !== 'retained') throw Error('Expected detached Text');
        const marks = this.#catalogue.preparePassageMarks(splice.edit,
          state.buffer.scalarLength - (end-start) + splice.edit.splice.insertedScalars,
          effect.arrivals, retained, plan.standoff ?? []);
        edit = {...marks, relationship};
      }
      admit?.();
      this.#installAndPublishEdit(edit, relationship?'move':'semantic', prepared, captured);
      return {changed:true,revision:this.#revision};
    });
  }
  /** Prepare one actor-admitted splice and its typed inserted extent as one Edit.
   * Validate the source and both new seams using the one affected Block's text,
   * then stage the ordinary splice, reject destructive effects, and add the
   * Property's membership patch. For example, replacing a word inside a larger
   * local formatting mark keeps that mark and installs the new Property before
   * any listener can read the new wording. Admission failures precede installation. */
  /* <site id="scry.prepare-native-replacement" contributes="assertion:FaithfulReferenceAuthorship assertion:DocumentReferentialIndependence"/> */
  #prepareReplacementWithAnnotation(
    command: ReplacementAnnotationCommand,
  ) {
    const state = this.#statesById.get(command.block);
    if (!state) throw Error('Expected a local Text Block');
    requireActiveTextState(state);
    const { anchor, head, replacement, spec } = command;
    const start = Math.min(anchor, head);
    const end = Math.max(anchor, head);
    if (!Number.isSafeInteger(anchor) || !Number.isSafeInteger(head) || start === end ||
        typeof replacement !== 'string' || !replacement.length || !replacement.isWellFormed())
      throw Error('Expected nonempty directed source and well-formed replacement');
    this.#requireOrderedScalarRange(state, start, end);
    const text = state.buffer.readWholeText();
    const from = state.buffer.blockScalarGapToUtf16Gap(start);
    const to = state.buffer.blockScalarGapToUtf16Gap(end);
    this.#requireReplacementGraphemeBoundaries(text, from, to);
    const splice = this.#planTextReplacement(state, { kind: 'replace', start, end, text: replacement });
    if (!splice) {
      return { ...this.#catalogue.prepareReplacementProperty(state, spec, {
        start, end, scalarLength: state.buffer.scalarLength,
      }), prepared: undefined };
    }

    const resultingText = text.slice(0, from) + replacement + text.slice(to);
    this.#requireReplacementGraphemeBoundaries(resultingText, from, from + replacement.length);
    for (const change of splice.edit.properties) {
      if (change.kind === 'retired') throw Error('Replacement would retire an existing Property extent');
    }
    for (const hit of this.#catalogue.query(state.ref.id, { kind: 'intersect', start, end })) {
      if (hit.header.owner.kind !== 'block' || hit.header.owner.block !== state.ref.id)
        throw Error('Replacement would alter an extent owned outside this Block');
    }
    const inserted = splice.edit.splice.insertedScalars;
    const annotation = this.#catalogue.prepareReplacementProperty(state, spec, {
      start, end: start + inserted, scalarLength: state.buffer.scalarLength - (end - start) + inserted,
    });
    // Reanchoring surviving extents has no catalogue effects. Retirements have
    // been refused above. Install the new typed membership exactly once instead
    // of using the legacy fallback that gives new marks a boolean true value.
    return {
      property: annotation.property,
      changed: true,
      prepared: splice.prepared,
      edit: { ...annotation.edit, text: {
        ...splice.edit,
        properties: [...splice.edit.properties, ...annotation.edit.text.properties],
      } },
    };
  }
  /** Refuse either UTF-16 seam when it falls inside a logical grapheme in this
   * exact text image. The ordinary SDK's character segmentation owns the policy. */
  #requireReplacementGraphemeBoundaries(text: string, from: number, to: number) {
    const graphemes = segmentLogicalCharacters(text);
    for (const unit of [from, to]) {
      if (unit !== text.length && graphemes.containing(unit)?.index !== unit)
        throw Error('Replacement range must meet legal grapheme boundaries');
    }
  }
  /** Install admitted text, relationships and Properties before advancing history.
   * A forward replacement supplies its prepared buffer. Replay translates the
   * saved splice against the current text and stages it here. The kind selects
   * new history or stack traversal. A structure-only edit publishes to graph
   * and owner observers. A combined edit first notifies the affected Text Block.
   *
   * Pseudocode
   * For replay, prepare the saved replacement against the current text. For a fresh edit,
   *   work out whether removed ranges also require a change to their Property membership.
   * Install the edit, update history and advance the owner revision before notifying anyone.
   * Then notify text, component, relationship and owner listeners in that order.
   * Example: when a paragraph splits, its first text listener can already read the new
   *   paragraph and its moved marks at the committed revision.
   */
  #installAndPublishEdit(
    edit: Edit,
    kind: CommitKind,
    prepared?: ReturnType<TextBuffer['prepareTextReplacement']>,
    origin?: EditOrigin,
    installation?: import('./local-references.ts').Installation,
  ) {
    const wasDirty = this.#hasUnsavedChanges();
    const text = edit.text;
    const splice = text?.splice;
    const baseRevision = this.#revision;
    if (!prepared && text?.splices)
      prepared = text.state.buffer.prepareSurroundSplices(text.splices);
    if (!prepared && text && splice) {
      const state = text.state;
      const { at, unit, removed, inserted } = splice;
      const endUnit = unit + removed.length;
      prepared = state.buffer.prepareTextReplacement(
        at,
        state.buffer.blockUtf16GapToScalarGap(endUnit),
        inserted,
      );
    }
    // Prepare retirement policy and inverse images before the first authoritative write.
    if (!edit.semantics && text?.properties.length && kind !== 'undo' && kind !== 'redo') {
      const semantics = this.#catalogue.prepareLocalMembershipChanges(text);
      if (semantics) edit = { ...edit, semantics };
    }
    const revision = baseRevision + 1;
    // Private plain data only. Never run provider code in this interval.
    if (installation) {
      installation.handles = edit.semantics!.headers.map(change => change.after!.id);
      installation.phase = 'installing';
    }
    this.#installPreparedEdit(edit, kind, revision, prepared, origin);
    if (installation) {
      installation.revision = revision;
      installation.phase = 'installed';
    }
    const metadata = Object.freeze({ revision, dirty: this.#hasUnsavedChanges() });
    this.#publication.publishBlockChanges(edit, baseRevision, metadata);
    edit.component?.publish(revision);
    edit.relationship?.notifyRelationshipListeners(revision);
    this.#publishOwnerChange(metadata, wasDirty);
  }
  /** Install the prepared images without callbacks. History, participant revisions and
   * content identity become coherent before returning. A partial internal failure seals the owner.
   *
   * Pseudocode
   * Install text, component values, ownership and local mark changes under the writer’s guard.
   * Update the Standoff catalogue, stamp revisions and record history before making the edit observable.
   * If an internal failure interrupts installation, seal the owner and report that it must be reopened.
   * Example: if a mark index fails after a text write, an observer cannot read a half-installed edit.
   */
  /* <site id="document.install-prepared-edit" contributes="concept:ComputationalCoherence"/> */
  #installPreparedEdit(
    edit: Edit,
    kind: CommitKind,
    revision: number,
    prepared?: PlannedTextEdit['prepared'],
    origin?: EditOrigin,
  ) {
    const { text } = edit;
    const splice = text?.splice;
    // No provider or caller callbacks are admitted in this interval. An internal
    // invariant failure here can follow a canonical write. Seal the owner and report
    // a fatal condition instead of returning a retryable refusal or publishing a prefix.
    try {
      prepared?.installTextReplacement();
      edit.component?.install(revision);
      edit.relationship?.installMembershipChange();
      if (text) {
        if (text.splices) {
          // The insertions preserve existing endpoint handles; inverse replay
          // removes only their inserted text after intervening actions undo.
          for (const seam of text.splices)
            text.state.properties.installPropertyChanges([], seam, this.#policies);
        } else text.state.properties.installPropertyChanges(text.properties, splice, this.#policies);
        text.state.contentRevision = revision;
      }
      if (edit.participants)
        for (const block of edit.participants) {
          block.state.properties.installPropertyChanges(
            block.properties,
            undefined,
            this.#policies,
          );
          block.state.contentRevision = revision;
        }
      if (edit.semantics) this.#catalogue.installSemanticPatch(edit.semantics);
      edit.relationship?.establishRelationshipRevision(revision);
      this.#journal.recordCommit(edit, kind, revision, origin);
      this.#revision = revision;
      this.#work.transactions++;
    } catch (cause) {
      // Application command admission propagates coded failures so a caller can
      // distinguish a sealed owner from an ordinary, retryable target refusal.
      this.#installationFault = Object.assign(
        new Error('Document installation failed; reopen from persisted content', { cause }),
        { code: 'installation-failed' },
      );
      throw this.#installationFault;
    }
  }
  /** Publish the coherent revision to owner observers last. A dirty observer
   * receives only transitions, including replay across a manual save checkpoint. */
  #publishOwnerChange(metadata: OwnerState, wasDirty: boolean) {
    const countListenerFailure = () => {
      this.#work.listenerFailures++;
    };
    this.#detail.eligibleOwnerListeners += this.#meta.revision.size;
    this.#meta.revision.notifyEligibleListeners(
      metadata,
      () => {
        this.#detail.ownerDeliveries++;
      },
      countListenerFailure,
    );
    if (metadata.dirty !== wasDirty) {
      this.#detail.eligibleOwnerListeners += this.#meta.dirty.size;
      this.#meta.dirty.notifyEligibleListeners(
        metadata,
        () => {
          this.#detail.ownerDeliveries++;
        },
        countListenerFailure,
      );
    }
  }

  /** Revoke public handles without delivering callbacks. Runtime seals every owner
   * before a close hook on one owner can observe another during terminal teardown. */
  beginOwnerClosure() {
    this.#closed = true;
  }

  /** Close owner channels and release active block state and retained history. Previously handed-out editors consult the owner lifetime on their next call. */
  disposeOwnerState() {
    this.#closed = true;
    const countListenerFailure = () => {
      this.#work.listenerFailures++;
    };
    this.#meta.revision.withdrawAndCloseListeners(countListenerFailure);
    this.#meta.dirty.withdrawAndCloseListeners(countListenerFailure);
    this.#journal.dispose();
    for (const state of this.#states) this.#closeBlockState(state);
    this.#ids.clear();
    this.#segments.clear();
    this.#policies.clear();
    this.#catalogue.dispose();
  }
}
