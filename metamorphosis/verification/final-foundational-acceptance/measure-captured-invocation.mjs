/** Measure a separately presented tool which captures the current version for each
 * edit and lends both an occurrence and a preparation signal. Run with the absolute
 * baseline and candidate package paths. Timings include capture and dispatch.
 *
 * Glossary
 * [Invocation](../../ontology/glossary.md#term-invocation) — one tool request bound to a particular source and owner revision.
 * [Revision](../../ontology/glossary.md#term-revision) — the owner-wide version advanced by an accepted edit.
 */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

/** Construct a one-character Document in the supplied package. Each timed batch
 * alternates its content through the public application route at a live revision. */
async function openCapturedTool(packagePath) {
  const base = pathToFileURL(packagePath + '/');
  const { createRegistry } = await import(new URL('index.ts', base));
  const { installFoundation } = await import(new URL('extensions/foundation.ts', base));
  const app = await import(new URL('application/index.mjs', base));
  const registry = createRegistry();
  const commands = app.commandRegistry();
  installFoundation(registry);
  app.installCommands(commands);
  const resource = await app
    .createResolver({ registry, commands, storage: app.memoryStorage() })
    .create('sample.ink', { text: 'a' });
  const target = resource.first;
  const occurrence = new AbortController();
  const preparation = new AbortController();
  return {
    resource,
    runBatch(count) {
      const start = performance.now();
      for (let index = 0; index < count; index++) {
        const capture = app.captureInvocation(resource, target, {}, occurrence.signal);
        capture.invoke(
          'core/replace@1',
          { start: 0, end: 1, text: index % 2 ? 'a' : 'b' },
          undefined,
          preparation.signal,
        );
      }
      return performance.now() - start;
    },
  };
}

const packages = process.argv.slice(2);
assert.equal(packages.length, 2);
const tools = await Promise.all(packages.map(openCapturedTool));
const timings = [[], []];
for (const tool of tools) tool.runBatch(1000);
const before = tools.map((tool) => tool.resource.work());
for (let round = 0; round < 12; round++) {
  for (const side of round % 2 ? [0, 1] : [1, 0]) timings[side].push(tools[side].runBatch(500));
}
const work = tools.map((tool, side) => {
  const after = tool.resource.work();
  assert.equal(tool.resource.revision, 7000);
  tool.resource.close({ discard: true });
  return Object.fromEntries(Object.keys(after).map((key) => [key, after[key] - before[side][key]]));
});
assert.deepEqual(work[0], work[1]);
console.log(JSON.stringify({ timeUnit: 'ms per 500 captures and edits', timings, work }, null, 2));
