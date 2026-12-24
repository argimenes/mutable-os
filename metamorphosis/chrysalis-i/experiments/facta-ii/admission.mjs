/** Private format-3 admission. Only the provider calls this module. SQL
 * projections locate candidates, never authorise a resident. All records,
 * joins and receipt values expire at handoff. No read performs a write.
 * Glossary: ../../../ontology/glossary.md#term-checkpoint, #concept-cabinet,
 * #concept-document, #term-text-gap. */
import { field, toJSON, parseReceiptResult, isUUID } from './codec.mjs';
import { unpackText, maxReceiptBytes } from './economy-format.mjs';
import { factaAddress } from './store.mjs';
const check = (ok, reason) => {
  if (!ok) throw Error('Unsupported or damaged graph checkpoint: ' + reason);
};
const locate =
  "SELECT n.record_key,n.logical_owner_key,r.revision,r.commit_revision,r.digest FROM facta_node_index n JOIN facta_record r USING(record_key) WHERE n.record_kind='document-binding' AND n.label=?";
const head = (store, key) => store.prepare(locate).get(key);

/** Verify the last binding mutation against its independent result. Format
 * 3 inserts exactly one retained receipt per commit. Rowid is a locator only.
 * Require matching revision, scope, generation and exact affected binding. */
function verifyReceipt(store, row, binding) {
  const receipt = store
    .prepare(
      'SELECT authority_key,commit_revision,result_sexp,' +
        (store.flags.receipts ? 'result_digest' : 'NULL AS result_digest') +
        ' FROM facta_receipt WHERE rowid=?',
    )
    .get(row.commit_revision);
  check(
    receipt &&
      (!store.flags.receipts || typeof receipt.result_digest === 'string') &&
      receipt.commit_revision === row.commit_revision &&
      receipt.authority_key === 'native:' + row.logical_owner_key,
    'receipt scope',
  );
  const result = parseReceiptResult(
    unpackText(receipt.result_sexp, maxReceiptBytes, receipt.result_digest ?? undefined),
  );
  const matches = result.records.filter((item) => item.key === row.record_key);
  check(
    matches.length === 1 &&
      matches[0].revision === binding.revision &&
      result.revision === row.commit_revision &&
      isUUID(result.generation) &&
      result.generation === field(binding, 'token'),
    'receipt generation',
  );
}
/** Return the current binding version or refuse stale authority. Call at
 * publication and at every delivery, including warm joins. No payload read. */
export function requireCurrentHead(store, key, expected) {
  store.live();
  const row = head(store, key);
  if (
    expected
      ? row?.record_key !== expected.key ||
        row.commit_revision !== expected.commit ||
        row.revision !== expected.revision ||
        (expected.digest && expected.digest !== row.digest)
      : row
  )
    throw Object.assign(Error('Competing native generation'), { code: 'conflict' });
}

/** Convert only the lossless ordered JSON subset emitted by native capture.
 * Raw file token checks stay on the file path. Reject numbers with no exact
 * native spelling and object keys that JavaScript would silently reorder. */
function nativeValue(value) {
  if (value.t === 'list') return value.v.map(nativeValue);
  if (value.t === 'ordered-map') {
    const result = Object.fromEntries(value.v.map(([key, child]) => [key, nativeValue(child)]));
    check(
      Object.keys(result).every((key, i) => key === value.v[i][0]),
      'ordered field',
    );
    return result;
  }
  check(['string', 'boolean', 'null', 'integer', 'binary64'].includes(value.t), 'typed native field');
  const result = toJSON(value);
  if (value.t === 'binary64')
    check(!Number.isInteger(result) && String(result) === value.v, 'lossy or signed number');
  return result;
}
function ordered(keys, values) {
  check(
    Array.isArray(keys) &&
      new Set(keys).size === keys.length &&
      keys.length === Object.keys(values).length &&
      keys.every((k) => typeof k === 'string' && Object.hasOwn(values, k)),
    'missing or duplicated field',
  );
  const object = Object.fromEntries(keys.map((k) => [k, values[k]]));
  check(
    Object.keys(object).every((k, i) => keys[i] === k),
    'key order',
  );
  return object;
}
/** Resolve the exact role tuple and endpoint namespace. Only a qualified
 * external source may differ from the receiving owner and Cabinet. */
