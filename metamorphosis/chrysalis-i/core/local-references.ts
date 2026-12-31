/** Owner-local reference integrity. The only durable facts are native members,
 * descriptors and Standoff records. Declaration identity belongs to each frozen
 * registration, so independent types may impose different or no obligations.
 * Glossary. [Role](../../ontology/glossary.md#term-role) names one relationship end.
 * [Segment](../../ontology/glossary.md#term-segment) is one identified placement. */
import type {
  AnnotationType,
  Assembly,
  AssemblyPropertySeed,
  BlockType,
  Registry,
  Role,
  Ref,
  StandoffAuthority,
  BlockPropertyDescriptor,
} from '../sdk.ts';
import { equalSemanticValues } from './semantic-json.ts';
import type { GraphNode } from './graph-node.ts';

/** Independently installed receiver. A member has no implicit references. */
export interface MembershipRule {
  /** Eligibility at this registered pair only, never supplied by a view. */
  independentRoot?: true;
  /** Actual root type owning this role. */ root: string;
  /** Qualified membership spelling. */ role: string;
  /** Concrete receiver and its required peer capability. */ type: string;
  /** Protected by an incoming descriptor field, independently of any use. */ referenced: boolean;
  /** Optional Document-owned range use referring to this member. */ use?: string;
  /** Explicit provider restrictions. Source eligibility alone imposes none. */
  authoring?: {
    /** Permit creation only with the registered first-range command. */ firstRange?: true;
    /** Author one part and allow subsequent explicit whole-use detachment only. */ wholeUse?: true;
    /** Require the confirmed incident closure for target deletion. */ confirmedClosure?: true;
    /** Provider permits explicit retirement as a dependent relationship.
     * A descriptor or restore-only restriction alone implies no such consent. */
    dependentRelationship?: true;
    /** Enforce the provider’s exact one-use command on every live mutation. */ guarded?: true;
    /** Admit a restored fixture but withhold direct creation and editing. */ restoreOnly?: true;
  };
  /** If present, identify the mandatory reference-bearing descriptor. */
  references?: {
    /** Descriptor type key. */ property: string;
    /** Each directed field names its permitted target type. */ fields: Readonly<Record<string, string>>;
  };
}
const members = new WeakMap<BlockType, MembershipRule>();
// Pair identity, rather than a role spelling, selects the sole conditional minimum.
const contextualEnd = new WeakMap<BlockType, Role>();
/** Return the installed lower bound for cold admission and final staged links.
 * Only the graph's exact parentless root can lack this particular owner. */
export function minimumAtRoot(def: BlockType, end: Role, designated: boolean, count: number) {
  if (!designated || contextualEnd.get(def) !== end) return end.min;
  if (count !== 0) throw Error('Independent root has resident membership');
  return 0;
}
const subjects = new WeakMap<Role, MembershipRule>();
const uses = new WeakMap<AnnotationType, MembershipRule>();
export const memberRule = (type: BlockType) => members.get(type);
export const subjectRule = (role: Role) => subjects.get(role);
export const useRule = (type: AnnotationType) => uses.get(type);

/** Attach validated facts to the actual installed definitions before this
 * vocabulary is handed to a host. No registry-wide family or late patch. */
export function bindMemberRule(registry: Registry, rule: MembershipRule) {
  const references = rule.references;
  const frozen = Object.freeze({
    ...rule,
    authoring: rule.authoring && Object.freeze({ ...rule.authoring }),
    references:
      references && Object.freeze({ ...references, fields: Object.freeze({ ...references.fields }) }),
  });
  const subject = registry.block(rule.root).roles.find((r) => r.name === rule.role && r.end === 'subject')!;
  if (rule.independentRoot) {
    const def = registry.block(rule.type);
    const end = def.roles.find((r) => r.end === 'object' && r.name === rule.role);
    if (
      !end ||
      end.kind !== 'owned' ||
      end.min !== 1 ||
      end.max !== 1 ||
      subject.kind !== 'owned' ||
      subject.peer !== rule.type ||
      end.peer !== 'document'
    )
      throw Error('Invalid contextual pair');
    contextualEnd.set(def, end);
  }
  subjects.set(subject, frozen);
  members.set(registry.block(rule.type), frozen);
  if (rule.use) uses.set(registry.annotation(rule.use), frozen);
}

