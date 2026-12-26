/** Prepare one immutable native image without Cabinet file access or SQL mutation.
 * Glossary
 * [Text gap](../../ontology/glossary.md#term-text-gap) — a Unicode scalar boundary from the source Block's start.
 * [Publication](../../ontology/glossary.md#term-publication) — installation of the complete indexed head.
 */
import { createHash } from 'node:crypto';
import { INLINE_POSTINGS, PAGE_SCALARS, partitionPagePostings } from '../application/fragment-postings.mts';
import { resolveSavedBlockPropertyContext } from '../application/saved-block-properties.mts';
import { resolveWirePropertyOwner } from '../application/standoff-codec.mts';
import { blockBindingType, isBlockBindingAddress } from '../extensions/block-binding.mts';
import { nativeProjectionProfile, readNativeBlockParts, readNativeComparison, readNativeEditionRow } from '../../../src/knowledge-sqlite/native-block-index.mjs';
import { prepareLinkedExtentDelta } from './native-linked-projection.mjs';
import { linkedTextProfile } from '../../../src/knowledge-sqlite/native-linked-extent.mjs';
import { projectAdmittedStandoff } from './saved-standoff.mjs';

const digest = text => createHash('sha256').update(text).digest('hex');
const fingerprint = value => digest(JSON.stringify(value));
const compareKey = (a, b) => a < b ? -1 : a > b ? 1 : 0;

/** Compare keyed affected rows without reading payloads from other Blocks. */
function compareNativeRows(old, next, key, value) {
  const previous = new Map(old.map(row => [key(row), row]));
  const write = [];
  for (const row of next) {
    const id = key(row);
    const prior = previous.get(id);
    if (!prior || value(prior) !== value(row)) write.push(row);
    previous.delete(id);
  }
  return { write, remove: [...previous.values()] };
}

/** Convert one saved header for exact detached retrieval. Legacy opaque order fields
 * have no rank semantics; the versioned Cabinet profile uses a neutral missing rank. */
export function projectNativePropertyHeader(schema, document, property) {
  return {
    id: property.id, document, type: property.type, value: property.value, meta: property.meta,
    owner: resolveWirePropertyOwner(schema, property), order: schema === 2 ? property.order ?? 0 : 0,
  };
}

/** Group wire extents by their actual TextBlock and canonical order-independent key.
 * This makes insertion into another Block irrelevant to this Block's posting fingerprint. */
function groupNativeExtents(file) {
  const extents = new Map();
  const identities = new Set();
  for (const property of file.standoff) {
    const header = projectNativePropertyHeader(file.schema, file.owner, property);
    for (const [ordinal, segment] of property.segments.entries()) {
      if (identities.has(segment.id)) throw Error('Duplicate saved segment identity');
      identities.add(segment.id);
      if (header.owner.kind === 'block' && header.owner.block !== segment.block)
        throw Error('Saved extent is outside its owning Block');
      if (!extents.has(segment.block)) extents.set(segment.block, []);
      extents.get(segment.block).push({
        id: segment.id, property: property.id, anchor: segment.anchor,
        order: [header.order, 0, file.schema === 2 ? segment.order ?? ordinal : ordinal, ordinal],
      });
    }
  }
  for (const rows of extents.values())
    rows.sort((a, b) => compareKey(a.property, b.property) || compareKey(a.id, b.id));
  return extents;
}

/** Partition only a changed Block's marks into sparse scalar-page postings.
 * At EOF a point belongs to the last page, including an empty Block's page zero. */
function buildNativePagePostings(extents, length) {
  const final = Math.max(0, Math.ceil(length / PAGE_SCALARS) - 1);
  const pages = new Map();
  for (const hit of extents) {
    const { anchor } = hit;
    const first = anchor.kind === 'point' ? anchor.at : anchor.start;
    const last = anchor.kind === 'point' ? anchor.at : anchor.end - 1;
    for (let page = Math.min(final, Math.floor(first / PAGE_SCALARS));
      page <= Math.min(final, Math.floor(last / PAGE_SCALARS)); page++) {
      if (!pages.has(page)) pages.set(page, []);
      pages.get(page).push(hit);
    }
  }
  const result = [];
  for (const [page, postings] of pages) {
    if (postings.length <= INLINE_POSTINGS) {
      result.push({ page, bucket: 0, payload: JSON.stringify({ postings }) });
      continue;
    }
    const buckets = partitionPagePostings(postings, page * PAGE_SCALARS);
    result.push({ page, bucket: 0, payload: JSON.stringify({ postings: [], buckets: [...buckets.keys()] }) });
    for (const [bucket, hits] of buckets)
      result.push({ page, bucket, payload: JSON.stringify({ postings: hits }) });
  }
  return result;
}

