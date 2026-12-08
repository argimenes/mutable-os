/** Launch the folder-backed host as a child process, then invoke the same executable for
 * the same canonical folder. The live writer’s URL and Workspace are the reference state.
 * A mismatched Workspace must explain the conflict while leaving the original writer
 * reachable. */

/**
 * Glossary
 * Writer — The running host process holding the folder’s write authority.
 * Workspace — The named layout file requested for that folder.
 * Canonical folder — The physical path after resolving aliases or symbolic links.
 * Ephemeral port — A local port allocated by the OS for this launch.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const launchAgain = promisify(execFile);
const serverScript = fileURLToPath(new URL('../host/server.mjs', import.meta.url));

test('a repeat launch discovers the live writer and checks its Workspace', async (t) => {
  const folder = await mkdtemp(path.join(tmpdir(), 'chrysalis-launch-'));
  const env = { ...process.env, CHRYSALIS_PORT: '0', CHRYSALIS_WORKSPACE: 'one.ink' };
  const writerProcess = spawn(process.execPath, [serverScript, folder], {
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  /** Own the process and temporary folder for this test. Wait for exit before deleting
   * storage so teardown cannot race the live server. */
  t.after(async () => {
    if (writerProcess.exitCode === null && writerProcess.signalCode === null) {
      const stopped = once(writerProcess, 'exit');
      writerProcess.kill();
      await stopped;
    }
    await rm(folder, { recursive: true, force: true });
  });
  /** Race readiness against premature process exit so a startup failure is reported at
   * acquisition instead of hanging on the next launch. */
  const [line] = await Promise.race([
    once(writerProcess.stdout, 'data'),
    once(writerProcess, 'exit').then(() => {
      throw Error('Host exited before startup');
    }),
  ]);
  const url = String(line).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  const repeatArguments = [serverScript, await realpath(folder)];
  const sameWorkspaceLaunch = await launchAgain(process.execPath, repeatArguments, {
    env,
    timeout: 6000,
  });
  assert(sameWorkspaceLaunch.stdout.includes('already running'));
  assert(sameWorkspaceLaunch.stdout.includes(url));
  await assert.rejects(
    launchAgain(process.execPath, repeatArguments, {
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
