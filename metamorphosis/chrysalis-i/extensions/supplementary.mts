/** Assemble a fresh immutable host vocabulary before admitting Documents.
 * Glossary. [Role](../../ontology/glossary.md#term-role) requires a compatible
 * peer at the other end of an ownership relation. */
import type { Registry, BlockPropertyType, BlockType } from '../sdk.ts';
import { bindSupplement, type Supplement } from '../core/supplementary.ts';
import { foundationBatch } from './foundation.ts';
import { owned } from './topology.ts';

/** Construct both ends together. No late amendment, alternate Document
 * identity or principal child capability. Registry.install is the single
 * point of publication for all three families of definitions. */
export function composeDocument(
  registry: Registry,
  s: Supplement,
  descriptors: BlockPropertyType[],
  label: string,
) {
  const batch = foundationBatch();
  const pairs = [
    [s.definitions, s.definition, s.articulation],
    [s.relations, s.relation, s.endpoints],
  ];
  const root = batch.blocks!.find((b) => b.key === s.root);
  if (!root || !root.capabilities.includes('document')) throw Error('Missing Document receiver');
  const roles = pairs.map(([name, key, descriptor]) => {
    if (
      !/^[\w.-]+\/[\w.-]+@[1-9]\d*$/.test(name) ||
      name.startsWith('core/') ||
      root.roles.some((r) => r.name === name) ||
      !descriptors.some((d) => d.key === descriptor && d.appliesTo.includes(key))
    )
      throw Error('Invalid supplementary declaration');
    return owned(name, key, 'subject');
  });
  const receivers: BlockType[] = pairs.map(([name, key]) => ({
    key,
    capabilities: [key, 'document.supplementary'],
    roles: [{ ...owned(name, 'document', 'object'), min: 1 }],
  }));
  registry.install({
    blocks: [
      ...batch.blocks!.map((b) =>
        b === root
          ? {
              ...root,
              roles: [...root.roles, ...roles],
              movableRoles: [...(root.movableRoles ?? []), ...roles.map((r) => r.name)],
            }
          : b,
      ),
      ...receivers,
    ],
    blockProperties: [...(batch.blockProperties ?? []), ...descriptors],
    annotations: [
      ...(batch.annotations ?? []),
      {
        key: s.attachment,
        label,
        anchorKinds: ['range'],
        includeStart: false,
        includeEnd: false,
        replaced: 'coverReplacement',
        deleted: 'removeSegment',
        finalSegment: 'retireProperty',
        validateValue: (value) => typeof value === 'string' && value.length > 0,
      },
    ],
  });
  bindSupplement(registry, s);
}
