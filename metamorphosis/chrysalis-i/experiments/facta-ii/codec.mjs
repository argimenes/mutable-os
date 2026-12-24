/** Inert Facta record and value grammar. The parser owns no evaluator or
 * authority. Strings are exact UTF-16 JSON string escapes; no Unicode
 * normalisation. Canonical lists deliberately distinguish symbols from strings.
 * Glossary: ../../../ontology/glossary.md#concept-entity, #term-revision.
 */
import { createHash } from 'node:crypto';

const MAX_BYTES = 16 * 1024 * 1024; // Experimental per-expression transport ceiling, uncalibrated.
const MAX_DEPTH = 64;
const MAX_NODES = 500000;
const atomPattern = /^[A-Za-z][A-Za-z0-9_./:@+-]*$|^-?(0|[1-9][0-9]*)$/;
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const symbol = name => {
  if (typeof name !== 'string' || !atomPattern.test(name)) throw Error('Invalid inert symbol');
  return { symbol: name };
};
export const atom = node => {
  if (!node || typeof node !== 'object' || Array.isArray(node) || typeof node.symbol !== 'string') throw Error('Expected symbol');
  return node.symbol;
};
export const list = (tag, ...items) => [symbol(tag), ...items];
export const digest = text => createHash('sha256').update(text).digest('hex');
export const isUUID = value => typeof value === 'string' && uuidPattern.test(value);

/** Parse one inert expression, rejecting trailing input, malformed escaping
 * and resource-limit violations. Semicolon comments are accepted on input. */
export function parse(source) {
  if (typeof source !== 'string' || Buffer.byteLength(source) > MAX_BYTES) throw Error('Expression size limit');
  let at = 0, nodes = 0;
  function whitespace() {
    while (at < source.length) {
      if (/\s/.test(source[at])) at++;
      else if (source[at] === ';') { while (at < source.length && source[at] !== '\n') at++; }
      else break;
    }
  }
  function read(depth) {
    if (depth > MAX_DEPTH || ++nodes > MAX_NODES) throw Error('Expression structure limit');
    whitespace();
    if (source[at] === '(') {
      at++;
      const items = [];
      whitespace();
      while (source[at] !== ')') {
        if (at >= source.length) throw Error('Unclosed list');
        items.push(read(depth + 1));
        whitespace();
      }
      at++;
      return items;
    }
    if (source[at] === '"') {
      const start = at++;
      while (at < source.length) {
        if (source[at] === '\\') { at += 2; continue; }
        if (source[at++] === '"') return JSON.parse(source.slice(start, at));
      }
      throw Error('Unclosed string');
    }
    const start = at;
    while (at < source.length && !/[\s();]/.test(source[at])) at++;
    if (at === start) throw Error('Expected expression');
    return symbol(source.slice(start, at));
  }
  const result = read(0);
  whitespace();
  if (at !== source.length) throw Error('Trailing expression');
  return result;
}

/** Serialize one checked inert AST, with a canonical whitespace and quoting
 * profile. Parsing the result is deterministic, including exceptional Unicode. */
