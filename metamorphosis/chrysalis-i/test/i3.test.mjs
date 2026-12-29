/** Exercise topology through the navigation, application and presentation interfaces. The
 * laboratory graph has independent nested roles, scopes and navigation providers. Headless
 * expectations inspect semantic routes and saved relationships; targeted surface doubles
 * allow invalidation and ownership races to be reproduced. */

/**
 * Glossary
 * [Role](../../ontology/glossary.md#term-role) — The named relationship through which a composite owns a constituent Block.
 * [Navigation scope](../../ontology/glossary.md#term-navigation-scope) — The root limiting which Blocks a navigation request can enter.
 * [Delegate](../../ontology/glossary.md#term-delegate) — Return control to an enclosing navigator.
 * [Stop](../../ontology/glossary.md#term-stop) — Refuse to cross the current navigation boundary.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One mounted presentation with its own focus and release lifetime.
 * [Wire order](../../ontology/glossary.md#term-wire-order) — The persisted order of relationship records.
 */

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
import { laboratory, installLabBlocks } from '../host/topology-lab.mjs';

/** Install semantic definitions, lab providers and move commands in a fresh registry.
 * Supplying the same storage to another fixture simulates cold reconstruction with new
 * provider identities. */
function createTopologyFixture(authorize, storage = memoryStorage()) {
  const registry = createRegistry();
  const commands = commandRegistry();
  installFoundation(registry);
  installTopology(registry);
  installLabBlocks(registry, createViews());
  installCommands(commands);
  installMoveCommand(commands);
  const resolver = createResolver({ storage, registry, commands, authorize });
  return {
    /** Fixture registry containing the admitted foundation and lab Block and topology definitions. */
    registry,
    /** Storage instance supplied to the resolver. Reuse it in a fresh fixture to simulate a cold reopen. */
    storage,
    /** Fixture-owned resolver for opening Document leases against this registry and storage. */
    resolver,
  };
}
/** Create the named document from its seeded graph and expose the live lease and navigator.
 * The step helper reports a final focused Block ID or the nonfocus outcome. */
async function openLaboratory(fixture, seed = laboratory('lab')) {
  const lease = await fixture.resolver.create('lab.ink', { seed });
  const navigator = navigatorFor(fixture.registry, lease, lease.root);
  const createOwnerRef = (id) => ({ owner: lease.owner, id });
  /** Translate a physical direction and optional logical advance flag into the navigator
   * request; retain delegate/stop outcomes so a test can distinguish boundary policy from
   * focus. */
  function navigationOutcome(
    id,
    direction,
    advance = direction === 'right' || direction === 'down',
  ) {
    // direction is the physical input. advance expresses the intended logical direction,
    // which may differ in an RTL lane. Only a focus result has a target path; delegate and
    // stop are terminal outcomes observed by the test.
    const result = navigator.resolve(createOwnerRef(id), { direction, advance });
    return result.kind === 'focus' ? result.path.at(-1).id : result.kind;
  }
  return {
    /** Document lease for the admitted lab.ink seed. */
    lease,
    /** Navigator bound to the opened lab Document’s root and provider registry. */
    navigator,
    /** Qualify a Block ID with the opened lease’s owner. */
    ref: createOwnerRef,
    /** Resolve a physical direction and optional logical advance flag, yielding a focused Block ID or the terminal outcome kind. */
    navigationOutcome,
  };
}
/** Route a structural or text command through the Document writer with the target, current
 * epoch and supplied expected revision. */
function dispatchCommand(lease, kind, args = {}, target = lease.root, revision = lease.revision) {
  return lease.dispatch(target, commandKey(kind), args, { epoch: lease.epoch, revision });
}

