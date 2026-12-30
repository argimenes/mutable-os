/** Window-owned volatile Gloss authoring. Only explicit Commit crosses writers.
 * Glossary. [Block](../../ontology/glossary.md#concept-block) identifies an individual.
 * [Gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars before a boundary.
 * [Revision](../../ontology/glossary.md#term-revision) is local to one live writer. */
import type {
  Assembly,
  AssemblyPropertySeed,
  CompositionSeed,
  InstalledVocabulary,
  WriterPrimitive,
  Ref,
} from '../sdk.ts';
import type { CommandRegistry } from '../application/command-contracts.mts';
import type { Resource } from '../application/resource-contracts.mts';
import { argumentsOf } from '../application/commands.mts';
import { createCompositionHolder } from '../core/independent-graph.ts';
import { withLocalIntent, observeFirstInstallation } from '../core/local-references.ts';
import { gloss, validType } from './gloss.mts';

const text = 'core/text@1',
  container = 'core/container@1';
const styles = new Set(['core/bold@1', 'core/italic@1']);
/** Reject unexplained authored slots before any constructor can project them away. */
function exact(record: object, fields: string[], path: string) {
  if (!record || Array.isArray(record) || ![Object.prototype, null].includes(Object.getPrototypeOf(record)))
    throw Error('Invalid ' + path);
  for (const key of Reflect.ownKeys(record))
    if (typeof key !== 'string' || !fields.includes(key))
      throw Error('Unsupported ' + path + '.' + String(key));
}
/** Keep G's only descriptor native. Descendants have no transferable descriptors. */
function admit(block: CompositionSeed, root: boolean) {
  exact(block, ['id', 'type', 'settings', 'properties', ...(block.type === text ? ['text'] : [])], block.id);
  if (root ? block.type !== gloss.container : ![text, container].includes(block.type))
    throw Error('Unsupported Block type ' + block.type);
  if (block.type === text && (typeof block.text !== 'string' || !block.text.isWellFormed()))
    throw Error('Invalid text');
  if ('settings' in block) {
    exact(block.settings!, block.type === container ? ['label'] : [], block.id + '.settings');
    const label = block.settings!.label;
    if ('label' in block.settings! && (typeof label !== 'string' || !label.isWellFormed()))
      throw Error('Invalid settings.label');
  }
  if ('properties' in block) {
    const properties = block.properties;
    if (!Array.isArray(properties)) throw Error('Invalid properties');
    for (const descriptor of properties) {
      exact(descriptor, ['id', 'type', 'value'], block.id + '.properties');
      if (!root || properties.length !== 1 || descriptor.type !== gloss.type || !validType(descriptor.value))
        throw Error('Unsupported descriptor ' + descriptor.type);
    }
  }
}
/** Capture only the exact original annotation fields. Reading own data
 * descriptors keeps getters out of validation and retains hidden evidence. */
function captureFields<T extends object>(raw: T, keys: (keyof T & string)[], path: string): T {
  exact(raw, keys, path);
  const copy = {} as T;
  for (const key of keys) {
    const field = Object.getOwnPropertyDescriptor(raw, key);
    if (!field || !('value' in field)) throw Error('Expected own data field ' + path + '.' + key);
    copy[key] = field.value;
  }
  return copy;
}

/** Admit each original extent before detaching its scalar gaps. Non-annotation
 * operations keep their shallow capture. Never use a getter to select the policy. */
function captureCommand(cmd: WriterPrimitive): WriterPrimitive {
  const kind = Object.getOwnPropertyDescriptor(cmd, 'kind')?.value;
  if (typeof kind !== 'string') throw Error('Expected an explicit draft operation');
  if (kind !== 'annotate' && kind !== 'annotateMany') {
    const detached = { ...cmd };
    if (detached.kind !== kind) throw Error('Draft operation changed during admission');
    return detached;
  }
  const annotation =
    kind === 'annotate'
      ? captureFields(
          cmd as Extract<WriterPrimitive, { kind: 'annotate' }>,
          ['kind', 'type', 'start', 'end'],
          'annotation',
        )
      : captureFields(
          cmd as Extract<WriterPrimitive, { kind: 'annotateMany' }>,
          ['kind', 'type', 'ranges'],
          'annotation',
        );
  if (annotation.kind !== kind) throw Error('Annotation changed during admission');
  if (!styles.has(annotation.type)) throw Error('Unsupported annotation ' + annotation.type);
  if (annotation.kind === 'annotateMany')
    annotation.ranges = Array.from(annotation.ranges, (range) =>
      captureFields(range, ['start', 'end'], 'range'),
    );
  return annotation;
}
type Image = ReturnType<ReturnType<typeof createCompositionHolder>['capture']>;
type Plan = Assembly & { kind: 'assemble' };
/** Allocate new Block and descriptor names. Only typed endpoints are rewritten.
 * Each native header and its sole Segment correspond to one receiving seed
 * in catalogue order. The writer supplies handles in separate namespaces. */
