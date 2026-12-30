/** Flint Gloss vocabulary. Each thought owns ordinary child Blocks.
 * The optional link specimen exercises incident closure only.
 * Glossary. [Block](../../ontology/glossary.md#concept-block) owns native content.
 * [Gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars.
 * [Property](../../ontology/glossary.md#term-property) identifies one use. */
import {installGlossCompositionCommand} from './gloss-composition.mts';
export {beginGlossDraft} from './gloss-composition.mts';
import type { InstalledVocabulary, Ref } from '../sdk.ts';
import type { CommandRegistry } from '../application/command-contracts.mts';
import type { Resource } from '../application/resource-contracts.mts';
import { argumentsOf } from '../application/commands.mts';
import { withLocalIntent, dependentRetirements } from '../core/local-references.ts';
import type { Contribution } from './document-members.mts';
import { owned, sequence } from './topology.ts';
import { types } from './foundation.ts';

/** Stable wire spellings shared with the extension's views. */
export const gloss = Object.freeze({
  role: 'gloss/items@1',
  container: 'gloss/container@1',
  type: 'gloss/type@1',
  use: 'gloss/use@1',
  links: 'gloss/links@1',
  link: 'gloss/link@1',
  ends: 'gloss/local-link@1',
});
const wellFormed = (v: unknown): v is string => typeof v === 'string' && v.isWellFormed();
export const validType = (v: unknown): v is string => wellFormed(v) && /\S/u.test(v);

/** One container provider, including its optional author label and range use.
 * Child ownership is independent of any intellectual relationship provider. */
export function glossMember(): Contribution {
  return {
    role: gloss.role,
    independentRoot: true,
    authoring: { firstRange: true, wholeUse: true, confirmedClosure: true },
    receiver: {
      key: gloss.container,
      capabilities: [gloss.container, 'composition.host', 'text.composite', 'visual.surface'],
      roles: [owned('content', 'document.content', 'subject')],
      movableRoles: ['content'],
      navigation: sequence('content'),
      validateData: (data) => !Object.keys(data).length,
    },
    descriptors: [
      {
        key: gloss.type,
        group: gloss.type,
        appliesTo: [gloss.container],
        scopes: ['entity'],
        inherit: false,
        validateValue: validType,
      },
    ],
    use: {
      key: gloss.use,
      label: 'Gloss',
      anchorKinds: ['range'],
      includeStart: false,
      includeEnd: false,
      replaced: 'coverReplacement',
      deleted: 'removeSegment',
      finalSegment: 'retireProperty',
      validateValue: wellFormed,
    },
  };
}

/** This native fixture has its own role and exact endpoint declaration. It
 * is optional and supplies no authoring command or universal graph semantics. */
export function incidentMember(): Contribution {
  return {
    role: gloss.links,
    authoring: { restoreOnly: true, dependentRelationship: true },
    receiver: {
      key: gloss.link,
      capabilities: [gloss.link],
      roles: [],
      validateData: (data) => !Object.keys(data).length,
    },
    descriptors: [
      {
        key: gloss.ends,
        group: gloss.ends,
        appliesTo: [gloss.link],
        scopes: ['entity'],
        inherit: false,
        validateValue: (v) =>
          !!v &&
          typeof v === 'object' &&
          !Array.isArray(v) &&
          Object.keys(v).length === 3 &&
          'source' in v &&
          'target' in v &&
          'predicate' in v &&
          wellFormed(v.source) &&
          wellFormed(v.target) &&
          wellFormed(v.predicate),
      },
    ],
    references: { property: gloss.ends, fields: { source: gloss.container, target: gloss.container } },
  };
}

/** Capture one current half-open directed selection's normalised extent. */
export interface GlossDraft {
  /** Invoking Open. */ epoch: string;
  /** Writer revision at capture. */ revision: number;
  /** Active source ID. */ block: string;
  /** Inclusive scalar gap. */ start: number;
  /** Exclusive scalar gap. */ end: number;
  /** Captured source preimage. */ wording: string;
  /** Exact unsent wording. */ raw: string;
  /** Literal, explicit first-colon reading, or independent chosen type. */ choice:
    | 'plain'
    | 'prefix'
    | 'named';
  /** Deliberately picked spelling, independent of wording. */ named?: string;
}

