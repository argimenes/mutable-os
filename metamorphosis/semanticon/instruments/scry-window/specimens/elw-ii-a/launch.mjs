/** Launch one actual stock local Desktop with a fresh disposable Refinement A Cabinet.
 * Own the child host and its private settings directory; the user's existing
 * Cabinet and default configuration are never offered. The worktree's existing
 * stock build imports local source and leaves its bundle in an ignored asset slot.
 * Glossary: [Cabinet](../../../../../ontology/glossary.md#concept-cabinet);
 * [Session token](../../../../../ontology/glossary.md#term-session-token).
 */
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { seedRefinementCabinet } from './seed.mjs';

const hostEntry = fileURLToPath(new URL('../../../../../chrysalis-i/mutable/server.mjs', import.meta.url));

/** Build and start the same actual local host for both stock and candidate
 * observations. Return the acknowledged launch URL, actual fixture identities,
 * the disposable scratch path and a stop operation. No prior directory is reused.
 */
export async function startDisposableRefinement() {
  await import('../../../../../chrysalis-i/mutable/build.mjs');
  const scratch = await mkdtemp(join(tmpdir(), 'elw-ii-a-'));
  const fixture = await seedRefinementCabinet(scratch);
  const server = spawn(process.execPath, ['--experimental-strip-types', hostEntry, '--cabinet', fixture.cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: join(scratch, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const output = createInterface({ input: server.stdout });
  let url;
  try {
    const [line] = await Promise.race([
      once(output, 'line'),
      once(server, 'exit').then(([code]) => { throw Error('Disposable host exited before launch: ' + code); }),
    ]);
    url = line.match(/http:\/\/127\.0\.0\.1:\d+\/#[a-z0-9-]+/i)?.[0];
    if (!url) throw Error('Disposable host did not return a launch URL.');
  } catch (error) {
    server.kill();
    throw error;
  } finally {
    output.close();
  }
  return {
    scratch, fixture, server, url,
    async stop() {
      if (server.exitCode !== null || server.signalCode !== null) return;
      const done = once(server, 'exit');
      server.kill();
      await done;
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const play = await startDisposableRefinement();
  console.log('Disposable fixture:', play.scratch);
  console.log('Open in Chrome:', play.url);
  // The private scratch directory remains available for inspection of manual Save.
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => void play.stop());
  play.server.on('exit', code => { process.exitCode = code ?? 0; });
}