/** Resolve actual declared values only. Equality of two payloads has no
 * bearing on the independent identity of either record. */
function referencedIds(rule: MembershipRule, properties: readonly BlockPropertyDescriptor[]) {
  const spec = rule.references!;
  const value = properties.find((p) => p.type === spec.property)?.value;
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error('Required reference descriptor missing');
  return Object.entries(spec.fields).map(([field, type]) => {
    const id = (value as Record<string, unknown>)[field];
    if (typeof id !== 'string' || !id) throw Error('Invalid local reference field ' + field);
    return { field, id, type };
  });
}

/** Prove exact bilateral membership even if another type copied a capability.
 * Run after cold ownership admission and at hot ownership staging. */
export function proveMemberEnds(
  parent: Pick<GraphNode, 'def'>,
  subject: Role,
  child: Pick<GraphNode, 'def'>,
) {
  const rule = subjects.get(subject);
  if (
    rule !== members.get(child.def) ||
    (rule && (parent.def.key !== rule.root || child.def.key !== rule.type))
  )
    throw Error('Wrong non-reading member or owner');
}
/** Check required descriptor endpoints against actual resident peers before
 * publication. A scalar string schema cannot establish target eligibility. */
export function proveLocalRecord(
  node: GraphNode,
  lookup: (ref: Ref) => GraphNode,
  properties = node.properties,
) {
  const rule = members.get(node.def);
  if (!rule) return;
  if (!node.links.membership || node.links.membership.role !== rule.role)
    throw Error('Invalid member parent');
  if (rule.references)
    for (const { id, type } of referencedIds(rule, properties))
      if (lookup({ owner: node.ref.owner, id }).def.key !== type) throw Error('Invalid reference target');
}

/** Prepared instructions are reachable only through the registered provider,
 * the command router's detached copy and the invoking lease, in that order. */
interface JointPoint {
  /** Private extension submission, never a public Assembly option. */ kind: 'point';
  /** Exact dispatching Resource, held only through admission. */ issuer: object;
  /** Original resident load. */ epoch: string;
  /** Receiver revision at nomination. */ revision: number;
  /** Closed provider image, detached before handing the command to the router. */ expected: Assembly;
  /** Active Text ID. */ source: string;
  /** Nearest eligible owner ID. */ page: string;
  /** Installed owner type. */ pageType: string;
  /** Installed edge container type. */ groupType: string;
  /** Installed individual Text type. */ textType: string;
  /** Permitted owning roles for this provider. */ roles: readonly string[];
  /** Selected owning role. */ role: string;
  /** Registered point annotation. */ annotation: string;
  /** Single active placement bound to the fresh individual. */ seed: AssemblyPropertySeed;
}
type Intent =
  | JointPoint
  | {
      kind: 'first';
      /** Captured resident identity. */ epoch: string;
      /** One active placement. */ seed: AssemblyPropertySeed;
    }
  | {
      kind: 'remove';
      /** Selected receiver. */ id: string;
      /** Complete use handles at the confirmed revision. */ uses: readonly number[];
    }
  | { kind: 'guarded' }
  | { kind: 'source' };
/**
 * The native writer alone advances this one-shot witness. Keep it off command
 * data and out of history. The provider receives a detached read only.
 */
export interface Installation {
  /** Installing without completion means the writer may have partially installed. */
  phase: 'prepared' | 'installing' | 'installed';
  /** Receiver-allocated header handles in seed order, then the first use. */
  handles?: readonly number[];
  /** Actual coherent owner revision before the first publication callback. */
  revision?: number;
}
const submissions = new WeakMap<object, Installation>();
/** Correlate one private composition plan across the command's detachment. */
export function observeFirstInstallation(plan: Assembly) {
  const witness: Installation = { phase: 'prepared' };
  submissions.set(plan, witness);
  return () => ({ ...witness });
}
/** Consume the private witness at writer entry. No wire field selects this path. */
export function takeInstallation(plan: Assembly) {
  const witness = submissions.get(plan);
  submissions.delete(plan);
  return witness;
}
/** The trusted provider selects one effect. The writer compares its actual
 * admitted records. Neither a serialised ticket nor a matching owner suffices. */
