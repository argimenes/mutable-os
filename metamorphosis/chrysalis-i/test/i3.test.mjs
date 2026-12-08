import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installTopology, composite, sequence, owned } from '@metamorphosis/chrysalis-i1/topology';
import { navigatorFor } from '@metamorphosis/chrysalis-i1/navigation';
import {
  createResolver,
  memoryStorage,
  commandRegistry,
  installCommands,
  installMoveCommand,
  commandKey,
} from '@metamorphosis/chrysalis-i1/application';
import { laboratory, installExcerpt } from '../host/topology-lab.mjs';

function setup(authorize, storage = memoryStorage()) {
  const registry = createRegistry(),
    commands = commandRegistry();
  installFoundation(registry);
  installTopology(registry);
  installExcerpt(registry, createViews());
  installCommands(commands);
  installMoveCommand(commands);
  const resolver = createResolver({ storage, registry, commands, authorize });
  return { registry, storage, resolver };
}
async function open(env, seed = laboratory('lab')) {
  const lease = await env.resolver.create('lab.ink', { seed });
  const nav = navigatorFor(env.registry, lease, lease.root);
  const ref = (id) => ({ owner: lease.owner, id });
  function step(id, direction, advance = direction === 'right' || direction === 'down') {
    const result = nav.resolve(ref(id), { direction, advance });
    return result.kind === 'focus' ? result.path.at(-1).id : result.kind;
  }
  return { lease, nav, ref, step };
}
function send(lease, kind, args = {}, target = lease.root, revision = lease.revision) {
  return lease.dispatch(target, commandKey(kind), args, { epoch: lease.epoch, revision });
}

test('a nested navigation request preserves role boundaries, physical direction and scope', async () => {
  const env = setup(),
    { lease, step, ref } = await open(env);
  assert.equal(step('opening', 'right'), 'excerpt-text');
  assert.equal(step('excerpt-text', 'left'), 'opening');
  assert.equal(step('tab-intro', 'right'), 'north-west');
  assert.equal(step('north-west', 'right'), 'upper');
  assert.equal(step('upper', 'right'), 'lower');
  assert.equal(step('upper', 'down'), 'south-east');
  assert.equal(step('south-east', 'up'), 'lower');
  assert.equal(step('south-east', 'right'), 'stop');
  assert.equal(step('upper', 'left'), 'north-west');
  assert.equal(step('note-a', 'left'), 'stop');
  assert.equal(step('note-a', 'right'), 'note-b');
  assert.equal(step('note-b', 'right'), 'stop');
  assert.equal(step('central-a', 'right'), 'central-b');
  assert.equal(step('right-a', 'up'), 'stop');
  assert.equal(step('grid', 'right'), 'central-a');
  assert.equal(step('opening', 'left'), 'delegate');
  assert.equal(step('excerpt-text', 'right', false), 'opening');
  const scoped = navigatorFor(env.registry, lease, ref('notes'));
  assert.equal(scoped.enter(ref('central-a')).kind, 'stop');
  assert.equal(
    scoped.resolve(ref('note-b'), { direction: 'right', advance: true }).kind,
    'delegate',
  );
  lease.close({ discard: true });
});

test('navigation discovery snapshots provider behaviour and rejects invalid peers and configurations', async () => {
  const env = setup(),
    def = env.registry.block(composite.container);
  const policy = sequence('content', true);
  env.registry.install({ blocks: [{ ...def, key: 'sample/island@1', navigation: policy }] });
  policy.step = () => 'delegate';
  const seed = laboratory('lab');
  seed.blocks.find((b) => b.id === 'sequence').type = 'sample/island@1';
  const { lease, step } = await open(env, seed);
  assert.equal(step('opening', 'left'), 'stop');
  lease.close({ discard: true });
  for (const fault of ['parent', 'child', 'configuration', 'cycle']) {
    const env = setup(),
      seed = laboratory('lab');
    if (fault === 'configuration') seed.blocks.find((b) => b.id === 'grid').data.columns = 0;
    if (fault === 'parent')
      seed.relations.find((e) => e.object.id === 'note-a').role = 'core/left@1';
    if (fault === 'child') {
      env.registry.install({
        blocks: [{ ...env.registry.block('core/text@1'), key: 'example/unattached@1', roles: [] }],
      });
      seed.blocks.find((b) => b.id === 'note-b').type = 'example/unattached@1';
    }
    if (fault === 'cycle') seed.relations.find((e) => e.object.id === 'notes').subject = 'notes';
    await assert.rejects(open(env, seed), /role|relation|data rejected|cyclic/i);
  }
});

