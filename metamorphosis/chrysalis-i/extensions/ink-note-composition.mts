/** Stock Ink contextual Note. A Window holds the independent writer. The
 * receiving actor gets only one ticket for the exact point and draft image.
 * Glossary. [Gap](../../ontology/glossary.md#term-text-gap) counts scalars from Text start.
 * [Lease](../../ontology/glossary.md#term-lease) is one actor's access to one resident.
 * [Revision](../../ontology/glossary.md#term-revision) belongs to one live writer. */
import type { Assembly, AssemblyPropertySeed, CompositionSeed, InstalledVocabulary, Ref } from '../sdk.ts';
import type { CommandRegistry } from '../application/command-contracts.mts';
import type { Resource } from '../application/resource-contracts.mts';
import { argumentsOf } from '../application/commands.mts';
import { readCharacterStandoff } from '../sdk/character-standoff.ts';
import { createCompositionHolder } from '../core/independent-graph.ts';
import { observeFirstInstallation, withLocalIntent } from '../core/local-references.ts';
import { captureCommand, exact, styles, translateStyles } from './composition-emphasis.mts';
import { inkBlocks, inkMarks, inkNoteEdges } from './ink-repertoire.mts';
import { types } from './foundation.ts';

/** Resolve the nearest source Page without enumerating the Document. */
export function inkNotePage(lease: Resource, source: Ref) {
  let candidate: Ref | undefined = source;
  while (candidate) {
    if (lease.type(candidate) === inkBlocks.page) return candidate;
    candidate = lease.parent(candidate)?.parent;
  }
}

export const inkCreateLinkedNote = 'ink/create-linked-note@1';
type Plan = Assembly & { kind: 'assemble' };
type Point = ReturnType<typeof captureNotePoint>;
type Placement = ReturnType<typeof chooseNotePlacement>;
export type NoteDraft = ReturnType<typeof beginNoteDraft>;

/** Bind the actual Text port and character boundary at the menu revision.
 * A hit inside a combined character has no authorial point equivalent. */
export function captureNotePoint(lease: Resource, source: Ref, at: number) {
  const revision = lease.revision,
    epoch = lease.epoch;
  const parent = lease.parent(source)?.parent;
  const page = inkNotePage(lease, source);
  if (!page || !parent || lease.type(parent) === inkBlocks.notes)
    throw Error('Choose principal text on a Page');
  const editor = lease.editor(source);
  const chars = readCharacterStandoff(editor);
  const character = chars.toCharacterGap(at);
  if (character === undefined || chars.toScalarGap(character) !== at)
    throw Error('Choose a character boundary');
  const registration = lease.commandRegistration?.(inkCreateLinkedNote);
  if (!registration || registration.aborted || revision !== lease.revision)
    throw Error('Note command unavailable');
  return Object.freeze({
    lease,
    epoch,
    revision,
    source: editor.target,
    page,
    editor,
    at,
    character,
    registration,
  });
}
/** Resolve exactly the first group that stock Add Note would use. */
export function chooseNotePlacement(point: Point, role: string, affinity: 'before' | 'after') {
  const { lease, page } = point;
  if (lease.closed || lease.revision !== point.revision) throw Error('Source changed. Choose a fresh point.');
  if (!inkNoteEdges.includes(role) || !['before', 'after'].includes(affinity))
    throw Error('Choose placement and affinity');
  const groups = lease.targets(page, role),
    group = groups[0];
  if (group) {
    const parent = lease.parent(group);
    if (lease.type(group) !== inkBlocks.notes || parent?.parent.id !== page.id || parent.role !== role)
      throw Error('Invalid Note destination');
  }
  return Object.freeze({
    point,
    role,
    affinity,
    group: group?.id,
    count: groups.length,
    index: group ? lease.targets(group, 'content').length : 0,
  });
}

/** Compare nomination and group again after the last external grant callback.
 * No structural revision, replaced Text port or new registration inherits the old point. */
function requireNomination(lease: Resource, choice: Placement) {
  const { point, role, affinity } = choice;
  if (
    point.lease !== lease ||
    lease.closed ||
    lease.epoch !== point.epoch ||
    lease.revision !== point.revision ||
    point.registration.aborted
  )
    throw Error('Source changed. Choose a fresh point.');
  const live = captureNotePoint(lease, point.source, point.at);
  const destination = chooseNotePlacement(live, role, affinity);
  if (
    live.editor !== point.editor ||
    live.page.id !== point.page.id ||
    live.character !== point.character ||
    live.registration !== point.registration ||
    destination.group !== choice.group ||
    destination.index !== choice.index ||
    destination.count !== choice.count
  )
    throw Error('Source or placement changed');
}

