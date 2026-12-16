/** Establish the managed scope once. Reopening validates direct identities and ancestors,
 * while real resource access retains its own path and nested-marker checks.
 *
 * Glossary
 * [Cabinet Sovereignty](../../ontology/glossary.md#principle-cabinet-sovereignty) — Mutable owns managed publication.
 */
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { validateSchema } from '../../../src/knowledge-sqlite/schema.mjs';
import { regularFile } from '../../../src/knowledge-sqlite/paths.mjs';
import { inspectVaultScope, lockVaultEstablishment } from '../../../src/knowledge-sqlite/vault-scope.mjs';

/** Record that the Cabinet already owns its scope. Existing paired stores acquired
 * this fact through the earlier scope inspection before establishing Knowledge. */
export function admitManagedCabinet(folder, alreadyInspected = false) {
  const options = { allowUninitialisedCabinet: true, inspectDescendants: false };
  inspectVaultScope(folder.root, options);
  const marker = path.join(folder.marker, 'managed-scope');
  if (regularFile(marker, true)) {
    if (fs.readFileSync(marker, 'utf8') !== 'managed-cabinet@1\n') throw Error('Invalid managed Cabinet admission');
    return;
  }
  const unlock = lockVaultEstablishment();
  try {
    folder.verifyRootAtCommit();
    if (regularFile(marker, true)) {
      if (fs.readFileSync(marker, 'utf8') !== 'managed-cabinet@1\n') throw Error('Invalid managed Cabinet admission');
      return;
    }
    const identity = path.join(folder.marker, 'knowledge-id');
    const current = path.join(folder.marker, 'mutable.db');
    let paired = false;
    if (!alreadyInspected) {
      // A healthy prior pair can attest continuity. An absent or damaged
      // Knowledge projection cannot decide whether the native folder is eligible.
      // In that case establish the filesystem scope once through its own checks.
      try {
        if (regularFile(identity, true) && regularFile(current, true)) {
          const db = new Database(current, { readonly: true, fileMustExist: true });
          try { validateSchema(db, 'mutable', fs.readFileSync(identity, 'utf8').trim()); paired = true; }
          finally { db.close(); }
        }
      } catch { /* Keep the failure at the independent Knowledge open boundary. */ }
      if (!paired) inspectVaultScope(folder.root, { ...options, inspectDescendants: true, rejectIndirect: false });
    }
    const fd = fs.openSync(marker, 'wx', 0o600);
    try { fs.writeFileSync(fd, 'managed-cabinet@1\n'); fs.fsyncSync(fd); }
    finally { fs.closeSync(fd); }
    const dir = fs.openSync(folder.marker, 'r');
    try { fs.fsyncSync(dir); }
    finally { fs.closeSync(dir); }
  } finally { unlock(); }
}

/** Validate a new claim before creating its marker. Hold the existing global
 * establishment lease until the folder installer publishes the private directory. */
export function reserveManagedScope(root, empty) {
  const unlock = lockVaultEstablishment();
  try {
    inspectVaultScope(root, { allowUninitialisedCabinet: true, inspectDescendants: !empty, rejectIndirect: false });
    return unlock;
  } catch (error) {
    unlock();
    throw error;
  }
}
