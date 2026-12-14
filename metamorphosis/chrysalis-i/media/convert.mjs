/** Interpret a qualified subset of the historical portable-resource gate, outside the
 * Document writer. A failed interpretation leaves the original with the opener and returns a refusal report.
 * A successful mapping still passes the normal native resolver and registered providers.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — content identity, separate from its placement.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — boundary between Unicode scalars in one Block.
 * [Segment](../../ontology/glossary.md#term-segment) — the native half-open range or point produced here.
 */
import { createRegistry } from '../index.ts';
import { installBlockBinding } from '../extensions/block-binding.mts';
import { composite, installTopology } from '../extensions/topology.ts';
import { inkBlocks, inkMarks, inkProperties, installInkRepertoire, isInkImageLocator } from '../extensions/ink-repertoire.mts';
import { installInkRepertoireCommands } from '../extensions/ink-repertoire-commands.mts';
import { installFoundation, types } from '../extensions/foundation.ts';
import {
  commandRegistry,
  installCommands,
  createResolver,
  memoryStorage,
  makeBlock,
  relation,
} from '../application/index.mjs';
import { requireLosslessJson, parseFile } from '../application/profile.mts';
import { scholarlyTypes, installLegacyMediaProviders } from './legacy-providers.mjs';

import { readTeiDate } from './tei-date.mjs';
import { editionProperties } from './vocabulary.mjs';
export { editionProperties };
import { isHistoricalTraitId } from './trait-reference.mjs';
import { mapScholarlyBlockProperties } from './scholarly.mjs';
export { documentAssetReferences } from './asset-references.mjs';

function requireMedia(condition, reason) {
  if (!condition) throw Error(reason);
}
/** Ownership, extension fields and coordinate conventions are admission boundaries:
 * unrecognised keys are retained in the original, with an explicit refusal to convert. */
function permitFields(record, fields, label) {
  requireMedia(record && typeof record === 'object' && !Array.isArray(record), 'Invalid ' + label);
  for (const key of Object.keys(record))
    requireMedia(fields.includes(key), 'Unsupported ' + label + ' field ' + key);
}
function identifier(id, label) {
  requireMedia(typeof id === 'string' && id.trim().length > 0, 'Missing ' + label + ' identity');
  return id;
}
/** Check the placed edge identity and return the authored Block ID targeted by local ownership. */
function requireOwnedLocalTargetId(edge) {
  permitFields(edge, ['kind', 'target', 'placementId'], 'placement');
  permitFields(edge.target, ['kind', 'blockId'], 'target');
  requireMedia(
    edge.kind === 'owned' && edge.target.kind === 'local',
    'Unsupported placement ownership',
  );
  identifier(edge.placementId, 'placement');
  return identifier(edge.target.blockId, 'target');
}
/** Map inclusive Unicode Cell indices to half-open native scalar gaps. No UTF-16 slicing,
 * whitespace normalisation or reconstruction from the optional saved excerpt occurs. */
export function convertLegacyAnchor(mark, length) {
  const { start, end } = mark;
  requireMedia(
    Number.isSafeInteger(start) && Number.isSafeInteger(end) && start >= 0,
    'Nonintegral or negative anchor',
  );
  if (mark.isZeroWidth === true) {
    requireMedia(
      start <= length && (end === start || end === start - 1),
      'Invalid point boundaries',
    );
    const affinity = mark.affinity ?? (start === length ? 'before' : 'after');
    requireMedia(affinity === 'before' || affinity === 'after', 'Unknown point affinity');
    return { kind: 'point', at: start, affinity };
  }
  requireMedia(
    !mark.zeroPoint && mark.affinity === undefined && end >= start && end < length,
    'Invalid inclusive range or ambiguous point',
  );
  return { kind: 'range', start, end: end + 1 };
}
/** Convert one owned legacy Text Block. Retain source header fields separately from
 * the live native anchor so unrelated future saves cannot resurrect stale coordinates. */
