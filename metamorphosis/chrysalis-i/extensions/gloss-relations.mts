/** Document-local conceptual authoring. The provider owns spelling and
 * duplicate policy. The native writer owns authority, integrity and replay.
 * Glossary. [Block](../../ontology/glossary.md#concept-block) identifies one edge.
 * [Epoch](../../ontology/glossary.md#term-epoch) distinguishes live Opens. */
import type { Resource } from '../application/resource-contracts.mts';
import type { CommandRegistry, CommandState } from '../application/command-contracts.mts';
import type { BlockPropertyDescriptor, Ref } from '../sdk.ts';
import type { Contribution } from './document-members.mts';
import { argumentsOf } from '../application/commands.mts';
import { protectDependentEffect } from '../core/local-references.ts';
import { gloss } from './gloss.mts';

export const relation = Object.freeze({
  role: 'gloss/relations@1',
  type: 'gloss/relation@1',
  property: 'gloss/triple@1',
});
export type Triple = {
  /** Local Gloss acting toward target. */ source: string;
  /** Verbatim authored spelling. */ predicate: string;
  /** Local Gloss receiving the arrow, possibly source itself. */ target: string;
};
export type RelationOperation =
  /** Allocate a fresh edge even for a confirmed parallel statement. */
  | { kind: 'create'; value: Triple }
  /** Preserve this leaf and its descriptor when changing direction or spelling. */
  | { kind: 'change'; id: string; value: Triple }
  /** Retire this one ID, never its neighbours. */
  | { kind: 'remove'; id: string };

function validTriple(v: unknown): v is Triple {
  if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).length !== 3) return false;
  const { source, predicate, target } = v as Triple;
  return (
    [source, predicate, target].every((s) => typeof s === 'string' && s.isWellFormed()) &&
    !!source &&
    !!target &&
    /\P{White_Space}/u.test(predicate) &&
    !/[\x00-\x1f\x7f-\x9f\u2028\u2029]/u.test(predicate)
  );
}

/** Register a non-reading leaf whose two mandatory ends participate in R. */
export function conceptualRelationMember(): Contribution {
  return {
    role: relation.role,
    authoring: { dependentRelationship: true, guarded: true },
    receiver: {
      key: relation.type,
      capabilities: [relation.type],
      roles: [],
      validateData: (data) => !Object.keys(data).length,
    },
    descriptors: [
      {
        key: relation.property,
        group: relation.property,
        appliesTo: [relation.type],
        scopes: ['entity'],
        inherit: false,
        validateValue: validTriple,
      },
    ],
    references: {
      property: relation.property,
      fields: { source: gloss.container, target: gloss.container },
    },
  };
}

export function readRelation(lease: Resource, ref: Ref) {
  const descriptor = lease.blockProperties(ref).find((p) => p.type === relation.property);
  if (lease.type(ref) !== relation.type || !descriptor || !validTriple(descriptor.value))
    throw Error('Relationship unavailable');
  return { descriptor, value: descriptor.value };
}
function sameTriple(a: Triple, b: Triple) {
  return a.source === b.source && a.target === b.target && a.predicate === b.predicate;
}

/** Prepare one immutable review. Resolve IDs in this owner, never by wording.
 * Visit the current role once to distinguish two otherwise identical arrows.
 * The reviewing panel receives values only, never the lease or ticket. */
function reviewEffect(lease: Resource, operation: RelationOperation) {
  const revision = lease.revision,
    owner = lease.owner;
  const members = lease.targets(lease.root, relation.role);
  const id = operation.kind === 'create' ? undefined : operation.id;
  const member = members.find((r) => r.id === id);
  if (operation.kind !== 'create' && !member) throw Error('Relationship no longer present');
  const before = member ? readRelation(lease, member) : undefined;
  const value = operation.kind === 'remove' ? undefined : Object.freeze({ ...operation.value });
  if (value && !validTriple(value))
    throw Error('Enter a nonblank single-line predicate without control characters.');
  for (const v of [before?.value, value])
    if (v)
      for (const endpoint of [v.source, v.target]) {
        const parent = lease.parent({ owner, id: endpoint });
        if (
          parent?.role !== gloss.role ||
          parent.parent.id !== lease.root.id ||
          lease.type({ owner, id: endpoint }) !== gloss.container
        )
          throw Error('Gloss endpoint unavailable');
      }
  if (value && before && sameTriple(before.value, value)) throw Error('Relationship unchanged');
  const matches = value
    ? members
        .filter((r) => r.id !== id && sameTriple(readRelation(lease, r).value, value))
        .map((r) => r.id)
    : [];
  if (lease.revision !== revision) throw Error('Stale relationship evidence');
  return Object.freeze({
    kind: operation.kind,
    id,
    before: before?.descriptor,
    value,
    matches: Object.freeze(matches),
    revision,
    owner,
    epoch: lease.epoch,
  });
}
export type RelationPreview = ReturnType<typeof reviewEffect>;
type Issuer = {
  /** Exact live caller, independent of matching stored identities. */ lease: Resource;
  /** Lifetime of this review interaction. */ signal: AbortSignal;
};
const reviews = new WeakMap<RelationPreview, Issuer>();
const tickets = new Map<string, Issuer & { proof: RelationPreview }>();