export function print(node) {
  let count = 0;
  function encode(value, depth) {
    if (depth > MAX_DEPTH || ++count > MAX_NODES) throw Error('Expression structure limit');
    if (typeof value === 'string') return JSON.stringify(value);
    if (Array.isArray(value)) return '(' + value.map(item => encode(item, depth + 1)).join(' ') + ')';
    return symbol(atom(value)).symbol;
  }
  const result = encode(node, 0);
  if (Buffer.byteLength(result) > MAX_BYTES) throw Error('Expression size limit');
  return result;
}
export function form(node, tag, length) {
  if (!Array.isArray(node) || atom(node[0]) !== tag || (length !== undefined && node.length !== length + 1))
    throw Error('Expected ' + tag + ' form');
  return node.slice(1);
}
function text(value, label, limit = 1024) {
  if (typeof value !== 'string' || !value.length || value.length > limit || value.includes('\0')) throw Error('Invalid ' + label);
  return value;
}
function natural(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw Error('Expected nonnegative integral revision/order');
  return value;
}
export function address(cabinet, namespace, owner, id) {
  if (!isUUID(cabinet)) throw Error('Invalid Cabinet identity');
  if (!/^[A-Za-z][A-Za-z0-9./_-]*@[1-9][0-9]*$/.test(namespace)) throw Error('Invalid versioned namespace');
  if (owner !== null) text(owner, 'logical owner');
  text(id, 'local identity');
  return { cabinet, namespace, owner, id };
}
export const addressAst = a => {
  const checked = address(a?.cabinet, a?.namespace, a?.owner, a?.id);
  return list('address', checked.cabinet, checked.namespace, checked.owner === null ? symbol('null') : checked.owner, checked.id);
};
export function decodeAddress(node) {
  const [cabinet, namespace, owner, id] = form(node, 'address', 4);
  return address(cabinet, namespace, typeof owner === 'string' ? owner : atom(owner) === 'null' ? null : undefined, id);
}
export const addressKey = a => print(addressAst(a));
export const parseAddressKey = key => decodeAddress(parse(key));
export const val = (t, v) => ({ t, v });
export const string = v => val('string', v);
export const integer = v => val('integer', String(v));
export const reference = a => val('reference', a);
export const map = v => val('map', v);
export const arr = v => val('list', v);

/** Native wire JSON enters through this lossless typed profile. The wire
 * owner already restricts values to JSON-compatible finite numbers. */
