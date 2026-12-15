/** Define a persistent, root-level receiving Block whose settings contain just
 * a qualified source. The receiving Document owns insertion, order and history.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — an authored unit with its own identity.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — a separately mounted view of a Block.
 */
import type { Assembly, Registry } from '../sdk.ts';
import type { CommandRegistry } from '../application/command-contracts.mts';
import { owned } from './topology.ts';

export const blockBindingType = 'mutable/block-binding@1';
export const insertBlockBinding = 'mutable/insert-block-binding@1';
export const unlinkBlockBinding = 'mutable/unlink-block-binding@1';
export const copyBlockContent = 'mutable/copy-block-content@1';

/** The Cabinet scope identifies its verified local directory and marker. Document and Block
 * IDs are interpreted only within that scope. A filename is never a source key. */
export interface BlockBindingAddress {
  /** Opaque local scope of the source Cabinet. */
  scope: string;
  /** Source Document owner within the Cabinet. */
  owner: string;
  /** Local Block ID within the source Document. */
  block: string;
  /** Optional Cabinet-relative location hint. Exact authority and IDs still determine resolution. */
  hint?: string;
}

const identifier = { type: 'string', minLength: 1, maxLength: 512 };
const addressFields = ['scope', 'owner', 'block'] as const;
const addressSchema = {
  type: 'object', additionalProperties: false, required: addressFields,
  properties: { scope: identifier, owner: identifier, block: identifier, hint: identifier },
};
/** Validate the durable address without requiring the source to be available. */
/* <site id="transclusion.binding-address-by-reference" contributes="assertion:EchoPersistenceByReference"/> */
export function isBlockBindingAddress(data: Readonly<Record<string, unknown>>): data is Readonly<Record<string, unknown>> & BlockBindingAddress {
  const isIdentifier = (value: unknown) =>
    typeof value === 'string' && value.length > 0 && value.length <= identifier.maxLength;
  return Object.keys(data).every(key => key === 'hint' || addressFields.some(field => field === key)) &&
    addressFields.every(field => isIdentifier(data[field])) &&
    (!Object.hasOwn(data, 'hint') || isIdentifier(data.hint));
}

/** Install the native Block and two independent receiving operations. The SDK
 * prepares and authorises each assembly and owns its atomic publication and inverse. */
export function installBlockBinding(registry: Registry, commands: CommandRegistry) {
  registry.install({ blocks: [{
    key: blockBindingType,
    capabilities: ['document.content', 'visual.surface'],
    roles: [owned('content', 'document', 'object')],
    validateData: isBlockBindingAddress,
  }] });
  /* <site id="realignment.place-native-block-binding" contributes="assertion:RealignmentIntentionalBlockBinding assertion:RealignmentBindingPersistenceContinuity"/> */
  commands.register<{ id: string; source: BlockBindingAddress }>({
    key: insertBlockBinding,
    action: 'structure',
    contextual: true,
    args: { type: 'object', additionalProperties: false, required: ['id', 'source'],
      properties: { id: identifier, source: addressSchema } },
    prepare({ id, source }, state) {
      if (source.owner === state.root.owner &&
          (source.block === id || !state.capabilities({ owner: source.owner, id: source.block }).includes('standoff.text')))
        throw Error('Choose an existing Text Originator for a same-Document binding');
      return {
        kind: 'assemble',
        create: [{ id, type: blockBindingType, settings: { ...source } }],
        place: [{ child: id, parent: state.root.id, role: 'content',
          index: state.targets(state.root, 'content').length }],
      };
    },
  });
  /* <site id="realignment.unlink-native-block-binding" contributes="assertion:RealignmentUnlinkDetachDistinct"/> */
  commands.register<{ id: string }>({
    key: unlinkBlockBinding,
    action: 'structure',
    contextual: true,
    args: { type: 'object', additionalProperties: false, required: ['id'], properties: { id: identifier } },
    prepare({ id }, state) {
      const target = { owner: state.root.owner, id };
      if (state.type(target) !== blockBindingType) throw Error('Choose a live Block binding.');
      return { kind: 'assemble', place: [], retire: [id] };
    },
  });
  /* <site id="realignment.copy-authored-blocks" contributes="assertion:RealignmentUnlinkDetachDistinct assertion:RealignmentIndependentDomainExistence"/> */
  commands.register<Pick<Assembly, 'place' | 'standoff'> & {
    create: NonNullable<Assembly['create']>; replace: string | null;
  }>({
    key: copyBlockContent, action: 'structure', contextual: true,
    args: {
      type: 'object', additionalProperties: false, required: ['create', 'place', 'standoff', 'replace'],
      properties: {
        create: { type: 'array', minItems: 1, maxItems: 9, items: { type: 'object' } },
        place: { type: 'array', maxItems: 8, items: { type: 'object' } },
        standoff: { type: 'array', items: { type: 'object' } },
        replace: { anyOf: [identifier, { type: 'null' }] },
      },
    },
    prepare({ create, place, standoff, replace }, state) {
      const members = state.targets(state.root, 'content');
      const index = replace === null ? members.length : members.findIndex(ref => ref.id === replace);
      if (index < 0 || (replace !== null && state.type(members[index]) !== blockBindingType))
        throw Error('Choose an active receiving binding to detach');
      return {
        kind: 'assemble', create, standoff,
        place: [{ child: create[0].id, parent: state.root.id, role: 'content', index }, ...place],
        retire: replace === null ? [] : [replace],
      };
    },
  });
}

/** Presentation-neutral commands lent by a Window to its own binding controls.
 * Callers may inspect only the supplied source and active receiving composition. */
export interface BlockBindingPanelPort {
  /** Capture the explicitly focused Text Block as a qualified source. */
  selectSource(): BlockBindingAddress;
  /** Read this Window's active receiving Document and its authored binding IDs. */
  receiving(): { readonly owner: string; readonly label: string; readonly placements: readonly string[] };
  /** The authored address of one exact placement in the active receiving Document. */
  placementSource(placement: string): BlockBindingAddress;
  /** Inspect the supplied captured source through the Cabinet reader. */
  inspectSource(source: BlockBindingAddress, lifetime: AbortSignal): Promise<{ readonly readOnly: boolean }>;
  /** Focus the matching source if it has an open presentation in this Window. */
  navigateSource(source: BlockBindingAddress): void;
  /** Insert a live binding from this Window's captured source. */
  bind(): unknown;
  /** Copy the captured source independently into the active composition. */
  duplicate(): unknown;
  /** Remove exactly one current receiving placement. */
  unlink(placement: string): unknown;
  /** Atomically replace one receiving binding with independently authored content. */
  detach(placement: string, lifetime: AbortSignal): Promise<unknown>;
}