interface GuardedEffect {
  /** Actual provider caller. Never clone the JavaScript authority. */ lease: object;
  /** Resident lifetime of that exact lease. */ epoch: string;
  /** Owner version reviewed by the caller. */ revision: number;
  /** Receiving root and local address space. */ root: Ref;
  /** Exact independent leaf, including a new allocation for creation. */ id: string;
  /** Required registered receiver. */ type: string;
  /** Existing installed descriptor, absent only on creation. */ before?: BlockPropertyDescriptor;
  /** Intended installed descriptor, absent only on retirement. */ after?: BlockPropertyDescriptor;
  /** Append position in the registered role on creation only. */ index?: number;
}
const proposedEffects = new WeakMap<object, GuardedEffect>();
const boundEffects = new WeakMap<object, GuardedEffect>();

/** Carry an immutable provider image across exactly one registered dispatch.
 * The command router transfers it to the detached plan or inner set. */
export function protectDependentEffect<T extends object>(plan: T, effect: GuardedEffect): T {
  proposedEffects.set(plan, Object.freeze({ ...effect }));
  return plan;
}

/** Require the original issuer before passing a guarded request to the
 * writer. Ordinary requests carry no proof and cannot affect guarded leaves. */
export function bindDependentEffect(plan: object, lease: object, epoch: string, revision: number) {
  const proof = proposedEffects.get(plan);
  if (!proof) return;
  proposedEffects.delete(plan);
  if (proof.lease !== lease || proof.epoch !== epoch || proof.revision !== revision)
    throw Error('Expired guarded invocation');
  boundEffects.set(plan, proof);
}

/** Consume once inside the writer guard. A descriptor ID alone cannot
 * distinguish an edit of an existing relationship from a substituted value. */
function takeDependentEffect(plan: object) {
  const proof = boundEffects.get(plan);
  boundEffects.delete(plan);
  return proof;
}
function requireDescriptorImage(
  actual: readonly BlockPropertyDescriptor[],
  expected?: BlockPropertyDescriptor,
) {
  const [p] = actual;
  if (
    !expected ||
    actual.length !== 1 ||
    p.type !== expected.type ||
    p.id !== expected.id ||
    !equalSemanticValues(p.value, expected.value)
  )
    throw Error('Unexpected guarded descriptor image');
}

/** Verify materialised creation, set or explicit retirement by identity.
 * Existing R proof admits its exact dependent closure separately. */
export function proveDependentImage(
  node: GraphNode,
  proof: GuardedEffect | undefined,
  operation: 'create' | 'retire' | 'set',
  after?: readonly BlockPropertyDescriptor[],
) {
  if (!memberRule(node.def)?.authoring?.guarded) return;
  if (
    !proof ||
    proof.root.owner !== node.ref.owner ||
    proof.id !== node.ref.id ||
    proof.type !== node.def.key ||
    (operation === 'create') !== !proof.before ||
    (operation === 'retire') !== !proof.after
  )
    throw Error('Guarded member requires confirmation');
  if (operation !== 'create') {
    if (node.links.membership?.parent.ref.id !== proof.root.id) throw Error('Wrong guarded owner');
    requireDescriptorImage(node.properties, proof.before);
  }
  if (operation !== 'retire') requireDescriptorImage(after ?? node.properties, proof.after);
}

/** At descriptor staging compare both sides, including the group identity. */
export function proveDependentSet(
  node: GraphNode,
  command: object,
  after: readonly BlockPropertyDescriptor[],
) {
  proveDependentImage(node, takeDependentEffect(command), 'set', after);
}

/** One new leaf appended to the registered role, or one explicit retirement.
 * Never smuggle another placement, new endpoint or text edit into this proof. */
