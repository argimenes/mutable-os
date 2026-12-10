/** Exercise the shipped Desktop's decision at the point a reader clicks Close Flint.
 * The Cabinet fixture owns the files, saved arrangements and browser processes.
 * These probes observe visible controls, network writes and independently read bytes.
 *
 * Glossary
 * [Application](../../../ontology/glossary.md#concept-application) — the running Flint whose membership may be relinquished.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — the fixture directory containing authored and system files.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — the authority for enduring resource references.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

/** Record every file-service call made during closure. All supported observations in
 * this fixture are local to the open UI, so even a new background read is visible.
 * Compare both acknowledged system files and every available or offline Document. */
export async function witnessUnpublishedClosure(page, cabinet, relativeFiles, exercise) {
  const readImages = () => Promise.all(relativeFiles.map((file) => readFile(path.join(cabinet, file))));
  const before = await readImages(), operations = [];
  const observe = (request) => {
    if (new URL(request.url()).pathname === '/file' && request.method() === 'POST')
      operations.push(request.postDataJSON().op);
  };
  page.on('request', observe);
  try {
    await exercise();
    assert.deepEqual(await readImages(), before, 'Closing changed an acknowledged file');
    assert.deepEqual(operations, [], 'Closing contacted the file service');
    return { operations, unchangedFileCount: before.length };
  } finally {
    page.off('request', observe);
  }
}

/** Await the observable outcome of a close click whether this revision asks for
 * consent or immediately removes the pane. This gives a positive adverse observation
 * on an older Desktop instead of timing out while looking for a missing dialog. */
async function clickCloseFlint(page, pane) {
  const surface = await pane.elementHandle();
  assert.ok(surface, 'Expected an open Flint presentation');
  try {
    await pane.getByRole('button', { name: 'Close Flint', exact: true }).click();
    await page.waitForFunction((element) => !element.isConnected || document.querySelector('dialog[open]'), surface);
    return await page.getByRole('dialog').count();
  } finally {
    await surface.dispose();
  }
}

/** A clean reader containing only an available, saved Document can leave in one
 * action. Requiring the actual disappearance of the pane detects an unwanted prompt. */
export async function closeOrdinaryCleanFlint(page, pane) {
  assert.equal(await clickCloseFlint(page, pane), 0, 'An ordinary clean Application close opened a dialog');
  await pane.waitFor({ state: 'detached' });
}

/** Check the decision before it can retire a Flint with two unavailable members.
 * The ordinary stored file remains visible. Cancel must preserve the same reading
 * context and, when edited, the actual dirty text. The positive choice belongs to
 * the reader and must explicitly convey forgetting unavailable participation. */
export async function decideUnresolvedClose(page, pane, { dirty, approve }) {
  const flow = pane.locator('article.folio:visible .flow').first();
  const priorText = await flow.textContent();
  const closeControl = pane.getByRole('button', { name: 'Close Flint', exact: true });
  const tooltip = await closeControl.getAttribute('title');
  assert.equal(await clickCloseFlint(page, pane), 1,
    'Closing two unavailable memberships must disclose their loss before retirement');
  const dialog = page.getByRole('dialog');
  const message = await dialog.getByText(/unavailable|unresolved|offline/i).innerText();
  assert.match(tooltip, /Close.*Flint.*Application/i);
  assert.match(message, /\b2\b|\btwo\b/i);
  assert.match(message, /unavailable|unresolved|offline/i);
  assert.match(message, /forget|remov|relinquish|lost|lose/i);
  if (dirty) assert.match(message, /unsaved|discard.*changes/i);
  else assert.doesNotMatch(message, /unsaved/i);
  const cancel = dialog.getByRole('button', { name: 'Keep Flint open', exact: true });
  const confirm = dialog.getByRole('button', { name: 'Close and forget', exact: true });
  assert.equal(await cancel.count(), 1);
  assert.equal(await confirm.count(), 1);
  if (approve) {
    await confirm.click();
    await pane.waitFor({ state: 'detached' });
  } else {
    await cancel.click();
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await flow.textContent(), priorText);
  }
  return { dirty, approved: approve, notice: message };
}

/** Closing the Cabinet through its own chooser suspends both live Flints. The
 * chooser and a Window can both expose “Close Cabinet”, so select its command. */
export async function suspendCabinetWithOfflineMembers(page) {
  await page.locator('#cabinet-menu').click();
  await page.locator('.cabinet-actions').getByRole('button', { name: 'Close Cabinet', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('dialog[open]') ||
    document.querySelector('#notice').textContent.includes('Cabinet closed'));
  assert.equal(await page.getByRole('dialog').count(), 0, 'Suspension asked to forget unavailable resources');
  assert.match(await page.locator('#notice').innerText(), /Cabinet closed/);
}