export function previewRelation(lease: Resource, operation: RelationOperation, signal: AbortSignal) {
  if (signal.aborted || lease.closed) throw Error('Expired interaction');
  const proof = reviewEffect(lease, operation);
  reviews.set(proof, { lease, signal });
  return proof;
}
const keys = {
  create: 'gloss/connect@1',
  change: 'gloss/change-relation@1',
  remove: 'gloss/remove-relation@1',
};

/** R1. Consume the review even on refusal. Compare issuer before looking up
 * any persisted IDs, then re-read the same proposal and conflicting identities.
 * Only the synchronous dispatch can consume this ticket. Never retry on error. */
export function confirmRelation(
  lease: Resource,
  proof: RelationPreview,
  signal: AbortSignal,
  override = false,
) {
  const issuer = reviews.get(proof);
  reviews.delete(proof);
  if (
    issuer?.lease !== lease ||
    issuer.signal !== signal ||
    signal.aborted ||
    lease.closed ||
    proof.epoch !== lease.epoch
  )
    throw Error('Original issuing lease and invocation required');
  if (proof.owner !== lease.owner || proof.revision !== lease.revision)
    throw Error('Stale relationship review');
  const current = reviewEffect(lease, {
    kind: proof.kind,
    id: proof.id,
    value: proof.value,
  } as RelationOperation);
  if (
    current.before?.id !== proof.before?.id ||
    JSON.stringify(current.before) !== JSON.stringify(proof.before) ||
    current.matches.length !== proof.matches.length ||
    current.matches.some((id, i) => id !== proof.matches[i])
  )
    throw Error('Stale relationship review');
  if (Boolean(current.matches.length) !== override)
    throw Error('Duplicate decision required for this proposal');
  const ticket = crypto.randomUUID();
  tickets.set(ticket, { ...issuer, proof });
  try {
    const target = proof.kind === 'change' ? { owner: lease.owner, id: proof.id! } : lease.root;
    lease.dispatch(
      target,
      keys[proof.kind],
      { ticket },
      { epoch: proof.epoch, revision: proof.revision },
      undefined,
      undefined,
      signal,
    );
  } finally {
    tickets.delete(ticket);
  }
}

/** Bind a reviewed operation to one native primitive. Create appends with
 * receiving edit, change sets one group, remove retires only the chosen ID.
 * Preserve the installed descriptor ID across all same-leaf changes. */
export function installRelationCommands(commands: CommandRegistry) {
  for (const kind of ['create', 'change', 'remove'] as const) {
    const args = argumentsOf({ ticket: { type: 'string' } });
    function consumeReview(ticket: string, state: CommandState) {
      const request = tickets.get(ticket);
      tickets.delete(ticket);
      if (!request || request.signal.aborted) throw Error('Relationship confirmation required');
      const { proof, lease } = request;
      if (
        proof.kind !== kind ||
        state.root.owner !== proof.owner ||
        state.revision !== proof.revision ||
        state.target.id !== (kind === 'change' ? proof.id : state.root.id)
      )
        throw Error('Stale relationship target');
      const id = proof.id ?? crypto.randomUUID(),
        type = relation.type;
      const after: BlockPropertyDescriptor | undefined = proof.value
        ? Object.freeze({
            id: proof.before?.id ?? crypto.randomUUID(),
            type: relation.property,
            value: proof.value,
          })
        : undefined;
      const effect = {
        lease,
        epoch: proof.epoch,
        revision: proof.revision,
        root: lease.root,
        id,
        type,
        before: proof.before,
        after,
      };
      return effect;
    }
    if (kind === 'change') {
      commands.register<{ ticket: string }>({
        key: keys.change,
        contextual: true,
        targetKind: 'block',
        action: 'edit',
        args,
        prepare({ ticket }, state) {
          const effect = consumeReview(ticket, state);
          return protectDependentEffect(
            {
              kind: 'blockProperty' as const,
              command: { kind: 'set' as const, type: relation.property, value: effect.after!.value },
            },
            effect,
          );
        },
      });
      continue;
    }
    commands.register<{ ticket: string }>({
      key: keys[kind],
      contextual: true,
      targetKind: 'document',
      action: 'structure',
      args,
      prepare({ ticket }, state) {
        const effect = consumeReview(ticket, state);
        const { id, type, after } = effect;
        if (kind === 'remove')
          return protectDependentEffect({ kind: 'assemble' as const, place: [], retire: [id] }, effect);
        const index = state.targets(state.root, relation.role).length;
        return protectDependentEffect(
          {
            kind: 'assemble' as const,
            create: [{ id, type, properties: [after!] }],
            place: [{ parent: state.root.id, child: id, role: relation.role, index }],
            standoff: [],
          },
          { ...effect, index },
        );
      },
    });
  }
}
