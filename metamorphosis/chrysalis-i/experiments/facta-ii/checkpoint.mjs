/** One resident native authority and binding. Only the private resolver
 * calls this queue. Captures own detached affected values, the resident
 * basis owns version metadata only. No file or SDK record-write route.
 * Glossary: ../../../ontology/glossary.md#term-checkpoint, #term-owner,
 * #term-epoch, #term-text-gap.
 */
import { requireCurrentHead } from './admission.mjs';
import { randomUUID } from 'node:crypto';
import { checkpointEffects } from '../../core/checkpoint-effects.ts';
import { parseFile } from '../../application/profile.mts';
import { captureNativeRecords, reconstructNative } from './native.mjs';
import { addressKey, field, integer, serializeRecord, toJSON } from './codec.mjs';

const conflict = (message) => Object.assign(Error(message), { code: 'conflict' });
// Compare only touched current members. Revision and attribution are
// assigned by the writer and cannot by themselves make an edit.
const bodyOf = record => serializeRecord({...record,revision:0,attribution:{}});
const group = (family, id) => JSON.stringify([family, id]);
const endpoint = (record, role) => record.incidences.find((i) => i.role === role).target.v.id;

/** Group by the owner projection that supplies a complete replacement.
 * Empty groups are explicit withdrawals, even if created by a queued Save. */
function projectionGroup(record) {
  const id = record.address.id;
  switch (record.kind) {
    case 'block-property':
      return group('block', endpoint(record, 'block'));
    case 'standoff-segment':
      return group('header', endpoint(record, 'header'));
    case 'standoff-property':
      return group('header', id);
    case 'block-relation':
      return group('edge', id);
    case 'document-binding':
      return group('binding', id);
    default:
      return group('block', id);
  }
}

/** Compact retained metadata for the active epoch. No complete text or
 * payload is held here. The reverse target index finds even withdrawn local marks. */
function createBasis() {
  // Active group -> canonical key -> {kind,address,revision,target?}.
  // The revision guards replacement.
  const groups = new Map();
  // Text generations and reverse
  // memberships cover only active records of this confirmed owner.
  const texts = new Map(),
    targets = new Map(),
    headers = new Set();
  // References cannot be rewritten by withdrawing an endpoint. Document
  // headers prove schema 2 is still needed when other marks disappear.
  const references = new Set(),
    explicit = new Set();
  let count = 0,
    token = null,
    schema;
  /** Replace one confirmed group and its exact reverse memberships.
   * Cold installation and durable acknowledgement are the only callers. */
  function update(name, rows, trace) {
    const old = groups.get(name);
    for (const item of old?.values() ?? []) {
      count--;
      if (item.target) {
        const members = targets.get(item.target);
        members.delete(item.key);
        if (!members.size) targets.delete(item.target);
      }
      if (item.kind === 'text-block') texts.delete(item.address.id);
      if (item.kind === 'standoff-property') {
        headers.delete(item.address.id);
        explicit.delete(item.address.id);
      }
    }
    const current = new Map();
    for (const { record, revision, wire } of rows) {
      const { kind, address } = record,
        key = addressKey(address),
        id = address.id;
      const item = { key, kind, address, revision };
      count++;
      if (kind === 'text-block') {
        texts.set(id, field(record, 'textGeneration'));
      }
      if (kind === 'standoff-segment') {
        item.target = endpoint(record, 'target');
        if (!targets.has(item.target)) targets.set(item.target, new Map());
        targets.get(item.target).set(key, endpoint(record, 'header'));
      }
      if (kind === 'standoff-property') {
        headers.add(id);
        const header = wire ?? toJSON(record.fields.wire);
        // Explicit Document ownership alone requires schema 2. Graph capture
        // no longer manufactures array positions as compatibility ranks.
        if (header.owner?.kind === 'document') explicit.add(id);
      }
      if (kind === 'block-relation' && (wire ?? toJSON(record.fields.wire)).kind === 'reference') {
        references.add(endpoint(record, 'object'));
        references.add(endpoint(record, 'subject'));
      }
      if (kind === 'document-binding') {
        token = field(record, 'token');
        schema = (wire ?? toJSON(record.fields.wire)).schema;
      }
      current.set(key, item);
    }
    if (current.size) groups.set(name, current);
    else groups.delete(name);
  }
  return {
    groups,
    texts,
    targets,
    headers,
    references,
    explicit,
    update,
    get count() {
      return count;
    },
    get token() {
      return token;
    },
    get schema() {
      return schema;
    },
  };
}

