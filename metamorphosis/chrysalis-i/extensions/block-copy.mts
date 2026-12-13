/** Read and translate one eligible authored subtree. The source supplies an
 * exact revision and immutable authored fields. The receiver assigns all new
 * identities and commits one reversible assembly.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — an authored header and its complete set of local extents.
 * [Assembly](../../ontology/glossary.md#term-assembly) — one native structural change.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — a scalar position in the named copied Text Block.
 */
import type { Assembly, AssemblyPropertySeed, Ref } from '../sdk.ts';
import type { Resource } from '../application/public.mts';
import { types } from './foundation.ts';
import { composite } from './topology.ts';
import { editionProperties } from '../media/vocabulary.mjs';
import { blockBindingType, copyBlockContent, isBlockBindingAddress } from './block-binding.mts';

/** Source reads needed by the copied profile. Its lifetime exposes no edit operation. */
export type BlockCopyReader = Pick<Resource, 'owner' | 'epoch' | 'revision' | 'closed' |
  'type' | 'targets' | 'settings' | 'blockProperties'> & {
  /** Return the complete authored string of the named Block, in its current revision. */
  readText(ref: Ref): string;
  /** Read local extents and complete shared headers under the exact source authority. */
  readonly semantics: Pick<Resource['semantics'], 'query' | 'property'>;
};

const copiedStandoffTypes = new Set<string>([
  types.bold, types.italic, types.underlineRed, types.underlineBlue,
  editionProperties.bold, editionProperties.italics, editionProperties.superscript,
  editionProperties.uppercase, editionProperties.relativeSize,
  editionProperties.entityReference, editionProperties.claimReference,
  editionProperties.traitReference, editionProperties.relationshipReference,
]);
const copiedBlockProperties = new Set([
  'mutable/block-language@1', 'mutable/block-alignment@1', 'mutable/text-size@1',
  'mutable/block-italics@1', 'mutable/page-number@1', 'mutable/manuscript-line-number@1',
]);

/** Return the fixed supported shape in role order. A small Container carries
 * at most eight direct Text Blocks. Other shapes require an explicit policy. */
export function readCopySourceBlocks(source: Pick<BlockCopyReader, 'closed' | 'owner' | 'type' | 'targets'>, root: Ref) {
  if (source.closed || source.owner !== root.owner) throw Error('Source Block unavailable');
  const type = source.type(root);
  if (type === types.text) return [root];
  if (type === composite.container) {
    const children = source.targets(root, 'content');
    if (children.length && children.length <= 8 && children.every(child => source.type(child) === types.text))
      return [root, ...children];
  }
  throw Error('Copy requires a Text Block or a small container of Text Blocks');
}

/** Lend existing native reads without including the source dispatch methods. */
export function blockCopyReaderForLease(lease: Resource): BlockCopyReader {
  return {
    get owner() { return lease.owner; }, get epoch() { return lease.epoch; },
    get revision() { return lease.revision; }, get closed() { return lease.closed; },
    type: lease.type, targets: lease.targets, settings: lease.settings,
    blockProperties: lease.blockProperties, readText: ref => lease.editor(ref).read(),
    semantics: { query: lease.semantics.query, property: lease.semantics.property },
  };
}

/** A captured source read and its encoded receiving plan. The UUIDs are new
 * Block and descriptor IDs. The writer assigns new header and segment IDs. */
interface CapturedBlockCopy {
  /** Exact owner-local source root. The acquisition caller supplies Cabinet admission. */
  readonly sourceRoot: Ref;
  /** Verify source identity, acquisition and revision at admission. */
  requireCurrent(): void;
  /** New Block seeds in authored subtree order. */
  readonly create: NonNullable<Assembly['create']>;
  /** Internal copied memberships with the old identities already replaced. */
  readonly place: Assembly['place'];
  /** Whole headers and ordered extents. Values are preserved without rewriting. */
  readonly standoff: readonly AssemblyPropertySeed[];
}

/** Translate only registered profile data with known copy meaning. Unrecognised
 * settings, headers and descriptor families refuse before any receiving edit. */