function convertTextBlock(block, native, report) {
  permitFields(block, ['id', 'type', 'properties', 'inline', 'children', 'relations'], 'Text Block');
  requireMedia((block.children ?? []).length === 0, 'Text Block has owned children');
  requireEmptyLegacyRelations(block);
  permitFields(block.properties, ['standoffProperties', 'blockProperties', 'metadata'], 'Text properties');
  if (block.properties.metadata !== undefined) permitFields(block.properties.metadata, [], 'Text metadata');
  requireMedia(Array.isArray(block.inline), 'Missing inline sequence');
  const text = block.inline
    .map((atom) => {
      permitFields(atom, ['kind', 'text'], 'inline atom');
      requireMedia(
        atom.kind === 'text' &&
          typeof atom.text === 'string' &&
          atom.text.length > 0 &&
          atom.text.isWellFormed(),
        'Unsupported inline atom or malformed Unicode',
      );
      return atom.text;
    })
    .join('');
  const length = [...text].length;
  const blockProperties = mapScholarlyBlockProperties(block, text);
  const marks = block.properties.standoffProperties ?? [];
  requireMedia(Array.isArray(marks), 'Invalid Standoff collection');
  for (const mark of marks) {
    permitFields(
      mark,
      [
        'id',
        'type',
        'start',
        'end',
        'value',
        'metadata',
        'zeroPoint',
        'isZeroWidth',
        'affinity',
        'text',
        'isDeleted',
        ...(mark.plugin === null ? ['plugin'] : []),
      ],
      'Standoff Property',
    );
    requireMedia(
      !mark.isDeleted && Object.hasOwn(scholarlyTypes, mark.type),
      'Unqualified or retired Property ' + mark.type,
    );
    for (const name of ['zeroPoint', 'isZeroWidth', 'isDeleted'])
      requireMedia(mark[name] === undefined || typeof mark[name] === 'boolean', 'Invalid ' + name);
    const { id, type, start, end, value, ...authored } = mark;
    identifier(id, 'Property');
    const anchor = convertLegacyAnchor(mark, length);
    const header = {
      id,
      type: scholarlyTypes[type],
      owner: { kind: 'block', block: block.id },
      order: native.standoff.length,
      value: value ?? null,
      meta: { legacyType: type, authored, valuePresent: Object.hasOwn(mark, 'value') },
      segments: [{ id: 'segment/' + id, block: block.id, order: 0, anchor }],
    };
    if (type === 'block/font/size') {
      // Original inclusive endpoints remain provenance. Live endpoints move only
      // through the native Segment authority after adoption.
      header.meta.sourceExtent = {start,end};
      const companion = blockProperties.find(p => p.meta.rangeCarrier === id);
      if (companion) header.meta.blockCarrier = companion.id;
      recordSizeDisposition(header, report);
    }
    native.standoff.push(header);
    if (type === 'codex/trait-reference')
      requireMedia(isHistoricalTraitId(value), 'Malformed historical Trait attribution ID on ' + id);
    if (type === 'tei/core/date') recordDateInterpretation(header, report);
    if (type.startsWith('codex/'))
      report.unresolvedReferences.push({ property: id, type, target: value });
    // These four source types have a default media renderer. Other edition providers
    // can supply more presentations when installed by a particular Application.
    if (header.type === inkMarks.initialis) report.interpretationNotes.push('Initialis settings preserved. Ordinary glyph displayed.');
    if (!['block/font/size','style/italics', 'style/bold', 'tei/core/date', 'codex/trait-reference',
      'text/colour', 'autocomplete/highlight'].includes(type))
      report.unrenderedTypes.add(type);
    report.anchors[anchor.kind]++;
  }
  native.blocks.push({ ...makeBlock(block.id, types.text, { text }), properties: blockProperties });
  report.scalars += length;
}
/** Produce ordinary native wire records, preserving definition order separately from
 * ordered child placements. Flat scholarly Documents qualify first. Other structures
 * retain their complete bytes on the protected inspection path. */