/** Recover a Block only when it is still a member. All other failures,
 * including sealed writers and unavailable providers, propagate. */
function activeType(runtime, owner, id) {
  try {
    return runtime.type({ owner, id });
  } catch (error) {
    if (error.message !== 'unknown block') throw error;
  }
}

/** Snapshot current affected groups in invocation order. Text edits charge
 * the target's extents because each segment stores its text digest. Other
 * targets of the same header supply only their own anchors and saved digest. */
function projectAffected({ resident, basis, pending, trace }) {
  const { owner, wire, runtime, authority } = resident;
  const view = wire.checkpoint,
    file = view.envelope();
  const touched = new Set(),
    handles = new Set(pending.headers.keys());
  const siblings = new Set(),
    orders = new Map();
  for (const segment of pending.segments.keys()) {
    const hit = authority.semantics.segment(segment);
    if (hit) handles.add(hit.header.id);
  }
  for (const id of pending.blocks.keys()) {
    trace.blocks.push(id);
    touched.add(group('block', id));
    if (activeType(runtime, owner, id)) file.blocks.push(view.block(id));
    else {
      if (basis.references.has(id)) throw Error('Retired reference endpoint requires recovery');
      touched.add(group('edge', view.membershipId(id)));
    }
  }
  for (const id of pending.targets.keys()) {
    for (const header of basis.targets.get(id)?.values() ?? []) {
      const handle = wire.standoffHandle(header);
      if (!handle) throw Error('Unavailable saved header identity');
      handles.add(handle);
    }
    if (activeType(runtime, owner, id) && runtime.editorRevision({ owner, id }) !== undefined) {
      for (const hit of authority.semantics.query(id, { kind: 'block' })) handles.add(hit.header.id);
    }
  }
  for (const key of pending.orders.keys()) {
    const [parent, role] = JSON.parse(key);
    if (!activeType(runtime, owner, parent)) continue;
    for (const child of runtime.targets({ owner, id: parent }, role)) siblings.add(child.id);
  }
  for (const child of siblings) {
    const edge = view.relation(child, orders);
    if (!edge) throw Error('Missing affected membership');
    file.relations.push(edge);
  }
  const properties = [];
  let covered = 0,
    coveredExplicit = 0;
  for (const handle of handles) {
    const id = wire.standoffId(handle);
    touched.add(group('header', id));
    if (basis.headers.has(id)) covered++;
    if (basis.explicit.has(id)) coveredExplicit++;
    const property = authority.semantics.property(handle);
    if (property) properties.push(property);
  }
  properties.sort((a, b) => a.order - b.order);
  // The v1 grammar infers membership from dense position. A partial
  // membership change could require every v1 header to be upgraded.
  // Refuse that profile instead of silently scanning or mislabelling it.
  const allHeaders = covered === basis.headers.size;
  if (
    !allHeaders &&
    file.schema === 1 &&
    handles.size &&
    !(basis.schema === 2 && coveredExplicit < basis.explicit.size) &&
    (basis.schema === 2 ||
      covered !== handles.size ||
      covered !== properties.length ||
      properties.some(
        (p) =>
          p.owner.kind === 'document' ||
          p.segments.length !== 1 ||
          p.segments[0].anchor.kind === 'point' ||
          p.segments[0].order !== 0,
      ))
  ) {
    throw Error('Partial legacy Standoff schema transition requires explicit recovery');
  }
  const projection = view.marks(properties, allHeaders ? undefined : basis.schema);
  file.standoff = projection.standoff;
  file.schema = projection.schema;
  trace.headers = handles.size;
  trace.orderMembers = siblings.size;
  // Detach provider objects and omit optional undefined fields just as the
  // wire codec would. Never pass a mutable runtime view to the queue.
  const snapshot = JSON.stringify(file);
  trace.snapshotBytes = Buffer.byteLength(snapshot);
  return { file: JSON.parse(snapshot), touched };
}

/** Encode the immutable invocation and compute its delta relative to the
 * last locally confirmed predecessor. Only affected groups are consulted. */