function endpoint(record, role, family, namespace = 'block', source) {
  const edge = record.incidences.find((i) => i.role === role),
    target = edge?.target.v;
  check(
    edge?.target.t === 'reference' &&
      edge.family === family &&
      edge.id === (role === 'block' ? 'owner' : role) &&
      target.namespace === 'facta/' + namespace + '@1' &&
      target.cabinet === (source ? source.scope : record.address.cabinet) &&
      target.owner === (source ? source.owner : record.address.owner) &&
      (!source || source.block === target.id) &&
      (role === 'object' || edge.order === null),
    'incidence ' + role,
  );
  return target.id;
}
/** Keep ranks sparse after deletion, while requiring uniqueness within
 * each independent authored array. A child group must be consumed once. */
function append(groups, id, rank, value) {
  if (!groups.has(id)) groups.set(id, new Map());
  const group = groups.get(id);
  check(!group.has(rank), 'duplicate rank');
  group.set(rank, value);
}
function take(groups, id) {
  const rows = groups.get(id);
  groups.delete(id);
  return rows ? [...rows].sort(([a], [b]) => a - b).map(([, value]) => value) : [];
}
/** Join authenticated constituents once into the native template. Prove
 * each redundant address/slot against its owning incidence, including fields
 * that the file validator cannot see. Domain admission still follows. */
function joinOwner(proofs, binding, registry) {
  const groups = new Map(),
    properties = new Map(),
    segments = new Map(),
    sources = new Map();
  const descriptor = nativeValue(binding.fields.wire);
  const owner = binding.address.owner;
  check(
    descriptor.owner === owner && endpoint(binding, 'document', 'binding') === descriptor.root,
    'root',
  );
  const blocks = [],
    headers = [];
  for (const proof of proofs) {
    const { record: r } = proof,
      { kind, address, fields } = r,
      id = address.id;
    check(address.namespace === factaAddress(address.cabinet, kind, id, owner).namespace, 'namespace');
    const wire = r === binding ? descriptor : nativeValue(fields.wire);
    // Transient joined header reused by basis.update without a second conversion.
    proof.wire = wire;
    const rank = kind === 'source-binding' || r === binding ? null : toJSON(fields.wireIndex);
    if (rank !== null)
      check(Number.isSafeInteger(rank) && rank >= 0 && fields.wireIndex.t === 'integer', 'rank');
    const keys = fields.wireKeys && nativeValue(fields.wireKeys);
    const shape = (edges, extra = []) => {
      const names = ['wire', ...extra, ...(rank === null ? [] : ['wireIndex'])];
      check(
        fields.wire.t === 'ordered-map' &&
          r.incidences.length === edges &&
          Object.keys(fields).length === names.length &&
          names.every((k) => Object.hasOwn(fields, k)),
        'field or role inventory',
      );
    };
    if (r === binding) {
      shape(1, ['name', 'token', 'encoding', 'recordCount', 'wireKeys']);
      check(
        id === 'binding' &&
          ['name', 'token', 'encoding'].every((k) => fields[k].t === 'string') &&
          fields.recordCount.t === 'integer',
        'binding',
      );
    } else if (kind === 'source-binding') {
      shape(2);
      check(endpoint(r, 'receiving', 'binding') === id, 'receiving');
      endpoint(r, 'source', 'binding', 'block', wire);
      sources.set(id, wire);
    } else if (kind === 'block-property') {
      shape(1);
      const parent = endpoint(r, 'block', 'property');
      check(id === JSON.stringify([parent, wire.id]), 'property address');
      append(properties, parent, rank, wire);
    } else if (kind === 'standoff-segment') {
      shape(2, ['anchor', 'generation', 'wireKeys']);
      const parent = endpoint(r, 'header', 'segment', 'standoff-property'),
        block = endpoint(r, 'target', 'segment');
      check(
        id === JSON.stringify([parent, wire.id]) &&
          fields.generation.t === 'string' &&
          !('anchor' in wire || 'block' in wire),
        'segment address',
      );
      append(
        segments,
        parent,
        rank,
        ordered(keys, { ...wire, block, anchor: nativeValue(fields.anchor) }),
      );
    } else {
      check(wire.id === id, 'wire identity');
      if (kind === 'block-relation') {
        shape(2, ['wireKeys']);
        const subject = endpoint(r, 'subject', 'composition'),
          object = endpoint(r, 'object', 'composition');
        check(
          !('subject' in wire || 'object' in wire) &&
            r.incidences.find((i) => i.role === 'object').order === wire.order,
          'relation order',
        );
        append(
          groups,
          'relations',
          rank,
          ordered(keys, { ...wire, subject, object: { owner, id: object } }),
        );
      } else if (kind === 'standoff-property') {
        shape(0, ['wireKeys']);
        check(!('segments' in wire), 'nested segments');
        headers.push({ wire, keys, rank });
      } else {
        const text = registry.block(wire.type).capabilities.includes('standoff.text');
        check(
          kind === (id === descriptor.root ? 'document-block' : text ? 'text-block' : 'block') &&
            !('properties' in wire),
          'block kind',
        );
        shape(0, ['dataKeys', 'wireKeys', ...(text ? ['text'] : [])]);
        blocks.push({ wire, keys, rank, fields, text });
      }
    }
  }
  for (const { wire, keys, rank, fields, text } of blocks) {
    const id = wire.id,
      source = sources.get(id);
    check(
      !!source === (wire.type === 'mutable/block-binding@1') &&
        (!source || !Object.keys(wire.data).length),
      'binding data',
    );
    sources.delete(id);
    const values = source ?? wire.data;
    if (text) {
      check(fields.text.t === 'string' && !Object.hasOwn(values, 'text'), 'text slot');
      values.text = fields.text.v;
    }
    const data = ordered(nativeValue(fields.dataKeys), values);
    append(groups, 'blocks', rank, ordered(keys, { ...wire, data, properties: take(properties, id) }));
  }
  for (const { wire, keys, rank } of headers)
    append(groups, 'standoff', rank, ordered(keys, { ...wire, segments: take(segments, wire.id) }));
  check(!properties.size && !segments.size && !sources.size, 'orphan member');
  check(
    !['blocks', 'relations', 'standoff'].some((k) => Object.hasOwn(descriptor, k)),
    'embedded corpus',
  );
  return ordered(nativeValue(binding.fields.wireKeys), {
    ...descriptor,
    blocks: take(groups, 'blocks'),
    relations: take(groups, 'relations'),
    standoff: take(groups, 'standoff'),
  });
}

