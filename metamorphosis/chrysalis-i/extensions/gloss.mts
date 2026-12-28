/** Gloss vocabulary, commands and explicit local reads. Only the native
 * Document owns records. Callers discard snapshots when their demand ends.
 * Glossary. [Block](../../ontology/glossary.md#concept-block) owns a definition.
 * [Property](../../ontology/glossary.md#term-property) identifies one use. */
import type { Ref, JsonValue, BlockPropertyType } from '../sdk.ts';
import type { Resource } from '../application/resource-contracts.mts';
import type { CommandRegistry } from '../application/command-contracts.mts';
import { argumentsOf } from '../application/commands.mts';
import { prepareJointEffect } from '../core/supplementary.ts';
import { types } from './foundation.ts';

// Concrete identifiers for the paired role, receiver and descriptor contracts
// documented on Supplement. Commands and the renderer share the same spelling.
export const gloss = Object.freeze({
  root: types.document,
  definitions: 'gloss/definitions@1',
  definition: 'gloss/definition@1',
  articulation: 'gloss/articulation@1',
  relations: 'gloss/relations@1',
  relation: 'gloss/relation@1',
  endpoints: 'gloss/endpoints@1',
  attachment: 'gloss/attachment@1',
});
/** Exact raw wording and the author's deliberate interpretation, independent of suggestions. */
export type Articulation = {
  /** Text including original separators. */ raw: string;
  /** Only prefix treats the first colon as a delimiter. */ interpretation: 'plain' | 'prefix';
  /** Existing spelling, preserved but not authored here. */ alias?: string;
};
const literal = (x: unknown): x is string => typeof x === 'string' && x.isWellFormed();
const record = (v: JsonValue): v is Record<string, JsonValue> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
/* Unknown fields require a provider that can edit them losslessly. Plain
 * wording stays opaque even when the first colon follows a familiar type. */
function acceptsArticulation(v: JsonValue) {
  return (
    record(v) &&
    Object.keys(v).every((k) => ['raw', 'interpretation', 'alias'].includes(k)) &&
    literal(v.raw) &&
    (v.alias === undefined || literal(v.alias)) &&
    (v.interpretation === 'plain' || (v.interpretation === 'prefix' && v.raw.indexOf(':') > 0))
  );
}
/** Supply the two required value schemas. Endpoint identity is checked at
 * graph admission after all receivers exist. No duplicate or cycle filter. */
export function glossDescriptors(): BlockPropertyType[] {
  return [gloss.articulation, gloss.endpoints].map((key, index) => ({
    key,
    group: key,
    appliesTo: [index ? gloss.relation : gloss.definition],
    scopes: ['entity'],
    inherit: false,
    validateValue: index
      ? (v) =>
          record(v) &&
          Object.keys(v).length === 3 &&
          literal(v.source) &&
          literal(v.target) &&
          literal(v.predicate)
      : acceptsArticulation,
  }));
}

/** Source evidence at invocation. Coordinates count Unicode scalar gaps in
 * one Block, exclusive end, for the named epoch and writer revision. */
export interface GlossCapture {
  /** Text Block ID. */ block: string;
  /** Inclusive local gap. */ start: number;
  /** Exclusive local gap. */ end: number;
  /** Literal preimage. */ wording: string;
  /** Issuing owner revision. */ revision: number;
  /** Live Open identity. */ epoch: string;
}

/** Resolve the descriptor even for a Gloss with no uses. */
export function articulation(lease: Resource, ref: Ref) {
  if (lease.type(ref) !== gloss.definition) throw Error('Gloss unavailable');
  return lease.blockProperties(ref)[0].value as Articulation;
}

/** Take one complete preview from the lease, independent of mounted marks.
 * Identity of the object itself is required on confirmation. */
export function previewGlossDeletion(lease: Resource, ref: Ref) {
  const revision = lease.revision;
  const value = articulation(lease, ref);
  const uses = lease.semantics.properties(gloss.attachment).filter((p) => p.value === ref.id);
  const edges = lease.targets(lease.root, gloss.relations).flatMap((edge) => {
    const ends = lease.blockProperties(edge)[0].value as {
      source: string;
      target: string;
      predicate: string;
    };
    return ends.source === ref.id || ends.target === ref.id ? [{ id: edge.id, ...ends }] : [];
  });
  if (lease.revision !== revision) throw Error('Preview changed');
  // A presentation cannot change the selected identity or the displayed
  // incident list and still hold a confirmation for a different operation.
  const preview = Object.freeze({
    id: ref.id,
    revision,
    value,
    uses: Object.freeze(uses),
    edges: Object.freeze(edges.map((e) => Object.freeze(e))),
  });
  previews.set(preview, {
    lease,
    id: ref.id,
    revision,
    uses: uses.map((p) => p.id),
    edges: edges.map((e) => e.id),
  });
  return preview;
}
/** Private confirmation evidence expires with the preview or on first use.
 * Only synchronous dispatch can see a matching invocation. */