/** Resolve only at creation. The optional descriptor and native text are
 * sufficient on every subsequent Open, even after a type gains a colon. */
export function interpretDraft({ raw, choice, named }: Pick<GlossDraft, 'raw' | 'choice' | 'named'>) {
  if (!wellFormed(raw)) throw Error('Invalid wording');
  if (choice === 'plain') return { text: raw, type: undefined };
  const colon = raw.indexOf(':');
  const type = choice === 'named' ? named : colon > 0 ? raw.slice(0, colon) : undefined;
  if (!validType(type)) throw Error('Choose a non-blank type or Plain text.');
  return { text: choice === 'named' ? raw : raw.slice(colon + 1), type };
}

/** Read every owned constituent only on explicit local demand. Keep
 * postorder so children retire before their parent. Never flatten the tree
 * for editing or read the contents from a different Open. */
export function inspectGloss(lease: Resource, registry: InstalledVocabulary, root: Ref) {
  if (lease.type(root) !== gloss.container) throw Error('Gloss unavailable');
  const records: { ref: Ref; kind: string; text?: string }[] = [];
  function visit(ref: Ref) {
    const def = registry.block(lease.type(ref));
    for (const r of def.roles)
      if (r.end === 'subject' && r.kind === 'owned')
        for (const child of lease.targets(ref, r.name)) visit(child);
    records.push({
      ref,
      kind: def.key,
      text: def.capabilities.includes('standoff.text') ? lease.editor(ref).read() : undefined,
    });
  }
  visit(root);
  const descriptor = lease.blockProperties(root).find((p) => p.type === gloss.type);
  return { root, descriptor, type: descriptor?.value as string | undefined, records };
}

/** Author-visible proof for one exact lease and revision. The hidden
 * confirmation captures immutable IDs independently of any displayed row. */
interface Confirmation {
  /** Issuing live resource. */ lease: Resource;
  /** Issuing Open identity at preview. */ epoch: string;
  /** Current owner version. */ revision: number;
  /** Selected root. */ id: string;
  /** Postorder owned IDs and incident link IDs. */ retire: string[];
  /** All targeting uses including multipart Properties. */ uses: number[];
}
const previews = new WeakMap<object, Confirmation>();
const tickets = new Map<string, Confirmation>();

/** Read every targeting use and incident identity, even when no mark is
 * visible. The writer independently verifies this preview at installation. */
export function previewRemoval(lease: Resource, registry: InstalledVocabulary, root: Ref) {
  const revision = lease.revision;
  const selected = inspectGloss(lease, registry, root);
  const uses = lease.semantics
    .headers(gloss.use)
    .filter((h) => h.value === root.id)
    .map((h) => {
      const use = lease.semantics.property(h.id);
      if (!use) throw Error('Incomplete targeting use');
      return use;
    });
  // A child can also be a source for a different thought. Disclose those
  // departing parts separately without treating their targets as retired.
  const sources = selected.records.flatMap((row) =>
    row.text === undefined
      ? []
      : lease.semantics
          .query(row.ref.id, { kind: 'block' })
          .filter(
            (hit) =>
              hit.header.owner.kind === 'document' &&
              !(hit.header.type === gloss.use && hit.header.value === root.id),
          ),
  );
  const roles = registry.block(lease.type(lease.root)).roles;
  const owned = new Set(selected.records.map(row => row.ref.id));
  const edges = dependentRetirements(owned, roles,
    role => lease.targets(lease.root, role), ref => lease.blockProperties(ref));
  if (lease.revision !== revision) throw Error('Stale preview');
  const preview = Object.freeze({ selected, edges, uses: Object.freeze(uses), sources: Object.freeze(sources) });
  previews.set(preview, {
    lease,
    epoch: lease.epoch,
    revision,
    id: root.id,
    uses: uses.map((u) => u.id),
    retire: [...selected.records.map((row) => row.ref.id), ...edges.map((e) => e.id)],
  });
  return preview;
}

/** Confirm one live preview through the registered synchronous command. */
export function confirmRemoval(
  lease: Resource,
  preview: ReturnType<typeof previewRemoval>,
  signal?: AbortSignal,
) {
  const proof = previews.get(preview);
  if (!proof || proof.lease !== lease || lease.closed || proof.epoch !== lease.epoch || proof.revision !== lease.revision) throw Error('Stale preview');
  previews.delete(preview);
  const ticket = crypto.randomUUID();
  tickets.set(ticket, proof);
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
    tickets.delete(ticket);
  }
}