function prepareChanges({ store, key, basis, capture }) {
  const { file, generation, trace, touched } = capture;
  const rows = captureNativeRecords(
    store.cabinetId,
    key,
    file,
    generation,
    'pretty2-newline',
    basis.texts,
  );
  const groups = new Map([...touched].map((name) => [name, []]));
  trace.capturedRecords = rows.length;
  if (capture.initial && JSON.stringify(reconstructNative(rows), null, 2) + '\n' !== capture.initial)
    throw Error('Initial graph projection differs from approved wire');
  for (const row of rows) {
    const name = projectionGroup(row);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(row);
  }
  let count = basis.count;
  for (const [name, list] of groups) count += list.length - (basis.groups.get(name)?.size ?? 0);
  rows.at(-1).fields.recordCount = integer(count);
  const changes = [],
    updates = new Map();
  for (const [name, list] of groups) {
    const old = new Map(basis.groups.get(name)),
      installed = [];
    for (const record of list) {
      const { address, kind, fields, incidences, status } = record;
      const key = addressKey(address),
        prior = old.get(key);
      old.delete(key);
      const current=prior && store.get(address);
      if(prior && current?.revision!==prior.revision)throw conflict('Affected record diverged');
      let revision = prior?.revision;
      if (!current || bodyOf(record)!==bodyOf(current)) {
        changes.push({ address, kind, fields, incidences, status, expected: revision ?? null });
        revision = (revision ?? -1) + 1;
      }
      installed.push({ record, revision });
    }
    for (const { address, revision } of old.values())
      changes.push({ address, expected: revision, delete: true });
    updates.set(name, installed);
  }
  trace.changedRecords = changes.length;
  return { changes, updates };
}

/** Attach one private journal to a resolver epoch. The queue serialises
 * claims on the binding, while local edits may advance after capture. */
