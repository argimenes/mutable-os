/** Run the independent proofreader in Chrome against two real temporary Cabinets.
 * The injected transport forwards the ordinary file protocol to the local Desktop
 * file service. Only the test-created temporary root is removed on exit.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — one selected local directory containing .mutable.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — canonical resource references published on Cabinet departure.
 */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { openCabinetDirectory } from '../../host/cabinet-files.mjs';
import { createDesktopFileService } from '../../mutable/cabinet-service.mjs';

/** Return veto, revocation and reopened-content evidence after switching A→B→A
 * through the real shell. Driver-owned fixtures supply filesystem selections. */
export async function qualifyCabinetSwitch(browser, html, css) {
  const directory = await mkdtemp(join(tmpdir(), 'metamorphosis-switch-'));
  const page = await browser.newPage();
  const faults = [];
  page.on('pageerror', (e) => faults.push(e.message));
  try {
    const folders = ['A', 'B'].map((name) => join(directory, name));
    for (const folder of folders) await openCabinetDirectory(folder, 'create');
    const dispatch = createDesktopFileService(
      folders.map((location) => ({ kind: 'cabinet', location })),
    );
    const roots = await dispatch({ op: 'choices' });
    const { outputFiles } = await build({
      entryPoints: [fileURLToPath(new URL('cabinet-switch-composition.mjs', import.meta.url))],
      bundle: true,
      write: false,
      format: 'esm',
    });
    await page.exposeFunction('dispatchCabinetOperation', dispatch);
    await page.route('http://127.0.0.1:33334/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
      if (path === '/app.js')
        return route.fulfill({ contentType: 'text/javascript', body: outputFiles[0].text });
      if (path === '/style.css') return route.fulfill({ contentType: 'text/css', body: css });
      return route.fulfill({ status: 404, body: '' });
    });
    await page.goto('http://127.0.0.1:33334/');
    await page.waitForFunction(() => !!window.cabinetSwitch, {}, { timeout: 5000 });
    const evidence = await page.evaluate(async ([a, b]) => {
      const { shell, resources, scopes, released, definition } = window.cabinetSwitch;
      const id = await shell.host.launch(definition.key);
      await shell.host.execute('collation/mark-sheet@1', id);
      await shell.saveLayout();
      const noUnstoredRoute =
        resources.current.workspace.routes.length === 0 &&
        !(await resources.list()).some((entry) => entry.name === 'sheet.ink');
      const refused = (await shell.activate(b.id)) === false;
      const activeAfterVeto = resources.current.name;
      const old = scopes[0];
      const stillEditable = !(old.signal.aborted || old.lease.closed);
      await shell.host.execute('collation/file-sheet@1', id);
      // The Document is saved but its new Window has never been published. Reading the
      // old on-disk Desktop before publishing must not lose the current arrangement.
      const sameChoiceAccepted = await shell.activate(a.id);
      const retainedOnReselect =
        sameChoiceAccepted &&
        !old.signal.aborted &&
        shell.host.snapshot().instances.some((r) => r.id === id);
      const savedRoute = shell.host.snapshot().instances[0].routes[0];
      const changed = await shell.activate(b.id);
      const activeAfterSwitch = resources.current.name;
      const noLiveInstance = !shell.host.running(definition.key);
      const expired = old.lease.closed && old.signal.aborted;
      let rejectsOldEditor = false;
      try {
        old.editor.read();
      } catch {
        rejectsOldEditor = true;
      }
      // Open A and publish it once while the proofreader is uninstalled. Reinstall
      // in B and verify recovery from the arrangement actually written by that save.
      await shell.host.withdraw(definition.key);
      await shell.activate(a.id);
      const dormant = shell.host.snapshot().instances[0];
      const retainedWhileAbsent =
        !shell.host.running(definition.key) &&
        dormant.id === id &&
        dormant.routes.includes(savedRoute) &&
        resources.current.workspace.routes.some((ref) => ref.id === savedRoute);
      await shell.activate(b.id);
      shell.host.register(definition);
      await shell.activate(a.id);
      const recovered = scopes[1].editor.read();
      const recoveredId = shell.host.snapshot().instances[0].id === id;
      const shutdown = await shell.dispose();
      const allExpired = scopes.every((s) => s.signal.aborted && s.lease.closed);
      return {
        refused,
        activeAfterVeto,
        stillEditable,
        changed,
        activeAfterSwitch,
        noLiveInstance,
        expired,
        rejectsOldEditor,
        noUnstoredRoute,
        retainedOnReselect,
        retainedWhileAbsent,
        recovered,
        recoveredId,
        shutdown,
        allExpired,
        closures: released.length,
      };
    }, roots);
    assert.deepEqual(evidence, {
      refused: true,
      activeAfterVeto: 'A',
      stillEditable: true,
      changed: true,
      activeAfterSwitch: 'B',
      noLiveInstance: true,
      expired: true,
      rejectsOldEditor: true,
      noUnstoredRoute: true,
      retainedOnReselect: true,
      retainedWhileAbsent: true,
      recovered: 'folio A',
      recoveredId: true,
      shutdown: true,
      allExpired: true,
      closures: 2,
    });
    const image = await readFile(join(folders[0], 'sheet.ink'), 'utf8');
    assert.ok(image.includes('folio A'));
    await assert.rejects(readFile(join(folders[1], 'sheet.ink')), { code: 'ENOENT' });
    assert.deepEqual(faults, []);
    return { ...evidence, errors: faults };
  } finally {
    await page.close();
    await rm(directory, { recursive: true, force: true });
  }
}
