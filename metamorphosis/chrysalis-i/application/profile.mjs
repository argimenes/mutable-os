import Ajv from 'ajv/dist/2020.js';
import { visit } from 'jsonc-parser';
import schema from './profile.json' with { type: 'json' };

const validate = new Ajv({ strict: false }).compile(schema);
export function requireValue(condition, reason) {
  if (!condition) throw Error(reason);
}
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
function decimalKey(text) {
  const [mantissa, power = '0'] = text.toLowerCase().split('e');
  const [whole, fraction = ''] = mantissa.replace('-', '').split('.');
  const digits = (whole + fraction).replace(/^0+/, '');
  if (!digits) return '0';
  const significant = digits.replace(/0+$/, '');
  return (
    (text.startsWith('-') ? '-' : '') +
    significant +
    'e' +
    (Number(power) - fraction.length + digits.length - significant.length)
  );
}
export function parseFile(bytes, kind) {
  const value = JSON.parse(bytes);
  const objects = [];
  visit(bytes, {
    onObjectBegin() {
      objects.push(new Set());
    },
    onObjectProperty(key) {
      const keys = objects.at(-1);
      requireValue(!keys.has(key), 'Duplicate JSON field: ' + key);
      keys.add(key);
    },
    onObjectEnd() {
      objects.pop();
    },
    onLiteralValue(v, offset, length) {
      if (typeof v !== 'number') return;
      const literal = bytes.slice(offset, offset + length);
      requireValue(
        Number.isFinite(v) &&
          (!Number.isInteger(v) || Number.isSafeInteger(v)) &&
          (literal === String(v) || decimalKey(literal) === decimalKey(String(v))),
        'Nonrepresentable JSON number',
      );
    },
  });
  requireValue(value?.schema === 1, 'Unsupported Mutable JSON version');
  requireValue(validate(value), 'Invalid Mutable JSON: ' + JSON.stringify(validate.errors));
  requireValue(value.kind === kind, 'Expected a ' + kind);
  const blocks = indexBy(value.blocks, (b) => b.id);
  requireValue(blocks.get(value.root)?.type === 'core/' + kind + '@1', 'Invalid root');
  indexBy(value.relations, (e) => e.id);
  indexBy(value.relations, (e) => JSON.stringify([e.subject, e.role, e.order]));
  const parents = new Map();
  for (const edge of value.relations) {
    requireValue(blocks.has(edge.subject), 'Unknown subject');
    if (edge.object.owner === value.owner)
      requireValue(blocks.has(edge.object.id), 'Unknown target');
    if (edge.kind !== 'owned') continue;
    requireValue(
      edge.object.owner === value.owner && !parents.has(edge.object.id),
      'Invalid owned edge',
    );
    parents.set(edge.object.id, edge.subject);
  }
  requireValue(!parents.has(value.root), 'Root has a parent');
  const reachable = new Set([value.root]);
  for (const block of blocks.values()) {
    const path = new Set();
    let id = block.id;
    while (!reachable.has(id)) {
      requireValue(parents.has(id) && !path.has(id), 'Disconnected or cyclic ownership');
      path.add(id);
      id = parents.get(id);
    }
    for (const item of path) reachable.add(item);
    indexBy(block.properties, (p) => p.id);
  }
  return value;
}
export function makeBlock(id, type, data = {}) {
  return { id, type, rev: 0, data, properties: [] };
}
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