test('a nested navigation request preserves role boundaries, physical direction and scope', async () => {
  const fixture = createTopologyFixture();
  const { lease, navigationOutcome, ref } = await openLaboratory(fixture);
  assert.equal(navigationOutcome('opening', 'right'), 'excerpt-text');
  assert.equal(navigationOutcome('excerpt-text', 'left'), 'opening');
  assert.equal(navigationOutcome('tab-intro', 'right'), 'north-west');
  assert.equal(navigationOutcome('north-west', 'right'), 'upper');
  assert.equal(navigationOutcome('upper', 'right'), 'lower');
  assert.equal(navigationOutcome('upper', 'down'), 'south-east');
  assert.equal(navigationOutcome('south-east', 'up'), 'lower');
  assert.equal(navigationOutcome('south-east', 'right'), 'stop');
  assert.equal(navigationOutcome('upper', 'left'), 'north-west');
  assert.equal(navigationOutcome('note-a', 'left'), 'stop');
  assert.equal(navigationOutcome('note-a', 'right'), 'note-b');
  assert.equal(navigationOutcome('note-b', 'right'), 'stop');
  assert.equal(navigationOutcome('central-a', 'right'), 'central-b');
  assert.equal(navigationOutcome('right-a', 'up'), 'stop');
  assert.equal(navigationOutcome('grid', 'right'), 'central-a');
  assert.equal(navigationOutcome('opening', 'left'), 'delegate');
  assert.equal(navigationOutcome('excerpt-text', 'right', false), 'opening');
  const scoped = navigatorFor(fixture.registry, lease, ref('notes'));
  assert.equal(scoped.enter(ref('central-a')).kind, 'stop');
  assert.equal(
    scoped.resolve(ref('note-b'), { direction: 'right', advance: true }).kind,
    'delegate',
  );
  lease.close({ discard: true });
});

test('vertical arrows follow the active margin lane through nested sequences', async () => {
  const fixture = createTopologyFixture();
  const seed = laboratory('lab');
  // Put a spatial domain inside a lane as well as the ordinary Container and List.
  const gridEdge = seed.relations.find((edge) => edge.object.id === 'grid');
  Object.assign(gridEdge, { subject: 'margins', role: 'core/center@1', order: 2 });
  const { lease, navigationOutcome } = await openLaboratory(fixture, seed);
  try {
    for (const lane of [
      ['note-a', 'note-b'],
      ['right-a', 'right-b', 'gloss-text', 'shell-text'],
    ]) {
      assert.equal(navigationOutcome(lane[0], 'up'), 'stop');
      for (let i = 1; i < lane.length; i++) {
        assert.equal(navigationOutcome(lane[i - 1], 'down'), lane[i]);
        assert.equal(navigationOutcome(lane[i], 'up'), lane[i - 1]);
      }
      assert.equal(navigationOutcome(lane.at(-1), 'down'), 'stop');
    }
    assert.equal(navigationOutcome('central-a', 'down'), 'central-b');
    assert.equal(navigationOutcome('central-b', 'up'), 'central-a');
    assert.equal(navigationOutcome('central-b', 'down'), 'north-west');
    assert.equal(navigationOutcome('upper', 'down'), 'south-east');
    assert.equal(navigationOutcome('south-east', 'down'), 'stop');
  } finally {
    lease.close({ discard: true });
  }
});

test('navigation discovery snapshots provider behaviour and rejects invalid peers and configurations', async () => {
  const fixture = createTopologyFixture();
  const def = fixture.registry.block(composite.container);
  const policy = sequence('content', true);
  fixture.registry.install({ blocks: [{ ...def, key: 'sample/island@1', navigation: policy }] });
  policy.step = () => 'delegate';
  const seed = laboratory('lab');
  seed.blocks.find((b) => b.id === 'sequence').type = 'sample/island@1';
  const { lease, navigationOutcome } = await openLaboratory(fixture, seed);
  assert.equal(navigationOutcome('opening', 'left'), 'stop');
  lease.close({ discard: true });
  for (const fault of ['parent', 'child', 'configuration', 'cycle']) {
    const fixture = createTopologyFixture();
    const seed = laboratory('lab');
    if (fault === 'configuration') seed.blocks.find((b) => b.id === 'grid').data.columns = 0;
    if (fault === 'parent')
      seed.relations.find((e) => e.object.id === 'note-a').role = 'core/left@1';
    if (fault === 'child') {
      fixture.registry.install({
        blocks: [
          { ...fixture.registry.block('core/text@1'), key: 'example/unattached@1', roles: [] },
        ],
      });
      seed.blocks.find((b) => b.id === 'note-b').type = 'example/unattached@1';
    }
    if (fault === 'cycle') seed.relations.find((e) => e.object.id === 'notes').subject = 'notes';
    await assert.rejects(openLaboratory(fixture, seed), /role|relation|data rejected|cyclic/i);
  }
});

