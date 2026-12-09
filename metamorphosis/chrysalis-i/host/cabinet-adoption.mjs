/** Publish one adopted Document last, after every selected dependency is verified.
 * A private receipt and hard links to staged asset bytes let recovery distinguish
 * this operation's installations from another file at the same name.
 *
 * Glossary
 * [Adoption](../../ontology/glossary.md#concept-adoption) — verified copy into a chosen Cabinet.
 * [Binding](../../ontology/glossary.md#term-binding) — destination of later explicit saves.
 */
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { digest, relativeMediaName, selectLocalFile } from './cabinet-files.mjs';
import { documentAssetReferences } from '@metamorphosis/chrysalis-i1/media';

// Process-local stages also protect two host instances sharing one Node process.
const publishingStages = new Set();
const portableBinding = (key) => key.normalize('NFC').toLowerCase();
/** Check durable receipts only when acquiring a binding. After a process restart an
 * ambiguous published Document remains unavailable until explicit recovery. */
export async function requireVerifiedBinding(directory, key) {
  await directory.verifyRoot();
  for (const name of await fs.readdir(directory.marker)) {
    if (!name.startsWith('adoption-')) continue;
    const stage = path.join(directory.marker, name);
    try {
      if (!(await fs.lstat(stage)).isDirectory()) throw Error('Indirect Adoption receipt');
      const manifest = JSON.parse((await selectLocalFile(path.join(stage, 'manifest.json'))).bytes);
      if (portableBinding(manifest.key) === portableBinding(key))
        throw Error('Adoption pending verification');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
}

async function syncDirectory(name) {
  const directory = await fs.open(name, 'r');
  try {
    await directory.sync();
  } finally {
    await directory.close();
  }
}
async function writeStagedFile(name, bytes) {
  const handle = await fs.open(name, 'wx', 0o600);
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } finally {
    await handle.close();
  }
}
async function existingStat(name) {
  try {
    return await fs.lstat(name);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
/** Resolve every needed asset from an individually selected file. A text field in a
 * Document never grants a filesystem read. Relative locators are preserved at destination. */
export function selectedDependencies(file, source, destination, grants) {
  const { local } = documentAssetReferences(file);
  return local.map((locator) => {
    relativeMediaName(locator);
    const asset = grants.get(locator);
    if (!asset || asset.location !== path.resolve(path.dirname(source), locator))
      throw Error('Select the referenced asset explicitly: ' + locator);
    const key = relativeMediaName(path.posix.join(path.posix.dirname(destination), locator));
    if (key === destination) throw Error('Asset collides with its Document');
    return { key, bytes: asset.bytes };
  });
}
/** Make only the named ordinary dependency folders. Each step rechecks Cabinet identity
 * and forbids indirect ancestors. Empty folders after a failed copy are harmless. */
async function prepareAssetParent(directory, key) {
  const parts = relativeMediaName(key).split('/');
  for (let i = 1; i < parts.length; i++) {
    const dest = await directory.resolve(parts.slice(0, i).join('/'));
    try {
      await fs.mkdir(dest);
      await syncDirectory(path.dirname(dest));
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    if (!(await fs.lstat(dest)).isDirectory()) throw Error('Asset parent is not a directory');
  }
}
/** Finish an interrupted operation in its originating Cabinet. Keep a matching complete
 * Document and dependencies. With no Document, unlink only asset names still pointing
 * at this receipt's private staged inode. An ambiguous installation stays for inspection. */
export async function recoverAdoption(directory, name) {
  const stage = path.join(directory.marker, name),
    pid = /^adoption-p(\d+)-/.exec(name)?.[1];
  if (publishingStages.has(stage)) throw Error('Adoption is active');
  if (pid && Number(pid) !== process.pid) {
    try {
      process.kill(Number(pid), 0);
      throw Error('Adoption publisher is still running');
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  }
  return reconcileStagedAdoption(directory, name);
}
/** Verify the completed installation or undo unpublished asset links using the private receipt. */
async function reconcileStagedAdoption(directory, name) {
  if (!/^adoption-(?:p[0-9]+-)?[a-zA-Z0-9]+$/.test(name)) throw Error('Invalid Adoption receipt');
  await directory.verifyRoot();
  const stage = path.join(directory.marker, name);
  if (!(await fs.lstat(stage)).isDirectory()) throw Error('Indirect Adoption receipt');
  const manifest = path.join(stage, 'manifest.json');
  if (!(await existingStat(manifest))) {
    // Publication starts only after the atomically renamed receipt is durable.
    await fs.rm(stage, { recursive: true });
    await syncDirectory(directory.marker);
    return 'rolled back';
  }
  const manifestFile = await selectLocalFile(manifest);
  const receipt = JSON.parse(manifestFile.bytes.toString('utf8'));
  const final = await directory.resolve(receipt.key);
  const installed = await existingStat(final);
  if (installed) {
    if (!installed.isFile() || digest((await selectLocalFile(final)).bytes) !== receipt.digest)
      throw Error('Destination differs; inspect Adoption receipt ' + name);
    for (const asset of receipt.assets) {
      const location = await directory.resolve(asset.key);
      if ((await selectLocalFile(location)).token !== asset.digest)
        throw Error('Incomplete assets; inspect receipt ' + name);
    }
    // Read-back establishes the bytes. Re-sync the final directory if the original
    // Save acknowledgement was interrupted after its atomic installation.
    await syncDirectory(path.dirname(final));
  } else {
    for (const [index, asset] of receipt.assets.entries()) {
      let location;
      try {
        location = await directory.resolve(asset.key);
      } catch (error) {
        if (error.code === 'ENOENT') continue;
        throw error;
      }
      const target = await existingStat(location);
      if (!target) continue;
      const staged = await existingStat(path.join(stage, String(index)));
      if (staged?.isFile() && staged.dev === target.dev && staged.ino === target.ino) {
        await fs.unlink(location);
        await syncDirectory(path.dirname(location));
      }
    }
  }
  await fs.rm(stage, { recursive: true });
  await syncDirectory(directory.marker);
  return installed ? 'verified' : 'rolled back';
}
/** Reserve the native binding before publishing files. The existing conditional Save
 * captures and installs the ordinary Document. Return its writable lease only after
 * a byte-level read-back. On failure the initiating external draft remains authoritative. */
export async function adoptDocument(cabinet, key, file, assets) {
  const { directory, resolver } = cabinet;
  await directory.resolve(key, true);
  const lease = await resolver.create(key, { seed: file });
  try {
    await publishAdoptedImage(directory, key, resolver.captureForAdoption(key), assets, () =>
      lease.save(),
    );
    return lease;
  } catch (error) {
    lease.close({ discard: true });
    throw error;
  }
}
/** Publish bytes captured by the caller's one authoritative writer. The supplied
 * conditional install must exclusively create the destination. Independent browser
 * and Node callers use the same asset journal and final read-back. */
export async function publishAdoptedImage(directory, key, expected, assets, install) {
  let stage,
    manifestWritten = false,
    saveStarted = false;
  try {
    stage = await fs.mkdtemp(path.join(directory.marker, 'adoption-p' + process.pid + '-'));
    publishingStages.add(stage);
    const receipt = {
      key,
      digest: digest(expected),
      assets: assets.map((a) => ({ key: a.key, digest: digest(a.bytes) })),
    };
    for (const [i, asset] of assets.entries())
      await writeStagedFile(path.join(stage, String(i)), asset.bytes);
    await writeStagedFile(path.join(stage, 'manifest.preparing'), JSON.stringify(receipt));
    await fs.rename(path.join(stage, 'manifest.preparing'), path.join(stage, 'manifest.json'));
    manifestWritten = true;
    await syncDirectory(stage);
    await syncDirectory(directory.marker);
    for (const [i, asset] of assets.entries()) {
      await prepareAssetParent(directory, asset.key);
      const target = await directory.resolve(asset.key);
      try {
        await fs.link(path.join(stage, String(i)), target);
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        if ((await fs.lstat(target)).nlink !== 1)
          throw Error('Existing asset is linked or another Adoption is in progress: ' + asset.key);
        if ((await selectLocalFile(target)).token !== receipt.assets[i].digest)
          throw Error('Existing asset has different content: ' + asset.key);
        // Reused files have another inode; rollback may unlink only our staged inode.
      }
      await syncDirectory(path.dirname(target));
      if ((await selectLocalFile(target)).token !== receipt.assets[i].digest)
        throw Error('Asset verification failed');
    }
    saveStarted = true;
    await install();
    if ((await reconcileStagedAdoption(directory, path.basename(stage))) !== 'verified')
      throw Error('Destination absent after Save');
  } catch (reason) {
    if (stage) {
      // A conflict during first Save belongs to someone else. Never remove their document.
      // Recovery may leave an explicit receipt when the final name cannot be identified.
      try {
        if (manifestWritten) {
          const outcome = await reconcileStagedAdoption(directory, path.basename(stage));
          if (reason.code === 'uncertain' && outcome === 'verified') return;
        } else await fs.rm(stage, { recursive: true });
      } catch (recovery) {
        throw new AggregateError(
          [reason, recovery],
          (saveStarted
            ? 'Adoption requires verification: '
            : 'Adoption cleanup requires inspection: ') + path.basename(stage),
        );
      }
    }
    throw reason;
  } finally {
    if (stage) publishingStages.delete(stage);
  }
}

/** Install one explicitly selected binary file with exclusive creation and byte verification.
 * A crash can leave a private copy-* directory under .mutable. Its contents are temporary;
 * the destination is either absent or a complete file. */
export async function copyBinarySelection(directory, key, bytes) {
  const destination = await directory.resolve(key, true);
  const stage = await fs.mkdtemp(path.join(directory.marker, 'copy-'));
  try {
    const staged = path.join(stage, 'bytes');
    await writeStagedFile(staged, bytes);
    await directory.resolve(key, true);
    await fs.link(staged, destination);
    await syncDirectory(path.dirname(destination));
    const result = await selectLocalFile(destination);
    if (result.token !== digest(bytes)) throw Error('Copied binary differs; inspect ' + key);
    return { key, bytes: bytes.length, sha256: result.token };
  } finally {
    await fs.rm(stage, { recursive: true, force: true });
  }
}