function translate(image: Image, parent: string, index: number) {
  const ids = new Map(image.blocks.map((b) => [b.id, crypto.randomUUID()]));
  function target(key: string) {
    const id = ids.get(key);
    if (!id) throw Error('External endpoint ' + key);
    return id;
  }
  const create = image.blocks.map((b) => ({
    ...b,
    id: target(b.id),
    properties: b.properties?.map((p) => ({ ...p, id: crypto.randomUUID() })),
  }));
  const positions = new Map<string, number>();
  const id = target(image.root);
  const place: Assembly['place'][number][] = [{ child: id, parent, role: gloss.role, index }];
  for (const edge of image.edges) {
    const offset = positions.get(edge.from) ?? 0;
    place.push({ child: target(edge.to), parent: target(edge.from), role: edge.role, index: offset });
    positions.set(edge.from, offset + 1);
  }
  const headers = new Set<number>(),
    segments = new Set<number>();
  const standoff = image.properties.map((p): AssemblyPropertySeed => {
    const [s] = p.segments;
    if (
      headers.has(p.id) ||
      p.document !== null ||
      !styles.has(p.type) ||
      p.value !== true ||
      Object.keys(p.meta).length ||
      p.owner.kind !== 'block' ||
      p.segments.length !== 1 ||
      segments.has(s.id) ||
      p.owner.block !== s.block ||
      s.anchor.kind !== 'range' ||
      s.anchor.start >= s.anchor.end
    )
      throw Error('Unsupported native Property ' + p.id);
    headers.add(p.id);
    segments.add(s.id);
    const block = target(s.block);
    return {
      type: p.type,
      owner: { kind: 'block', block },
      value: true,
      meta: {},
      segments: [{ block, order: s.order, anchor: s.anchor }],
    };
  });
  return { id, plan: { kind: 'assemble' as const, create, place, standoff } };
}
/**
 * Verify only the new tree and the writer-issued handles, on the exact Open.
 * A publication failure can interrupt the public return after installation.
 * A later image never turns acknowledged success into a retryable refusal.
 */
function verifyReceipt(lease: Resource, plan: Plan, first: AssemblyPropertySeed, handles: readonly number[]) {
  const sequences = new Map<string, string[]>();
  for (const edge of plan.place) {
    const membership = lease.parent({ owner: lease.owner, id: edge.child });
    if (membership?.parent.id !== edge.parent || membership.role !== edge.role)
      throw Error('Membership ' + edge.child);
    if (edge.parent !== lease.root.id) {
      const ordered = sequences.get(edge.parent) ?? [];
      ordered[edge.index] = edge.child;
      sequences.set(edge.parent, ordered);
    }
  }
  for (const block of plan.create!) {
    const ref = { id: block.id, owner: lease.owner };
    const actual = lease.blockProperties(ref);
    if (
      lease.type(ref) !== block.type ||
      lease.settings(ref).label !== block.settings?.label ||
      actual.length !== block.properties?.length ||
      actual.some((p, i) => {
        const expected = block.properties![i];
        return p.id !== expected.id || p.type !== expected.type || p.value !== expected.value;
      })
    )
      throw Error('Descriptor or settings ' + block.id);
    if (block.type === text) {
      if (lease.editor(ref).read() !== block.text) throw Error('Text ' + block.id);
    } else {
      const expected = sequences.get(block.id) ?? [];
      const actual = lease.targets(ref, 'content');
      if (actual.length !== expected.length || actual.some((r, i) => r.id !== expected[i]))
        throw Error('Sequence ' + block.id);
    }
  }
  const seeds = [...plan.standoff!, first];
  const segments = new Set<number>();
  if (handles.length !== seeds.length || new Set(handles).size !== seeds.length) throw Error('Header count');
  let previous = -1;
  for (const [i, handle] of handles.entries()) {
    const p = lease.semantics.property(handle),
      seed = seeds[i],
      expected = seed.segments[0];
    const s = p?.segments[0];
    if (
      !p ||
      p.id !== handle ||
      p.document !== lease.owner ||
      p.order <= previous ||
      p.type !== seed.type ||
      p.value !== seed.value ||
      Object.keys(p.meta).length ||
      p.owner.kind !== seed.owner.kind ||
      (p.owner.kind === 'block' && p.owner.block !== expected.block) ||
      p.segments.length !== 1 ||
      !s ||
      segments.has(s.id) ||
      s.block !== expected.block ||
      s.order !== expected.order ||
      expected.anchor.kind !== 'range' ||
      s.anchor.kind !== 'range' ||
      s.anchor.start !== expected.anchor.start ||
      s.anchor.end !== expected.anchor.end
    )
      throw Error('Native range ' + handle);
    previous = p.order;
    segments.add(s.id);
  }
}
const key = 'gloss/incorporate@1';
// A registered command can consume a provider-prepared invocation once, synchronously.
// No command argument can supply a staged tree, authority flag or acknowledgement.
const submissions = new Map<string, (target: Ref, revision: number, receiver: InstalledVocabulary) => Plan>();
/** Register the one-shot host command. No supplied tree is admitted as a ticket. */
export function installGlossCompositionCommand(commands: CommandRegistry, registry: InstalledVocabulary) {
  commands.register<{ ticket: string }>({
    key,
    title: 'Commit Gloss draft',
    action: 'structure',
    contextual: true,
    targetKind: 'standoff.text',
    args: argumentsOf({ ticket: { type: 'string' } }),
    prepare({ ticket }, state) {
      const submit = submissions.get(ticket);
      submissions.delete(ticket);
      if (!submit) throw Error('No current Gloss submission');
      return submit(state.target, state.revision, registry);
    },
  });
}
interface Selection {
  /** Text identity within the original live Open. */ block: string;
  /** Inclusive scalar gap. */ start: number;
  /** Exclusive scalar gap. */ end: number;
}
export type GlossComposition = ReturnType<typeof beginGlossDraft>;
/** Hold one composition beyond panel withdrawal. Remember one exact source port.
 * Any delivery on T loses the cheap continuity proof, even on inverse replay.
 * Checking port liveness on owner publication catches retirement and reactivation. */