/* <site id="media.map-masque-ownership" contributes="assertion:MasqueNativeAdoption"/> */
function mapPortableDocument(source, report) {
  permitFields(
    source,
    [
      'format',
      'version',
      'valueEncoding',
      'document',
      'resourceId',
      'definitionOwnerBlockIds',
      'requiredCapabilities',
    ],
    'envelope',
  );
  requireMedia(
    source.version === 1 && [undefined, 'codex-authored-value-v1'].includes(source.valueEncoding),
    'Unsupported legacy version or authored encoding',
  );
  requireMedia(
    Array.isArray(source.definitionOwnerBlockIds) && !source.definitionOwnerBlockIds.length,
    'Retained definitions require a provider',
  );
  requireMedia(
    source.requiredCapabilities === undefined ||
      (Array.isArray(source.requiredCapabilities) && !source.requiredCapabilities.length),
    'Unsupported required capability',
  );
  const gate = source.document;
  permitFields(gate, ['format', 'version', 'resourceId', 'root', 'blocks'], 'gate');
  requireMedia(
    gate.format === 'codex-portable-resource-gate' &&
      gate.version === 1 &&
      gate.resourceId === source.resourceId &&
      Array.isArray(gate.blocks),
    'Invalid portable resource gate',
  );
  const root = requireOwnedLocalTargetId(gate.root),
    owner = identifier(source.resourceId, 'Document');
  requireMedia(
    root === owner,
    'Root and Document identity differ without an admitted metadata declaration',
  );
  const native = {
    format: 'mutable.chrysalis',
    kind: 'document',
    schema: 2,
    owner,
    root,
    rev: 0,
    blocks: [],
    relations: [],
    standoff: [],
  };
  const placements = new Set([gate.root.placementId]);
  const sources = new Map(gate.blocks.map(block => [block.id, block]));
  const composite = gate.blocks.some(block => inkCompositeTypes.has(block.type));
  for (const block of gate.blocks) {
    identifier(block.id, 'Block');
    if (block.id === root) {
      requireMedia(block.type === 'main-list-block' || block.type === 'document-block',
        'Unsupported root ' + block.type);
      permitFields(block, ['id', 'type', 'properties', 'children', 'relations'], 'root');
      requireEmptyLegacyRelations(block);
      permitFields(block.properties, ['title', 'metadata', 'blockProperties'], 'root properties');
      requireMedia(block.properties.title === undefined || typeof block.properties.title === 'string', 'Non-text title');
      requireMedia((block.properties.blockProperties ?? []).length === 0, 'Unqualified root Block Properties');
      requireMedia(Array.isArray(block.children), 'Missing root child order');
      const metadata = readLegacyLocationMetadata(block.properties.metadata, true);
      native.blocks.push(makeBlock(root, types.document, {
        ...(block.properties.title === undefined ? {} : { title: block.properties.title }),
        legacyRootType: block.type,
        legacyRootPlacement: gate.root.placementId,
        ...(metadata ? { legacyLocation: metadata } : {}),
      }));
    } else if (block.type === 'standoff-editor-block') {
      convertTextBlock(block, native, report);
    } else {
      native.blocks.push(mapInkCompositionBlock(block, sources, composite));
    }
    requireMedia(block.children === undefined || Array.isArray(block.children), 'Invalid owned child list');
    (block.children ?? []).forEach((edge, order) => {
      const target = requireOwnedLocalTargetId(edge);
      requireMedia(!placements.has(edge.placementId), 'Duplicate placement identity');
      placements.add(edge.placementId);
      native.relations.push(relation(edge.placementId, 'owned', 'content', block.id, owner, target, order));
    });
  }
  return native;
}
const inkCompositeTypes = new Map([
  ['container-block', composite.container], ['page-block', inkBlocks.page],
  ['document-tab-row-block', inkBlocks.tabRow], ['document-tab-block', inkBlocks.tab],
  ['tab-row-block', inkBlocks.tabRow], ['tab-block', inkBlocks.tab],
  ['grid-block', inkBlocks.grid], ['grid-row-block', inkBlocks.row], ['grid-cell-block', inkBlocks.cell],
]);

/** Allow the v1 encoder's explicit empty relation bags. Any additional owned or
 * opaque relation needs a provider so its authored identity is never discarded. */
function requireEmptyLegacyRelations(block) {
  if (block.relations === undefined) return;
  permitFields(block.relations, ['owned', 'opaque'], 'legacy relation bag');
  for (const bag of Object.values(block.relations)) permitFields(bag, [], 'legacy relation entries');
}

/** Keep old filename and caret provenance as historical metadata. The destination's
 * actual file authority and occurrence selection have independent lifetimes. */
