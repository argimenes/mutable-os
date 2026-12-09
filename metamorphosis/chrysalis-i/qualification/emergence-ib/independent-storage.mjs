/**
 * Independently qualify manual Document Save through real resolvers, ordinary folder
 * adapters and disposable Cabinet directories. Two clients may edit their own local
 * revisions. The acknowledgement and the installed bytes must identify one winner.
 * The optional baseline command retrieves the accepted storage sources from Git.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — a local directory containing .mutable.
 * [Lease](../../../ontology/glossary.md#term-lease) — an occurrence's revocable resident access.
 * [Storage token](../../../ontology/glossary.md#term-token) — the expected generation of saved bytes.
 * [Acknowledgement](../../../ontology/glossary.md#term-acknowledgement) — a Save receipt returned to a caller.
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fork, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createResolver } from '../../application/index.mjs';
import { newDocument } from '../../application/profile.mts';
import { mediaServices } from '../../media/convert.mjs';

const acceptedRevision = '43c35271fe0301bef529bcae90a53dfd191e2d5c';
const currentAdapter = new URL('../../host/folder.mjs', import.meta.url).href;
const binding = 'Edition.ink';

/** Retrieve only the accepted folder and token/queue adapter dependency into scratch.
 * All clients in the baseline command load these exact historical filesystem modules. */
async function retrieveAcceptedFolderAdapter(temp) {
  for (const relative of ['host/folder.mjs', 'application/storage.mjs']) {
    const destination = path.join(temp, 'accepted', relative);
    await fs.mkdir(path.dirname(destination), {recursive:true});
    const blob = acceptedRevision + ':metamorphosis/chrysalis-i/' + relative;
    await fs.writeFile(destination, execFileSync('git', ['show', blob]));
  }
  return pathToFileURL(path.join(temp, 'accepted/host/folder.mjs')).href;
}

/** Open an independent resolver, edit through its lease, and return the live working copy.
 * Any hook belongs to the folder's existing fault-injection interface. The ordinary
 * simultaneous-Save comparison calls this function without a hook. */
async function openEditedDocument(adapter, root, addition, atStage) {
  const {localFolder} = await import(adapter);
  const disk = await localFolder(root, atStage);
  // Count each request to filesystem storage, including cold reads and explicit Save.
  // An ordinary local edit must leave this cumulative count unchanged.
  let storageRequests = 0;
  const storage = {
    read(key) {
      storageRequests++;
      return disk.read(key);
    },
    replace(key, token, bytes) {
      storageRequests++;
      return disk.replace(key, token, bytes);
    },
  };
  const resolver = createResolver({...mediaServices(), storage});
  const lease = await resolver.open(binding);
  const editor = lease.editor(lease.first);
  const requestsBeforeEdit = storageRequests;
  editor.dispatch({kind:'replace', start:0, end:0, text:addition}, editor.revision);
  assert.equal(storageRequests, requestsBeforeEdit, 'Editing must remain local to the Document');
  return lease;
}

/** Translate a manual Save into the acknowledgements observed by this client. Conflicts
 * leave its intended content in memory until this test explicitly discards its edit. */
async function reportManualSave(lease, addition) {
  try {
    await lease.save();
    return {addition, outcome:'acknowledged'};
  } catch (error) {
    if (error.code !== 'conflict') throw error;
    assert.ok(lease.editor(lease.first).read().startsWith(addition));
    return {addition, outcome:'conflict'};
  }
}

/** Read the single authored text from the installed file independently of any resident. */
async function installedText(root) {
  const file = JSON.parse(await fs.readFile(path.join(root, binding), 'utf8'));
  return file.blocks.find(block => block.id === 'text').data.text;
}

/** Return a disposable Cabinet with a native baseline edition and a second directory
 * spelling pointing at the same location. No user collection supplies this data. */
async function makeCabinetFixture(temp, name) {
  const root = path.join(temp, name), alias = root + '-alias';
  await fs.mkdir(path.join(root, '.mutable'), {recursive:true});
  await fs.writeFile(path.join(root, binding), JSON.stringify(newDocument('edition', 'Original')));
  await fs.symlink(root, alias, 'dir');
  return {root, alias};
}

/** Read a test worker's next IPC message. The 15 second deadline permits a cold SDK
 * import on a busy developer machine and bounds a worker crash. It has no storage semantics. */
async function nextWorkerMessage(worker) {
  const [message] = await once(worker, 'message', {signal:AbortSignal.timeout(15_000)});
  return message;
}

/** Start a disposable client process and wait until it has edited its local revision.
 * The parent controls only the normal Save request or an explicit shutdown fixture. */
async function startClientProcess(adapter, directory, addition, mode = 'ordinary') {
  const child = fork(fileURLToPath(import.meta.url), ['worker', adapter, directory, addition, mode],
    {stdio:['ignore','ignore','inherit','ipc'], execArgv:['--experimental-strip-types']});
  const exited = once(child, 'exit');
  try {
    assert.equal(await nextWorkerMessage(child), 'ready');
    return {child, exited};
  } catch (error) {
    child.kill(); await exited; throw error;
  }
}

/** In the child, wait for the user's Save after acquiring and editing a Document.
 * The shutdown control suspends acknowledgement after installation through the folder's
 * public test hook. The parent terminates this process while that Save remains outstanding. */
