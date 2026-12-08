import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const script = fileURLToPath(new URL('../host/server.mjs', import.meta.url));

test('a repeat launch discovers the live writer and checks its Workspace', async (t) => {
  const folder = await mkdtemp(path.join(tmpdir(), 'chrysalis-launch-'));
  const env = { ...process.env, CHRYSALIS_PORT: '0', CHRYSALIS_WORKSPACE: 'one.ink' };
  const host = spawn(process.execPath, [script, folder], {
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(async () => {
    if (host.exitCode === null && host.signalCode === null) {
      const stopped = once(host, 'exit');
      host.kill();
      await stopped;
    }
    await rm(folder, { recursive: true, force: true });
  });
  const [line] = await Promise.race([
    once(host.stdout, 'data'),
    once(host, 'exit').then(() => {
      throw Error('Host exited before startup');
    }),
  ]);
  const url = String(line).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  const args = [script, await realpath(folder)];
  const again = await run(process.execPath, args, { env, timeout: 6000 });
  assert(again.stdout.includes('already running'));
  assert(again.stdout.includes(url));
  await assert.rejects(
    run(process.execPath, args, {
      env: { ...env, CHRYSALIS_WORKSPACE: 'two.ink' },
      timeout: 6000,
    }),
    (e) =>
      e.code === 1 &&
      e.stderr.includes('one.ink') &&
      e.stderr.includes('two.ink') &&
      e.stderr.includes(url),
  );
  assert.equal((await (await fetch(url + '/config')).json()).workspace, 'one.ink');
});
