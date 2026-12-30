/** The media host composes trusted contributions before exposing a registry.
 * Glossary. [Role](../../ontology/glossary.md#term-role) declares one bilateral
 * endpoint. [Capability](../../ontology/glossary.md#term-capability) describes its peer. */
import type { Registry, BlockType, BlockPropertyType, AnnotationType } from '../sdk.ts';
import { bindMemberRule, type MembershipRule } from '../core/local-references.ts';
import { foundationBatch, types } from './foundation.ts';
import { owned } from './topology.ts';

export interface Contribution {
  /** Only the designated independent root can omit this exact membership pair. */
  independentRoot?: true;
  /** Versioned new Document membership. */ role: string;
  /** Extension-supplied receiver with its own child declarations. */ receiver: BlockType;
  /** Optional Block-local values. */ descriptors?: BlockPropertyType[];
  /** Optional independent Standoff references to this receiver. */ use?: AnnotationType;
  /** Narrow operation guards, absent for ordinary native authoring. */
  authoring?: MembershipRule['authoring'];
  /** Optional required local references on a fixture record. */ references?: MembershipRule['references'];
}
/** Compose both ends from the same trusted pair. Check all namespaces and
 * reference declarations before the registry's single atomic install. */
export function composeDocument(registry: Registry, contributions: readonly Contribution[]) {
  const base = foundationBatch();
  const root = base.blocks!.find((b) => b.key === types.document)!;
  const roles = new Set(root.roles.map((r) => r.name));
  const keys = new Set(contributions.map((c) => c.receiver.key));
  const referenced = new Set(contributions.flatMap((c) => Object.values(c.references?.fields ?? {})));
  const qualified = (s: string) => /^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(s) && !s.startsWith('core/');
  const rules: MembershipRule[] = [];
  const receivers = contributions.map(({ role, receiver, descriptors, use, references, authoring, independentRoot }) => {
    if (
      !qualified(role) ||
      (independentRoot !== undefined && (independentRoot !== true || !!references || !!authoring?.restoreOnly ||
        receiver.roles.some(end => end.name === role))) ||
      !qualified(receiver.key) ||
      roles.has(role) ||
      !receiver.capabilities.includes(receiver.key) ||
      receiver.capabilities.some((key) => key !== receiver.key && keys.has(key)) ||
      receiver.roles.some((r) => r.end === 'object' && r.kind === 'owned') ||
      // Only a declared leaf relationship may join another member's
      // confirmed retirement. A Text, container or use target has its own fate.
      (authoring?.guarded && (!authoring.dependentRelationship || authoring.restoreOnly || independentRoot)) ||
      (authoring?.dependentRelationship &&
        (!references || use || receiver.capabilities.includes('standoff.text') ||
          receiver.roles.some(role => role.kind === 'owned'))) ||
      (use && !qualified(use.key)) ||
      (!use && (authoring?.firstRange || authoring?.wholeUse || authoring?.confirmedClosure)) ||
      descriptors?.some((p) => !qualified(p.key) || !p.appliesTo.includes(receiver.key))
    )
      throw Error('Invalid independent membership declaration');
    roles.add(role);
    if (
      references &&
      (!descriptors?.some((p) => p.key === references.property) ||
        !Object.keys(references.fields).length ||
        Object.values(references.fields).some((t) => !keys.has(t)))
    )
      throw Error('Incomplete reference declaration');
    rules.push({
      root: root.key,
      role,
      type: receiver.key,
      use: use?.key,
      authoring,
      independentRoot,
      referenced: referenced.has(receiver.key),
      references,
    });
    return { ...receiver, roles: [...receiver.roles, { ...owned(role, 'document', 'object'), min: 1 }] };
  });
  const document = {
    ...root,
    roles: [...root.roles, ...rules.map((r) => owned(r.role, r.type, 'subject'))],
    movableRoles: [...(root.movableRoles ?? []), ...rules.map((r) => r.role)],
  };
  registry.install({
    blocks: [...base.blocks!.map((b) => (b === root ? document : b)), ...receivers],
    annotations: [...(base.annotations ?? []), ...contributions.flatMap((c) => (c.use ? [c.use] : []))],
    blockProperties: [...(base.blockProperties ?? []), ...contributions.flatMap((c) => c.descriptors ?? [])],
  });
  for (const rule of rules) bindMemberRule(registry, rule);
}