/** The command is synchronous. Its sole pending entry dies on prepare or any exit. */
const submissions = new Map<string, (target: Ref, revision: number, registry: InstalledVocabulary) => Plan>();
export function installLinkedNoteCommand(commands: CommandRegistry, registry: InstalledVocabulary) {
  commands.register<{ ticket: string }>({
    key: inkCreateLinkedNote,
    title: 'Create and link Note',
    action: 'structure',
    contextual: true,
    targetKind: 'standoff.text',
    args: argumentsOf({ ticket: { type: 'string' } }),
    prepare({ ticket }, state) {
      const prepare = submissions.get(ticket);
      submissions.delete(ticket);
      if (!prepare) throw Error('No current Note submission');
      return prepare(state.target, state.revision, registry);
    },
  });
}
/** This profile transfers only the designated native Text. Reject unexplained
 * authored fields before the admission layer can project them away. */
function admitNote(block: CompositionSeed, root: boolean) {
  exact(block, ['id', 'type', 'text', 'properties', 'settings'], block.id);
  if (
    !root ||
    block.type !== types.text ||
    typeof block.text !== 'string' ||
    !block.text.isWellFormed() ||
    ('properties' in block && (!Array.isArray(block.properties) || block.properties.length))
  )
    throw Error('Expected one plain Text carrier');
  if ('settings' in block) exact(block.settings!, [], 'settings');
}
/** Freeze only the provider's own plain records. No Resource or DOM graph enters this walk. */
function freezeImage<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeImage(child);
    Object.freeze(value);
  }
  return value;
}
/** Map the sole draft root to the individual N. The group is an independent
 * receiving placement and is added only on absence. */
function prepareNote(
  image: ReturnType<ReturnType<typeof createCompositionHolder>['capture']>,
  choice: Placement,
) {
  const { point, role, affinity, index } = choice;
  const { source, page, at, lease, epoch, revision } = point;
  const [text] = image.blocks;
  if (image.blocks.length !== 1 || image.edges.length || text.id !== image.root)
    throw Error('Incomplete Note image');
  admitNote(text, true);
  const id = crypto.randomUUID(),
    group = choice.group ?? crypto.randomUUID();
  const standoff = translateStyles(image, (block) => {
    if (block !== text.id) throw Error('External Note endpoint');
    return id;
  });
  const plan: Plan = {
    kind: 'assemble',
    create: [
      ...(!choice.group ? [{ id: group, type: inkBlocks.notes }] : []),
      { id, type: types.text, text: text.text! },
    ],
    place: [
      ...(!choice.group ? [{ parent: page.id, role, child: group, index: 0 }] : []),
      { parent: group, role: 'content', child: id, index },
    ],
    standoff,
  };
  const first = freezeImage<AssemblyPropertySeed>({
    type: inkMarks.note,
    owner: { kind: 'block', block: source.id },
    meta: {},
    value: id,
    segments: [{ block: source.id, order: 0, anchor: { kind: 'point', at, affinity } }],
  });
  const expected = freezeImage(structuredClone(plan));
  withLocalIntent(
    plan,
    Object.freeze({
      kind: 'point' as const,
      issuer: lease,
      epoch,
      revision,
      expected,
      source: source.id,
      page: page.id,
      pageType: inkBlocks.page,
      groupType: inkBlocks.notes,
      textType: types.text,
      roles: Object.freeze([...inkNoteEdges]),
      role,
      annotation: inkMarks.note,
      seed: first,
    }),
  );
  return { plan, expected, first, id, observe: observeFirstInstallation(plan) };
}

/** Compare only installed members, affected slots and writer-issued handles
 * at the acknowledged revision. A readback failure never enables a second Commit. */
function verifyNote(
  lease: Resource,
  submission: ReturnType<typeof prepareNote>,
  handles: readonly number[],
  choice: Placement,
) {
  const { expected, first } = submission;
  for (const [i, move] of expected.place.entries()) {
    const ref = { owner: lease.owner, id: move.child },
      parent = lease.parent(ref);
    const block = expected.create![i];
    if (
      lease.type(ref) !== block.type ||
      lease.blockProperties(ref).length ||
      Object.keys(lease.settings(ref)).length ||
      parent?.parent.id !== move.parent ||
      parent.role !== move.role ||
      lease.targets(parent.parent, move.role)[move.index].id !== ref.id ||
      (block.type === types.text && lease.editor(ref).read() !== block.text)
    )
      throw Error('Installed Note differs');
  }
  const group = lease.targets(choice.point.page, choice.role)[0];
  if (group?.id !== expected.place.at(-1)!.parent) throw Error('Installed group differs');
  const seeds = [...expected.standoff!, first];
  if (handles.length !== seeds.length || new Set(handles).size !== handles.length)
    throw Error('Note headers missing');
  let last = -1;
  const segments = new Set<number>();
  for (const [i, seed] of seeds.entries()) {
    const actual = lease.semantics.property(handles[i]),
      part = actual?.segments[0],
      wanted = seed.segments[0];
    const a = part?.anchor,
      b = wanted.anchor;
    if (
      !actual ||
      actual.id !== handles[i] ||
      actual.document !== lease.owner ||
      actual.type !== seed.type ||
      actual.order <= last ||
      actual.value !== seed.value ||
      Object.keys(actual.meta).length ||
      actual.owner.kind !== 'block' ||
      actual.owner.block !== wanted.block ||
      actual.segments.length !== 1 ||
      !part ||
      segments.has(part.id) ||
      part.order !== wanted.order ||
      part.block !== wanted.block ||
      !a ||
      !(a.kind === 'point' && b.kind === 'point'
        ? a.at === b.at && a.affinity === b.affinity
        : a.kind === 'range' && b.kind === 'range' && a.start === b.start && a.end === b.end)
    )
      throw Error('Installed Note Standoff differs');
    last = actual.order;
    segments.add(part.id);
  }
}

