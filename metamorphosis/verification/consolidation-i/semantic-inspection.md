# Consolidation I · Semantic Inspection

Each specimen is verbatim from the integration merge `6c5d96296fe780f214b72488167f664691ca685a`. The milestone qualification verifies that these executable files are byte-identical at the tag target. Read the specimens together with the [acceptance record](acceptance.md).

## Text and Standoff Property

A Text Block carries versioned provider-owned data, including the text. Its logical Property identity, ownership, semantic payload and placed extents have separate roles. Document-owned Properties may target more than one local Block. A native range is half-open in Block-local Unicode scalar gaps. In a live session numeric handles identify Properties and Segments. The persisted representation uses opaque identifiers. The position snapshot and the semantic identity have different lifetimes. [Domain foundations](../../ontology/domain-foundations.md) · [Agent and authoring assertions](../../semantica/assertions.xml)

```ts
export interface WireBlock {
  /** Persistent Block identifier local to this wire owner. */
  id: string;
  /** Registered provider type that interprets the data payload. */
  type: string;
  /** Most recent stored revision of this Block record. */
  rev: number;
  /** Provider-owned JSON payload, including the canonical text field for a text-bearing Block. */
  data: Record<string, unknown>;
  /** Attached extension-authored Block properties preserved through file round trips. */
  properties: WireBlockProperty[];
}
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/application/wire.mts#L25-L36)

```ts
export type StandoffAnchor =
  | {
      /** Nonempty covered text. */ readonly kind: 'range';
      /** Inclusive source scalar gap. */ readonly start: BlockScalarGap;
      /** Exclusive source scalar gap. */ readonly end: BlockScalarGap;
    }
  | {
      /** Intentional zero-width annotation. */ readonly kind: 'point';
      /** Source scalar gap including gap zero and EOF. */ readonly at: BlockScalarGap;
      /** Side of text inserted exactly at the point. */ readonly affinity: 'before' | 'after';
    };
export interface StandoffSegment<Identity extends string | number = number> {
  /** Stable numeric handle in a live Document or an opaque persisted ID in a retrieved edition. */
  readonly id: Identity;
  /** Current target's local Block ID in this Document. */
  readonly block: string;
  /** Authored rank within this Property. Equal ranks retain their relative order in the
   * admitted segment array across mutation, replay, capture and reconstruction. */
  readonly order: number;
  /** Numeric snapshot valid at the revision read. */
  readonly anchor: StandoffAnchor;
}
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/sdk/standoff.ts#L26-L47)

```ts
export interface StandoffHeader<Identity extends string | number = number> {
  /** Transaction authority's Document ID. */
  readonly document: string;
  /** Stable numeric handle in a live Document or an opaque persisted ID in a retrieved edition. */
  readonly id: Identity;
  /** Authored owner determining eligible target Blocks. */
  readonly owner: PropertyOwner;
  /** Registered semantic policy key. */
  readonly type: string;
  /** Detached, recursively immutable semantic payload. */
  readonly value: JsonValue;
  /** Detached authored metadata, shared by all segments. */
  readonly meta: Readonly<Record<string, JsonValue>>;
  /** Authored Property rank in its Document. Equal ranks preserve their relative order in
   * the admitted Property array. Session handles have no ordering meaning. */
  readonly order: number;
}
export interface StandoffProperty extends StandoffHeader {
  /** All active segments in authored order at the same revision. */
  readonly segments: readonly StandoffSegment[];
}
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/sdk/standoff.ts#L48-L68)

A mounted editor borrows the owning Document's active Block state. The text buffer and local endpoint index are retained as needed by the writer and structural history.

```ts
export interface TextState {
  /** Active membership permits reads and writes. History can restore a retained state.
   * Closed means the final retention claim or owner ended and its dependants were released. */
  lifetime: 'active' | 'retained' | 'closed';
  /** Last installed text or Property revision, or the admitted durable value. Untouched new text has no value. */
  contentRevision?: number;
  /** Owner-field subscriptions made through this editor. Terminal retirement withdraws them with their close hooks. */
  ownerSubscriptions: Set<() => void>;
  /** Stable owner and local Block identity used to target published changes. */
  ref: Ref;
  /** Authoritative text and coordinate directory for this bound Block. */
  buffer: TextBuffer;
  /** Authoritative live standoff records and their indices for this Block, updated with its text
   * before delivery. */
  properties: Properties;
  /** Block-specific subscribers eligible for text or Property deltas affecting this state. */
  listeners: Channel<Delta>;
}
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/core/document-edit.ts#L15-L32)

