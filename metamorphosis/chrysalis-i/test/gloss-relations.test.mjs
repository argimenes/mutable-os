/** Exercise the actual stock command and storage boundaries, including refusals.
 * Glossary. [Epoch](../../ontology/glossary.md#term-epoch) identifies an independent Open.
 * [Block](../../ontology/glossary.md#concept-block) carries one edge identity. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  argumentsOf,
  commandKey,
  createResolver,
  memoryStorage,
  newDocument,
} from '../application/index.mjs';
import { mediaServices } from '../media/convert.mjs';
import { glossMember, gloss, previewRemoval, confirmRemoval } from '../extensions/gloss.mts';

const role = 'gloss/relations@1',
  triple = 'gloss/triple@1',
  key = 'Thoughts.ink';
const edges = (l) =>
  l.targets(l.root, role).map((ref) => ({ ref, property: l.blockProperties(ref)[0] }));
const thoughts = (l) => l.targets(l.root, gloss.role);
const send = (l, target, k, args = {}) =>
  l.dispatch(target, k, args, { epoch: l.epoch, revision: l.revision });
const replay = (l, k) => send(l, l.root, commandKey(k));
const proposal = (source, target, predicate = 'acts on') => ({
  source: source.id,
  target: target.id,
  predicate,
});
const create = (value) => ({ kind: 'create', value });
const change = (id, value) => ({ kind: 'change', id, value });
const remove = (id) => ({ kind: 'remove', id });
const field = (l, id) => edges(l).find((e) => e.ref.id === id).property;

/** Start with the registered media environment. Prove the stock role before loading authoring helpers. */
async function example(authorize) {
  const storage = memoryStorage(),
    services = mediaServices();
  await storage.replace(key, null, JSON.stringify(newDocument(crypto.randomUUID(), 'five words again')));
  const resolver = createResolver({ ...services, storage, authorize });
  const open = () => resolver.openIndependentResource(key);
  const l = await open();
  for (const raw of ['A', 'Twin', 'Twin', 'D'])
    send(l, l.first, 'gloss/create@1', {
      block: l.first.id,
      start: 5,
      end: 10,
      wording: 'words',
      raw,
      choice: 'plain',
      epoch: l.epoch,
      revision: l.revision,
    });
  assert.ok(
    services.registry.block(l.type(l.root)).roles.some((r) => r.name === role),
    'stock Document lacks production relationship role',
  );
  const { previewRelation, confirmRelation } = await import('../extensions/gloss-relations.mts');
  const signal = new AbortController().signal;
  const review = (op) => previewRelation(l, op, signal);
  const confirm = (proof, override = false, lease = l) =>
    confirmRelation(lease, proof, signal, override);
  const apply = (op, override = false) => confirm(review(op), override);
  const add = (a, b, p, override) => {
    apply(create(proposal(a, b, p)), override);
    return edges(l).at(-1).ref.id;
  };
  return {
    l,
    services,
    storage,
    open,
    review,
    confirm,
    apply,
    add,
    previewRelation,
    signal,
    glosses: thoughts(l),
  };
}

