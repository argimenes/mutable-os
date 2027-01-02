/** Q1. One serial Profile lifecycle with real owned bytes and controlled
 * acknowledgement outcomes. The original is a read-only repository fixture.
 * Glossary. [Profile](../../ontology/glossary.md#concept-user-profile) owns
 * the descriptor. A reader holds an admitted byte interval through retirement. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { createLocalIdentity } from '../host/local-identity.mjs';
import { createProfileMedia } from '../host/profile-media.mjs';
import { createDesktopBackground, submitBackground } from '../mutable/desktop-background.mjs';

test('Q1 · only an acknowledged explicit copy survives a fresh Profile owner', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'background-'));
  const original = new URL('../../../src/assets/hosted/backgrounds/images/clouds.jpg', import.meta.url);
  const bytes = await readFile(original);
  const folder = join(root, 'profile-backgrounds-v1');
  const entries = () => readdir(folder);
  let stored; // Actual durable settings image, including an installed but unacknowledged write.
  let writes = 0; // Cumulative successful installs, including a lost reply.
  let outcome = 'ack';
  const storage = {
    read: async () => stored,
    async replace(key, token, data, check) {
      assert.equal(key, 'profiles.json');
      assert.equal(token, stored?.token ?? null);
      check();
      if (outcome === 'refuse') throw Error('refused');
      stored = { bytes: data, token: String(++writes) };
      if (outcome === 'lost') {
        outcome = 'ack';
        throw Object.assign(Error('ack lost'), { code: 'uncertain' });
      }
      return stored;
    },
  };
  const connect = () => createLocalIdentity(storage, createProfileMedia(root));
  let host = await connect();
  let second;
  t.after(async () => {
    await host.close();
    await second?.close();
    await rm(root, { recursive: true, force: true });
  });
  assert.equal(typeof host.stageBackground, 'function');
  const identity = await host.request({ op: 'identity-create', name: 'Studio', actorName: 'Author' });
  const profileId = identity.profiles[0].id;
  const select = (id) => host.request({ op: 'identity-select', profileId: id });
  const first = await select(profileId);
  const hint = { version: 1, kind: 'image', source: 'file', value: 'sky.jpg', fit: 'cover' };
  const interval = (state) => ({ profileId, expectedParticipation: state.participation });
  const patch = (background) => ({ op: 'identity-update', ...interval(host.read()), background });
  const input = () => ({ ...interval(host.read()), ...hint, requestId: randomUUID(), size: bytes.length });
  const stage = (request = input()) => host.stageBackground(request, [bytes.subarray(0, 4), bytes.subarray(4)]);
  const temporary = await host.request(patch(hint));
  assert.deepEqual(temporary.background, hint);
  await assert.rejects(entries(), { code: 'ENOENT' });
  const obsolete = input();
  await select(null);
  await select(profileId);
  assert.notEqual(host.read().participation, first.participation);
  await assert.rejects(stage(obsolete), /Profile/);
  const kept = await stage();
  assert.equal(host.read().mediaRoute, undefined);
  await host.request(patch(kept));
  assert.deepEqual(await readFile(join(folder, kept.id + '.media')), bytes);
  await host.close();
  host = await connect();
  assert.deepEqual(host.read().background, kept);
  const reader = host.read().mediaRoute;
  assert.ok(reader);
  const cancelled = input();
  await stage(cancelled);
  await host.request({ op: 'identity-discard-background', requestId: cancelled.requestId });
  await assert.rejects(stage({ ...input(), size: bytes.length + 1 }));
  const refused = await stage();
  outcome = 'refuse';
  await assert.rejects(host.request(patch(refused)), /refused/);
  assert.equal(host.read().mediaRoute, reader);
  assert.deepEqual(await entries(), [kept.id + '.media']);
  await assert.rejects(host.request(patch(refused)), /again/);
  console.log(
    'Temporary hint, stale interval, split upload, reopening, cancel, incomplete body, refusal and forged reuse checked',
  );

  // A second owner holds a live read through the first owner's replacement.
  second = await connect();
  const headers = { 'sec-fetch-dest': 'image', 'sec-fetch-site': 'same-origin', range: 'bytes=3-25' };
  const response = new Writable({
    write(chunk, encoding, done) {
      received.push(chunk);
      done();
    },
  });
  const received = []; // Only the requested 23 bytes.
  response.setHeader = () => {};
  response.writeHead = (code) => assert.equal(code, 206);
  assert.ok(!(await host.deliverBackground({ url: reader + 'x', headers }, response)));
  const replacement = await stage();
  outcome = 'lost';
  const transport = {
    async call(op, body) {
      const result = await host.request({ ...body, op });
      if (op === 'identity-update') throw Object.assign(Error(), { code: 'uncertain' });
      return result;
    },
  };
  const receipt = await submitBackground(transport, patch(replacement));
  assert.deepEqual(receipt.background, replacement);
  assert.deepEqual(await entries(), [replacement.id + '.media']);
  assert.ok(!(await host.deliverBackground({ url: reader, headers }, response)));
  assert.ok(await second.deliverBackground({ url: second.read().mediaRoute, headers }, response));
  assert.deepEqual(Buffer.concat(received), bytes.subarray(3, 26));
  await second.close();
  const orphan = randomUUID() + '.media';
  await writeFile(join(folder, orphan), bytes);
  await writeFile(join(folder, 'unowned.txt'), 'preserve');
  await host.close();
  host = await connect();
  assert.deepEqual((await entries()).sort(), [replacement.id + '.media', 'unowned.txt'].sort());
  const work = writes;
  let loads = 0; // Cumulative decoder preparations on this mount only.
  const desktop = createDesktopBackground({
    render() {},
    prepare() {
      loads++;
      return { ready: Promise.resolve(), show() {}, release() {} };
    },
  });
  await desktop.selectProfile({
    background: host.read().background,
    mediaRoute: () => host.read().mediaRoute,
    save: (choice) => host.request(patch(choice)),
  });
  desktop.suspend(false);
  assert.equal(loads, 1);
  assert.equal(writes, work);
  assert.equal(await desktop.remove(), true);
  assert.equal(host.read().mediaRoute, undefined);
  assert.deepEqual(await entries(), ['unowned.txt']);
  assert.deepEqual(await readFile(original), bytes);
  desktop.dispose();
  console.log(
    'Lost storage and transport receipts, scoped 206, live peer, revoked route, orphan recovery, single restore, removal and unchanged original checked',
  );
});
