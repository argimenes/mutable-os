/** Verify that cancellation reaches the native writer through the shipping HTTP
 * handler. A disposable subprocess pauses its real filesystem before installation.
 * Glossary. [Adoption](../../../ontology/glossary.md#concept-adoption) is exclusive verified publication into a selected Cabinet.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { test } from 'node:test';
import { newDocument } from '@metamorphosis/chrysalis-i1/application';

/** This test-only launcher reports a real response close and the existing
 * journal cleanup over IPC. It leaves the production check and writes intact. */
const trace = `
import fs from 'node:fs/promises';
import path from 'node:path';
import { ServerResponse } from 'node:http';
import { syncBuiltinESMExports } from 'node:module';
let paused = false;
const open = fs.open;
const remove = fs.rm;
const emit = ServerResponse.prototype.emit;
const release = Promise.withResolvers();
process.once('message', release.resolve);
fs.open = async function (key, ...options) {
  if (path.basename(key).startsWith('.chrysalis-')) {
    paused = true;
    process.send('before installation');
    await release.promise;
  }
  return open(key, ...options);
};
fs.rm = async function (key, ...options) {
  const result = await remove(key, ...options);
  if (path.basename(key).startsWith('adoption-')) process.send('journal removed');
  return result;
};
ServerResponse.prototype.emit = function (event, ...args) {
  if (paused && event === 'close' && !this.writableFinished && this.req.url === '/file')
    process.send('request closed');
  return emit.call(this, event, ...args);
};
syncBuiltinESMExports();
`;

test('DocumentGateway.AdoptionRetirementAcrossCommit observes real HTTP cancellation before install', { timeout: 15000 }, async t => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-iii-b-http-'));
  const cabinet = path.join(home, 'Cabinet'), original = path.join(home, 'Original.ink');
  const script = path.join(home, 'trace.mjs');
  const image = JSON.stringify(newDocument('original', 'An external Document'));
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await fs.writeFile(original, image);
  await fs.writeFile(script, trace);
  const worker = spawn(process.execPath, ['--experimental-strip-types', '--import', script,
    fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url)),
    '--cabinet', cabinet, '--external', original], {
    stdio: ['ignore', 'pipe', 'ignore', 'ipc'],
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(home, 'settings') },
  });
  let stream;
  t.after(async () => {
    await stream?.cancel();
    if (worker.exitCode === null && worker.signalCode === null) {
      const exited = once(worker, 'exit');
      worker.kill();
      await exited;
    }
    await fs.rm(home, { recursive: true, force: true });
  });
  const signals = new Map(['before installation', 'request closed', 'journal removed']
    .map(name => [name, Promise.withResolvers()]));
  worker.on('message', name => signals.get(name)?.resolve());
  const output = createInterface({ input: worker.stdout });
  const [line] = await once(output, 'line');
  output.close();
  const base = new URL(line.match(/http:\/\/127\.0\.0\.1:\d+\/#\S+/)[0]);
  const headers = { 'x-launch': base.hash.slice(1), 'Content-Type': 'application/json' };
  const session = await fetch(new URL('/session', base), { method: 'POST', headers });
  assert.equal(session.status, 200);
  stream = session.body.getReader();
  const decoder = new TextDecoder();
  let grant = '';
  while (!grant.includes('\n')) {
    const piece = await stream.read();
    assert.equal(piece.done, false);
    grant += decoder.decode(piece.value, { stream: true });
  }
  headers['x-session'] = grant.split('\n')[0];
  const send = (body, signal) => fetch(new URL('/file', base), {
    method: 'POST', headers, body: JSON.stringify(body), signal,
  });
  const [cabinetChoice, sourceChoice] = await (await send({ op: 'choices' })).json();
  const root = await (await send({ op: 'activate', choice: cabinetChoice.id, mode: 'open' })).json();
  const source = await (await send({ op: 'external', choice: sourceChoice.id })).json();
  const lifetime = new AbortController();
  const pending = assert.rejects(send({
    op: 'adopt', root: root.id, source: source.source, key: 'Adopted.ink', bytes: image, assets: [],
  }, lifetime.signal), { name: 'AbortError' });
  await signals.get('before installation').promise;
  lifetime.abort();
  await pending;
  await signals.get('request closed').promise;
  worker.send('resume');
  await signals.get('journal removed').promise;
  await assert.rejects(fs.stat(path.join(cabinet, 'Adopted.ink')), { code: 'ENOENT' });
  assert.equal(await fs.readFile(original, 'utf8'), image);
});