async function runClientProcess(adapter, directory, addition, mode) {
  const atStage = mode === 'shutdown' ? async stage => {
    if (stage === 'ack') {
      process.send('installed-awaiting-acknowledgement');
      await new Promise(() => {});
    }
  } : undefined;
  const lease = await openEditedDocument(adapter, directory, addition, atStage);
  const command = once(process, 'message');
  process.send('ready');
  assert.deepEqual(await command, ['save', undefined]);
  const result = await reportManualSave(lease, addition);
  lease.close({discard:true});
  process.send(result, () => process.disconnect());
}

/** Collect the exposed acknowledgements and compare them with the winning bytes. In
 * current mode exactly one success and one conflict are required. Baseline mode records
 * whatever ordinary scheduling produces, including when the old adapter detects conflict. */
async function observeWriters(adapter, fixture, separateProcesses, baseline) {
  let results;
  if (separateProcesses) {
    const clients = await Promise.all([
      startClientProcess(adapter, fixture.root, 'A'), startClientProcess(adapter, fixture.alias, 'B'),
    ]);
    try {
      const replies = clients.map(({child}) => nextWorkerMessage(child));
      clients.forEach(({child}) => child.send('save'));
      results = await Promise.all(replies);
      for (const {exited} of clients) assert.deepEqual(await exited, [0, null]);
    } finally {
      clients.forEach(({child}) => { if (child.exitCode === null) child.kill(); });
    }
  } else {
    const left = await openEditedDocument(adapter, fixture.root, 'A');
    const right = await openEditedDocument(adapter, fixture.alias, 'B');
    try {
      results = await Promise.all([reportManualSave(left, 'A'), reportManualSave(right, 'B')]);
    } finally {
      left.close({discard:true}); right.close({discard:true});
    }
  }
  const installed = await installedText(fixture.root);
  const successes = results.filter(result => result.outcome === 'acknowledged');
  assert.ok(successes.some(result => result.addition + 'Original' === installed));
  if (!baseline) {
    assert.equal(successes.length, 1);
    assert.equal(results.filter(result => result.outcome === 'conflict').length, 1);
  }
  return {results, installed};
}

/** Verify process lifetime at the installed but unacknowledged boundary. A rival with a
 * fresh token must still encounter the live reservation. After OS termination it can Save
 * again using the same working revision. The first process returned no acknowledgement. */
async function verifyShutdownDuringSave(adapter, fixture) {
  const {child, exited} = await startClientProcess(adapter, fixture.root, 'A', 'shutdown');
  let nextLease;
  try {
    const installed = nextWorkerMessage(child);
    child.send('save');
    assert.equal(await installed, 'installed-awaiting-acknowledgement');
    assert.equal(await installedText(fixture.root), 'AOriginal');
    nextLease = await openEditedDocument(adapter, fixture.alias, 'B');
    const whilePending = await reportManualSave(nextLease, 'B');
    assert.equal(whilePending.outcome, 'conflict');
    child.kill('SIGTERM');
    assert.deepEqual(await exited, [null, 'SIGTERM']);
    const afterExit = await reportManualSave(nextLease, 'B');
    assert.equal(afterExit.outcome, 'acknowledged');
    const finalText = await installedText(fixture.root);
    assert.equal(finalText, 'BAOriginal');
    return {whilePending, processExit:'SIGTERM after installation', afterExit, finalText};
  } finally {
    nextLease?.close({discard:true});
    if (child.exitCode === null && !child.signalCode) child.kill();
    await exited;
  }
}

/** Drop the final client while its accepted Save is awaiting acknowledgement. The
 * storage pin must finish its own Save, release the reservation and leave the retired
 * editor unusable. An independent reopening then saves its newly observed generation. */
async function verifyLastLeaseRelease(adapter, fixture) {
  const started = Promise.withResolvers(), resume = Promise.withResolvers();
  const first = await openEditedDocument(adapter, fixture.root, 'A', async stage => {
    if (stage === 'ack') { started.resolve(); await resume.promise; }
  });
  const editor = first.editor(first.first), accepted = first.save();
  try {
    await started.promise;
    first.close({discard:true});
    assert.throws(() => editor.read());
  } finally {
    resume.resolve();
  }
  await accepted;
  const next = await openEditedDocument(adapter, fixture.alias, 'B');
  try {
    await next.save();
    assert.equal(await installedText(fixture.root), 'BAOriginal');
    return {retiredEditor:true, acceptedSaveAcknowledged:true, laterSaveAcknowledged:true};
  } finally {
    next.close();
  }
}

if (process.argv[2] === 'worker') {
  await runClientProcess(...process.argv.slice(3));
} else {
  const baseline = process.argv[2] === '--baseline';
  if (!baseline && process.argv.length !== 2) throw Error('Use no arguments or --baseline');
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-storage-control-'));
  try {
    const adapter = baseline ? await retrieveAcceptedFolderAdapter(temp) : currentAdapter;
    const report = {mode:baseline ? acceptedRevision : 'current', node:process.version,
      os:[os.platform(),os.release(),os.arch()].join(' ')};
    report.sameProcess = await observeWriters(adapter, await makeCabinetFixture(temp, 'same'), false, baseline);
    report.crossProcess = await observeWriters(adapter, await makeCabinetFixture(temp, 'separate'), true, baseline);
    if (!baseline) {
      report.shutdown = await verifyShutdownDuringSave(adapter, await makeCabinetFixture(temp, 'shutdown'));
      report.release = await verifyLastLeaseRelease(adapter, await makeCabinetFixture(temp, 'release'));
    }
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await fs.rm(temp, {recursive:true, force:true});
  }
}
