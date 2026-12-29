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
import type { GraphNode } from './graph-node.ts';

/** Independently installed receiver. A member has no implicit references. */
export interface MembershipRule {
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
    /** Admit a restored fixture but withhold direct creation and editing. */ restoreOnly?: true;
  };
  /** If present, identify the mandatory reference-bearing descriptor. */
  references?: {
    /** Descriptor type key. */ property: string;
    /** Each directed field names its permitted target type. */ fields: Readonly<Record<string, string>>;
  };
}
const members = new WeakMap<BlockType, MembershipRule>();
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
    return { id, type };
  });
}

/** Prove exact bilateral membership even if another type copied a capability.
 * Run after cold ownership admission and at hot ownership staging. */
export function proveMemberEnds(parent: GraphNode, subject: Role, child: GraphNode) {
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
type Intent =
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
  | { kind: 'source' };
const instructions = new WeakMap<object, Intent>();
/** Attach an internal instruction to a trusted provider result, never to its arguments. */
export function withLocalIntent<T extends Assembly>(plan: T, intent: Intent) {
  instructions.set(plan, intent);
  return plan;
}
/** Carry a detached instruction once, without accepting a wire proof flag. */
export function detachLocalIntent(from: object, to: object) {
  const intent = instructions.get(from);
  if (intent) {
    instructions.delete(from);
    instructions.set(to, structuredClone(intent));
  }
}
/** Native mutation participants supplied by the writer, checked at the last
 * grant barrier. A structure-only retirement leaves this set empty. */
export interface ReferenceStage {
  /** Trusted intent for this single assembly. */ intent: Intent;
  /** Changed Text Blocks only, no unchanged validation peers. */ changed: Set<string>;
  /** Lost Segment handles grouped by Property. Created only on actual loss. */ lost?: Map<
    number,
    Set<number>
  >;
  /** One approved active use against the staged receiver. */ first?: AssemblyPropertySeed;
}
const stages = new WeakMap<Assembly, ReferenceStage>();
/** Bind a registered operation to the current lease before entering the writer. */
export function bindReferenceStage(plan: Assembly, epoch: string) {
  const intent = instructions.get(plan);
  if (!intent) return;
  instructions.delete(plan);
  if (intent.kind === 'first' && intent.epoch !== epoch) throw Error('Expired source Open');
  const stage: ReferenceStage = { intent, changed: new Set() };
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

/** Recompute ownership and incident closure under the writer guard. No
 * caller callback or user-supplied list decides what may disappear. */
export function proveAssemblyReferences(
  plan: Assembly,
  root: GraphNode,
  registry: Registry,
  lookup: (ref: Ref) => GraphNode,
  semantics: StandoffAuthority,
) {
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
  if (intent?.kind === 'first' && stage) {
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
    for (const role of root.def.roles) {
      const relation = subjects.get(role);
      if (!relation?.references) continue;
      for (const ref of root.links.outgoing.get(role.name) ?? []) {
        const edge = lookup(ref);
        if (referencedIds(relation, edge.properties).some((end) => end.id === intent.id)) closure.add(ref.id);
      }
    }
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