export function bindCheckpoint({ store, actor, resident, key, snapshot, binding }) {
  const { authority, owner, epoch } = resident;
  const basis = createBasis();
  const pending = {
    blocks: new Map(),
    targets: new Map(),
    headers: new Map(),
    segments: new Map(),
    orders: new Map(),
    installs: 0,
  };
  const maps = [pending.blocks, pending.targets, pending.headers, pending.segments, pending.orders];
  // Only the small binding version survives the handoff. Body proofs were
  // admitted in the coherent read transaction without a content scan.
  let version = snapshot?.version;
  const started = performance.now();
  const initialGroups = new Map();
  for (const {record,wire} of snapshot?.proofs ?? []) {
    const name = projectionGroup(record);
    if (!initialGroups.has(name)) initialGroups.set(name, []);
    initialGroups.get(name).push({ record, revision: record.revision, wire });
    snapshot.trace.bodies++;
  }
  for (const [name, rows] of initialGroups) basis.update(name, rows, snapshot.trace);
  initialGroups.clear();
  if (snapshot) {
    for (const {record} of snapshot.proofs) {
      if (record.kind !== 'standoff-segment') continue;
      snapshot.trace.segments++;
      if (basis.texts.get(endpoint(record, 'target')) !== field(record, 'generation'))
        throw Error('Invalid native segment target generation');
    }
    snapshot.trace.basisMs = performance.now() - started;
    snapshot.proofs.length = 0;
    snapshot = undefined;
  }
  checkpointEffects.set(authority, pending);
  let queue = Promise.resolve(),
    sequence = 0,
    active = true;

  /** Verify the installed binding inside the same reservation as the rows.
   * Recovery never issues a new mutation for an lost response. */
  function installCapture(capture) {
    const { trace, operationId, generation, revision, acknowledge } = capture;
    trace.queueMs = performance.now() - capture.queued;
    if (!active || resident.epoch !== epoch) throw Error('Retired checkpoint epoch');
    store.live();
    if (capture.initial && basis.token !== null)
      throw conflict('Queued initial Save needs confirmed basis');
    const start = performance.now(),
      expected = basis.token;
    const { changes, updates } = prepareChanges({ store, key, basis, capture });
    trace.encodeMs = performance.now() - start;
    const grant = store.roleGrant('native', actor, owner);
    const request = {
      operationId,
      origin: grant.origin,
      changes,
      checkpoint: { key, owner, epoch, sequence: capture.sequence, revision, expected, generation },
    };
    let durability = 'facta-sqlite-full';
    const beforeCommit = performance.now();
    try {
      let result;
      try {
        result = store.commit(grant, request, (candidates, previous) => {
          const head = binding(key);
          if (
            (head ? field(head, 'token') : null) !== expected ||
            (head && head.address.owner !== owner)
          )
            throw conflict('Competing native generation');
          if (
            !head &&
            store.prepare('SELECT 1 FROM facta_node_index WHERE logical_owner_key=? LIMIT 1').get(owner)
          )
            throw conflict('Owner already bound');
          for (const [key, current] of previous) {
            if (!current) continue;
            const prior = basis.groups.get(projectionGroup(current))?.get(key);
            if (!prior || prior.revision !== current.revision)
              throw conflict('Affected record diverged');
          }
        });
      } catch (error) {
        if (error.code !== 'uncertain') throw error;
        const recovery = performance.now();
        // The generation is fresh for this capture. Its presence on the
        // same current binding proves that the atomic write is still current.
        // An intervening edit loses that proof. Never issue a second effect.
        const current=store.db.transaction(()=>{
          const head=binding(key);
          if(!head || head.address.owner!==owner || field(head,'token')!==generation)throw error;
          return store.prepare('SELECT commit_revision FROM facta_record WHERE record_key=?').pluck().get(addressKey(head.address));
        })();
        if(!current)throw error;
        result={revision:current,generation};
        trace.recoveryMs=performance.now()-recovery;
        durability='verified-current-generation';
      }
      if(result.generation!==generation)throw conflict('Unexpected current generation');
      trace.commitMs = performance.now() - beforeCommit;
      const ack = performance.now();
      for (const [name, rows] of updates) basis.update(name, rows);
      for (const [index, keys] of capture.keys.entries()) {
        const map = maps[index];
        for (const id of keys) if (map.get(id) <= revision) map.delete(id);
      }
      const head = basis.groups.get(group('binding', 'binding')).values().next().value;
      version = { key: head.key, revision: head.revision, commit: result.revision };
      acknowledge();
      trace.ackMs = performance.now() - ack;
      trace.remaining = maps.reduce((sum, map) => sum + map.size, 0);
      trace.dirty = authority.dirty;
      return { revision, changed: false, durability };
    } finally {
      store.revoke(grant);
      trace.fullCaptures = resident.wire.checkpoint.fullCaptures - capture.fullBefore;
      trace.totalMs = performance.now() - capture.started;
      store.metrics.nativeLast = trace;
    }
  }
  return {
    requireCurrent() {
      if (!active) throw conflict('Retired graph epoch');
      requireCurrentHead(store,key,version);
    },
    get acknowledgedToken() {
      return basis.token;
    },
    /** Freeze the invocation before yielding. Trace units are per attempt
     * apart from cumulative installs and current history gauges. Snapshot
     * bytes are UTF-8, journal bytes charge the key encoding only. */
    save() {
      const started = performance.now(),
        fullBefore = resident.wire.checkpoint.fullCaptures;
      store.live();
      const revision = authority.revision;
      const diagnostics = resident.runtime.diagnostics();
      const trace = {
        revision,
        sequence: ++sequence,
        blocks: [],
        installs: pending.installs,
        historyUnits: diagnostics.historyUnits,
        semanticHistoryUnits: diagnostics.semanticHistoryUnits,
        inventoriesBefore: diagnostics.semanticInventories,
      };
      const keys = maps.map((map) => [...map.keys()]);
      trace.journalKeys = keys.reduce((sum, list) => sum + list.length, 0);
      trace.journalKeyBytes = Buffer.byteLength(JSON.stringify(keys));
      let snapshot;
      if (!basis.token) {
        const initial = resident.wire.capture();
        snapshot = {
          initial: initial.bytes,
          file: parseFile(initial.bytes, 'document'),
          touched: new Set(),
          acknowledge: initial.acknowledge,
        };
        trace.snapshotBytes = Buffer.byteLength(initial.bytes);
      } else {
        snapshot = projectAffected({ resident, basis, pending, trace });
        snapshot.acknowledge = authority.history.checkpoint();
      }
      const capture = {
        ...snapshot,
        revision,
        sequence,
        keys,
        started,
        fullBefore,
        trace,
        operationId: randomUUID(),
        generation: randomUUID(),
        queued: performance.now(),
      };
      trace.captureMs = capture.queued - started;
      trace.semanticInventories =
        resident.runtime.diagnostics().semanticInventories - trace.inventoriesBefore;
      const outcome = queue.then(() => installCapture(capture));
      queue = outcome.catch(() => {});
      return outcome;
    },
    retire() {
      active = false;
      checkpointEffects.delete(authority);
    },
  };
}