function readLegacyLocationMetadata(metadata, root = false) {
  if (metadata === undefined) return;
  permitFields(metadata, root ? ['filename', 'folder', 'focus'] : ['filename', 'folder'], 'legacy location');
  for (const key of ['filename', 'folder'])
    requireMedia(metadata[key] === undefined || typeof metadata[key] === 'string', 'Invalid legacy location text');
  if (metadata.focus !== undefined) {
    permitFields(metadata.focus, ['blockId', 'caret'], 'legacy focus');
    requireMedia(typeof metadata.focus.blockId === 'string' &&
      Number.isSafeInteger(metadata.focus.caret), 'Invalid legacy focus bookmark');
  }
  return metadata;
}

/** Translate one supported compound Block. Wire identities and ordered relations
 * come from the original. New descriptors attach editable values to their native
 * owner without conflating old metadata with mounted tab selection. */
function mapInkCompositionBlock(block, sources, compound) {
  const type = block.type === 'image-block'
    ? (compound ? inkBlocks.image : 'legacy/image@1')
    : inkCompositeTypes.get(block.type);
  requireMedia(type, 'Unsupported Block ' + block.type);
  permitFields(block, ['id', 'type', 'properties', 'children', 'relations'], 'compound Block');
  requireEmptyLegacyRelations(block);
  permitFields(block.properties, ['metadata', 'blockProperties'], 'compound properties');
  requireMedia((block.properties.blockProperties ?? []).length === 0, 'Unqualified compound Block Properties');
  const metadata = block.properties.metadata ?? {};
  const make = (settings = {}) => makeBlock(block.id, type, settings);
  const descriptor = (key, value) => ({ id: block.id + '/' + key, type: key, value, meta: {} });
  if (block.type === 'image-block') {
    requireMedia((block.children ?? []).length === 0, 'Unsupported image children');
    permitFields(metadata, ['url', 'alt', 'title'], 'image metadata');
    requireMedia(isInkImageLocator(metadata.url) && Object.values(metadata).every(value => typeof value === 'string'),
      'Invalid image locator or caption');
    if (!compound) return make({ ...metadata });
    const { url, ...caption } = metadata;
    const image = make(caption);
    image.properties.push(descriptor(inkProperties.image, url));
    return image;
  }
  if (type === inkBlocks.page) return make({ legacyLocation: readLegacyLocationMetadata(metadata) });
  if (type === inkBlocks.tab) {
    permitFields(metadata, ['name', 'active'], 'tab metadata');
    requireMedia(typeof metadata.name === 'string' && typeof metadata.active === 'boolean',
      'Invalid legacy tab label or default');
  } else {
    permitFields(metadata, type === inkBlocks.cell ? ['width'] : [], 'compound metadata');
  }
  const result = make({ legacyBlockType: block.type });
  if (type === inkBlocks.tabRow) {
    const children = (block.children ?? []).map(edge => {
      const target = sources.get(requireOwnedLocalTargetId(edge));
      requireMedia(target && inkCompositeTypes.get(target.type) === inkBlocks.tab, 'Expected an owned tab');
      return target;
    });
    const defaults = children.filter(child => child.properties.metadata?.active === true);
    requireMedia(defaults.length <= 1, 'Multiple authored tab defaults');
    const names = Object.fromEntries(children.map(child => [child.id, child.properties.metadata?.name]));
    result.properties.push(descriptor(inkProperties.tabRow, { names, initial: defaults[0]?.id ?? null }));
  }
  if (type === inkBlocks.cell && metadata.width !== undefined)
    result.properties.push(descriptor(inkProperties.cellWidth, metadata.width));
  return result;
}

/** Append a Property-specific advisory on cold conversion or native file inspection.
 * Keep the first admission refusal independent of notes about other headers. */
function recordSizeDisposition(header, report) {
  const companion = header.meta?.blockCarrier;
  const diagnostic = companion !== undefined
    ? (companion === header.id ? 'Matched whole-line export mirror. ' :
        'Possible resaved whole-line mirror with distinct IDs. ') +
        'Range controls size. Retained Block carrier ' + companion + ' receives no independent scale.'
    : header.value === null ? 'Size range retained without a numeric interpretation.' : undefined;
  if (diagnostic) report.interpretationNotes.push({property:header.id,diagnostic});
}
function recordDateInterpretation(header, report) {
  const { diagnostic } = readTeiDate(header);
  if (diagnostic) report.interpretationNotes.push({ property: header.id, diagnostic });
}

/** Build a standard headless extension environment. The returned resolver services
 * have no browser, filesystem or knowledge-service dependency. */