function proveDependentPlan(plan: Assembly, root: GraphNode, proof: GuardedEffect, registry: Registry) {
  if (proof.root.id !== root.ref.id || proof.root.owner !== root.ref.owner || plan.truncate)
    throw Error('Wrong guarded root or operation');
  if (proof.before) {
    if (
      proof.after ||
      plan.place.length ||
      plan.create ||
      plan.standoff ||
      plan.retire?.length !== 1 ||
      plan.retire[0] !== proof.id
    )
      throw Error('Invalid guarded retirement');
    return;
  }
  const [move] = plan.place,
    block = plan.create?.[0];
  const rule = memberRule(registry.block(proof.type));
  if (
    !rule?.authoring?.guarded ||
    !proof.after ||
    plan.retire ||
    plan.standoff?.length !== 0 ||
    plan.create?.length !== 1 ||
    block?.id !== proof.id ||
    block.type !== proof.type ||
    plan.place.length !== 1 ||
    move.child !== proof.id ||
    move.parent !== proof.root.id ||
    move.role !== rule.role ||
    move.index !== proof.index
  )
    throw Error('Invalid guarded creation');
  requireDescriptorImage(block.properties ?? [], proof.after);
}
const instructions = new WeakMap<object, Intent>();
/** Attach an internal instruction to a trusted provider result, never to its arguments. */
export function withLocalIntent<T extends Assembly>(plan: T, intent: Intent) {
  instructions.set(plan, intent);
  return plan;
}
/** Carry a detached instruction once, without accepting a wire proof flag. */
export function detachLocalIntent(from: object, to: object) {
  const proof = proposedEffects.get(from);
  if (proof) {
    proposedEffects.delete(from);
    proposedEffects.set(to,proof);
  }
  const intent = instructions.get(from);
  if (intent) {
    const witness = takeInstallation(from as Assembly);
    if (witness) submissions.set(to, witness);
    instructions.delete(from);
    // The point provider froze its private image. Cloning a lease would
    // lose the very identity that distinguishes sibling actor grants.
    instructions.set(to, intent.kind === 'point' ? intent : structuredClone(intent));
  }
}
/** Native mutation participants supplied by the writer, checked at the last
 * grant barrier. A structure-only retirement leaves this set empty. */
export interface ReferenceStage {
  /** Only a correlated internal submission may mix staged and active targets. */
  joint: boolean;
  /** Exact provider request after binding by the issuing lease. */ guarded?: GuardedEffect;
  /** Trusted intent for this single assembly. */ intent: Intent;
  /** Changed Text Blocks only, no unchanged validation peers. */ changed: Set<string>;
  /** Lost Segment handles grouped by Property. Created only on actual loss. */ lost?: Map<
    number,
    Set<number>
  >;
  /** One approved active use against the staged receiver. */ first?: AssemblyPropertySeed;
}
const stages = new WeakMap<Assembly, ReferenceStage>();

/** Capture the structural choices once under the owner revision guard.
 * Reuse the existing trusted stage without allowing a caller to replace
 * its retirement list between endpoint proof and membership staging. */
export function captureAssemblyForProof(request: Assembly): Assembly {
  const { truncate, standoff, create, place, retire } = request;
  const plan = { truncate, standoff, create, place, retire: retire && [...retire] };
  const proof = takeDependentEffect(request);
  if (proof) boundEffects.set(plan, proof);
  const stage = stages.get(request);
  if (stage) {
    stages.delete(request);
    stages.set(plan, stage);
  }
  return plan;
}
/** Bind a registered operation to the current lease before entering the writer. */
export function bindReferenceStage(plan: Assembly, epoch: string, issuer: object, revision: number) {
  const intent = instructions.get(plan);
  if (!intent) return;
  instructions.delete(plan);
  if (intent.kind === 'point') {
    if (intent.issuer !== issuer || intent.epoch !== epoch || intent.revision !== revision)
      throw Error('Wrong joint point issuer');
    // Compare the complete detached request before captureAssemblyForProof
    // projects just the structural fields. Even an extra focus is significant.
    if (!equalSemanticValues(plan as unknown as import('../sdk.ts').JsonValue,
        intent.expected as unknown as import('../sdk.ts').JsonValue))
      throw Error('Changed joint point plan');
  }
  if (intent.kind === 'first' && intent.epoch !== epoch) throw Error('Expired source Open');
  const stage: ReferenceStage = { intent, joint: submissions.has(plan), changed: new Set() };
  stages.set(plan, stage);
  return stage.changed;
}
/** Record an actual invalidated placement once, even on overlapping closure paths. */
export function losePart(stage: ReferenceStage, block: string, property: number, part: number) {
  const lost = (stage.lost ??= new Map());
  let parts = lost.get(property);
  if (!parts) lost.set(property, (parts = new Set()));
  parts.add(part);
  stage.changed.add(block);
}

/** Prove one new tree by identity, independently of creation enumeration.
 * The ordinary relationship proof still checks both installed ends and ranks.
 * Only the one external active Text is eligible for the protected use. */
