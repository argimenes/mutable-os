/** Drive stock inverse controls and inspect their exact wire requests. The
 * browser's real Cabinet writer admits the independent fixture population.
 *
 * Glossary
 * [Revision](../../../ontology/glossary.md#term-revision) — opaque SQLite observation token shared by every page in a session.
 * [Standoff Property](../../../ontology/glossary.md#concept-standoff-property) — owner-local identity in the saved fixture.
 */
import assert from 'node:assert/strict';

/** Write one native Document with enough exact source marks and a same-label
 * control. Leave every mark unenrolled until the mounted writer is acquired. */
export async function prepareInverseBrowserSource(repository, target, control) {
  const source = await repository.create('Page population.ink', { text: 'Inverse population.' });
  const handles = [...Array(28).fill(target), control].map(value => source.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1', owner: { kind: 'document' }, value,
    segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 1 } }],
  }, source.revision).property);
  await source.save();
  const properties = handles.map(handle => source.semantics.authoredId(handle));
  const binding = { key: source.key, document: source.owner };
  source.close();
  return { binding, properties };
}

/** Observe three mounted pages, stale retirement in both paging directions,
 * an actual denied ticket read, and delivery of an obsolete prior-mode response. */
export async function qualifyMountedInverse({ page, cardex, source, writerRequest, subject, originalMark }) {
  const writer = writerRequest.postDataJSON();
  const { 'content-length': _length, ...headers } = await writerRequest.allHeaders();
  const nativeWrite = async change => {
    const response = await page.request.post(writerRequest.url(), {
      headers, data: { ...writer, change: { ...change, operationId: crypto.randomUUID() } },
    });
    assert.equal(response.status(), 200, await response.text());
    return (await response.json()).id;
  };
  const enrol = property => nativeWrite({ kind: 'enrol', property,
    binding: { ...source.binding, activation: writer.root } });
  const authored = [originalMark];
  for (const property of source.properties.slice(0, 24)) authored.push(await enrol(property));
  const other = await enrol(source.properties.at(-1));
  const enriched = [authored[2], other].sort();
  for (const markId of enriched) await nativeWrite({ kind: 'associate', markId, expected: null,
    target: subject, role: 'inverse fixture association' });
  authored.sort();

  const queryArguments = [];
  const observe = request => {
    const payload = request.url().endsWith('/file') && request.postDataJSON();
    if (payload?.op === 'knowledge-standoff-read' && payload.query.kind === 'inverse') queryArguments.push(payload.query);
  };
  page.on('request', observe);
  const click = name => cardex.getByRole('button', { name, exact: true }).click();
  const resultArea = cardex.getByRole('region', { name: 'Enrolled annotation results' });
  const ids = async () => (await resultArea.getByRole('button', { name: /[a-f0-9]{8}-[a-f0-9-]{27}/i }).allTextContents())
    .map(label => label.match(/[a-f0-9]{8}-[a-f0-9-]{27}/i)[0]);
  /** Wait for the browser to publish the native ordered IDs from one page. */
  async function expectIds(expected) {
    await resultArea.evaluate((root, wanted) => new Promise(resolve => {
      const ready = () => {
        const actual = [...root.querySelectorAll('button')]
          .map(button => button.textContent.match(/[a-f0-9]{8}-[a-f0-9-]{27}/i)?.[0]).filter(Boolean);
        return JSON.stringify(actual) === JSON.stringify(wanted);
      };
      if (ready()) { resolve(); return; }
      const observer = new MutationObserver(() => {
        if (ready()) { observer.disconnect(); clearTimeout(deadline); resolve(); }
      });
      const deadline = setTimeout(() => { observer.disconnect(); resolve(); }, 4000);
      observer.observe(root, { childList: true, subtree: true });
    }), expected);
    assert.deepEqual(await ids(), expected);
  }
  const run = () => click('Find enrolled annotations');
  const next = () => click('Next enrolled page');
  const previous = () => click('Previous enrolled page');
  const marks = (set, index) => set.slice(index * 12, (index + 1) * 12);
  async function expectStale() {
    await cardex.getByText(/Graph changed\. Run the inverse query again/).waitFor();
    assert.deepEqual(await ids(), []);
    for (const name of ['Previous enrolled page', 'Next enrolled page'])
      assert.equal(await cardex.getByRole('button', { name, exact: true }).count(), 0);
  }

  try {
    await click('Open authored referent ' + subject.id);
    await click('Explore enrolled annotations');
    await run();
    await expectIds(marks(authored, 0));
    await next();
    await expectIds(marks(authored, 1));
    const originalRevision = queryArguments.at(-1).revision;
    assert.equal(typeof originalRevision, 'string');
    await next();
    await expectIds(marks(authored, 2));
    await previous();
    await expectIds(marks(authored, 1));
    await previous();
    await expectIds(marks(authored, 0));
    assert.equal(queryArguments.at(-1).after, undefined);
    assert.equal(queryArguments.at(-1).revision, originalRevision);
    await next();
    await expectIds(marks(authored, 1));

    const denyTicket = async route => {
      const payload = route.request().postDataJSON();
      if (payload?.query?.kind !== 'inverse') return route.fallback();
      const response = await route.fetch({ postData: { ...payload, ticket: crypto.randomUUID() } });
      assert.equal(response.status(), 400);
      await route.fulfill({ response });
    };
    await page.route('**/file', denyTicket);
    await next();
    await cardex.getByText(/Enrolled annotations unavailable · Cabinet Knowledge capability retired/).waitFor();
    await page.unroute('**/file', denyTicket);
    assert.deepEqual(await ids(), marks(authored, 1));

    authored.push(await enrol(source.properties[24]));
    authored.sort();
    await next();
    await expectStale();
    await run();
    await expectIds(marks(authored, 0));
    assert.equal(queryArguments.at(-1).revision, undefined);
    await next();
    await expectIds(marks(authored, 1));
    const restartRevision = queryArguments.at(-1).revision;
    assert.notEqual(restartRevision, originalRevision);
    authored.push(await enrol(source.properties[25]));
    authored.sort();
    await previous();
    await expectStale();
    assert.equal(queryArguments.at(-1).revision, restartRevision);
    assert.equal(queryArguments.at(-1).after, undefined);
    await run();
    await expectIds(marks(authored, 0));
    await next();
    await expectIds(marks(authored, 1));
    await next();
    await expectIds(marks(authored, 2));

    const received = Promise.withResolvers(), release = Promise.withResolvers(), completed = Promise.withResolvers();
    let held = false;
    const delay = async route => {
      const payload = route.request().postDataJSON();
      if (held || payload?.query?.kind !== 'inverse') return route.fallback();
      held = true;
      try {
        const response = await route.fetch();
        assert.equal(response.status(), 200);
        const result = await response.json();
        assert.deepEqual(result.rows.map(row => row.id), marks(authored, 1));
        received.resolve();
        await release.promise;
        await route.fulfill({ response }).catch(() => {});
        completed.resolve();
      } catch (error) { received.reject(error); completed.reject(error); }
    };
    await page.route('**/file', delay);
    try {
      await previous();
      await received.promise;
      await cardex.getByLabel('Enrolled annotation query').selectOption('enrichment-target');
      await run();
      await expectIds(enriched);
      release.resolve();
      await completed.promise;
      await expectIds(enriched);
    } finally { release.resolve(); await page.unroute('**/file', delay); }
    assert.ok(queryArguments.every(query => query.target.id === subject.id && query.target.cabinet === subject.cabinet &&
      query.limit === 12 && (query.after === undefined || query.revision !== undefined)));
    return { authored, enriched, sameLabelOther: other, unenrolledProperties: source.properties.slice(26, 28),
      queryArguments };
  } finally { page.off('request', observe); }
}