/** Hold one independent writer until explicit discard or verified installation.
 * Editing this root has no receiving subscription, snapshot or publication. */
export function beginNoteDraft(registry: InstalledVocabulary, lease: Resource) {
  const holder = createCompositionHolder(
    registry,
    { root: 'T', blocks: [{ id: 'T', type: types.text, text: '' }], edges: [] },
    { admit: admitNote, captureCommand },
  );
  const graph = holder.lifetime.borrow();
  /** Lifetime full-image attempts. Only explicit Commit increments this counter. */
  let captures = 0;
  /** Acknowledgement is terminal even if the public dispatch throws afterwards. */
  let status: 'editing' | 'pending' | 'unresolved' | 'retained' | 'closed' = 'editing';
  /** Diagnostic includes attempted individual and revision on interrupted installation. */
  let notice = '';
  /** Admit one pinned draft. The mounted caller rechecks its local occurrence
   * and displayed choice after provider callbacks. No lock spans user interaction. */
  function commit(choice: Placement, requireOccurrence: () => void = () => {}) {
    if (status !== 'editing') throw Error('Note draft cannot be submitted');
    const { source, epoch, revision, at } = choice.point;
    const g = graph.revision,
      ticket = crypto.randomUUID();
    status = 'pending';
    function current() {
      requireOccurrence();
      requireNomination(lease, choice);
      if (status !== 'pending' || graph.revision !== g) throw Error('Draft changed during Commit');
    }
    try {
      current();
      captures++;
      const submission = prepareNote(holder.capture(g), choice);
      const { plan, id, observe } = submission;
      submissions.set(ticket, (target, r, receiver) => {
        if (target.owner !== lease.owner || target.id !== source.id || r !== revision)
          throw Error('Wrong Note source');
        for (const type of [types.text, inkBlocks.page, inkBlocks.notes, lease.type(source)])
          if (receiver.block(type) !== registry.block(type)) throw Error('Different Note vocabulary');
        for (const type of [...styles, inkMarks.note])
          if (receiver.annotation(type) !== registry.annotation(type))
            throw Error('Different Note annotation');
        current();
        return plan;
      });
      let failure: unknown;
      try {
        lease.dispatch(
          source,
          inkCreateLinkedNote,
          { ticket },
          { epoch, revision },
          undefined,
          { anchor: at, head: at, hit: at },
          current,
        );
      } catch (error) {
        failure = error;
      }
      const ack = observe();
      if (ack.phase === 'prepared') throw failure ?? Error('Note refused');
      if (ack.phase !== 'installed' || ack.revision !== revision + 1) {
        status = 'unresolved';
        notice =
          'Installation unresolved for ' +
          id +
          ' at revision ' +
          revision +
          '. Keep Flint open for inspection.';
        throw Error(notice);
      }
      status = 'retained';
      try {
        if (lease.closed || lease.epoch !== epoch || lease.revision !== ack.revision || graph.revision !== g)
          throw Error('Original image unavailable');
        verifyNote(lease, submission, ack.handles ?? [], choice);
        holder.lifetime.dispose();
        status = 'closed';
      } catch (error) {
        notice = 'Note installed as ' + id + '. Do not retry. ' + String(error);
        throw Error(notice);
      }
      return { owner: lease.owner, id };
    } finally {
      submissions.delete(ticket);
      if (status === 'pending') status = 'editing';
    }
  }
  return {
    lease,
    graph,
    commit,
    borrow: (signal: AbortSignal, readOnly = false) => holder.lifetime.borrow({ signal, readOnly }),
    get captures() {
      return captures;
    },
    get status() {
      return status;
    },
    get notice() {
      return notice;
    },
    discard() {
      if (status === 'pending' || status === 'unresolved') throw Error('Resolve Note Commit first');
      if (status !== 'closed') holder.lifetime.dispose();
      status = 'closed';
    },
  };
}
