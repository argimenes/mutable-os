/**
 * Start the desktop host with temporary Caverns and exercise Folio through its actual workspace icon and managed iframe.
 * Verify source import, explicit native save, close handling and vault identity on a Cavern switch.
 *
 * Glossary
 * [Cavern identity](../../../metamorphosis/ontology/glossary.md#term-cavern-identity) — The identifier that scopes managed asset references and the active vault session.
 * [Vault](../../../metamorphosis/ontology/glossary.md#concept-vault) — The filesystem collection in which the native store opens and explicitly saves documents.
 * [Native .ink file](../../../metamorphosis/ontology/glossary.md#term-native-ink-file) — A serialized Mutable document containing canonical blocks and their placements.
 */
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import express from 'express';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { createCavernLifecycle } from '../../../dist/server/cavern-lifecycle.js';
const temp = await mkdtemp(path.join(tmpdir(), 'folio-desktop-'));
const vault = path.join(temp, 'Library');
await mkdir(path.join(vault, 'documents'), {
  recursive: true,
});
const preferences = path.join(temp, 'caverns.json');
const cavern = createCavernLifecycle({
  stateFile: preferences,
});
const api = express();
api.use(
  express.json({
    limit: '32mb',
  }),
);
api.use('/api/cavern', cavern.router);
api.use('/api', cavern.middleware);
const vite = await createServer({
  cacheDir: path.join(temp, 'vite'),
  plugins: [
    {
      name: 'fixture-vault',
      configureServer(s) {
        s.middlewares.use(api);
      },
    },
  ],
  server: {
    host: '127.0.0.1',
    port: 0,
    hmr: false,
  },
  optimizeDeps: {
    entries: ['index.html', 'folio/index.html'],
  },
});
let browser;
try {
  await vite.listen();
  const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
  /** Select or create the fixture Cavern through the live host. Return the admitted identity used to check the managed source after Save. */
  const openAndSelectStudyCavern = async (folder) => {
    const r = await fetch(origin + '/api/cavern/establish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        path: folder,
        intent: 'create',
        confirmed: true,
      }),
    });
    const value = await r.json();
    assert.ok(value.Success, value.Error);
    return value.Data.current;
  };
  const selected = await openAndSelectStudyCavern(vault);
  browser = await chromium.launch({
    channel: 'chrome',
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', console.error);
  page.on('dialog', (d) =>
    d.message() === 'Discard unsaved changes and close Folio?'
      ? d.dismiss()
      : d.accept(d.type() === 'prompt' ? d.defaultValue() : undefined),
  );
  await page.goto(origin, {
    waitUntil: 'commit',
  });
  await page
    .getByRole('dialog', {
      name: 'Index Cavern',
    })
    .getByRole('button', {
      name: 'Not now',
    })
    .click();
  const folioIcon = page.getByRole('button', {
    name: 'Folio',
    exact: true,
  });
  await folioIcon.dblclick();
  const readerFrame = page.locator('iframe[title="Folio reader"]');
  const folioWindow = page.locator('.reactive-window').filter({
    has: readerFrame,
  });
  const reader = readerFrame.contentFrame();
  await reader
    .getByText('Open a PDF or choose a saved publication in Library/documents.')
    .waitFor();
  await reader
    .getByLabel('Choose local PDF')
    .setInputFiles(new URL('../sources/corner.pdf', import.meta.url).pathname);
  await reader
    .getByRole('heading', {
      name: 'corner',
      exact: true,
    })
    .waitFor();
  assert.deepEqual(await readdir(path.join(vault, 'documents')), []);
  await folioWindow
    .getByRole('button', {
      name: 'Close window',
      exact: true,
    })
    .click();
  await reader
    .getByRole('heading', {
      name: 'corner',
      exact: true,
    })
    .waitFor();
  await folioWindow
    .getByRole('button', {
      name: 'Minimize window',
      exact: true,
    })
    .click();
  await folioIcon.focus();
  await folioIcon.press('Enter');
  await reader
    .getByRole('button', {
      name: 'Save *',
      exact: true,
    })
    .click();
  await reader
    .getByRole('button', {
      name: 'Save',
      exact: true,
    })
    .waitFor();
  assert.equal(page.url(), origin + '/');
  assert.equal(page.context().pages().length, 1);
  const file = path.join(vault, 'documents', 'corner.ink');
  const savedPublication = JSON.parse(await readFile(file));
  assert.equal(
    savedPublication.document.blocks[0].properties.metadata.folio.original.cavernId,
    selected.cavernGuid,
  );
  await folioWindow
    .getByRole('button', {
      name: 'Close window',
      exact: true,
    })
    .click();
  await readerFrame.waitFor({
    state: 'detached',
  });
  await folioIcon.dblclick();
  await reader
    .getByRole('link', {
      name: 'corner.ink',
    })
    .click();
  await reader
    .getByRole('button', {
      name: 'Reveal left leaf',
    })
    .click();
  await reader.locator('.folio-pdf canvas').waitFor();
  const hits = await page.evaluate(async () => {
    const r = await fetch('/api/native/vault/browse', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        vault: '.',
        mode: 'reconcile',
      }),
    });
    return (await r.json()).Data.documents;
  });
  assert.ok(
    hits.some(
      (row) =>
        row.title === 'corner' &&
        row.location.folder === 'documents' &&
        row.resourceId === savedPublication.resourceId,
    ),
  );
  const other = path.join(temp, 'Second');
  await openAndSelectStudyCavern(other);
  const stale = await page.evaluate(
    async () =>
      (
        await fetch('/api/folio/entity', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            op: 'create',
            id: crypto.randomUUID(),
            name: 'Stale',
          }),
        })
      ).status,
  );
  assert.equal(stale, 409);
  await page.goto(origin + '/folio/', {
    waitUntil: 'commit',
  });
  await page.getByText('Open a PDF or choose a saved publication in Second.').waitFor();
  await page
    .getByLabel('Choose local PDF')
    .setInputFiles(new URL('../sources/corner.pdf', import.meta.url).pathname);
  await page
    .getByRole('button', {
      name: 'Save *',
      exact: true,
    })
    .click();
  await page.waitForURL('**/folio/?file=corner.ink');
  assert.ok((await readdir(other)).includes('corner.ink'));
  console.log(
    'Desktop Folio passed manual Save, Flint discovery, PDF reopen, vault switch fencing and vault-root fallback.',
  );
} finally {
  await browser?.close();
  vite.httpServer?.closeAllConnections();
  await vite.close();
  await cavern.close();
  await rm(temp, {
    recursive: true,
    force: true,
  });
}
// The compiled filesystem helper keeps a process-wide worker alive after the fixture closes.
process.exit(0);
