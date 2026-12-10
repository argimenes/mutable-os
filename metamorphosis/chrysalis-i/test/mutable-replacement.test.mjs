/** Exercise the browser transport and its real storage clients. A loopback responder
 * runs the production Cabinet file service to completion before interrupting an HTTP
 * acknowledgement. The independent oracle reads the actual file in a private folder.
 *
 * Glossary
 * [Checkpoint](../../ontology/glossary.md#term-checkpoint) — The content identity captured for one manual Save.
 * [Read-back](../../ontology/glossary.md#term-read-back) — A fresh read of the pinned filename after uncertain replacement.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — The temporary directory selected by this Desktop client.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { createCabinetPersistence } from '../mutable/cabinet-persistence.mts';
import { createDesktopFileService } from '../mutable/cabinet-service.mjs';
import { connectDesktop } from '../mutable/transport.mjs';

/** Install only the browser globals connectDesktop uses. Node's real fetch reads the
 * response stream over loopback. Restore the embedding when this scenario finishes. */
function installTestBrowser(t, origin) {
  const networkFetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (url, init) => networkFetch(origin + url, init));
  for (const [key, value] of Object.entries({
    location: { hash: '#fixture' },
    sessionStorage: { setItem() {} },
    addEventListener() {},
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
}

/** Open a fresh loopback host and Cabinet. Faults target one reply after the production
 * service completes its operation. Recorded reads and writes expose extra work and retries. */
async function openTestCabinet(t) {
  const folder = await mkdtemp(path.join(tmpdir(), 'mutable-save-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const files = createDesktopFileService([{ kind: 'folder', location: folder }]);
  const operations = [];
  // Capture exactly what crossed the request boundary. A canonical JSON file can
  // already end in a newline, so absolute whitespace is an unreliable competitor oracle.
  const replacementImages = new Map();
  const interruptions = [];
  const server = http.createServer(async (req, res) => {
    if (req.url === '/session') return res.end('loopback-session\n');
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks));
    operations.push([body.op, body.key]);
    if (body.op === 'replace') replacementImages.set(body.key, body.bytes);
    try {
      const reply = await files(body);
      const next = interruptions[0];
      if (next && next.op === body.op && next.key === body.key) {
        interruptions.shift();
        if (next.compete) await writeFile(path.join(folder, body.key), body.bytes + '\n');
        if (next.incompleteObject) return res.end('{"token":"unverified"}');
        if (next.missingReadToken) return res.end(JSON.stringify({ bytes: reply.bytes }));
        // Close a real socket after part of the advertised successful response body.
        res.writeHead(200, { 'Content-Length': 512, Connection: 'close' });
        return res.end('{"token":');
      }
      res.end(JSON.stringify(reply));
    } catch (error) {
      res.writeHead(error.code === 'conflict' ? 409 : 400);
      res.end(JSON.stringify({ error: error.message, code: error.code }));
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });
  installTestBrowser(t, 'http://127.0.0.1:' + server.address().port);
  const transport = await connectDesktop();
  const [choice] = await transport.call('choices');
  const persistence = createCabinetPersistence(transport, mediaServices(), () => {}, () => {});
  const cabinet = await persistence.prepare(choice.id, 'initialise');
  persistence.use(cabinet);
  return { folder, operations, replacementImages, interruptions, persistence, cabinet };
}

for (const mode of ['truncated', 'incomplete object', 'competing']) {
  test('Resource Save checks installed bytes after ' + mode + ' replacement reply', async (t) => {
    const { cabinet, interruptions, operations, replacementImages, folder } = await openTestCabinet(t);
    const key = 'paper.ink';
    const lease = await cabinet.resolver.create(key, { text: 'captured text' });
    const dirty = [];
    lease.subscribeOwner('dirty', (state) => dirty.push(state.dirty));
    interruptions.push({
      op: 'replace',
      key,
      compete: mode === 'competing',
      incompleteObject: mode === 'incomplete object',
    });
    operations.length = 0;
    if (mode === 'competing') {
      await assert.rejects(lease.save(), { code: 'conflict' });
      assert.deepEqual(dirty, []);
      assert.equal(lease.dirty, true);
      assert.equal(lease.stored, false);
    } else {
      const receipt = await lease.save();
      assert.equal(receipt.revision, lease.revision);
      assert.equal(receipt.durability, 'verified-content');
      assert.deepEqual(dirty, [false]);
      assert.equal(lease.stored, true);
    }
    assert.deepEqual(operations, [['replace', key], ['read', key]]);
    const installed = await readFile(path.join(folder, key), 'utf8');
    assert.equal(JSON.parse(installed).owner, lease.owner);
    assert.equal(JSON.parse(installed).blocks[1].data.text, 'captured text');
    assert.equal(installed, replacementImages.get(key) + (mode === 'competing' ? '\n' : ''));
    lease.close({ discard: true });
  });
}

test('uncertain read-back retains the old Resource checkpoint until a later explicit Save', async (t) => {
  const { cabinet, interruptions, operations, folder } = await openTestCabinet(t);
  const key = 'capture.ink';
  const lease = await cabinet.resolver.create(key, { text: 'old' });
  interruptions.push({ op: 'replace', key }, { op: 'read', key });
  operations.length = 0;
  await assert.rejects(lease.save(), { code: 'uncertain' });
  assert.equal(lease.dirty, true);
  const pending = JSON.parse(await readFile(path.join(folder, key), 'utf8'));
  assert.equal(pending.owner, lease.owner);
  assert.equal(pending.blocks[1].data.text, 'old');
  assert.deepEqual(operations, [['replace', key], ['read', key]]);

  operations.length = 0;
  const editor = lease.editor(lease.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 3, text: 'new' }, lease.revision);
  assert.deepEqual(operations, []);
  const dirty = [];
  lease.subscribeOwner('dirty', (state) => dirty.push(state.dirty));
  const receipt = await lease.save();
  assert.deepEqual(operations, [['read', key], ['replace', key]]);
  assert.equal(receipt.durability, 'file-and-directory-sync');
  assert.equal(receipt.revision, lease.revision);
  assert.deepEqual(dirty, [false]);
  assert.equal(JSON.parse(await readFile(path.join(folder, key), 'utf8')).blocks[1].data.text, 'new');
  lease.close();
});

test('intact replacement and authoritative refusal each require one request', async (t) => {
  const { cabinet, operations, folder } = await openTestCabinet(t);
  const key = 'normal.ink';
  const lease = await cabinet.resolver.create(key, { text: 'old' });
  operations.length = 0;
  assert.equal((await lease.save()).durability, 'file-and-directory-sync');
  assert.deepEqual(operations, [['replace', key]]);
  const competingImage = (await readFile(path.join(folder, key), 'utf8')) + '\n';
  await writeFile(path.join(folder, key), competingImage);
  lease.editor(lease.first).dispatch({ kind: 'replace', start: 0, end: 3, text: 'new' }, lease.revision);
  operations.length = 0;
  await assert.rejects(lease.save(), { code: 'conflict' });
  assert.deepEqual(operations, [['replace', key]]);
  assert.equal(lease.dirty, true);
  assert.equal(await readFile(path.join(folder, key), 'utf8'), competingImage);
  lease.close({ discard: true });
});

test('arrangement retry verifies its previous generation before publishing a new layout', async (t) => {
  const { persistence, operations, interruptions, folder } = await openTestCabinet(t);
  const key = 'desktop.json';
  interruptions.push({ op: 'system-write', key }, { op: 'system-read', key });
  const save = (image) => persistence.saveArrangement(() => image);
  operations.length = 0;
  await assert.rejects(save({ windows: [] }), { code: 'uncertain' });
  assert.deepEqual(operations, [
    ['system-write', 'workspace.json'],
    ['system-write', key],
    ['system-read', key],
  ]);
  const inspect = async () => JSON.parse(await readFile(path.join(folder, '.mutable', key), 'utf8'));
  assert.deepEqual(await inspect(), { windows: [] });
  operations.length = 0;
  await save({ windows: ['new generation'] });
  assert.deepEqual(operations, [
    ['system-write', 'workspace.json'],
    ['system-read', key],
    ['system-write', key],
  ]);
  assert.deepEqual(await inspect(), { windows: ['new generation'] });
});

test('an incomplete Workspace read-back cannot authorise the subsequent Desktop write', async (t) => {
  const { persistence, operations, interruptions, folder } = await openTestCabinet(t);
  const key = 'workspace.json';
  interruptions.push({ op: 'system-write', key }, { op: 'system-read', key, missingReadToken: true });
  operations.length = 0;
  await assert.rejects(persistence.saveArrangement(() => ({ windows: [] })), { code: 'uncertain' });
  assert.deepEqual(operations, [['system-write', key], ['system-read', key]]);
  await assert.rejects(readFile(path.join(folder, '.mutable', 'desktop.json')), { code: 'ENOENT' });
  operations.length = 0;
  await persistence.saveArrangement(() => ({ windows: [] }));
  assert.deepEqual(operations, [
    ['system-read', key],
    ['system-write', key],
    ['system-write', 'desktop.json'],
  ]);
});