**Inspection finding.** Semantic identity is attached to the Property and Segment, whereas coordinates are observations of a revision. The unchanged SDK can represent points and multiple extents. The SQLite coordinate and identifier choices below belong to a particular saved projection.

## Execution, review and native approval

The execution borrow provides discovered registrations, checks exact issuance and runs a scoped task. The view contract exposes whole detached review state and explicit commands. Knowledge providers and the native Document writer are outside that presentation contract. A retained presentation command is an offered action whose eligibility must be checked when invoked.

```ts
export interface AgentExecution {
  /** Retirement of the acquired provider or its borrower. */
  readonly lifetime: AbortSignal;
  /** Run a provider, superseding any active run within this acquisition. */
  run(request: AgentRun): Promise<AgentProposal | undefined>;
  /** Verify a detached object from this borrow against the exact original provider registration and capture. */
  matches(proposal: AgentProposal, registration: symbol, source: AgentSourceEvidence): boolean;
}

```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/mutable/agents-gateway.mts#L74-L82)

```ts
export interface ResearchView {
  /** Choices from the actual application registration, in installed order. */
  readonly providers: readonly { id: string; name: string }[];
  /** A mounted renderer may observe this occurrence's current detached result. */
  observe(publish: (state: ResearchViewState) => void): () => void;
  /** Start the explicitly selected provider under a new captured review. */ investigate(provider: string): void;
  /** Close this occurrence and withdraw its governed review and tasks. */ close(): void;
}

/** Mount one trusted view over detached state, returning its presentation cleanup. */
export type ResearchPresenter = (mount: HTMLElement, view: ResearchView) => () => void;
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/mutable/research-presentation-contract.mts#L21-L31)

```ts
    dispatch(command, revision, lifetime) {
      requireLiveLease();
      lifetime?.throwIfAborted();
      const detached = structuredClone(command);
      requireLiveLease();
      return dispatchLeasedStandoff(detached, revision, () => lifetime?.throwIfAborted());
    },
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/application/lease.mts#L193-L199)

**Inspection finding.** The generated trace cites the task/approval eligibility and generation dependencies. Its friendly action label cannot attest that an outstanding approval is still eligible. The final lease recheck after the external authorizer is a live native guard. The adverse Gate B specimen proved that removing the recheck allowed the named test to detect the missing refusal. A successful review names the originating provider and approving participant in its current view. This is separate from native Save and supplies no archival provenance. [Generated trace](../../chrysalis-i/experiments/semantex-i/AgentReview.trace.json) · [Gate B adverse controls](../../chrysalis-i/experiments/semantex-i/evidence/gate-b/adverse-controls.json)

## Retirement cleanup ownership

The Edition admits and retains the temporary highlight. Research supplies its intent and holds a conditional early-release operation.

```ts
          function clearPreview() {
            scope.removeEventListener('abort', clearPreview);
            for (const release of releases.splice(0)) release();
          }
          try {
            for (const [id, ranges] of blocks) {
              const s = surfaces.get(id);
              if (s) releases.push(s.preview(ranges));
            }
          } catch (e) {
            clearPreview();
            throw e;
          }
          scope.addEventListener('abort', clearPreview, { once: true });
          return clearPreview;
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/extensions/edition-context.mts#L314-L328)

```ts
        } finally {
          // The edition releases its preview when the capture expires. An
          // explicit release is only valid while this borrow still survives.
          if (!lifetime.aborted) clearPreview();
        }
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/mutable/providers/research-review-controller.mts#L120-L124)

