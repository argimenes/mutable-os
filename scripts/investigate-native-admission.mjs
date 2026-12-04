// Run through qualify-persistent-space.mjs. All source files live in its disposable vault.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { paragraphFixture } from './qualify-scrollspace.mjs';

export async function qualify({ page, url, root, source, output, newSpace, browser, serverAudit = [] }) {
  const sample = await readFile(source),
    files = {},
    runs = [],
    http = [];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  async function fixture(name, size) {
    const f = JSON.parse(paragraphFixture(sample, size)),
      d = f.document,
      id = crypto.randomUUID();
    d.blocks.find((b) => b.id === f.resourceId).id = id;
    f.resourceId = d.resourceId = d.root.target.blockId = id;
    d.root.placementId = crypto.randomUUID();
    // The full-density 5k fixture exceeds the 20 MiB native-open limit.
    if (size === 5000)
      for (const b of d.blocks)
        if (b.properties.standoffProperties)
          b.properties.standoffProperties = b.properties.standoffProperties.slice(0, 4);
    const wire = JSON.stringify(f);
    await writeFile(path.join(root, name + '.ink'), wire);
    files[name] = {
      id,
      size,
      blocks: d.blocks.length,
      bytes: Buffer.byteLength(wire),
      chars: d.blocks.reduce(
        (n, b) => n + (b.inline ?? []).reduce((s, a) => s + Array.from(a.text ?? '').length, 0),
        0,
      ),
      annotations: d.blocks.reduce((n, b) => n + (b.properties.standoffProperties ?? []).length, 0),
    };
  }
  for (const n of [10, 100, 1000, 5000]) await fixture('n' + n, n);
  for (const m of [100, 1000, 5000]) await fixture('m' + m, m);
  const title = 'Admission';
  await writeFile(
    path.join(root, title + '.scroll'),
    JSON.stringify(newSpace(title, files.n1000.id, 'letters/n1000.ink')),
  );
  page.on('requestfinished', async (r) => {
    if (!r.url().includes('/api/')) return;
    const s = await r.sizes().catch(() => ({}));
    http.push({
      path: new URL(r.url()).pathname,
      ms: r.timing().responseEnd,
      bytes: s.responseBodySize,
    });
  });
  const open = (name) =>
    page.evaluate((name) => fixture.n.open({ folder: 'letters', filename: name + '.ink' }), name);
  const info = () =>
    page.evaluate(() => {
      const { e } = fixture,
        s = e.repository.readState();
      return {
        C: Object.keys(s.contents).length,
        P: Object.keys(s.placements).length,
        bank: Object.values(s.contents).some((c) => c.viewType === 'workspace-object-bank-block'),
        sessions: e.documentSessions.sessions().length,
        views: e.projections.size,
      };
    });
  const reset = async () => {
    await page.goto(url + '?desktop', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.fixture);
  };
  const start = () =>
    page.evaluate(() => {
      window.materialStages = {};
      window.admissionTimings = {};
    });
  const results = () =>
    page.evaluate(() => ({ functions: window.materialStages, stages: window.admissionTimings }));
  const heap = async () => (await cdp.send('Runtime.getHeapUsage')).usedSize;
  const save = () =>
    writeFile(
      path.join(output, 'measurements.json'),
      JSON.stringify({ browser: browser.version(), fixture: files, runs }, null, 1),
    );
  const shell = page.locator('.persistent-space'),
    flow = shell.locator('.space-sheet .reactive-standoff-flow').first();
  async function desktop() {
    await page.locator('[data-desktop-application=scrollspace]').dblclick();
    await shell
      .getByRole('button', { name: /Admission\.scroll/ })
      .first()
      .waitFor();
  }
  async function activate() {
    await shell
      .getByRole('button', { name: /Admission\.scroll/ })
      .first()
      .evaluate((el) => el.click());
    await flow.waitFor({ timeout: 90000 });
    await flow.click();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }
  async function measure(n, m, mode, repeat) {
    await reset();
    if (m) await open('m' + m);
    if (mode === 'views')
      await page.evaluate(
        (id) => {
          const { e } = fixture,
            pk = e.repository.readCanonicalResourceBoundary(id).rootPlacementKey;
          for (let i = 0; i < 4; i++) e.createView('resident-' + i, pk);
        },
        files['m' + m].id,
      );
    if (mode === 'sessions') {
      await desktop();
      await activate();
    }
    if (mode === 'surface') await desktop();
    const before = await info();
    if (mode === 'memory') {
      await cdp.send('HeapProfiler.collectGarbage');
      await cdp.send('HeapProfiler.startSampling', {
        samplingInterval: 16384,
        includeObjectsCollectedByMajorGC: true,
        includeObjectsCollectedByMinorGC: true,
      });
    }
    const heapBefore = await heap();
    http.length = 0;
    serverAudit.length = 0;
    await start();
    const t = performance.now();
    if (mode === 'surface') await activate();
    else await open('n' + n);
    const ms = performance.now() - t;
    const measured = await results(),
      heapEnd = await heap(),
      after = await info();
    assert.equal(after.C - before.C, files['n' + n].blocks + (before.bank ? 0 : 1));
    const record = {
      n,
      m,
      mode,
      repeat,
      ms,
      before,
      after,
      ...measured,
      http: http.slice(),
      server: structuredClone(serverAudit),
      heapBefore,
      heapEnd,
    };
    if (mode === 'surface') {
      const old = await flow.innerText();
      await page.keyboard.insertText('Q');
      record.typed = (await flow.innerText()) !== old;
      assert.ok(record.typed);
    }
    if (mode === 'memory') {
      const { profile } = await cdp.send('HeapProfiler.stopSampling');
      record.sampledAllocationBytes = profile.samples.reduce((s, x) => s + x.size, 0);
      await cdp.send('HeapProfiler.collectGarbage');
      record.heapAfterGC = await heap();
    }
    runs.push(record);
    await save();
    console.log(mode, n, m, repeat, Math.round(ms));
  }
  if (process.env.NATIVE_ADMISSION_PROTOCOL) {
    for (let i = 0; i < 3; i++) {
      await reset();
      await desktop();
      serverAudit.length = 0;
      await page.evaluate(() => {
        const observations = (window.protocolTimes = []);
        function sync(target, name, select = () => true) {
          const original = target[name];
          target[name] = function (...args) {
            if (!select(args)) return original.apply(this, args);
            const start = performance.now();
            try {
              return original.apply(this, args);
            } finally {
              observations.push({ name, ms: performance.now() - start });
            }
          };
        }
        const original = Response.prototype.json;
        Response.prototype.json = async function (...args) {
          const start = performance.now();
          try {
            return await original.apply(this, args);
          } finally {
            observations.push({
              name: 'response.json',
              url: new URL(this.url).pathname,
              ms: performance.now() - start,
            });
          }
        };
        sync(JSON, 'parse', (a) => typeof a[0] === 'string' && a[0].length > 1000000);
        sync(TextEncoder.prototype, 'encode', (a) => a[0]?.length > 1000000);
        sync(TextDecoder.prototype, 'decode', (a) => a[0]?.byteLength > 1000000);
        sync(fixture.e, 'createView');
        sync(fixture.e.documentSessions, 'mount');
      });
      await activate();
      runs.push({
        repeat: i,
        client: await page.evaluate(() => window.protocolTimes),
        server: structuredClone(serverAudit),
      });
    }
    await writeFile(path.join(output, 'protocol.json'), JSON.stringify(runs, null, 1));
    return;
  }
  if (process.env.NATIVE_ADMISSION_INPUT) {
    for (let i = 0; i < 3; i++) {
      await reset();
      await desktop();
      await page.evaluate(() => {
        window.clickedAt = performance.now();
      });
      await shell
        .getByRole('button', { name: /Admission\.scroll/ })
        .first()
        .evaluate((el) => el.click());
      await flow.waitFor();
      await flow.click();
      const old = await flow.innerText();
      await page.evaluate(() => {
        const repo = fixture.e.repository;
        window.beforeType = performance.now();
        window.revisionBefore = repo.readState().revision;
        window.stopEdit = repo.subscribeChanges((change) => {
          window.lastEdit = {
            ms: performance.now() - window.clickedAt,
            handlerInterval: performance.now() - window.beforeType,
            revision: repo.readState().revision,
            delta: repo.readState().revision - window.revisionBefore,
            inline: !!change.inlineOwner,
            label: change.label,
          };
        });
      });
      await page.keyboard.insertText('Q');
      assert.notEqual(await flow.innerText(), old);
      const result = await page.evaluate(() => {
        window.stopEdit();
        return window.lastEdit;
      });
      assert.ok(result.inline && result.delta === 1);
      runs.push({ repeat: i, ...result });
    }
    await writeFile(path.join(output, 'first-input.json'), JSON.stringify(runs, null, 1));
    return;
  }
  if (process.env.NATIVE_ADMISSION_DETAIL) {
    for (let i = 0; i < 3; i++) {
      await reset();
      await desktop();
      await start();
      const cloneCounts = () =>
        page.evaluate(() => {
          const orig = window.structuredClone,
            rows = {};
          window.structuredClone = function (v, ...args) {
            const start = performance.now(),
              out = orig.call(this, v, ...args);
            const elapsed = performance.now() - start;
            const batch = Array.isArray(v) ? v[0] : v;
            let group = 'other',
              C = 0,
              P = 0;
            if (batch?.kind === 'record-batch') {
              C = Object.keys(batch.contents).length;
              P = Object.keys(batch.placements).length;
              const erase = Object.values(batch.contents).some((x) => x === null);
              group = (Array.isArray(v) ? 'history ' : 'plan ') + (erase ? 'inverse' : 'forward');
            } else if (v && typeof v === 'object' && !Array.isArray(v)) {
              const keys = Object.keys(v);
              if (keys.length && v[keys[0]]?.viewType) {
                group = 'contents table';
                C = keys.length;
              }
            }
            const r = (rows[group] ??= { calls: 0, ms: 0, C: 0, P: 0 });
            r.calls++;
            r.ms += elapsed;
            r.C += C;
            r.P += P;
            return out;
          };
          window.finishClones = () => {
            window.structuredClone = orig;
            return rows;
          };
        });
      if (i === 2) await cloneCounts();
      serverAudit.length = 0;
      http.length = 0;
      await activate();
      const cold = { ...(await results()), server: structuredClone(serverAudit), http: http.slice() };
      cold.subscribers = await page.evaluate(() =>
        [...fixture.e.repository.changeSubscribers].map((fn) => ({
          projection: fn.toString().includes('appendChildren'),
          preview: fn.toString().slice(0, 135),
        })),
      );
      if (i === 2) cold.clones = await page.evaluate(() => finishClones());
      const before = await info();
      await start();
      serverAudit.length = 0;
      await open('n1000');
      const bound = {
        ...(await results()),
        before,
        after: await info(),
        server: structuredClone(serverAudit),
      };
      // Actual independent Space: new tab, same bound native source.
      const title = 'Occurrence' + i;
      await writeFile(
        path.join(root, title + '.scroll'),
        JSON.stringify(newSpace(title, files.n1000.id, 'letters/n1000.ink')),
      );
      await start();
      serverAudit.length = 0;
      http.length = 0;
      await page.evaluate(
        async ({ title }) => {
          const { s, e } = fixture;
          await e.commandRegistry.execute('scrollspace.open', {
            targetKey: s.projection.state.rootKey,
            args: { location: { folder: 'letters', filename: title + '.scroll' }, vaultRoot: 'letters' },
          });
        },
        { title },
      );
      await page.waitForFunction(
        () => document.querySelectorAll('.space-sheet .reactive-standoff-flow').length > 0,
      );
      await page.waitForFunction(() => window.materialStages?.checkSelected?.calls > 0);
      const crossSpace = {
        ...(await results()),
        after: await info(),
        server: structuredClone(serverAudit),
      };
      await open('n10');
      const body = await readFile(path.join(root, 'n10.ink'), 'utf8');
      await start();
      const fallback = await page.evaluate((body) => {
        const { e } = fixture;
        const bank = Object.values(e.repository.readState().contents).find(
          (c) => c.viewType === 'workspace-object-bank-block',
        );
        const r = window.auditAdmit(
          e.repository,
          new TextEncoder().encode(body),
          bank.key,
          undefined,
          window.admissionTimings,
        );
        return { reused: r.reused, members: r.members.length, functions: window.materialStages };
      }, body);
      assert.ok(fallback.reused);
      runs.push({ repeat: i, cold, bound, crossSpace, fallback });
      await writeFile(
        path.join(output, process.env.NATIVE_ADMISSION_REACTIVITY ? 'reactivity.json' : 'detail.json'),
        JSON.stringify({ runs }, null, 1),
      );
    }
    return;
  }
  for (let i = 0; i < 3; i++) {
    const cases = [
      [10, 0],
      [100, 0],
      [1000, 0],
      [5000, 0],
      [100, 100],
      [100, 1000],
      [100, 5000],
    ];
    for (const [n, m] of i % 2 ? cases.reverse() : cases) await measure(n, m, 'open', i);
    await measure(100, 1000, 'views', i);
    await measure(100, 0, 'sessions', i);
    await measure(1000, 0, 'surface', i);
    await measure(1000, 0, 'memory', i);
  }
  await reset();
  for (const extra of [0, 100]) {
    if (extra) for (let i = 0; i < extra; i++) await fixture('unopened' + i, 1);
    for (let i = 0; i < 4; i++) {
      serverAudit.length = 0;
      const t = performance.now();
      const found = await page.evaluate(
        (id) => fixture.n.resolveSpaceSources('letters', [{ id, hint: 'letters/n1000.ink' }]),
        files.n1000.id,
      );
      assert.equal(found.documents.length, 1);
      runs.push({
        mode: 'vault',
        extra,
        repeat: i,
        ms: performance.now() - t,
        server: structuredClone(serverAudit),
      });
    }
    await save();
  }
}