/** Install contextual operations. The provider supplies intent. The
 * native writer proves actual membership, targets and mutation participants. */
export function installGlossCommands(commands: CommandRegistry, registry: InstalledVocabulary) {
  installGlossCompositionCommand(commands, registry);
  const text = { type: 'string' },
    gap = { type: 'integer', minimum: 0 };
  const createArgs = argumentsOf({
    epoch: text,
    revision: gap,
    block: text,
    start: gap,
    end: gap,
    wording: text,
    raw: text,
    choice: { enum: ['plain', 'prefix', 'named'] },
    named: text,
  });
  commands.register<GlossDraft>({
    key: 'gloss/create@1',
    title: 'Create Gloss',
    action: 'structure',
    contextual: true,
    targetKind: 'standoff.text',
    args: {
      ...createArgs,
      required: ['epoch', 'revision', 'block', 'start', 'end', 'wording', 'raw', 'choice'],
    },
    prepare(c, state) {
      if (
        c.revision !== state.revision ||
        c.block !== state.target.id ||
        c.start >= c.end ||
        state.readRange(c.start, c.end) !== c.wording
      )
        throw Error('Source changed');
      const { text, type } = interpretDraft(c);
      const id = crypto.randomUUID(),
        child = crypto.randomUUID();
      return withLocalIntent(
        {
          kind: 'assemble' as const,
          create: [
            {
              id,
              type: gloss.container,
              properties:
                type === undefined ? [] : [{ id: crypto.randomUUID(), type: gloss.type, value: type }],
            },
            { id: child, type: types.text, text },
          ],
          place: [
            {
              child: id,
              parent: state.root.id,
              role: gloss.role,
              index: state.targets(state.root, gloss.role).length,
            },
            { child, parent: id, role: 'content', index: 0 },
          ],
          standoff: [], // Existing authored-seed route admits initial descriptors and requires receiving root edit.
        },
        {
          kind: 'first',
          epoch: c.epoch,
          seed: {
            type: gloss.use,
            value: id,
            meta: {},
            owner: { kind: 'document' },
            segments: [{ block: c.block, order: 0, anchor: { kind: 'range', start: c.start, end: c.end } }],
          },
        },
      );
    },
  });
  // Flint media does not register the desktop-wide move primitive.
  // Restrict this ordinary placement to one existing direct child of G.
  commands.register<{ child: string; offset: number }>({
    key: 'gloss/reorder@1',
    title: 'Reorder Gloss Block',
    action: 'structure',
    contextual: true,
    targetKind: 'block',
    args: argumentsOf({ child: text, offset: { enum: [-1, 1] } }),
    applicable: (s) =>
      (s.type(s.target) === gloss.container && s.movable(s.target, 'content')) || 'irrelevant',
    prepare({ child, offset }, state) {
      const siblings = state.targets(state.target, 'content');
      const from = siblings.findIndex((r) => r.id === child),
        index = from + offset;
      if (from < 0 || index < 0 || index >= siblings.length)
        throw Error('Choose a direct Block with a neighbour in that direction.');
      return { kind: 'assemble', place: [{ parent: state.target.id, child, role: 'content', index }] };
    },
  });
  commands.register<{ ticket: string }>({
    key: 'gloss/delete@1',
    title: 'Delete Gloss',
    action: 'structure',
    contextual: true,
    targetKind: 'block',
    args: argumentsOf({ ticket: text }),
    applicable: (s) => s.type(s.target) === gloss.container || 'irrelevant',
    prepare({ ticket }, state) {
      const proof = tickets.get(ticket);
      if (
        !proof ||
        proof.id !== state.target.id ||
        proof.revision !== state.revision ||
        proof.lease.owner !== state.root.owner
      )
        throw Error('Confirmed deletion required');
      tickets.delete(ticket);
      return withLocalIntent(
        { kind: 'assemble' as const, place: [], retire: proof.retire },
        { kind: 'remove', id: proof.id, uses: proof.uses },
      );
    },
  });
}