function proveJointPlacement(
  plan: Assembly,
  root: GraphNode,
  registry: Registry,
  seed: AssemblyPropertySeed,
) {
  const blocks = new Map((plan.create ?? []).map((block) => [block.id, block]));
  const member = typeof seed.value === 'string' && blocks.get(seed.value);
  const rule = member && memberRule(registry.block(member.type));
  const [part] = seed.segments;
  if (
    !member ||
    !rule ||
    !rule.independentRoot ||
    !rule.authoring?.firstRange ||
    seed.type !== rule.use ||
    seed.owner.kind !== 'document' ||
    Object.keys(seed.meta).length ||
    seed.segments.length !== 1 ||
    part.order !== 0 ||
    part.anchor.kind !== 'range' ||
    part.anchor.start >= part.anchor.end ||
    blocks.has(part.block) ||
    plan.retire ||
    plan.truncate ||
    blocks.size !== plan.create?.length ||
    blocks.size !== plan.place.length
  )
    throw Error('Invalid joint first use');
  const children = new Map<string, string[]>(),
    placed = new Set<string>();
  for (const { parent, child, role } of plan.place) {
    const block = blocks.get(child);
    if (!block || placed.has(child)) throw Error('Expected fresh placement');
    placed.add(child);
    if (child === member.id) {
      if (parent !== root.ref.id || role !== rule.role) throw Error('Invalid resident placement');
    } else {
      if (!blocks.has(parent) || memberRule(registry.block(block.type))) throw Error('Unrelated placement');
      const list = children.get(parent) ?? [];
      list.push(child);
      children.set(parent, list);
    }
  }
  const pending = [member.id];
  while (pending.length) {
    const id = pending.pop()!;
    if (!placed.delete(id)) throw Error('Repeated placement');
    for (const child of children.get(id) ?? []) pending.push(child);
  }
  if (placed.size) throw Error('Disconnected placement');
  for (const mark of plan.standoff ?? []) {
    const [segment] = mark.segments;
    if (
      mark.owner.kind !== 'block' ||
      mark.segments.length !== 1 ||
      segment.anchor.kind !== 'range' ||
      segment.block !== mark.owner.block ||
      typeof blocks.get(segment.block)?.text !== 'string' ||
      useRule(registry.annotation(mark.type))
    )
      throw Error('Expected local new Text range');
  }
}

/** Check the exact staged point path against active ownership under the
 * writer revision guard. The normal structure pass proves fresh identities,
 * endpoint rules and slots. The Standoff pass checks the scalar anchor. */
function proveJointPoint(plan: Assembly, proof: JointPoint, local: (id: string) => GraphNode) {
  const source = local(proof.source);
  let page = source.links.membership?.parent;
  if (!source.def.capabilities.includes('standoff.text') || page?.def.key === proof.groupType)
    throw Error('Ineligible point source');
  while (page && page.def.key !== proof.pageType) page = page.links.membership?.parent;
  if (!page || page.ref.id !== proof.page || !proof.roles.includes(proof.role))
    throw Error('Point owner changed');

  const existing = page.links.outgoing.get(proof.role)?.[0];
  const group = existing && local(existing.id);
  const created = plan.create ?? [];
  const note = created.at(-1);
  const destination = plan.place.at(-1);
  const groupId = existing?.id ?? created[0]?.id;
  const slot = group?.links.outgoing.get('content')?.length ?? 0;
  if (group) {
    const membership = group.links.membership;
    if (group.def.key !== proof.groupType || membership?.parent !== page || membership.role !== proof.role)
      throw Error('Point group changed');
  } else {
    const edge = plan.place[0];
    if (created[0]?.type !== proof.groupType || edge?.child !== groupId ||
        edge.parent !== page.ref.id || edge.role !== proof.role || edge.index !== 0)
      throw Error('Invalid new point group');
  }
  const seed = proof.seed, [part] = seed.segments;
  if (!note || note.type !== proof.textType || typeof note.text !== 'string' ||
      !destination || destination.parent !== groupId || destination.role !== 'content' ||
      destination.index !== slot || destination.child !== note.id ||
      created.length !== (existing ? 1 : 2) || plan.place.length !== created.length ||
      plan.truncate || plan.retire || !plan.standoff ||
      seed.type !== proof.annotation || seed.value !== note.id || seed.owner.kind !== 'block' ||
      seed.owner.block !== proof.source || seed.segments.length !== 1 ||
      part.block !== proof.source || part.order !== 0 || part.anchor.kind !== 'point' ||
      plan.standoff.some(p => p.owner.kind !== 'block' || p.owner.block !== note.id ||
        p.segments.length !== 1 || p.segments[0].block !== note.id || p.segments[0].anchor.kind !== 'range'))
    throw Error('Invalid joint point placement');
}

