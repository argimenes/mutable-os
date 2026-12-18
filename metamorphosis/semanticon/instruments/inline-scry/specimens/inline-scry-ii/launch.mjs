/** Launch one fresh disposable Cabinet and the actual existing loopback
 * Mutable host. Never accept an existing user directory or reset a Cabinet
 * in place. Keep the seeded files available for explicit Save inspection.
 * Glossary: ../../../../../ontology/glossary.md#concept-cabinet; #term-binding.
 */
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { seedDisposableCabinet } from './seed.mjs';
await import('./build.mjs');
const scratch=await mkdtemp(join(tmpdir(),'inline-scry-ii-'));
const fixture=await seedDisposableCabinet(scratch);
console.log('Disposable fixture:',scratch);
const entry=fileURLToPath(new URL('../../../../../chrysalis-i/mutable/server.mjs',import.meta.url));
const server=spawn(process.execPath,['--experimental-strip-types',entry,'--cabinet',fixture.cabinet],
  {env:{...process.env,MUTABLE_PORT:'0',MUTABLE_SETTINGS_DIR:join(scratch,'settings')},stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.kill(signal));
server.on('exit',code=>{process.exitCode=code??0;});