/** Read one detached snapshot. The per-load diagnostic counts real calls
 * and bytes excluding explicit export. Numeric memory samples are process
 * observations, never authoritative retained objects or a payload cache. */
export function loadCheckpoint(store, key, registry) {
  store.live();
  return store.db.transaction(() => {
    const row = head(store, key);
    if (!row) return;
    // Per acquisition. Counts exclude initial creation, separate exports,
    // receipt metadata, warm visits and SQL pages. Timings are milliseconds.
    const trace = {
      physicalBytes: 0,
      inflates: 0,
      profiles: 0,
      residents: 0,
      bodies: 0,
      textDigests: 0,
      segments: 0,
    };
    const proofs = store.readCheckpointOwner(row.logical_owner_key, trace);
    const entry = proofs.find((item) => item.key === row.record_key);
    const binding = entry?.record;
    check(
      binding?.kind === 'document-binding' &&
        field(binding, 'name') === key &&
        field(binding, 'encoding') === 'pretty2-newline' &&
        toJSON(binding.fields.recordCount) === proofs.length &&
        proofs.every((item) => item.commit > 0 && item.commit <= row.commit_revision),
      'checkpoint membership',
    );
    trace.unique = new Set(proofs.map((item) => item.key)).size;
    check(trace.unique === proofs.length, 'duplicate member');
    const start = performance.now();
    verifyReceipt(store, row, binding);
    trace.receiptMs = performance.now() - start;
    const join = performance.now();
    const descriptor = joinOwner(proofs, binding, registry);
    trace.joinMs = performance.now() - join;
    trace.joinMemory = process.memoryUsage();
    store.metrics.admission = trace;
    return {
      descriptor,
      proofs,
      trace,
      version: {
        key: entry.key,
        revision: row.revision,
        commit: row.commit_revision,
        digest: row.digest,
      },
    };
  })();
}