test('the Document writer interleaves reversible relationship and text edits and reconstructs stable identities', async () => {
  const env = setup(),
    { lease, ref } = await open(env);
  const peer = await env.resolver.open('lab.ink');
  await lease.save();
  const changed = [],
    unexpected = [];
  for (const id of ['sequence', 'notes', 'grid'])
    peer.subscribeStructure(ref(id), () => changed.push(id));
  peer.editor(peer.first).subscribe(() => unexpected.push('unrelated text'));
  const args = { child: 'quote', parent: 'notes', role: 'content', index: 1 };
  const view = () => peer.targets(ref('notes'), 'content').map((r) => r.id);
  const original = lease.revision;
  send(lease, 'move', args);
  assert.deepEqual(view(), ['note-a', 'quote', 'note-b']);
  assert.deepEqual(changed, ['sequence', 'notes']);
  assert.deepEqual(unexpected, []);
  assert.equal(peer.route('owns-quote').subject, 'notes');
  assert.throws(() => send(lease, 'move', args, lease.root, original), { code: 'stale' });
  const before = peer.work();
  send(lease, 'replace', { start: 0, end: 0, text: '🌿' }, ref('excerpt-text'));
  const after = peer.work();
  for (const field of ['textReads', 'markReads']) assert.equal(after[field], before[field]);
  assert.ok(after.blockReads - before.blockReads <= 1);
  assert.deepEqual(changed, ['sequence', 'notes']);
  send(peer, 'undo');
  send(peer, 'undo');
  assert.equal(peer.dirty, false);
  assert.deepEqual(view(), ['note-a', 'note-b']);
  send(peer, 'redo');
  send(peer, 'redo');
  await peer.save();
  lease.close();
  peer.close();
  const restored = await setup(undefined, env.storage).resolver.open('lab.ink');
  assert.equal(restored.editor(ref('excerpt-text')).read(), '🌿The tide turns at dusk.');
  assert.deepEqual(restored.parent(ref('quote')), { parent: ref('notes'), role: 'content' });
  assert.equal(restored.route('owns-quote').order, 1);
  assert.equal(restored.settings(ref('grid')).columns, 2);
  assert.equal(restored.describe().find((c) => c.key === commandKey('undo')).available, false);
  restored.close();
});

test('structural admission refuses invalid indices, cycles, fixed boundaries and missing grants atomically', async () => {
  const env = setup(({ action, actor }) => actor !== 'reader' || action !== 'structure');
  const { lease, ref, step } = await open(env);
  const reader = await env.resolver.open('lab.ink', { actor: 'reader' });
  const args = { child: 'opening', parent: 'sequence', role: 'content', index: 1 };
  assert.equal(step('north-west', 'right'), 'upper');
  assert.equal(
    reader.describe(reader.root).find((c) => c.key === commandKey('move')).available,
    false,
  );
  assert.throws(() => send(reader, 'move', args), { code: 'forbidden' });
  assert.throws(() => send(lease, 'move', args, ref('opening')), { code: 'inapplicable' });
  const revision = lease.revision;
  for (const patch of [
    { index: -1 },
    { index: 9 },
    { child: 'sequence', parent: 'sequence' },
    { child: 'north-west' },
    { role: 'left' },
    { parent: 'missing' },
  ]) {
    assert.throws(() => send(lease, 'move', { ...args, ...patch }));
    assert.equal(lease.revision, revision);
  }
  assert.equal(send(lease, 'move', { ...args, index: 0 }).changed, false);
  let reentrant;
  lease.subscribeStructure(ref('sequence'), () => {
    try {
      send(lease, 'move', args);
    } catch (e) {
      reentrant = e;
    }
  });
  send(lease, 'move', args);
  assert.match(reentrant.message, /publication|unavailable/);
  reader.close();
  lease.close({ discard: true });
});

