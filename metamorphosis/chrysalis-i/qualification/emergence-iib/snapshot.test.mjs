/** Challenge complete recovery admission with a missing audit and a main-file-only current image.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) — storage owner for this test's paired state.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { openFoundation, restoreSnapshot } from '../../../../src/knowledge-sqlite/foundation.mjs';

test('snapshot admission refuses missing audit and uncheckpointed main-file-only substitution', async t => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'emergence-iib-incomplete-'));
  const vault = path.join(folder,'source'), backup = path.join(folder,'backup');
  const target = path.join(folder,'target'), variant = path.join(folder,'partial');
  for (const directory of [vault,target,variant]) fs.mkdirSync(directory);
  const store = openFoundation({vault,initialize:true});
  t.after(() => { store.close(); fs.rmSync(folder,{recursive:true,force:true}); });
  const id = randomUUID();
  store.entities({op:'create', operationId:randomUUID(), id, name:'Uncheckpointed record'});
  const main = path.join(vault,'.mutable','mutable.db'), wal = main+'-wal';
  assert.ok(fs.statSync(wal).size > 32);
  const before = fs.statSync(wal).mtimeMs;
  await store.backup(backup);
  for (const file of ['snapshot.json','mutable.db'])
    fs.copyFileSync(path.join(backup,file),path.join(variant,file));
  assert.throws(() => restoreSnapshot(variant,target), /ENOENT/);
  assert.deepEqual(fs.readdirSync(target),[]);
  fs.copyFileSync(path.join(backup,'audit.db'),path.join(variant,'audit.db'));
  fs.copyFileSync(main,path.join(variant,'mutable.db'));
  assert.throws(() => restoreSnapshot(variant,target), /hash mismatch/);
  assert.deepEqual(fs.readdirSync(target),[]);
  assert.equal(store.entities({op:'get',id}).entity.name,'Uncheckpointed record');
  assert.equal(fs.statSync(wal).mtimeMs,before);
  restoreSnapshot(backup,target);
  const restored = openFoundation({vault:target,readOnly:true});
  try { assert.equal(restored.entities({op:'get',id}).entity.name,'Uncheckpointed record'); }
  finally { restored.close(); }
});