type Closure = {
  /** Actual issuing lease. */ lease: Resource;
  /** Local root selected by the author. */ id: string;
  /** Exact native image. */ revision: number;
  /** All targeting Property handles. */ uses: number[];
  /** Distinct incident relation IDs. */ edges: string[];
};
const previews = new WeakMap<object, Closure>();
const confirmations = new Map<string, Closure>();

/** Run one confirmed removal. Keeping the invocation strictly synchronous
 * prevents command catalogue callers from manufacturing a destructive plan. */
export function confirmGlossDeletion(
  lease: Resource,
  preview: ReturnType<typeof previewGlossDeletion>,
  signal?: AbortSignal,
) {
  const proof = previews.get(preview);
  if (!proof || proof.lease !== lease || proof.revision !== lease.revision)
    throw Error('Stale deletion preview');
  previews.delete(preview);
  const ticket = crypto.randomUUID();
  confirmations.set(ticket, proof);
  try {
    lease.dispatch(
      { owner: lease.owner, id: proof.id },
      'gloss/delete@1',
      { ticket },
      { epoch: lease.epoch, revision: proof.revision },
      undefined,
      undefined,
      signal,
    );
  } finally {
    confirmations.delete(ticket);
  }
}

/** Register structure commands on this host. The writer recomputes closure,
 * checks grants and allocates use IDs inside its existing revision guard. */
export function installGlossCommands(commands: CommandRegistry) {
  const text = { type: 'string' },
    gap = { type: 'integer', minimum: 0 };
  commands.register<GlossCapture & Articulation>({
    key: 'gloss/create@1',
    title: 'Create Gloss',
    targetKind: 'standoff.text',
    contextual: true,
    action: 'structure',
    args: argumentsOf({
      block: text,
      start: gap,
      end: gap,
      wording: text,
      epoch: text,
      revision: gap,
      raw: text,
      interpretation: { enum: ['plain', 'prefix'] },
    }),
    prepare(c, state) {
      if (
        c.block !== state.target.id ||
        state.revision !== c.revision ||
        c.start >= c.end ||
        state.readRange(c.start, c.end) !== c.wording
      )
        throw Error('Source changed');
      const id = crypto.randomUUID();
      const value = { raw: c.raw, interpretation: c.interpretation };
      return prepareJointEffect(
        {
          kind: 'assemble' as const,
          create: [
            {
              id,
              type: gloss.definition,
              properties: [{ id: crypto.randomUUID(), type: gloss.articulation, value }],
            },
          ],
          place: [
            {
              child: id,
              parent: state.root.id,
              role: gloss.definitions,
              index: state.targets(state.root, gloss.definitions).length,
            },
          ],
        },
        {
          kind: 'create',
          epoch: c.epoch,
          first: {
            type: gloss.attachment,
            value: id,
            meta: {},
            owner: { kind: 'document' },
            segments: [{ block: c.block, order: 0, anchor: { kind: 'range', start: c.start, end: c.end } }],
          },
        },
      );
    },
  });
  commands.register<{ ticket: string }>({
    key: 'gloss/delete@1',
    title: 'Delete Gloss',
    targetKind: 'block',
    contextual: true,
    action: 'structure',
    args: argumentsOf({ ticket: text }),
    applicable: (state) => state.type(state.target) === gloss.definition || 'irrelevant',
    prepare({ ticket }, state) {
      const proof = confirmations.get(ticket);
      if (
        !proof ||
        proof.id !== state.target.id ||
        proof.revision !== state.revision ||
        proof.lease.owner !== state.root.owner
      )
        throw Error('Confirmed preview required');
      confirmations.delete(ticket);
      return prepareJointEffect(
        { kind: 'assemble' as const, place: [], retire: [proof.id, ...proof.edges] },
        { kind: 'target', id: proof.id, uses: proof.uses },
      );
    },
  });
}