test('entry skips ineligible children and a host can restrict navigation independently of editing', async () => {
  const env = setup(),
    { lease, ref } = await open(env);
  const allowed = navigatorFor(env.registry, lease, lease.root, (r) => r.id !== 'north-east');
  assert.equal(
    allowed.resolve(ref('north-west'), { direction: 'right', advance: true }).kind,
    'stop',
  );
  assert.equal(allowed.enter(ref('upper')).kind, 'stop');
  assert.equal(allowed.enter(ref('south-east')).path.at(-1).id, 'south-east');
  // Empty and passive children are legal structural participants.
  const seed = laboratory('other'),
    second = setup();
  second.registry.install({
    blocks: [
      {
        ...second.registry.block(composite.container),
        key: 'sample/passive@1',
        navigation: undefined,
      },
    ],
  });
  seed.blocks.find((b) => b.id === 'quote').type = 'sample/passive@1';
  seed.blocks.find((b) => b.id === 'north-east').type = 'sample/passive@1';
  const other = await open(second, seed);
  assert.equal(other.step('north-west', 'right'), 'stop');
  assert.equal(other.nav.enter(other.ref('quote')).kind, 'stop');
  lease.close({ discard: true });
  other.lease.close({ discard: true });
});

// Only the display surface and provider latency are test doubles. Admission, navigation,
// leases, child mounting, cancellation signals and focus registration use the public SDK.
function testSurface() {
  const doc = new EventTarget();
  doc.createElement = () => ({
    ownerDocument: doc,
    dataset: {},
    append() {},
    remove() {},
    setAttribute() {},
    replaceChildren() {},
  });
  return doc.createElement();
}
for (const interruption of [
  'none',
  'new input',
  'unmount',
  'close',
  'withdrawn entry grant',
  'provider failure',
]) {
  test('independent deferred surface provider handles ' + interruption, async () => {
    const env = setup(),
      { lease, ref } = await open(env);
    let eligible = true;
    const views = createViews((graph, root) =>
      navigatorFor(env.registry, graph, root, () => eligible),
    );
    const source = testSurface(),
      focused = [];
    let start,
      finish,
      signal,
      captured,
      off,
      released = 0;
    views.register(composite.tabs, (p) => {
      p.navigation.gate(async (child, s) => {
        signal = s;
        await new Promise((resolve) => {
          finish = resolve;
        });
        if (s.aborted) return;
        if (interruption === 'provider failure') throw Error('Independent surface failed to mount');
        off = p.mountChild('content', child, p.host);
      });
      start = () => p.navigation.enter(ref('tab-intro'));
      p.onClose(() => {
        released++;
      });
    });
    views.register('core/text@1', (p) => {
      captured = p.editor();
      p.navigation.target({ focus: (position) => focused.push([p.ref.id, position]) });
    });
    const dispose = views.mount(lease, ref('tabs'), source);
    assert.equal(start(), true);
    assert.equal(captured, undefined);
    if (interruption === 'withdrawn entry grant') eligible = false;
    if (interruption === 'new input') source.ownerDocument.dispatchEvent(new Event('keydown'));
    if (interruption === 'unmount') dispose();
    if (interruption === 'close') lease.close({ discard: true });
    const cancelled = ['new input', 'unmount', 'close'].includes(interruption);
    assert.equal(signal.aborted, cancelled);
    finish();
    await new Promise((resolve) => setImmediate(resolve));
    if (interruption === 'none') {
      assert.equal(signal.aborted, false);
      assert.deepEqual(focused, [['tab-intro', 'start']]);
      assert.match(captured.read(), /Right Arrow/);
      off();
      assert.throws(() => captured.read(), /unmounted/);
    } else assert.deepEqual(focused, []);
    if (interruption === 'provider failure') assert.equal(released, 1);
    dispose();
    assert.equal(released, 1);
    lease.close({ discard: true });
  });
}