export function beginGlossDraft(registry: InstalledVocabulary, lease: Resource, selection: Selection) {
  const epoch = lease.epoch,
    owner = lease.owner;
  /** Pin one explicitly selected native extent while this Window owns G.
   * The subscription tracks loss of proof, never a rebased position. */
  function nominate({ block, start, end }: Selection) {
    if (lease.closed || lease.epoch !== epoch || start >= end)
      throw Error('Select text in the original Open');
    const editor = lease.editor({ owner, id: block });
    const wording = editor.readRange(start, end);
    let continuous = true;
    const invalidate = () => {
      continuous = false;
    };
    const offText = editor.subscribe(invalidate, invalidate, invalidate);
    const offOwner = lease.subscribeOwner(
      'revision',
      () => {
        try {
          void editor.revision;
        } catch {
          invalidate();
        }
      },
      invalidate,
      invalidate,
    );
    return {
      range: Object.freeze({ block, start, end, wording }),
      editor,
      revision: lease.revision,
      continuous: () => continuous,
      release() {
        offText();
        offOwner();
      },
    };
  }
  const holder = createCompositionHolder(
    registry,
    {
      root: 'G',
      blocks: [
        { id: 'G', type: gloss.container },
        { id: 'A', type: text, text: '' },
      ],
      edges: [{ from: 'G', role: 'content', to: 'A' }],
    },
    { admit, captureCommand },
  );
  const graph = holder.lifetime.borrow();
  let source: ReturnType<typeof nominate>;
  try {
    source = nominate(selection);
  } catch (error) {
    holder.lifetime.dispose();
    throw error;
  }
  let captures = 0,
    closed = false,
    pending = false;
  let installed: Ref | undefined,
    retainedReason = '';
  // Only an installer fault leaves the exact submitted plan held for inspection.
  let uncertain: { plan: Plan; id: string; revision: number } | undefined;
  /** Report the next lawful action without reading the graph inventory. */
  function status() {
    if (uncertain) return 'unresolved';
    if (pending) return 'pending';
    if (installed) return closed ? 'committed' : 'retained';
    if (closed) return 'closed';
    if (lease.closed || lease.epoch !== epoch) return 'withdrawn';
    try {
      void source.editor.revision;
      if (!source.continuous()) return 'changed';
      return source.revision === lease.revision ? 'ready' : 'reconfirm';
    } catch {
      return 'unavailable';
    }
  }
  function requireIdle() {
    if (closed || pending || uncertain || installed) throw Error('Draft is unavailable for submission');
  }
  function exactSource() {
    const { start, end, wording } = source.range;
    if (!source.continuous() || source.editor.readRange(start, end) !== wording)
      throw Error('Review the current source');
  }
  function release() {
    holder.lifetime.dispose();
    closed = true;
    source.release();
  }
  /** Keep the pending guard through publication. A later exception cannot
   * demote an acknowledged installation to a retryable refusal. */
  function commit(signal?: AbortSignal) {
    requireIdle();
    if (status() !== 'ready') throw Error('Review source before Commit');
    const revision = source.revision,
      g = graph.revision;
    const { block, start, end } = source.range;
    const ticket = crypto.randomUUID();
    pending = true;
    try {
      function current() {
        if (
          !pending ||
          signal?.aborted ||
          lease.closed ||
          lease.epoch !== epoch ||
          lease.revision !== revision
        )
          throw Error('Expired Gloss submission');
        exactSource();
        if (graph.revision !== g) throw Error('Draft changed during Commit');
      }
      current();
      captures++;
      const { id, plan } = translate(
        holder.capture(g),
        lease.root.id,
        lease.targets(lease.root, gloss.role).length,
      );
      const first: AssemblyPropertySeed = {
        type: gloss.use,
        value: id,
        owner: { kind: 'document' },
        meta: {},
        segments: [{ block, order: 0, anchor: { kind: 'range', start, end } }],
      };
      withLocalIntent(plan, { kind: 'first', epoch, seed: first });
      const observe = observeFirstInstallation(plan);
      submissions.set(ticket, (target, d, receiver) => {
        // Flint exposes only lookup functions. Compare the actual installed
        // definitions, including all range policies, across that read facade.
        for (const type of [gloss.container, text, container])
          if (receiver.block(type) !== registry.block(type)) throw Error('Different Block provider ' + type);
        for (const type of [...styles, gloss.use])
          if (receiver.annotation(type) !== registry.annotation(type))
            throw Error('Different annotation policy ' + type);
        if (receiver.blockProperty(gloss.type) !== registry.blockProperty(gloss.type))
          throw Error('Different Type provider');
        if (target.id !== block || target.owner !== owner || d !== revision) throw Error('Wrong source');
        current();
        return plan;
      });
      let failure: unknown;
      try {
        lease.dispatch(
          { owner, id: block },
          key,
          { ticket },
          { epoch, revision },
          undefined,
          undefined,
          current,
        );
      } catch (error) {
        failure = error;
      }
      const ack = observe();
      if (ack.phase === 'prepared') throw failure ?? Error('Submission refused');
      if (ack.phase !== 'installed' || ack.revision !== revision + 1) {
        uncertain = { plan, id, revision };
        throw Error('Installation unresolved. Keep this Window open for inspection.');
      }
      installed = Object.freeze({ owner, id });
      try {
        if (lease.closed || lease.epoch !== epoch || lease.revision !== ack.revision)
          throw Error('Original receiving revision unavailable');
        verifyReceipt(lease, plan, first, ack.handles!);
        if (graph.revision === g) release();
        else retainedReason = 'Newer edits were made during publication.';
      } catch (error) {
        retainedReason = 'Receiving image could not be verified. ' + String(error);
      }
      return installed;
    } finally {
      submissions.delete(ticket);
      pending = false;
    }
  }
  return {
    graph,
    lease,
    commit,
    status,
    /** Lend a separate revocable presentation, never the holder's private writer. */
    borrow: (signal: AbortSignal) => holder.lifetime.borrow({ signal }),
    /** Cumulative explicit full-image attempts, excluding edits, previews and replay. */
    get captures() {
      return captures;
    },
    work: () => holder.lifetime.work(),
    get source() {
      return source.range;
    },
    get result() {
      return installed;
    },
    get notice() {
      return retainedReason;
    },
    /** Inspect a sealed writer on demand. Absence cannot resolve an interrupted effect. */
    inspect() {
      if (!uncertain) throw Error('No unresolved installation');
      const { id, revision } = uncertain;
      let reason = 'No coherent writer acknowledgement.';
      try {
        void lease.revision;
      } catch (error) {
        reason = String(error);
      }
      return (
        'Installation interrupted in ' +
        lease.key +
        ' at revision ' +
        revision +
        ' for ' +
        id +
        '. ' +
        reason +
        ' Keep this Window open. Do not retry or Save.'
      );
    },
    /** Renew the receiving revision after reviewing an unchanged source. */
    reconfirm() {
      requireIdle();
      if (status() !== 'reconfirm') throw Error('Review current selection');
      exactSource();
      source.revision = lease.revision;
    },
    /** Replace an intention only after explicit nomination in the original Open. */
    selectSource(next: Selection) {
      requireIdle();
      const chosen = nominate(next);
      source.release();
      source = chosen;
    },
    type: () => graph.blockProperties(graph.root)[0]?.value as string | undefined,
    /** Complete a field edit in the same journal as Text and placement. */
    setType(value: string) {
      if (uncertain || installed) throw Error('Draft is no longer editable');
      const current = graph.blockProperties(graph.root)[0];
      if (value === '') {
        if (current) holder.changeRoot({ kind: 'remove', id: current.id }, graph.revision);
      } else {
        if (!validType(value)) throw Error('Enter a non-blank Type or clear it');
        if (current?.value !== value)
          holder.changeRoot({ kind: 'set', type: gloss.type, value }, graph.revision);
      }
    },
    /** Terminal Window decision. Panel release alone cannot call this. */
    discard() {
      if (pending || uncertain) throw Error('Resolve Commit first');
      if (!closed) release();
    },
  };
}
