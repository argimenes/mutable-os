/** Three native, headless resident Echo witnesses. Workspaces have real resource
 * routes and zero Window placements. All bytes stay in disposable memory.
 *
 * Glossary
 * [Originator](../../ontology/glossary.md#term-originator) — Authored source Block followed by Echoes.
 * [Echo](../../ontology/glossary.md#term-echo) — Live dependent connection with scoped access.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Boundary counted from the beginning of the source Text.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createResolver, memoryStorage, openWorkspace, commandKey } from '@metamorphosis/chrysalis-i1/application';
import { types } from '@metamorphosis/chrysalis-i1/foundation';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { insertBlockBinding } from '../extensions/block-binding.mts';

const participant = { id: 'headless', definition: 'sample/headless@1' };
const cabinetScope = 'one-local-cabinet';

/** Open a genuine Workspace and resolver. Explicit Save precedes native route admission. */
async function setup(t, shared = {}) {
  const { storage = memoryStorage(), services = mediaServices(), authorize } = shared;
  const resolver = createResolver({ ...services, storage, authorize });
  const workspace = await openWorkspace(storage, 'workspace.json', { registry: services.registry });
  const lifetime = new AbortController();
  t.after(() => lifetime.abort());
  async function createParticipant(key) {
    const lease = await resolver.create(key, { text: 'abcd', actor: key });
    t.after(() => lease.close({ discard: true }));
    await lease.save();
    return { lease, route: workspace.addResourceRoute(participant, lease) };
  }
  return { resolver, workspace, lifetime, createParticipant, storage, services };
}

/** Insert the real receiving structural record through native assembly. */
function placeBinding(receiver, target, id) {
  const { lease } = receiver;
  lease.dispatch(lease.root, insertBlockBinding, {
    id, source: { scope: cabinetScope, owner: target.owner, block: target.id },
  }, { epoch: lease.epoch, revision: lease.revision });
  return { owner: lease.owner, id };
}
const bold = { kind: 'createProperty', type: types.bold, value: true,
  anchor: { kind: 'range', start: 1, end: 3 } };
const edit = { kind: 'replace', start: 0, end: 0, text: 'X' };

test('headless same-Document Echoes follow native initial state, text, Standoff and source replay', async t => {
  const f = await setup(t);
  const source = await f.createParticipant('source.ink');
  const gateway = f.workspace.createTransclusionGateway(f.resolver, { lifetime: f.lifetime.signal, cabinetScope });
  const target = source.lease.first;
  const binding = placeBinding(source, target, 'echo-binding');
  assert.throws(() => placeBinding(source, binding, 'nested-echo'), /Text Originator/);
  const issuing = gateway.offerOriginator({ source, target });
  t.after(() => issuing.close());
  source.lease.semantics.dispatch({
    kind: 'createProperty', type: types.bold, value: true, owner: { kind: 'block', block: target.id },
    segments: [{ block: target.id, anchor: bold.anchor }],
  }, source.lease.revision);
  const first = gateway.connectEcho(issuing.offer, { receiver: source, binding });
  const second = gateway.connectEcho(issuing.offer, { receiver: source });
  assert.notEqual(first.id, second.id);
  assert.deepEqual(first.binding, binding);
  assert.equal(first.permission, 'read-write');
  assert.equal(f.workspace.windows.length, 0);
  const firstRevisions = [], secondRevisions = [];
  const { initial } = first.observe(delta => firstRevisions.push(delta.revision));
  second.observe(delta => secondRevisions.push(delta.revision));
  assert.equal(initial.text, 'abcd');
  assert.equal(initial.revision, source.lease.revision);
  assert.deepEqual(initial.standoff[0].segment.anchor, bold.anchor);

  const beforeWork = source.lease.work();
  first.dispatch(edit, initial.revision);
  const deliveredWork = source.lease.work();
  assert.equal(deliveredWork.textReads, beforeWork.textReads);
  assert.equal(deliveredWork.markReads, beforeWork.markReads);
  const editor = source.lease.editor(target);
  assert.equal(editor.read(), 'Xabcd');
  editor.dispatch({ kind: 'undo' }, editor.revision);
  assert.equal(second.read(), 'abcd');
  editor.dispatch({ kind: 'redo' }, editor.revision);
  assert.equal(second.read(), 'Xabcd');
  assert.deepEqual(firstRevisions, secondRevisions);
  assert.equal(firstRevisions.length, 3);
  assert.deepEqual(second.queryStandoff({ kind: 'block' })[0].segment.anchor, { kind: 'range', start: 2, end: 4 });

  first.close();
  editor.dispatch({ ...edit, text: 'Y' }, editor.revision);
  assert.equal(second.read(), 'YXabcd');
  assert.equal(secondRevisions.length, 4);
  assert.equal(firstRevisions.length, 3);
  assert.throws(() => first.read(), /retired|closed|expired/i);
});