/** Recompute ownership and incident closure under the writer guard. No
 * caller callback or user-supplied list decides what may disappear. */
export function proveAssemblyReferences(
  plan: Assembly,
  root: GraphNode,
  registry: Registry,
  lookup: (ref: Ref) => GraphNode,
  semantics: StandoffAuthority,
) {
  const guarded = takeDependentEffect(plan);
  if (guarded) proveDependentPlan(plan,root,guarded,registry);
  const stage = stages.get(plan);
  stages.delete(plan);
  const intent = stage?.intent;
  const local = (id: string) => lookup({ owner: root.ref.owner, id });
  // Existing authoring validates every new Standoff target against active
  // membership. Exclude targets this same assembly is about to remove.
  for (const seed of plan.standoff ?? []) {
    const rule = useRule(registry.annotation(seed.type));
    if (
      rule &&
      (rule.authoring?.firstRange || (typeof seed.value === 'string' && plan.retire?.includes(seed.value)))
    )
      throw Error('Invalid seeded reference');
  }
  for (const block of plan.create ?? []) {
    const rule = memberRule(registry.block(block.type));
    if (rule?.authoring?.guarded && !guarded) throw Error('Guarded creation requires confirmation');
    if (rule?.authoring?.restoreOnly || (rule?.authoring?.firstRange && intent?.kind !== 'first'))
      throw Error('Protected member creation');
    if (rule?.references) {
      for (const { id, type } of referencedIds(rule, block.properties ?? [])) {
        const newTarget = plan.create?.find((candidate) => candidate.id === id);
        if (plan.retire?.includes(id) || (newTarget?.type ?? local(id).def.key) !== type)
          throw Error('Invalid reference target');
      }
    }
  }
  if (guarded) {
    if (stage) throw Error('Mixed guarded command');
    const guardedStage: ReferenceStage = { guarded, intent: { kind: 'guarded' }, joint: false, changed: new Set<string>() };
    return guardedStage;
  }
  if (intent?.kind === 'point' && stage) {
    if (!stage.joint) throw Error('Missing joint point witness');
    proveJointPoint(plan, intent, local);
    stage.first = intent.seed;
    stage.changed.add(intent.source);
    return stage;
  }
  if (intent?.kind === 'first' && stage) {
    if (stage.joint) {
      proveJointPlacement(plan, root, registry, intent.seed);
      stage.first = intent.seed;
      stage.changed.add(intent.seed.segments[0].block);
      return stage;
    }
    const [member, child] = plan.create ?? [],
      [first, second] = plan.place;
    const rule = member && memberRule(registry.block(member.type));
    const seed = intent.seed;
    if (
      !rule?.authoring?.firstRange ||
      !rule.use ||
      seed.type !== rule.use ||
      seed.value !== member.id ||
      seed.owner.kind !== 'document' ||
      seed.segments.length !== 1 ||
      seed.segments[0].anchor.kind !== 'range' ||
      plan.create?.length !== 2 ||
      plan.place.length !== 2 ||
      first.child !== member.id ||
      first.parent !== root.ref.id ||
      first.role !== rule.role ||
      second.parent !== member.id ||
      second.child !== child.id ||
      typeof child.text !== 'string' ||
      plan.retire ||
      plan.truncate ||
      plan.standoff?.length
    )
      throw Error('Invalid member and first placement');
    stage.first = seed;
    stage.changed.add(seed.segments[0].block);
    return stage;
  }
  if (intent?.kind === 'remove' && stage) {
    const target = local(intent.id),
      rule = members.get(target.def);
    if (
      !rule?.authoring?.confirmedClosure ||
      !rule.use ||
      plan.place.length ||
      plan.create ||
      plan.truncate ||
      plan.standoff
    )
      throw Error('Invalid retirement');
    const closure = new Set<string>();
    const visit = (node: GraphNode) => {
      closure.add(node.ref.id);
      for (const r of node.def.roles)
        if (r.kind === 'owned' && r.end === 'subject')
          for (const ref of node.links.outgoing.get(r.name) ?? []) visit(lookup(ref));
    };
    visit(target);
    // Rebuild from live nodes under the writer guard, independently of
    // the preview. Exact equality forbids either omission or overreach.
    const relationships = dependentRetirements(
      closure,
      root.def.roles,
      (role) => root.links.outgoing.get(role) ?? [],
      (ref) => lookup(ref).properties,
    );
    for (const edge of relationships) closure.add(edge.id);
    if (plan.retire?.length !== closure.size || plan.retire.some((id) => !closure.delete(id)))
      throw Error('Incomplete incident closure');
    const expected = new Set(intent.uses);
    for (const header of semantics.headers(rule.use))
      if (header.value === intent.id) {
        if (!expected.delete(header.id)) throw Error('New targeting use');
        for (const part of semantics.property(header.id)!.segments)
          losePart(stage, part.block, header.id, part.id);
      }
    if (expected.size) throw Error('Missing targeting use');
    return stage;
  }
  return stage;
}