export function captureBlockCopy(source: BlockCopyReader, root: Ref): CapturedBlockCopy {
  const { epoch, owner, revision } = source;
  function requireCurrent() {
    if (source.closed || source.epoch !== epoch || source.owner !== owner || source.revision !== revision)
      throw Error('Source changed or retired before copying');
    source.type(root);
  }
  requireCurrent();
  const blocks = readCopySourceBlocks(source, root);
  const ids = new Map(blocks.map(ref => [ref.id, crypto.randomUUID()]));
  const markIds = new Set<number>();
  const create = blocks.map(ref => {
    const type = source.type(ref);
    const settings = source.settings(ref);
    if (Object.keys(settings).some(key => type !== composite.container || key !== 'label') ||
      (Object.hasOwn(settings, 'label') && typeof settings.label !== 'string'))
      throw Error('No lossless copy policy for Block settings');
    const descriptors = source.blockProperties(ref);
    const properties = descriptors.map(({ type, value }) => {
      if (!copiedBlockProperties.has(type)) throw Error('No copy policy for Block Property ' + type);
      return Object.freeze({ id: crypto.randomUUID(), type, value });
    });
    let text: string | undefined;
    if (type === types.text) {
      text = source.readText(ref);
      for (const hit of source.semantics.query(ref.id, { kind: 'block' })) markIds.add(hit.header.id);
    }
    return Object.freeze({ id: ids.get(ref.id)!, type, settings, text,
      ...(properties.length ? { properties: Object.freeze(properties) } : {}) });
  });
  const headers = [...markIds].map(id => {
    const header = source.semantics.property(id);
    if (!header || !header.segments.length) throw Error('Source Standoff unavailable');
    if (!copiedStandoffTypes.has(header.type)) throw Error('No copy policy for Standoff ' + header.type);
    return header;
  });
  headers.sort((left, right) => left.order - right.order);
  const standoff = headers.map(header => {
    if (header.segments.some(segment => !ids.has(segment.block)) ||
      (header.owner.kind === 'block' && !ids.has(header.owner.block)))
      throw Error('Copy includes a Property that extends outside this subtree');
    const owner = header.owner.kind === 'block'
      ? { kind: 'block' as const, block: ids.get(header.owner.block)! }
      : { kind: 'document' as const };
    return Object.freeze({
      owner: Object.freeze(owner), type: header.type, value: header.value,
      // An empty native metadata object is lossless. Imported source lineage and
      // other authored metadata need a declared rule before a new author can copy it.
      meta: qualifyCopyMetadata(header.meta),
      segments: Object.freeze(header.segments.map(({ block, order, anchor }) =>
        Object.freeze({ block: ids.get(block)!, order, anchor }))),
    });
  });
  const place = blocks.slice(1).map((child, index) => Object.freeze({
    child: ids.get(child.id)!, parent: ids.get(root.id)!, role: 'content', index,
  }));
  requireCurrent();
  return Object.freeze({ sourceRoot: Object.freeze({ owner, id: root.id }),
    requireCurrent, create: Object.freeze(create),
    place: Object.freeze(place), standoff: Object.freeze(standoff) });
}

/** Preserve detached editorial metadata whose meaning has no owner or target.
 * An unfamiliar field may carry attribution or an internal reference. */
function qualifyCopyMetadata(meta: AssemblyPropertySeed['meta']): AssemblyPropertySeed['meta'] {
  const passive = new Set(['note', 'review']);
  if (!Object.entries(meta).every(([key, value]) => passive.has(key) && typeof value === 'string'))
    throw Error('No lossless copy policy for this Standoff metadata');
  return meta;
}

/** Submit the captured copy to the receiving writer. For detach, the selected
 * placement must still bind the captured owner-local root. Cabinet admission
 * belongs to the source acquisition. This check runs at native assembly
 * admission before publication. Undo and Redo use the receiving history image. */
/* <site id="realignment.admit-exact-detach-source" contributes="assertion:RealignmentUnlinkDetachDistinct assertion:RealignmentSharedBlockEditAuthority"/> */
export function commitBlockCopy(receiver: Resource, copy: CapturedBlockCopy, replace?: Ref) {
  const expected = { epoch: receiver.epoch, revision: receiver.revision };
  const binding = replace && { owner: replace.owner, id: replace.id };
  if (binding && binding.owner !== receiver.owner) throw Error('Binding belongs to a different Document');
  function requireCurrentCopyAdmission() {
    copy.requireCurrent();
    if (!binding) return;
    const address = receiver.settings(binding);
    if (receiver.type(binding) !== blockBindingType || !isBlockBindingAddress(address) ||
        address.owner !== copy.sourceRoot.owner || address.block !== copy.sourceRoot.id)
      throw Error('Captured Block does not match the binding source');
  }
  return receiver.dispatch(receiver.root, copyBlockContent, {
    create: copy.create, place: copy.place, standoff: copy.standoff, replace: binding?.id ?? null,
  }, expected, undefined, undefined, requireCurrentCopyAdmission);
}