export function mediaServices() {
  const registry = createRegistry(),
    commands = commandRegistry();
  installFoundation(registry);
  installInkRepertoire(registry);
  installLegacyMediaProviders(registry);
  installCommands(commands);
  installInkRepertoireCommands(commands);
  installTopology(registry, ['container']);
  installBlockBinding(registry, commands);
  return { registry, commands };
}
/** Unknown whole-Block properties may embed ranges or resource dependencies.
 * Preserve their source bytes for later provider restoration. Do not grant edits
 * on the strength of the wire codec's ability to copy an unknown JSON value. */
export function requireMediaProviders(file, registry) {
  for (const block of file.blocks)
    for (const property of block.properties)
      requireMedia(
        registry.blockProperty(property.type),
        'Missing Block Property provider ' + property.type,
      );
}
/** Read authored JSON before granting a media writer. Detect spellings whose
 * semantic value would change during normal JSON Save, including signed zero. */
export function parseMediaJson(text) {
  const source = JSON.parse(text, (_key, value) => {
    if (Object.is(value, -0))
      throw Error('Signed zero requires a qualified authored-value encoding');
    return value;
  });
  requireLosslessJson(text);
  return source;
}
/** Recognise and qualify one UTF-8 file in memory. Refusal preserves the supplied source
 * bytes at the caller. Native validation and live reconstruction use the actual SDK. */
export async function interpretDocument(bytes, services = mediaServices()) {
  const report = {
    status: 'protected',
    format: null,
    version: null,
    anchors: { range: 0, point: 0 },
    scalars: 0,
    rules: [],
    unresolvedReferences: [],
    unrenderedTypes: new Set(),
    missingAssets: [],
    assetVerification:
      'Filesystem availability is checked only on explicit Adoption of selected dependencies.',
    uncertainties: [],
    // Advisory findings on carried Properties, separate from the first admission refusal.
    interpretationNotes: [],
    losses: [],
  };
  try {
    const text =
      typeof bytes === 'string' ? bytes : new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const source = parseMediaJson(text);
    report.format = source?.format ?? 'unrecognised';
    report.version = source?.schema ?? source?.version ?? null;
    let file;
    if (source?.format === 'mutable.chrysalis') {
      file = parseFile(text, 'document');
      for (const header of file.standoff ?? [])
        if (header.type === editionProperties.teiDate) recordDateInterpretation(header, report);
        else if (header.type === editionProperties.relativeSize) recordSizeDisposition(header, report);
    } else {
      requireMedia(source?.format === 'mutable-document', 'Unrecognised Document format');
      // Native authored bags encode values outside JSON with a reserved object tag.
      // Their preservation cannot be inferred by treating that object as ordinary JSON.
      if (source.valueEncoding && hasTaggedValue(source.document))
        throw Error('Tagged authored value requires an explicit value provider');
      report.rules = [
        'Preserve owner, Block and placement IDs and ordered content edges.',
        'Join adjacent plain authored text atoms without Unicode or whitespace normalisation.',
        'Translate inclusive scalar Cells to half-open native segments. Preserve point affinity and source flags.',
        'Preserve Property ID, payload, metadata and appearance order. Keep optional cached excerpts as historical metadata.',
      ];
      file = mapPortableDocument(source, report);
      if (source.document.blocks.some((b) => b.inline?.length > 1))
        report.losses.push(
          'Text-atom partition is flattened; scalar sequence and annotation gaps are preserved.',
        );
      if (file.blocks.some((b) => b.type === 'legacy/image@1'))
        report.unrenderedTypes.add('legacy/image@1 (caption and locator only)');
    }
    requireMediaProviders(file, services.registry);
    const resolver = createResolver({ ...services, storage: memoryStorage() });
    const checked = await resolver.create('verification.ink', { seed: file });
    checked.close({ discard: true });
    report.status = 'editable';
    report.unrenderedTypes = [...report.unrenderedTypes].sort();
    return { file, report };
  } catch (reason) {
    report.unrenderedTypes = [...report.unrenderedTypes];
    report.uncertainties.push(reason.message);
    return { report };
  }
}
function hasTaggedValue(node) {
  return (
    !!node &&
    typeof node === 'object' &&
    (Object.hasOwn(node, '$codexHistoryValue') || Object.values(node).some(hasTaggedValue))
  );
}