/** Compare actual authored images independently of forward-only revision and transaction counters. */
function image(l) {
  return structuredClone([
    l.editor(l.first).read(),
    thoughts(l).map((g) => [
      g,
      l.blockProperties(g),
      l.targets(g, 'content').map((t) => [t, l.editor(t).read()]),
    ]),
    l.semantics.properties(gloss.use),
    edges(l),
  ]);
}
function refuse(leases, attempt, reason) {
  const state = (l) => [
    image(l),
    l.dirty,
    l.revision,
    l.oldestUndoableRevision,
    l.work().transactions,
    l
      .describe(l.root)
      .filter((d) => [commandKey('undo'), commandKey('redo')].includes(d.key))
      .map((d) => d.available),
  ];
  const before = leases.map(state);
  let publications = 0;
  const off = leases.map((l) => l.subscribeOwner('revision', () => publications++));
  try {
    assert.throws(attempt, reason);
    assert.deepEqual(leases.map(state), before);
    assert.equal(publications, 0);
  } finally {
    off.forEach((stop) => stop());
  }
}
/** Require one publication, then real inverse and replay in the same Open. */
function reversible(l, attempt) {
  const before = image(l),
    revision = l.revision;
  let deliveries = 0;
  const off = l.subscribeOwner('revision', () => deliveries++);
  attempt();
  off();
  assert.equal(deliveries, 1);
  assert.equal(l.revision, revision + 1);
  const after = image(l);
  replay(l, 'undo');
  assert.deepEqual(image(l), before);
  replay(l, 'redo');
  assert.deepEqual(image(l), after);
}
test('N1 directed edits preserve edge and descriptor through history', async () => {
  const {
    l,
    apply,
    glosses: [a, b, c],
  } = await example();
  for (const p of ['   ', 'a\nb', 'a\u0085', 'a\u2029', '\ud800'])
    refuse([l], () => apply(create(proposal(a, b, p))));
  const first = proposal(a, b, ' e\u0301taye 🙂 ');
  reversible(l, () => apply(create(first)));
  const [{ ref, property }] = edges(l);
  assert.deepEqual(property.value, first);
  for (const value of [proposal(a, b, 'shows'), proposal(a, c, 'shows'), proposal(c, a, 'shows')]) {
    reversible(l, () => apply(change(ref.id, value)));
    assert.deepEqual(field(l, ref.id), { ...property, value });
  }
  reversible(l, () => apply(remove(ref.id)));
  assert.deepEqual(edges(l), []);
});
test('N2 exact collisions, parallel identities, expired consent and surviving Redo', async () => {
  const {
    l,
    add,
    review,
    apply,
    confirm,
    glosses: [a, b, c],
  } = await example();
  const original = add(a, b, 'é');
  add(b, a);
  add(c, b);
  add(b, b);
  for (const spelling of ['É', 'é ', 'e\u0301']) add(a, b, spelling);
  const op = create(proposal(a, b, 'é')),
    pending = review(op);
  assert.deepEqual(pending.matches, [original]);
  refuse([l], () => apply(op), /duplicate/i);
  const parallel = add(a, b, 'é', true);
  assert.notEqual(original, parallel);
  refuse([l], () => confirm(pending, true), /stale/i);
  const edit = change(parallel, proposal(a, b, 'É'));
  assert.equal(review(edit).matches.length, 1);
  refuse([l], () => apply(edit), /duplicate/i);
  apply(edit, true);
  replay(l, 'undo');
  refuse([l], () => apply(op), /duplicate/i);
  replay(l, 'redo');
  assert.deepEqual(field(l, parallel).value, edit.value);
  apply(remove(parallel));
  assert.deepEqual(field(l, original).value, op.value);
});
test('N3 detachment and complete incident retirement have separate effects', async () => {
  const {
    l,
    add,
    apply,
    services,
    glosses: [a, b, c, d],
  } = await example();
  const ids = [add(a, b), add(b, a), add(b, b), add(a, b, undefined, true)];
  const keep = add(c, d),
    before = edges(l);
  const use = l.semantics.properties(gloss.use).find((u) => u.value === a.id);
  l.semantics.dispatch({ kind: 'removeProperty', property: use.id }, l.revision);
  assert.deepEqual(edges(l), before);
  assert.ok(thoughts(l).some((g) => g.id === a.id));
  const preview = () => previewRemoval(l, services.registry, b);
  const stale = preview();
  apply(change(ids[0], proposal(a, b, 'new')));
  refuse([l], () => confirmRemoval(l, stale));
  const fresh = preview();
  assert.deepEqual(fresh.edges.map((e) => e.id).sort(), ids.sort());
  reversible(l, () => confirmRemoval(l, fresh));
  assert.deepEqual(
    edges(l).map((e) => e.ref.id),
    [keep],
  );
  assert.deepEqual(thoughts(l), [a, c, d]);
  assert.equal(l.editor(l.first).read(), 'five words again');
  assert.ok(l.semantics.properties(gloss.use).every((u) => u.value !== b.id));
});
test('N4 final grants, actual generic bypasses, Save, fresh Open and R1 isolation', async () => {
  let denied,
    denials = 0;
  const {
    l,
    services,
    storage,
    open,
    apply,
    add,
    review,
    confirm,
    signal,
    previewRelation,
    glosses: [a, b, c, d],
  } = await example(({ action, target }) => {
    if (action === 'edit' && target.id === denied) {
      denials++;
      return false;
    }
    return true;
  });
  const value = proposal(a, b, '  e\u0301 → ');
  const id = add(a, b, value.predicate);
  add(a, b, value.predicate, true);
  const other = add(c, b);
  const stale = review(create(proposal(d, c)));
  confirmRemoval(l, previewRemoval(l, services.registry, d));
  refuse([l], () => confirm(stale));
  for (const [target, op] of [
    [l.root.id, create(proposal(c, a))],
    [id, change(id, proposal(a, c))],
  ]) {
    denied = target;
    refuse([l], () => apply(op));
    denied = undefined;
  }
  assert.ok(denials >= 2);
  const ref = { owner: l.owner, id: other };
  refuse(
    [l],
    () => l.changeBlockProperty(ref, { kind: 'set', type: triple, value }, l.revision),
    /guarded/i,
  );
  const member = crypto.randomUUID();
  for (const [action, plan] of Object.entries({
    create: {
      create: [
        {
          id: member,
          type: 'gloss/relation@1',
          properties: [{ id: crypto.randomUUID(), type: triple, value }],
        },
      ],
      place: [{ parent: l.root.id, child: member, role, index: edges(l).length }],
      standoff: [],
    },
    retire: { place: [], retire: [other] },
  })) {
    const key = 'probe/' + action + '@1';
    services.commands.register({
      key,
      targetKind: 'document',
      contextual: true,
      action: 'structure',
      args: argumentsOf(),
      prepare: () => ({ kind: 'assemble', ...plan }),
    });
    refuse([l], () => send(l, l.root, key), /guarded/i);
  }
  await l.save();
  const bytes = (await storage.read(key)).bytes,
    wire = JSON.parse(bytes);
  const memberships = wire.relations.filter((r) => r.role === role);
  assert.equal(memberships.length, 3);
  const A = await open(),
    B = await open();
  assert.deepEqual(edges(A), edges(l));
  assert.deepEqual(edges(B), edges(A));
  assert.deepEqual(thoughts(A), thoughts(B));
  assert.equal(A.owner, B.owner);
  assert.equal(A.revision, B.revision);
  assert.notEqual(A.epoch, B.epoch);
  const edit = change(id, proposal(c, a, 'independent'));
  const proof = previewRelation(A, edit, signal);
  refuse([A, B], () => confirm(proof, false, B), /issuing lease/i);
  console.log(
    'R1',
    JSON.stringify({
      owner: A.owner,
      epochs: [A.epoch, B.epoch],
      revision: A.revision,
      id,
      descriptor: field(A, id).id,
      matched: edges(A).length,
      publications: 0,
    }),
  );
  confirm(previewRelation(A, edit, signal), false, A);
  assert.deepEqual(field(A, id).value, edit.value);
  assert.deepEqual(field(B, id).value, value);
  await A.save();
  const stored = (await storage.read(key)).bytes;
  assert.deepEqual(
    JSON.parse(stored).relations.filter((r) => r.role === role),
    memberships,
  );
  await assert.rejects(
    createResolver({ ...mediaServices([glossMember()]), storage }).openIndependentResource(key),
  );
  assert.equal((await storage.read(key)).bytes, stored);
});