export function fromJSON(value, ordered = false) {
  if (value === null) return val('null', null);
  if (typeof value === 'string') return string(value);
  if (typeof value === 'boolean') return val('boolean', value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw Error('Nonfinite native JSON');
    return Number.isSafeInteger(value) && !Object.is(value, -0) ? integer(value) :
      val('binary64', Object.is(value, -0) ? '-0' : String(value));
  }
  if (Array.isArray(value)) return arr(value.map(item=>fromJSON(item,ordered)));
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype)
    return ordered ? val('ordered-map',Object.entries(value).map(([key,item])=>[key,fromJSON(item,true)])) : map(Object.fromEntries(Object.entries(value).map(([key,item])=>[key,fromJSON(item)])));
  throw Error('Unsupported native value');
}
export function toJSON(value) {
  switch (value.t) {
    case 'null': return null;
    case 'string': case 'boolean': return value.v;
    case 'integer': {
      const n = Number(value.v);
      if (!Number.isSafeInteger(n) || String(n) !== value.v) throw Error('Integer cannot be represented by native JSON');
      return n;
    }
    case 'binary64': return Number(value.v);
    case 'list': return value.v.map(toJSON);
    case 'ordered-map': return Object.fromEntries(value.v.map(([key,item])=>[key,toJSON(item)]));
    case 'map': return Object.fromEntries(Object.entries(value.v).map(([key, item]) => [key, toJSON(item)]));
    default: throw Error('Typed value has no admitted native JSON representation');
  }
}
const integerPattern = /^-?(0|[1-9][0-9]*)$/;
function checkedInteger(token) {
  if (typeof token !== 'string' || token.length > 4096 || !integerPattern.test(token) || token === '-0') throw Error('Invalid exact integer');
  return token;
}
function checkedFloat(token) {
  if (typeof token !== 'string' || token.length > 64 || !/^-?(?:\d+)(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(token) || !Number.isFinite(Number(token)))
    throw Error('Invalid explicit binary64');
  return token;
}

/** Encode only explicitly tagged values. Decimal coefficient and scale never
 * traverse Number, and unknown provider data stays inert inside opaque. */
export function valueAst(value) {
  if (!value || typeof value !== 'object') throw Error('Expected typed value');
  const { t, v } = value;
  switch (t) {
    case 'null': if (v !== null) throw Error('Invalid null'); return list(t);
    case 'boolean': if (typeof v !== 'boolean') throw Error('Invalid boolean'); return list(t, symbol(v ? 'true' : 'false'));
    case 'string': if (typeof v !== 'string') throw Error('Invalid string'); return list(t, v);
    case 'symbol': return list(t, text(v, 'authored symbol'));
    case 'integer': return list(t, checkedInteger(v));
    case 'binary64': return list(t, checkedFloat(v));
    case 'decimal':
      if (!v || !Number.isSafeInteger(v.scale)) throw Error('Invalid decimal scale');
      return list(t, checkedInteger(v.coefficient), String(v.scale));
    case 'reference': case 'temporal-reference': return list(t, addressAst(v));
    case 'quantity':
      if (!['integer', 'decimal', 'binary64'].includes(v.magnitude?.t)) throw Error('Invalid quantity magnitude');
      return list(t, valueAst(v.magnitude), addressAst(v.unit));
    case 'range': {
      if (!v || typeof v.lowerInclusive !== 'boolean' || typeof v.upperInclusive !== 'boolean') throw Error('Explicit range brackets required');
      if (v.lower && v.upper) {
        if(v.lower.t!==v.upper.t)throw Error('Range endpoint types differ');
        if(!['integer','binary64'].includes(v.lower.t))throw Error('Unsupported comparable range endpoint profile');
        const convert=v.lower.t==='integer'?BigInt:Number;
        if(convert(v.lower.v)>convert(v.upper.v))throw Error('Reversed range endpoints');
      }
      return list(t, v.lower === null ? list('unbounded') : valueAst(v.lower),
        v.upper === null ? list('unbounded') : valueAst(v.upper),
        symbol(v.lowerInclusive ? 'inclusive' : 'exclusive'), symbol(v.upperInclusive ? 'inclusive' : 'exclusive'));
    }
    case 'list': if (!Array.isArray(v)) throw Error('Invalid list'); return list(t, ...v.map(valueAst));
    case 'ordered-map':
      if(!Array.isArray(v)||new Set(v.map(([key])=>key)).size!==v.length||v.some(([key])=>typeof key!=='string'))throw Error('Invalid ordered wire map');
      return list(t,...v.map(([key,item])=>list('entry',key,valueAst(item))));
    case 'map': return list(t, ...Object.keys(v).sort().map(key => list('entry', key, valueAst(v[key]))));
    case 'opaque': return list(t, text(v.provider, 'opaque provider'), parse(print(v.payload)));
    case 'blob-ref': if (!/^[0-9a-f]{64}$/.test(v)) throw Error('Invalid blob digest'); return list(t, v);
    default: throw Error('Unsupported typed value ' + t);
  }
}
/** Decode a canonical receipt value. One whole-value comparison covers all
 * nested tags after the same bounded parse and duplicate-key checks. */
export function parseReceiptResult(source) {
  const value = decodeTypedTree(parse(source), true);
  if (print(valueAst(value)) !== source) throw Error('Noncanonical checkpoint receipt');
  return toJSON(value);
}
export function decodeValue(node) { return decodeTypedTree(node, false); }
/** Decode a bounded typed tree. Only the checkpoint record reader can defer
 * subtree printing to its mandatory, lossless enclosing canonical comparison.
 * Duplicate map keys and unknown tags still fail during descent. */
function decodeTypedTree(node, enclosingCheck) {
  const descend = child => decodeTypedTree(child, enclosingCheck);
  if (!Array.isArray(node)) throw Error('Expected typed value');
  const t = atom(node[0]), args = node.slice(1);
  let v;
  switch (t) {
    case 'null': v = null; break;
    case 'boolean': v = atom(args[0]) === 'true'; break;
    case 'string': case 'symbol': case 'integer': case 'binary64': case 'blob-ref': v = args[0]; break;
    case 'decimal': v = { coefficient: args[0], scale: Number(args[1]) }; break;
    case 'reference': case 'temporal-reference': v = decodeAddress(args[0]); break;
    case 'quantity': v = { magnitude: descend(args[0]), unit: decodeAddress(args[1]) }; break;
    case 'range': {
      const endpoint = item => Array.isArray(item) && atom(item[0]) === 'unbounded' ? null : descend(item);
      v = { lower: endpoint(args[0]), upper: endpoint(args[1]), lowerInclusive: atom(args[2]) === 'inclusive',
        upperInclusive: atom(args[3]) === 'inclusive' }; break;
    }
    case 'list': v = args.map(descend); break;
    case 'ordered-map': case 'map': {
      const entries = args.map(item => { const [key, value] = form(item, 'entry', 2); return [key, descend(value)]; });
      if (new Set(entries.map(([key]) => key)).size !== entries.length) throw Error('Duplicate map key');
      v = t==='ordered-map'?entries:Object.fromEntries(entries); break;
    }
    case 'opaque': v = { provider: args[0], payload: args[1] }; break;
    default: throw Error('Unsupported typed value');
  }
  const value = val(t, v);
  if (!enclosingCheck && print(valueAst(value)) !== print(node)) throw Error('Noncanonical or malformed typed value');
  return value;
}
function incidenceAst(i) {
  text(i.id, 'incidence identity'); text(i.family, 'role family', 256); text(i.role, 'role', 256);
  if (i.order != null) natural(i.order);
  return list('incidence', i.id, i.family, i.role, valueAst(i.target), i.order == null ? symbol('null') : String(i.order));
}
function decodeIncidence(node, enclosingCheck = false) {
  const [id, family, role, target, order] = form(node, 'incidence', 5);
  return { id, family, role, target: decodeTypedTree(target, enclosingCheck), order: typeof order === 'string' ? natural(Number(order)) : null };
}

/** Canonical record body includes no derived classification or live state.
 * Incidence storage order is deterministic by identity; explicit order values
 * preserve authored sequence. Creation/amendment attribution is independent. */
export function recordAst(record) {
  text(record.kind, 'kind', 256);
  natural(record.revision);
  if (!['active', 'retired'].includes(record.status)) throw Error('Invalid state');
  const incidences = record.incidences ?? [];
  if (new Set(incidences.map(i => i.id)).size !== incidences.length) throw Error('Duplicate incidence identity');
  return list('record-v1', addressAst(record.address), record.kind, String(record.revision), record.status,
    valueAst(fromJSON(record.attribution ?? {})), valueAst(map(record.fields ?? {})),
    list('incidences', ...[...incidences].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0).map(incidenceAst)));
}
export function serializeRecord(record) { return print(recordAst(record)); }
export function parseRecord(source) {
  const [key, kind, revision, status, attribution, fields, incidences] = form(parse(source), 'record-v1', 7);
  const record = { address: decodeAddress(key), kind, revision: natural(Number(revision)), status,
    attribution: toJSON(decodeValue(attribution)), fields: decodeValue(fields).v,
    incidences: form(incidences, 'incidences').map(node => decodeIncidence(node)) };
  if (serializeRecord(record) !== source) throw Error('Noncanonical record encoding');
  return record;
}
/** Admit one cold checkpoint constituent and derive the exact body proof.
 * The bounded parser already charged every node. Compare ALL top-level
 * canonical fragments together before returning. Only revision and attribution
 * differ in the body domain. No trust is inferred from the row checksum. */
export function parseCheckpointRecord(source) {
  const [key, kind, revision, status, attribution, fields, incidences] = form(parse(source), 'record-v1', 7);
  const record = { address: decodeAddress(key), kind, revision: natural(Number(revision)), status,
    attribution: toJSON(decodeTypedTree(attribution, true)), fields: decodeTypedTree(fields, true).v,
    incidences: form(incidences, 'incidences').map(node => decodeIncidence(node, true)) };
  const fragments = recordAst(record).map(print);
  if ('(' + fragments.join(' ') + ')' !== source) throw Error('Noncanonical record encoding');
  fragments[3] = '"0"';
  fragments[5] = '(map)';
  return { record, key: fragments[1], body: digest('(' + fragments.join(' ') + ')') };
}
export function field(record, key) { return record?.fields?.[key]?.v; }
export function makeRecord(a, kind, fields = {}, incidences = [], status = 'active') {
  return { address: a, kind, fields, incidences, status, revision: 0, attribution: {} };
}
export function incidence(id, family, role, target, order = null) {
  return { id, family, role, target: target?.t ? target : reference(target), order };
}