/** An ordinary member needs no special deletion command. Check only
 * declared descriptor roles that can target its type, against surviving
 * records in this owner. New records are checked at assembly admission. */
export function requireNoRemainingReferences(
  node: GraphNode,
  lookup: (ref: Ref) => GraphNode,
  plan: Assembly,
) {
  const root = node.links.membership!.parent;
  for (const role of root.def.roles) {
    const rule = subjects.get(role);
    if (!rule?.references || !Object.values(rule.references.fields).includes(node.def.key)) continue;
    for (const ref of root.links.outgoing.get(role.name) ?? []) {
      if (plan.retire?.includes(ref.id)) continue;
      if (referencedIds(rule, lookup(ref).properties).some((end) => end.id === node.ref.id))
        throw Error('An active descriptor still references this member');
    }
  }
}

/** Find dependent relationships for one owner and one proposed retirement.
 * Preview supplies lease reads. Admission supplies internal node reads, so
 * a caller can neither nominate nor conceal a dependent participant.
 * Only explicit retirement work scans the installed reference roles.
 * Build the inverse once per demand and visit every incoming field at most
 * once, even when two required fields coincide or a cycle returns to a peer.
 */
export function dependentRetirements(
  owned: ReadonlySet<string>,
  roles: readonly Role[],
  targets: (role: string) => readonly Ref[],
  properties: (ref: Ref) => readonly BlockPropertyDescriptor[],
) {
  interface Relation {
    /** Actual owner-local identity and installed declaration of this participant. */
    id: string;
    rule: MembershipRule;
    /** Authored endpoint descriptor shown in the consequence preview. */
    value: BlockPropertyDescriptor['value'];
    /** Directed fields in declaration order, including surviving peers. */
    ends: ReturnType<typeof referencedIds>;
  }
  const incoming = new Map<string, Relation[]>();
  for (const role of roles) {
    const rule = subjects.get(role);
    if (!rule?.references) continue;
    for (const ref of targets(role.name)) {
      const rows = properties(ref);
      const ends = referencedIds(rule, rows);
      const value = rows.find((row) => row.type === rule.references!.property)!.value;
      const relation = { id: ref.id, rule, value, ends };
      for (const end of ends) {
        const list = incoming.get(end.id) ?? [];
        list.push(relation);
        incoming.set(end.id, list);
      }
    }
  }
  const retiring = new Set(owned);
  const affected: Relation[] = [];
  // Set iteration includes subsequently appended identities in discovery order.
  for (const id of retiring) {
    for (const edge of incoming.get(id) ?? []) {
      if (retiring.has(edge.id)) continue;
      if (!edge.rule.authoring?.dependentRelationship || edge.rule.use) {
        const field = edge.ends.find((end) => end.id === id)!.field;
        throw Error(
          'Review ' +
            edge.id +
            ' first. Its field ' +
            field +
            ' requires ' +
            id +
            '. This plan cannot remove independent content. Change the reference where supported and preview again.',
        );
      }
      retiring.add(edge.id);
      affected.push(edge);
    }
  }
  return Object.freeze(
    affected.map(({ id, rule, value, ends }) =>
      Object.freeze({
        id,
        type: rule.type,
        value,
        ends: Object.freeze(ends.map((end) => Object.freeze(end))),
        required: Object.freeze(ends.filter((end) => retiring.has(end.id))),
      }),
    ),
  );
}
