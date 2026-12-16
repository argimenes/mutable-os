/** Preload for the disposable stock Desktop host. Count exact source reads by
 * fixture and distinguish source admission from derived-index work by caller.
 *
 * Glossary
 * [Witness](../../../ontology/glossary.md#term-witness) — bounded execution evidence.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — this run's disposable local directory.
 */
import fs from 'node:fs';
import path from 'node:path';
import { syncBuiltinESMExports } from 'node:module';

const { LOADING_WITNESS_TRACE: trace, LOADING_WITNESS_CABINET: cabinet } = process.env;
const record = entry => fs.appendFileSync(trace, JSON.stringify(entry) + '\n');
const fixtureDirectories = new Set([cabinet, fs.realpathSync(cabinet)]);
const specimen = location =>
  typeof location === 'string' && fixtureDirectories.has(path.dirname(location)) && location.endsWith('.ink');

/** Capture the actual successful full read and its caller in this host. The
 * elapsed time is the local promise duration in milliseconds. */
async function observeRead(reader, location, caller) {
  const started = performance.now();
  const bytes = await reader();
  record({ kind: 'read', key: path.basename(location), caller, bytes: Buffer.byteLength(bytes), ms: performance.now() - started });
  return bytes;
}

const originalOpen = fs.promises.open.bind(fs.promises);
fs.promises.open = async (location, ...options) => {
  const handle = await originalOpen(location, ...options);
  if (specimen(location)) {
    record({ kind: 'handle', key: path.basename(location) });
    const exact = handle.readFile.bind(handle);
    handle.readFile = (...args) => observeRead(() => exact(...args), location, 'checked-handle');
  }
  return handle;
};
const originalRead = fs.promises.readFile.bind(fs.promises);
fs.promises.readFile = (location, ...options) => {
  if (!specimen(location)) return originalRead(location, ...options);
  const stack = new Error().stack;
  const caller = stack.includes('publish (') ? 'index-publication'
    : stack.includes('readBoundFile') ? 'bound-file' : 'other';
  return observeRead(() => originalRead(location, ...options), location, caller);
};
syncBuiltinESMExports();

const originalParse = JSON.parse;
/** Classify Document-producing host JSON parses separately from browser parses. */
JSON.parse = function (...args) {
  const started = performance.now();
  const value = originalParse.apply(this, args);
  if (value?.kind === 'document' && Array.isArray(value.blocks)) {
    const stack = new Error().stack;
    const caller = stack.includes('parseNativeDocumentCandidate') ? 'checked-admission'
      : stack.includes('readBoundFile') ? 'legacy-bound-file' : 'other';
    record({ kind: 'parse', caller, owner: value.owner, ms: performance.now() - started });
  }
  return value;
};