**Inspection finding.** The glossary calls previews “Caller-owned temporary ranges.” In this pairing the caller owns request intent and early withdrawal, while the Edition owns the installed range and terminal cleanup. Existing task and approval declarations qualified late delivery and native admission. They did not, on their own, distinguish this cleanup handoff. The original failure occurred after authority had been properly refused. The browser observed an expired-capability error even though the Document stayed clean. The scoped [Retirement Cleanup Ownership candidate](../../semantica/proposals/retirement-cleanup-ownership.experimental.xml) records this difference. It awaits a second independent realisation before any claim of reuse. [Glossary definition](../../ontology/glossary.md#term-preview) · [The historical failed replay](../../chrysalis-i/experiments/semantex-i/evidence/gate-b/browser-attempts.txt)

## Collection admission

The native membership/Knowledge sources determine the affected identities. Experimental placement sees only the current edits and a mount-local ordinal. Its guard keeps the installed state across a refused gap.

```ts
    /** Install the next delta. Ignore older or duplicate ordinals, refuse a
     * gap without staging edits, and examine only the submitted keys. */
    apply(next: number, edits: readonly PlacementEdit<Value, Rank>[]) {
      if (disposed || next <= sequence) return false;
      if (settling) throw Error('Reentrant ordered collection publication');
      if (next !== sequence + 1) throw Error('Ordered placement sequence gap');
      settling = true;
      try {
        if (work) work.localRows += edits.length;
        const keys = new Set<string>();
        for (const edit of edits) {
          const key = edit.kind === 'upsert' ? edit.row.key : edit.key;
          if (keys.has(key)) throw Error('Duplicate key in ordered placement publication');
          keys.add(key);
        }
        return installAdmittedEdits(next, edits);
      } finally { settling = false; }
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/metamorphosis/chrysalis-i/experiments/semantex-i/ordered-placement.ts#L204-L220)

**Inspection finding.** A placement ordinal records a sequence of installed local presentations. It conveys no native revision, durable identity or replay obligation. A detached row can keep the same shell while its excerpt demand ends. Gate A separately qualified hidden residency, demand withdrawal, and retirement. A deliberate filter or sort supplies a new snapshot. [Gate A review](../../chrysalis-i/experiments/semantex-i/iic-gate-a-review.md)

## SQL boundary

These are actual prepared reads from the SQLite Saved Facts implementation, followed by the overlap predicate demonstrated by the schema test. They return projections of indexed data. The live Chrysalis writer remains the authority over current Text Blocks and Standoff Properties.

```ts
  const block=db.prepare('SELECT guid,typename,coordinate,cellCount,attributes FROM Block WHERE resourceGuid=? AND guid=?');
  const edges=db.prepare("SELECT targetBlockGuid,targetScope,kind,slot,ordinal FROM BlockRelation WHERE sourceBlockGuid=? AND kind!='presentation' ORDER BY ordinal LIMIT 100002");
  const segments=db.prepare('SELECT attributes,definitionBlockGuid FROM StandoffProperty WHERE sourceBlockGuid=?');
  const definition=db.prepare('SELECT attributes FROM AnnotationDefinition WHERE resourceGuid=? AND ownerBlockGuid=? AND annotationId=?');
  const runs=db.prepare('SELECT text,boundaries FROM BlockTextRun WHERE blockGuid=? ORDER BY ordinal');
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/src/knowledge-sqlite/saved-facts.ts#L16-L20)

```ts
  assert.deepEqual(db.prepare('SELECT guid FROM StandoffProperty WHERE sourceBlockGuid=? AND startIndex < ? AND endIndex > ?').all('b',8,5),[{guid:'s2'}]);
```

[Verbatim source at the integration merge](https://github.com/argimenes/mutable-os/blob/6c5d96296fe780f214b72488167f664691ca685a/src/knowledge-sqlite/schema.test.mjs#L112-L112)

**Inspection finding.** `StandoffProperty` in this SQLite schema is a segment row. Its `logicalGuid` associates rows of a shared logical property. `sourceBlockGuid` addresses the Block containing a segment. SQLite locations are half-open in the row's `coordinate` representation, `cell` or `utf16`, while the current Chrysalis SDK expresses native positions as scalar gaps. The tested predicate is a nonempty-range overlap witness. Point membership requires its own boundary rule. The Saved Facts path checks the saved Resource snapshot and reads the Block and its indexed annotation rows separately. The saved projector does not directly accept the `mutable.chrysalis` format. These choices establish neither canonical authority nor a universal address. [SQLite row schema](../../../src/knowledge-sqlite/migrations/mutable/0008-propositions.sql#L20) · [Saved projector](../../../src/knowledge-sqlite/saved-projection.ts#L43) · [Native SegmentQuery](../../chrysalis-i/sdk/standoff.ts#L112)

## Glossary

- [Document authority](../../ontology/glossary.md#term-document-authority) — The native writer governing revision, mutation, history and dirty state.
- [Agent proposal](../../ontology/glossary.md#concept-agent-proposal) — A detached suggestion within an eligible review.
- [Capability](../../ontology/glossary.md#concept-capability) — A scoped operation governed by its providing authority.
- [Preview](../../ontology/glossary.md#term-preview) — An ephemeral range in this edition.
- [Segment](../../ontology/glossary.md#term-segment) — An identified extent of a Standoff Property.
- [Position and range](../../ontology/glossary.md#concept-position) — Positions here are Block-local gaps, with origin and unit defined by their respective wire or projection contracts.