function buildNativeTextPages(scalars) {
  const pages = [];
  for (let i = 0; i < Math.max(1, scalars.length); i += PAGE_SCALARS)
    pages.push({ page: i / PAGE_SCALARS, text: scalars.slice(i, i + PAGE_SCALARS).join('') });
  return pages;
}

/** Produce the scoped native delta and release comparison rows when the worker
 * returns. Only changed lexical input becomes scalar pages or is sent to FTS. */
export function prepareNativeDocumentDelta(db, { image, key, token, cabinet }, registry) {
  const started = performance.now();
  const previous = readNativeComparison(db, image.owner);
  const oldBlocks = new Map(previous.blocks.map(block => [block.block, block]));
  const extents = groupNativeExtents(image);
  const children = new Map();
  const queue = [{ id: image.root, inherited: [] }];
  for (const edge of image.relations) {
    if (edge.kind !== 'owned') continue;
    if (!children.has(edge.subject)) children.set(edge.subject, []);
    children.get(edge.subject).push(edge.object.id);
  }
  const lengths = new Map();
  const changedTextBlocks = new Set();
  const blocks = { write: [], remove: [] };
  const metas = new Map(image.blocks.map(block => [block.id, block]));
  let comparisonRows = previous.blocks.length + previous.marks.length + previous.relations.length;
  let resolvedContexts = 0;
  for (const { id, inherited } of queue) {
    const block = metas.get(id);
    const descendants = children.get(id) ?? [];
    const prior = oldBlocks.get(block.id);
    oldBlocks.delete(block.id);
    const provider = registry.block(block.type);
    const isText = provider.capabilities.includes('standoff.text');
    const { text, ...settings } = block.data;
    if (isText && (typeof text !== 'string' || !text.isWellFormed()))
      throw Error('Expected a well-formed native TextBlock');
    const textHash = isText ? digest(text) : null;
    const textChanged = (prior?.textHash ?? null) !== textHash;
    if (textChanged) changedTextBlocks.add(block.id);
    const scalars = isText && textChanged ? Array.from(text) : undefined;
    const scalarLength = isText ? scalars?.length ?? prior.scalarLength : null;
    if (isText) lengths.set(block.id, scalarLength);
    const projectedSettings = isText ? settings : block.data;
    const contextInput = fingerprint([block.type, block.properties, inherited]);
    const descriptorInput = fingerprint([contextInput, projectedSettings, scalarLength, !!descendants.length]);
    const descriptorChanged = prior?.descriptorInput !== descriptorInput;
    let storedDescriptor;
    let presentation;
    const canInherit = inherited.length || block.properties.length;
    if (prior?.contextInput === contextInput && !descriptorChanged) {
      // Only parents with possible contributions need their persisted context
      // during comparison. Unchanged ordinary TextBlocks cost no descriptor read.
      if (descendants.length && canInherit) {
        storedDescriptor = readNativeEditionRow(db, image.owner, 'block', id).descriptor;
        comparisonRows++;
      }
    } else if (prior?.contextInput === contextInput && !descendants.length) {
      storedDescriptor = readNativeEditionRow(db, image.owner, 'block', id).descriptor;
      comparisonRows++;
    } else {
      presentation = resolveSavedBlockPropertyContext(registry, {
        owner: image.owner, block, inherited, hasChildren: !!descendants.length,
      });
      resolvedContexts++;
    }
    const stored = storedDescriptor && JSON.parse(storedDescriptor);
    const outgoing = descendants.length ? presentation?.outgoing ?? stored?.outgoing ?? [] : [];
    for (const child of descendants) queue.push({ id: child, inherited: outgoing });
    const hits = extents.get(block.id) ?? [];
    if (!isText && hits.length) throw Error('Saved extent targets a non-TextBlock');
    // Verify extents before generating page ranges. A damaged file must not expand
    // an untrusted end coordinate into an unbounded set of page addresses.
    for (const { anchor } of hits) {
      const start = anchor.kind === 'point' ? anchor.at : anchor.start;
      const end = anchor.kind === 'point' ? anchor.at : anchor.end;
      if (start < 0 || end > scalarLength || start > end) throw Error('Extent outside saved TextBlock');
    }
    const postingHash = isText ? fingerprint([scalarLength, hits]) : null;
    const postingChanged = (prior?.postingHash ?? null) !== postingHash;
    if (!descriptorChanged && !textChanged && !postingChanged) continue;
    let descriptor;
    if (!descriptorChanged) {
      descriptor = storedDescriptor ?? readNativeEditionRow(db, image.owner, 'block', id).descriptor;
      if (!storedDescriptor) comparisonRows++;
    } else {
      const context = presentation?.context ?? {
        blockProperties: stored.blockProperties, inheritedBlockProperties: stored.inheritedBlockProperties,
      };
      descriptor = JSON.stringify({
        orderFormat: 3, inheritanceFormat: 1, blockPropertiesEnabled: true,
        ...context, outgoing, type: block.type, settings: projectedSettings,
        kind: isText ? 'text' : 'structural', ...(isText && { length: scalarLength }),
        wireProperties: block.properties,
      });
    }
    const priorParts = readNativeBlockParts(db, image.owner, block.id, textChanged, postingChanged);
    comparisonRows += priorParts.text.length + priorParts.postings.length;
    blocks.write.push({
      row: { block: block.id, type: block.type, descriptor, descriptorInput, contextInput, textHash, scalarLength, postingHash },
      priorText: prior?.textHash != null,
      searchText: textChanged ? (isText ? text : null) : undefined,
      text: compareNativeRows(priorParts.text, scalars ? buildNativeTextPages(scalars) : [], row => row.page, row => row.text),
      postings: compareNativeRows(priorParts.postings, isText && postingChanged ? buildNativePagePostings(hits, scalarLength) : [],
        row => `${row.page}/${row.bucket}`, row => row.payload),
    });
  }
  blocks.remove = [...oldBlocks.values()];
  const { rows, invalidQualifications = 0, ...source } = projectAdmittedStandoff(image, cabinet, lengths, true);
  const linked = prepareLinkedExtentDelta(db,{image,rows,lengths,changedTextBlocks,previous:previous.head});
  const marks = compareNativeRows(previous.marks, rows.map(row => ({ ...row, fingerprint: fingerprint(row) })),
    row => row.property, row => row.fingerprint);
  const relations = compareNativeRows(previous.relations, image.relations.map(edge => {
    const child = metas.get(edge.object.id);
    const address = edge.kind === 'owned' && edge.subject === image.root && ['content','core/content@1'].includes(edge.role) &&
      child?.type === blockBindingType && isBlockBindingAddress(child.data) ? child.data : null;
    return {
      relation: edge.id, subject: edge.subject, role: edge.role, rank: edge.order, payload: JSON.stringify(edge),
      sourceScope: address?.scope ?? null, sourceOwner: address?.owner ?? null, sourceBlock: address?.block ?? null,
      placement: address ? JSON.stringify({ binding: edge.object, source: address,
        placement: { id: edge.id, parent: { owner: image.owner, id: image.root }, role: 'content', order: edge.order } }) : null,
    };
  }), row => row.relation, row => JSON.stringify([row.payload,row.placement]));
  // A receiving binding's source can change without changing the structural edge.
  // Compare its derived placement alongside the raw edge in the baseline.
  return {
    previous: previous.head, blocks, linked, marks: { write: marks.write, remove: marks.remove.map(row => row.property) },
    relations: { write: relations.write, remove: relations.remove.map(row => row.relation) },
    head: { ...source, path: key, generation: token, root: image.root, revision: image.rev,
      wireSchema: image.schema, profile: nativeProjectionProfile, linkedTextProfile, linkedTextOmissions: linked.omissions + invalidQualifications },
    comparisonRows, resolvedContexts, workerHeapBytes: process.memoryUsage().heapUsed, preparationMs: performance.now() - started,
  };
}