test('a movable independent parent can impose cardinality and undo preserves the original sparse wire order', async () => {
  const env = setup(),
    seed = laboratory('lab');
  const def = env.registry.block(composite.container);
  env.registry.install({
    blocks: [
      {
        ...def,
        key: 'sample/single@1',
        roles: def.roles.map((r) => (r.end === 'subject' ? { ...r, min: 1, max: 1 } : r)),
      },
    ],
  });
  seed.blocks.find((b) => b.id === 'quote').type = 'sample/single@1';
  for (const r of seed.relations) r.order += 10;
  const { lease } = await open(env, seed);
  const move = (child, parent, index = 0) =>
    send(lease, 'move', { child, parent, index, role: 'content' });
  assert.throws(() => move('opening', 'quote'), /cardinality/);
  assert.throws(() => move('excerpt-text', 'sequence'), /cardinality/);
  assert.throws(() => move('quote', 'quote'), /cardinality|cyclic/);
  move('opening', 'sequence', 1);
  send(lease, 'undo');
  await lease.save();
  const stored = JSON.parse((await env.storage.read('lab.ink')).bytes);
  assert.deepEqual(stored.relations, seed.relations);
  lease.close();
});

test('a passive focus target and an empty Container participate through independent entry policies', async () => {
  const env = setup(),
    seed = laboratory('lab');
  const text = env.registry.block('core/text@1');
  env.registry.install({
    blocks: [
      {
        key: 'sample/figure@1',
        roles: text.roles,
        capabilities: ['navigation.focus', 'document.content'],
      },
    ],
  });
  const figure = seed.blocks.find((b) => b.id === 'north-west');
  figure.type = 'sample/figure@1';
  figure.data = { caption: 'Survey photograph' };
  const empty = seed.blocks.find((b) => b.id === 'south-west');
  empty.type = composite.container;
  empty.data = {};
  const { lease, step, nav, ref } = await open(env, seed);
  assert.equal(step('upper', 'left'), 'north-west');
  assert.equal(nav.enter(ref('north-west')).kind, 'focus');
  assert.throws(() => lease.editor(ref('north-west')), /text/);
  assert.equal(step('north-west', 'down'), 'stop');
  assert.equal(nav.enter(ref('south-west')).kind, 'stop');
  lease.close({ discard: true });
});

test('transfer to an independent qualified role preserves its wire name and order on restart', async () => {
  const role = 'sample/items@1',
    store = memoryStorage();
  function providers() {
    const env = setup(undefined, store);
    const box = env.registry.block(composite.container),
      text = env.registry.block('core/text@1');
    env.registry.install({
      blocks: [
        {
          ...box,
          key: 'sample/box@1',
          roles: [...box.roles, owned(role, 'document.content', 'subject')],
          movableRoles: [role],
        },
        {
          ...text,
          key: 'sample/item@1',
          roles: [...text.roles, owned(role, 'composition.host', 'object')],
        },
      ],
    });
    return env;
  }
  const env = providers(),
    seed = laboratory('lab');
  seed.blocks.find((b) => b.id === 'opening').type = 'sample/item@1';
  seed.blocks.find((b) => b.id === 'notes').type = 'sample/box@1';
  const { lease, ref } = await open(env, seed);
  const events = [];
  lease.subscribeStructure(ref('notes'), (change) => events.push(change));
  send(lease, 'move', { child: 'opening', parent: 'notes', index: 0, role });
  assert.equal(events[0].to.role, role);
  assert.equal(events[0].from.parent.id, 'sequence');
  send(lease, 'undo');
  assert.deepEqual(events[1].from, events[0].to);
  send(lease, 'redo');
  await lease.save();
  lease.close();
  const saved = JSON.parse((await store.read('lab.ink')).bytes);
  assert.equal(saved.relations.find((e) => e.id === 'owns-opening').role, role);
  for (const id of ['opening', 'sequence', 'notes'])
    assert.equal(saved.blocks.find((b) => b.id === id).rev, saved.rev);
  const cold = await providers().resolver.open('lab.ink');
  assert.deepEqual(cold.targets(ref('notes'), role), [ref('opening')]);
  cold.close();
});