test('resident cross-Document Echo edits and Standoff belong only to the Originator writer', async t => {
  const f = await setup(t);
  const receiver = await f.createParticipant('receiver.ink');
  const source = await f.createParticipant('source.ink');
  const gateway = f.workspace.createTransclusionGateway(f.resolver, { lifetime: f.lifetime.signal, cabinetScope });
  const target = source.lease.first;
  const binding = placeBinding(receiver, target, 'bound');
  await receiver.lease.save();
  const receiverRevision = receiver.lease.revision;
  const before = await f.storage.read(receiver.lease.key);
  const issuing = gateway.offerOriginator({ source, target });
  const echo = gateway.connectEcho(issuing.offer, { receiver, binding });
  const peer = gateway.connectEcho(issuing.offer, { receiver: source });
  const changes = [];
  const { initial } = echo.observe(delta => changes.push(delta));
  const textReceipt = echo.dispatch(edit, initial.revision);
  assert.equal(source.lease.revision, initial.revision + 1);
  assert.equal(textReceipt.revision, source.lease.revision);
  assert.equal(changes.length, 1);
  assert.equal(changes[0].target.owner, source.lease.owner);
  assert.equal(peer.read(), 'Xabcd');
  const markReceipt = echo.dispatch(bold, source.lease.revision);
  assert.ok(markReceipt.property);
  assert.equal(changes.length, 2);
  assert.equal(peer.queryStandoff({ kind: 'block' })[0].header.id, markReceipt.property);
  assert.equal(receiver.lease.revision, receiverRevision);
  assert.equal(receiver.lease.dirty, false);
  assert.equal(source.lease.dirty, true);
  assert.equal((await f.storage.read(receiver.lease.key)).bytes, before.bytes);
  const savedBinding = JSON.parse(before.bytes).blocks.find(block => block.id === binding.id);
  assert.deepEqual(Object.keys(savedBinding.data).sort(), ['block', 'owner', 'scope']);
  source.lease.dispatch(source.lease.root, commandKey('undo'), {},
    { epoch: source.lease.epoch, revision: source.lease.revision });
  assert.deepEqual(echo.queryStandoff({ kind: 'block' }), []);
  assert.equal(echo.read(), 'Xabcd');
});

test('source policy can refuse, downgrade and retire an Echo without reviving its old epoch', async t => {
  let permitted = true;
  const f = await setup(t, { authorize: ({ actor, action }) => actor !== 'source.ink' || action !== 'edit' || permitted });
  const receiver = await f.createParticipant('receiver.ink');
  const source = await f.createParticipant('source.ink');
  const target = source.lease.first;
  const gateway = f.workspace.createTransclusionGateway(f.resolver, { lifetime: f.lifetime.signal, cabinetScope });
  const issuing = gateway.offerOriginator({
    source, target, allow(intent) {
      if (intent.kind === 'replace' && intent.text === 'withdraw') issuing.downgrade();
      return intent.kind !== 'replace' || intent.text !== 'refused';
    },
  });
  const echo = gateway.connectEcho(issuing.offer, { receiver });
  const revisions = [];
  echo.observe(delta => revisions.push(delta.revision));
  const base = source.lease.revision;
  assert.throws(() => echo.dispatch({ ...edit, text: 'refused' }, base), /refused|permission/i);
  assert.throws(() => echo.dispatch(edit, base + 1), /revision/i);
  permitted = false;
  assert.throws(() => echo.dispatch(edit, base), /read.only|forbidden|authority/i);
  permitted = true;
  const second = gateway.connectEcho(issuing.offer, { receiver });
  assert.equal(second.permission, 'read-write');
  assert.throws(() => second.dispatch({ ...edit, text: 'withdraw' }, base), /read.only/i);
  assert.equal(second.permission, 'read-only');
  assert.equal(echo.permission, 'read-only');
  source.lease.editor(target).dispatch(edit, base);
  assert.deepEqual(revisions, [base + 1]);
  assert.equal(echo.read(), 'Xabcd');
  assert.equal(receiver.lease.dirty, false);

  const foreign = await openWorkspace(f.storage, 'other-workspace.json', { registry: f.services.registry });
  const foreignGateway = foreign.createTransclusionGateway(f.resolver, { lifetime: f.lifetime.signal, cabinetScope });
  const foreignReceiver = { lease: receiver.lease, route: foreign.addResourceRoute(participant, receiver.lease) };
  assert.throws(() => gateway.connectEcho(issuing.offer, { receiver: foreignReceiver }), /Workspace|route/i);
  assert.throws(() => foreignGateway.connectEcho(issuing.offer, { receiver: foreignReceiver }), /Workspace|offer/i);
  const oldEpoch = source.lease.epoch;
  source.lease.close({ discard: true });
  assert.equal(echo.signal.aborted, true);
  const reopened = await f.resolver.open('source.ink');
  t.after(() => reopened.close({ discard: true }));
  assert.notEqual(reopened.epoch, oldEpoch);
  assert.throws(() => echo.dispatch(edit, reopened.revision), /retired|closed|expired/i);
  assert.throws(() => gateway.connectEcho(issuing.offer, { receiver }), /retired|closed|expired/i);
  assert.equal(reopened.editor(target).read(), 'abcd');
});
