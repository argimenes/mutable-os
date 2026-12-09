/**
 * Admit Mutable JSON before constructing a runtime or shell. Schema validation checks
 * record shapes; a lexical pass catches fields and numbers JSON.parse would silently
 * collapse. Graph checks establish unique identity, local references and connected
 * ownership.
 *
 * Glossary
 * [Profile](../../ontology/glossary.md#term-profile) — admitted version of the Mutable JSON file format.
 * [Owned edge](../../ontology/glossary.md#term-owned-edge) — unique parent relationship for a non-root Block.
 * [Reference edge](../../ontology/glossary.md#term-reference-edge) — link that need not confer ownership.
 * [Order](../../ontology/glossary.md#term-order) — sibling position within a subject and role.
 */
import Ajv from 'ajv/dist/2020.js';
import { visit } from 'jsonc-parser';
import schema from './profile.json' with { type: 'json' };

const validateProfile = new Ajv({ strict: false }).compile(schema);
/** Reject an unadmitted wire record with the supplied diagnostic when its invariant fails. */
export function requireValue(condition, reason) {
  if (!condition) {
    throw Error(reason);
  }
}
/** Index admitted records by identity or order, rejecting collisions instead of silently
 * replacing an earlier record. */
export function indexBy(items, key) {
  const map = new Map();
  for (const item of items) {
    const id = key(item);
    requireValue(!map.has(id), 'Duplicate identity or order: ' + id);
    map.set(id, item);
  }
  return map;
}
// Compare decimal values after removing only redundant zeros and exponent spelling.
// This catches precision loss even inside an opaque extension value.
/** Normalise decimal spelling without rounding the significand. Removing leading/trailing
 * zeros and shifting the decimal exponent makes 1.230e1 comparable to 12.3. */
function normaliseDecimalForComparison(text) {
  const [mantissa, power = '0'] = text.toLowerCase().split('e');
  const [whole, fraction = ''] = mantissa.replace('-', '').split('.');
  const digits = (whole + fraction).replace(/^0+/, '');
  if (!digits) {
    return '0';
  }
  const significant = digits.replace(/0+$/, '');
  return (
    (text.startsWith('-') ? '-' : '') +
    significant +
    'e' +
    (Number(power) - fraction.length + digits.length - significant.length)
  );
}
/** Reject lexical information the parsed object can no longer reveal: repeated keys
 * and numeric spellings that would change value on a round trip through a JS number. */
function requireLosslessJson(bytes) {
  const objectKeyStack = [];
  visit(bytes, {
    onObjectBegin() {
      objectKeyStack.push(new Set());
    },
    onObjectProperty(key) {
      const keys = objectKeyStack.at(-1);
      requireValue(!keys.has(key), 'Duplicate JSON field: ' + key);
      keys.add(key);
    },
    onObjectEnd() {
      objectKeyStack.pop();
    },
    /** Check the source spelling as well as the parsed value. A finite but rounded integer or
     * decimal inside opaque extension data cannot safely round-trip. */
    onLiteralValue(literalValue, offset, length) {
      if (typeof literalValue !== 'number') {
        return;
      }
      const literal = bytes.slice(offset, offset + length);
      requireValue(
        Number.isFinite(literalValue) &&
          (!Number.isInteger(literalValue) || Number.isSafeInteger(literalValue)) &&
          (literal === String(literalValue) ||
            normaliseDecimalForComparison(literal) ===
              normaliseDecimalForComparison(String(literalValue))),
        'Nonrepresentable JSON number',
      );
    },
  });
}

/** Parse and verify a complete Document or Workspace at cold admission. Return its original
 * payload records on success. Invalid schema, duplicate fields or identities, lossy
 * numbers and broken ownership throw. */
export function parseFile(bytes, kind) {
  const fileRecord = JSON.parse(bytes);
  requireLosslessJson(bytes);
  requireValue(fileRecord?.schema === 1, 'Unsupported Mutable JSON version');
  requireValue(
    validateProfile(fileRecord),
    'Invalid Mutable JSON: ' + JSON.stringify(validateProfile.errors),
  );
  requireValue(fileRecord.kind === kind, 'Expected a ' + kind);
  const blocks = indexBy(fileRecord.blocks, (block) => block.id);
  requireValue(blocks.get(fileRecord.root)?.type === 'core/' + kind + '@1', 'Invalid root');
  indexBy(fileRecord.relations, (edge) => edge.id);
  indexBy(fileRecord.relations, (edge) => JSON.stringify([edge.subject, edge.role, edge.order]));
  const parentByChild = new Map();
  for (const edge of fileRecord.relations) {
    requireValue(blocks.has(edge.subject), 'Unknown subject');
    if (edge.object.owner === fileRecord.owner) {
      requireValue(blocks.has(edge.object.id), 'Unknown target');
    }
    if (edge.kind !== 'owned') {
      continue;
    }
    requireValue(
      edge.object.owner === fileRecord.owner && !parentByChild.has(edge.object.id),
      'Invalid owned edge',
    );
    parentByChild.set(edge.object.id, edge.subject);
  }
  requireValue(!parentByChild.has(fileRecord.root), 'Root has a parent');
  /** Memoise paths already proven to reach root. A second visit on the current path denotes a
   * cycle. */
  const connectedToRoot = new Set([fileRecord.root]);
  for (const block of blocks.values()) {
    const path = new Set();
    let id = block.id;
    while (!connectedToRoot.has(id)) {
      requireValue(parentByChild.has(id) && !path.has(id), 'Disconnected or cyclic ownership');
      path.add(id);
      id = parentByChild.get(id);
    }
    for (const item of path) {
      connectedToRoot.add(item);
    }
    indexBy(block.properties, (property) => property.id);
  }
  return fileRecord;
}
/** Construct a new wire Block at revision zero with the supplied provider data and an empty attached-Property list. */
export function makeBlock(id, type, data = {}) {
  return { id, type, rev: 0, data, properties: [] };
}
/** Construct a relationship in wire form. A short role is a core role, while namespaced
 * spellings pass through unchanged. */
export function relation(id, kind, role, subject, owner, target, order = 0) {
  return {
    id,
    kind,
    role: role.includes('/') ? role : 'core/' + role + '@1',
    subject,
    object: { owner, id: target },
    order,
  };
}
/** Seed a Document with one editable Text Block and its owned content edge. The caller
 * chooses when to persist it. */
export function newDocument(owner = crypto.randomUUID(), text = '') {
  return {
    format: 'mutable.chrysalis',
    schema: 1,
    kind: 'document',
    owner,
    root: 'doc',
    rev: 0,
    blocks: [makeBlock('doc', 'core/document@1'), makeBlock('text', 'core/text@1', { text })],
    relations: [relation('content', 'owned', 'content', 'doc', owner, 'text')],
    standoff: [],
  };
}