test('the Document writer interleaves reversible relationship and text edits and reconstructs stable identities', async () => {
  const fixture = createTopologyFixture();
  const { lease, ref } = await openLaboratory(fixture);
  const peer = await fixture.resolver.open('lab.ink');
  await lease.save();
  const changed = [];
  const unexpected = [];
  for (const id of ['sequence', 'notes', 'grid'])
    peer.subscribeStructure(ref(id), () => changed.push(id));
  peer.editor(peer.first).subscribe(() => unexpected.push('unrelated text'));
  const args = { child: 'quote', parent: 'notes', role: 'content', index: 1 };
  const getPeerContentIds = () =>
    peer.targets(ref('notes'), 'content').map((targetRef) => targetRef.id);
  const original = lease.revision;
  dispatchCommand(lease, 'move', args);
  assert.deepEqual(getPeerContentIds(), ['note-a', 'quote', 'note-b']);
  assert.deepEqual(changed, ['sequence', 'notes']);
  assert.deepEqual(unexpected, []);
  assert.equal(peer.route('owns-quote').subject, 'notes');
  assert.throws(() => dispatchCommand(lease, 'move', args, lease.root, original), {
    code: 'stale',
  });
  const before = peer.work();
  dispatchCommand(lease, 'replace', { start: 0, end: 0, text: '🌿' }, ref('excerpt-text'));
  const after = peer.work();
  for (const field of ['textReads', 'markReads']) assert.equal(after[field], before[field]);
  assert.ok(after.blockReads - before.blockReads <= 1);
  assert.deepEqual(changed, ['sequence', 'notes']);
  dispatchCommand(peer, 'undo');
  dispatchCommand(peer, 'undo');
  assert.equal(peer.dirty, false);
  assert.deepEqual(getPeerContentIds(), ['note-a', 'note-b']);
  dispatchCommand(peer, 'redo');
  dispatchCommand(peer, 'redo');
  await peer.save();
  lease.close();
  peer.close();
  const restored = await createTopologyFixture(undefined, fixture.storage).resolver.open('lab.ink');
  assert.equal(restored.editor(ref('excerpt-text')).read(), '🌿The tide turns at dusk.');
  assert.deepEqual(restored.parent(ref('quote')), { parent: ref('notes'), role: 'content' });
  assert.equal(restored.route('owns-quote').order, 1);
  assert.equal(restored.settings(ref('grid')).columns, 2);
  assert.equal(restored.describe().find((c) => c.key === commandKey('undo')).available, false);
  restored.close();
});

test('structural admission refuses invalid indices, cycles, fixed boundaries and missing grants atomically', async () => {
  const fixture = createTopologyFixture(
    ({ action, actor }) => actor !== 'reader' || action !== 'structure',
  );
  const { lease, ref, navigationOutcome } = await openLaboratory(fixture);
  const reader = await fixture.resolver.open('lab.ink', { actor: 'reader' });
  const args = { child: 'opening', parent: 'sequence', role: 'content', index: 1 };
  assert.equal(navigationOutcome('north-west', 'right'), 'upper');
  assert.equal(
    reader.describe(reader.root).find((c) => c.key === commandKey('move')).available,
    false,
  );
  assert.throws(() => dispatchCommand(reader, 'move', args), { code: 'forbidden' });
  assert.throws(() => dispatchCommand(lease, 'move', args, ref('opening')), {
    code: 'inapplicable',
  });
  const revision = lease.revision;
  for (const patch of [
    { index: -1 },
    { index: 9 },
    { child: 'sequence', parent: 'sequence' },
    { child: 'north-west' },
    { role: 'left' },
    { parent: 'missing' },
  ]) {
    assert.throws(() => dispatchCommand(lease, 'move', { ...args, ...patch }));
    assert.equal(lease.revision, revision);
  }
  assert.equal(dispatchCommand(lease, 'move', { ...args, index: 0 }).changed, false);
  let reentrant;
  lease.subscribeStructure(ref('sequence'), () => {
    try {
      dispatchCommand(lease, 'move', args);
    } catch (e) {
      reentrant = e;
    }
  });
  dispatchCommand(lease, 'move', args);
  assert.match(reentrant.message, /publication|unavailable/);
  reader.close();
  lease.close({ discard: true });
});

test('entry skips ineligible children and a host can restrict navigation independently of editing', async () => {
  const fixture = createTopologyFixture();
  const { lease, ref } = await openLaboratory(fixture);
  const allowed = navigatorFor(fixture.registry, lease, lease.root, (r) => r.id !== 'north-east');
  assert.equal(
    allowed.resolve(ref('north-west'), { direction: 'right', advance: true }).kind,
    'stop',
  );
  assert.equal(allowed.enter(ref('upper')).kind, 'stop');
  assert.equal(allowed.enter(ref('south-east')).path.at(-1).id, 'south-east');
  // Empty and passive children are legal structural participants.
  const seed = laboratory('other');
  const second = createTopologyFixture();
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
  const other = await openLaboratory(second, seed);
  assert.equal(other.navigationOutcome('north-west', 'right'), 'stop');
  assert.equal(other.navigator.enter(other.ref('quote')).kind, 'stop');
  lease.close({ discard: true });
  other.lease.close({ discard: true });
});

