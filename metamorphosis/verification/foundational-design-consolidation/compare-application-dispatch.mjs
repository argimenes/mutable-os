/** Compare the two application routes in one Node process. Supply the control and
 * candidate Chrysalis package directories as arguments. Alternate pair order after warmup.
 * This one-character replacement workload measures command cost, with no DOM or storage I/O.
 *
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — actor access used for both edit routes.
 * [Revision](../../ontology/glossary.md#term-revision) — expected owner version carried by each request.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — deterministic counters independent of wall-clock samples.
 */
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

/** Acquire an independent checked command path. Measure an even number of alternating
 * replacements at one scalar, so each batch starts and ends at the identical text. */
async function openRoute(packageDirectory, route) {
  const base = pathToFileURL(resolve(packageDirectory) + '/');
  const { createRegistry } = await import(new URL('index.ts', base));
  const { installFoundation } = await import(new URL('extensions/foundation.ts', base));
  const app = await import(new URL('application/index.mjs', base));
  const registry = createRegistry();
  installFoundation(registry);
  const commands = app.commandRegistry();
  app.installCommands(commands);
  const resolver = app.createResolver({ registry, commands, storage: app.memoryStorage() });
  const lease = await resolver.create('local.ink', { text: 'a' });
  const target = lease.first;
  const editor = lease.editor(target);
  const origin = { occurrence: {} };
  return {
    lease,
    editor,
    run(count) {
      const started = performance.now();
      for (let i = 0; i < count; i++) {
        const args = { start: 0, end: 1, text: i % 2 ? 'a' : 'b' };
        if (route === 'editor')
          editor.dispatch({ kind: 'replace', ...args }, editor.revision, origin);
        else
          lease.dispatch(
            target,
            'core/replace@1',
            args,
            { epoch: lease.epoch, revision: lease.revision },
            origin,
          );
      }
      return performance.now() - started;
    },
  };
}
const [control, candidate] = process.argv.slice(2);
if (!control || !candidate) throw Error('Pass control and candidate package directories');
const batch = 2000;
const rounds = 16;
const result = { batch, rounds, routes: {} };
for (const route of ['editor', 'resource']) {
  const instances = [await openRoute(control, route), await openRoute(candidate, route)];
  for (const instance of instances) instance.run(16000);
  const costs = instances.map((instance) => instance.lease.work());
  const timings = [[], []];
  for (let i = 0; i < rounds; i++) {
    for (const which of i % 2 ? [0, 1] : [1, 0]) timings[which].push(instances[which].run(batch));
  }
  result.routes[route] = instances.map((instance, i) => {
    const now = instance.lease.work();
    const counted = Object.fromEntries(
      ['transactions', 'blockReads', 'textReads', 'markReads', 'segmentVisits', 'deliveries'].map(
        (key) => [key, now[key] - costs[i][key]],
      ),
    );
    assert.equal(counted.transactions, batch * rounds);
    assert.equal(instance.editor.read(), 'a');
    instance.lease.close({ discard: true });
    return { side: i ? 'candidate' : 'control', batchMs: timings[i], counters: counted };
  });
}
console.log(JSON.stringify(result, null, 2));
