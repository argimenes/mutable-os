/** Prove that the real Cabinet protocol distinguishes acquisition states.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) — the activated directory owning Knowledge.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { createDesktopFileService } from '../../mutable/cabinet-service.mjs';

test('Knowledge availability exposes absence, establishment, population and retirement', async t => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'emergence-iib-availability-'));
  const first = path.join(temp,'First'), second = path.join(temp,'Second');
  for (const root of [first, second]) await fs.mkdir(path.join(root,'.mutable'), {recursive:true});
  const file = createDesktopFileService([{kind:'cabinet', location:first},{kind:'cabinet', location:second}]);
  t.after(async () => { file.releaseSession(); await fs.rm(temp, {recursive:true,force:true}); });
  const [a,b] = await file({op:'choices'});
  const activate = async choice => (await file({op:'activate', choice:choice.id, mode:'open'})).id;
  await assert.rejects(file({op:'knowledge-status'}), /active Cabinet/);
  let root = await activate(a);
  assert.deepEqual(await file({op:'knowledge-status',root}), {status:'not-established'});
  await assert.rejects(fs.stat(path.join(first,'.mutable','mutable.db')), {code:'ENOENT'});
  const writer = await file({op:'knowledge-acquire',root,role:'writer'});
  assert.deepEqual(await file({op:'knowledge-status',root}), {status:'empty'});
  await assert.rejects(file({op:'knowledge-confirm-reference',root,ticket:writer.ticket}), /reconciliation capability/);
  await file({op:'knowledge-write',root,ticket:writer.ticket,change:{
    id:randomUUID(), operationId:randomUUID(), expected:null, fields:{name:'Research record'},
  }});
  assert.deepEqual(await file({op:'knowledge-status',root}), {status:'populated'});
  await file({op:'release-root',root});
  const retired = root;
  root = await activate(a);
  await assert.rejects(file({op:'knowledge-search',root,ticket:writer.ticket,kind:'entities'}), /retired/);
  await assert.rejects(file({op:'knowledge-status',root:retired}), /active Cabinet/);
  assert.deepEqual(await file({op:'knowledge-status',root}), {status:'populated'});
  await fs.writeFile(path.join(second,'.mutable','mutable.db'), 'incompatible SQLite data');
  const incompatible = await file({op:'knowledge-status',root:await activate(b)});
  assert.equal(incompatible.status,'unavailable');
  assert.ok(incompatible.message);
});