// Only the display surface and provider latency are test doubles. Admission, navigation,
// leases, child mounting, cancellation signals and focus registration use the public SDK.
function createSurfaceDouble() {
  const doc = new EventTarget();
  doc.createElement = () => ({
    ownerDocument: doc,
    dataset: {},
    // The real mount inserts a wrapper before mounting its child so DOM
    // ranges start at the final location. This surface observes focus only.
    insertBefore() {},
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
    const fixture = createTopologyFixture();
    const { lease, ref } = await openLaboratory(fixture);
    let eligible = true;
    const views = createViews((graph, root) =>
      navigatorFor(fixture.registry, graph, root, () => eligible),
    );
    const source = createSurfaceDouble();
    const focused = [];
    let start;
    let finish;
    let signal;
    let captured;
    let off;
    let released = 0;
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
  const fixture = createTopologyFixture();
  const seed = laboratory('lab');
  const def = fixture.registry.block(composite.container);
  fixture.registry.install({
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
  const { lease } = await openLaboratory(fixture, seed);
  const move = (child, parent, index = 0) =>
    dispatchCommand(lease, 'move', { child, parent, index, role: 'content' });
  assert.throws(() => move('opening', 'quote'), /cardinality/);
  assert.throws(() => move('excerpt-text', 'sequence'), /cardinality/);
  assert.throws(() => move('quote', 'quote'), /cardinality|cyclic/);
  move('opening', 'sequence', 1);
  dispatchCommand(lease, 'undo');
  await lease.save();
  const stored = JSON.parse((await fixture.storage.read('lab.ink')).bytes);
  assert.deepEqual(stored.relations, seed.relations);
  lease.close();
});

test('a passive focus target and an empty Container participate through independent entry policies', async () => {
  const fixture = createTopologyFixture();
  const seed = laboratory('lab');
  const text = fixture.registry.block('core/text@1');
  fixture.registry.install({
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
  const { lease, navigationOutcome, navigator, ref } = await openLaboratory(fixture, seed);
  assert.equal(navigationOutcome('upper', 'left'), 'north-west');
  assert.equal(navigator.enter(ref('north-west')).kind, 'focus');
  assert.throws(() => lease.editor(ref('north-west')), /text/);
  assert.equal(navigationOutcome('north-west', 'down'), 'stop');
  assert.equal(navigator.enter(ref('south-west')).kind, 'stop');
  lease.close({ discard: true });
});

test('transfer to an independent qualified role preserves its wire name and order on restart', async () => {
  const role = 'sample/items@1';
  const store = memoryStorage();
  /** Register an independent parent and child with matching qualified roles. Restart
   * repeats registration against the same durable data to check wire role identity. */
  function createNavigationProviders() {
    const fixture = createTopologyFixture(undefined, store);
    const box = fixture.registry.block(composite.container);
    const text = fixture.registry.block('core/text@1');
    fixture.registry.install({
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
    return fixture;
  }
  const fixture = createNavigationProviders();
  const seed = laboratory('lab');
  seed.blocks.find((b) => b.id === 'opening').type = 'sample/item@1';
  seed.blocks.find((b) => b.id === 'notes').type = 'sample/box@1';
  const { lease, ref } = await openLaboratory(fixture, seed);
  const events = [];
  lease.subscribeStructure(ref('notes'), (change) => events.push(change));
  dispatchCommand(lease, 'move', { child: 'opening', parent: 'notes', index: 0, role });
  assert.equal(events[0].to.role, role);
  assert.equal(events[0].from.parent.id, 'sequence');
  dispatchCommand(lease, 'undo');
  assert.deepEqual(events[1].from, events[0].to);
  dispatchCommand(lease, 'redo');
  await lease.save();
  lease.close();
  const saved = JSON.parse((await store.read('lab.ink')).bytes);
  assert.equal(saved.relations.find((e) => e.id === 'owns-opening').role, role);
  for (const id of ['opening', 'sequence', 'notes'])
    assert.equal(saved.blocks.find((b) => b.id === id).rev, saved.rev);
  const cold = await createNavigationProviders().resolver.open('lab.ink');
  assert.deepEqual(cold.targets(ref('notes'), role), [ref('opening')]);
  cold.close();
});

test('origin, enclosing domains and destination obey the same live navigation grant', async () => {
  const fixture = createTopologyFixture();
  const { lease, ref } = await openLaboratory(fixture);
  const origin = ref('tab-intro');
  const intent = { direction: 'right', advance: true };
  let denied;
  const navigator = navigatorFor(fixture.registry, lease, lease.root, (r) => r.id !== denied);
  const focus = navigator.resolve(origin, intent);
  assert.equal(focus.path.at(-1).id, 'north-west');
  for (denied of ['tabs', 'tab-intro', lease.root.id]) {
    assert.equal(navigator.resolve(origin, intent).kind, 'stop');
    assert.equal(navigator.enter(ref('grid'), true, origin).kind, 'stop');
    assert.equal(navigator.current(focus), false);
  }
  denied = 'tab-intro';
  assert.equal(navigator.enter(ref('grid')).kind, 'focus'); // fresh request from eligible root
  denied = undefined;
  assert.equal(navigator.current(navigator.resolve(origin, intent)), true);
  lease.close({ discard: true });
});

test('view entry accepts an immediate constituent and refuses unrelated nominations', async () => {
  const fixture = createTopologyFixture();
  const { lease, ref } = await openLaboratory(fixture);
  const views = createViews((graph, root) => navigatorFor(fixture.registry, graph, root));
  let enter;
  const focused = [];
  views.register(composite.tabs, (p) => {
    enter = (child) => p.navigation.enter(child);
    p.mountChild('content', ref('tab-intro'), p.host);
  });
  views.register('core/text@1', (p) =>
    p.navigation.target({ focus: () => focused.push(p.ref.id) }),
  );
  // Give the caller a root wide enough to reach other Document descendants headlessly.
  views.register('core/document@1', (p) => p.mountChild('content', ref('tabs'), p.host));
  const dispose = views.mount(lease, lease.root, createSurfaceDouble());
  for (const id of ['north-west', 'sequence', 'tabs'])
    assert.throws(() => enter(ref(id)), /direct child/);
  assert.equal(enter(ref('tab-intro')), true);
  assert.deepEqual(focused, ['tab-intro']);
  dispose();
  lease.close({ discard: true });
});

for (const manualSource of [false, true])
  test(
    'same-parent role transfer retires the ' +
      (manualSource ? 'individually mounted' : 'listed') +
      ' source before mounting the new focus provider',
    async (t) => {
      const { JSDOM } = await import('jsdom');
      const fixture = createTopologyFixture();
      const from = 'draft';
      const to = 'ready';
      const list = fixture.registry.block(composite.container);
      const text = fixture.registry.block('core/text@1');
      fixture.registry.install({
        blocks: [
          {
            ...list,
            key: 'sample/board@1',
            capabilities: [...list.capabilities, 'sample.board'],
            roles: [
              ...list.roles,
              owned(from, 'sample.card', 'subject'),
              owned(to, 'sample.card', 'subject'),
            ],
            movableRoles: [from, to],
          },
          {
            ...text,
            key: 'sample/card@1',
            capabilities: [...text.capabilities, 'sample.card'],
            roles: [
              ...text.roles,
              owned(from, 'sample.board', 'object'),
              owned(to, 'sample.board', 'object'),
            ],
          },
        ],
      });
      const seed = laboratory('lab');
      seed.blocks.find((b) => b.id === 'sequence').type = 'sample/board@1';
      seed.blocks.find((b) => b.id === 'opening').type = 'sample/card@1';
      seed.relations.find((e) => e.object.id === 'opening').role = 'core/draft@1';
      const { lease, ref } = await openLaboratory(fixture, seed);
      const dom = new JSDOM();
      const host = dom.window.document.body;
      // Run the mounted host with the DOM realm's native event and abort types.
      const originalController = globalThis.AbortController;
      globalThis.AbortController = dom.window.AbortController;
      t.after(() => {
        globalThis.AbortController = originalController;
      });
      const views = createViews((graph, root) => navigatorFor(fixture.registry, graph, root));
      let enter;
      let editor;
      const events = [];
      views.register('sample/board@1', (p) => {
        enter = () => p.navigation.enter(ref('opening'));
        for (const role of [to, from]) {
          const lane = host.ownerDocument.createElement('section');
          lane.id = role;
          p.host.append(lane);
          if (manualSource && role === from) {
            let off;
            /** Mirror an independent source role into its lane. Its child disposer is held
             * only while the role still owns a mounted occurrence. */
            const sync = () => {
              const child = p.targets(role)[0];
              if (!child) {
                off?.();
                off = undefined;
              } else if (!off) off = p.mountChild(role, child, lane);
            };
            sync();
            p.onStructure(sync);
          } else p.children(role, lane);
        }
      });
      views.register('sample/card@1', (p) => {
        const role = p.host.parentElement.id;
        events.push('mount ' + role);
        editor = p.editor();
        p.navigation.target({ focus: () => events.push('focus ' + role) });
        p.onClose(() => events.push('release ' + role));
      });
      const dispose = views.mount(lease, ref('sequence'), host);
      try {
        for (const [kind, oldRole, newRole] of [
          ['move', from, to],
          ['undo', to, from],
          ['redo', from, to],
        ]) {
          const old = editor;
          events.length = 0;
          dispatchCommand(
            lease,
            kind,
            kind === 'move' ? { child: 'opening', parent: 'sequence', role: to, index: 0 } : {},
          );
          assert.deepEqual(events, ['release ' + oldRole, 'mount ' + newRole]);
          assert.throws(() => old.read(), /unmounted/);
          assert.equal(host.querySelector('[data-block="opening"]').parentElement.id, newRole);
          assert.equal(enter(), true);
          assert.equal(events.at(-1), 'focus ' + newRole);
        }
        assert.equal(lease.work().listenerFailures, 0);
      } finally {
        dispose();
        lease.close({ discard: true });
        dom.window.close();
      }
    },
  );

test('recursively nested Lists traverse in both directions and retain their tree across cold reconstruction', async () => {
  const fixture = createTopologyFixture();
  const { lease, ref, navigationOutcome } = await openLaboratory(fixture);
  const order = [
    'list-before',
    'bank-text',
    'reeds-text',
    'stem-text',
    'silt-text',
    'estuary-text',
    'list-after',
  ];
  for (let i = 1; i < order.length; i++) {
    assert.equal(navigationOutcome(order[i - 1], 'right'), order[i]);
    assert.equal(navigationOutcome(order[i], 'left'), order[i - 1]);
  }
  assert.equal(navigationOutcome('right-b', 'right'), 'gloss-text');
  assert.equal(navigationOutcome('gloss-text', 'right'), 'shell-text');
  assert.equal(navigationOutcome('shell-text', 'right'), 'stop');
  assert.equal(navigationOutcome('shell-text', 'left'), 'gloss-text');
  dispatchCommand(lease, 'replace', { start: 0, end: 0, text: 'Pressed ' }, ref('stem-text'));
  await lease.save();
  lease.close();
  const coldEnv = createTopologyFixture(undefined, fixture.storage);
  const cold = await coldEnv.resolver.open('lab.ink');
  const navigator = navigatorFor(coldEnv.registry, cold, cold.root);
  const result = navigator.resolve(ref('reeds-text'), { direction: 'right', advance: true });
  assert.deepEqual(
    result.path.map((r) => r.id),
    [cold.root.id, 'itinerary', 'bank', 'features', 'reeds', 'samples', 'stem', 'stem-text'],
  );
  assert.deepEqual(cold.targets(ref('features'), 'items'), [ref('reeds'), ref('silt')]);
  assert.equal(cold.editor(ref('stem-text')).read(), 'Pressed Stem sample');
  cold.close();
});

test('I3 enters a directly editable host at its own caret and delegates its boundary to its parent', async () => {
  const fixture = createTopologyFixture();
  const seed = laboratory('lab');
  const item = fixture.registry.block('example/list-item@1');
  fixture.registry.install({
    blocks: [
      {
        ...item,
        key: 'probe/editable-item@1',
        capabilities: [...item.capabilities, 'standoff.text'],
      },
    ],
  });
  const bank = seed.blocks.find((b) => b.id === 'bank');
  bank.type = 'probe/editable-item@1';
  bank.data.text = 'Own caret';
  const { lease, navigator, ref, navigationOutcome } = await openLaboratory(fixture, seed);
  assert.equal(lease.editor(ref('bank')).read(), 'Own caret');
  assert.equal(navigator.enter(ref('bank'), false).path.at(-1).id, 'bank');
  assert.equal(navigationOutcome('bank', 'right'), 'estuary-text');
  lease.close({ discard: true });
});
