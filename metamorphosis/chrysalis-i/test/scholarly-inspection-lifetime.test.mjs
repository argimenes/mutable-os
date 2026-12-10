/** Exercise the edition's dialog across reentrant expiry and late provider answers.
 * jsdom supplies elements. Its two missing dialog transitions are simulated here
 * with the public open bit and close event. The live Chrome gesture is a separate test.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — the edition Text surface owning the dialog.
 * [Property](../../ontology/glossary.md#term-property) — one scholarly header, possibly reached through several Segments.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { openScholarlyInspection } from '../extensions/edition-scholarly-inspection.mjs';

const firstTarget = 'c9024345-37db-425e-afd6-8c5f6af060dc';
const secondTarget = '00000000-0000-4000-8000-000000000042';
const traitHit = (id, value) => ({ header: { id, value, type: 'mutable/trait-reference@1' } });
const turn = () => new Promise(resolve => setImmediate(resolve));

/** Provide an isolated occurrence, visible host and dialog transitions to each case. */
function occurrence(t) {
  const dom = new JSDOM('<main></main>');
  const { window } = dom;
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new window.Event('close'));
  };
  const lifetime = new AbortController();
  t.after(() => { lifetime.abort(); window.close(); });
  return { host: window.document.querySelector('main'), lifetime };
}

test('an independently supplied Trait lookup can retire the surface during the first entry', async t => {
  const { host, lifetime } = occurrence(t);
  const seen = [];
  const hits = [traitHit(1, firstTarget), traitHit(2, secondTarget)];
  openScholarlyInspection(host, hits, lifetime.signal, id => {
    seen.push(id);
    lifetime.abort();
    return { id, type: 'Trait', name: 'Late answer' };
  });
  await turn();
  assert.deepEqual(seen, [firstTarget]);
  assert.equal(host.querySelectorAll('dialog').length, 0);
});

test('closing a dialog or retiring its surface suppresses an already-entered late lookup', async t => {
  for (const retirement of ['dialog close', 'surface abort']) {
    const { host, lifetime } = occurrence(t), task = Promise.withResolvers();
    const hit = traitHit(1, firstTarget);
    let lookups = 0;
    openScholarlyInspection(host, [hit, hit], lifetime.signal, () => {
      lookups++;
      return task.promise;
    });
    const dialog = host.querySelector('dialog'), rows = [...dialog.querySelectorAll('p')];
    assert.equal(rows.length, 1);
    assert.equal(lookups, 1);
    if (retirement === 'dialog close') dialog.close();
    else lifetime.abort();
    const before = rows[0].textContent;
    task.resolve({ id: firstTarget, type: 'Trait', name: 'Obsolete label' });
    await turn();
    assert.equal(rows[0].textContent, before);
    assert.equal(dialog.isConnected, false);
  }
});

test('a failed independent label read presents provider unavailability and preserves the authored target', async t => {
  const { host, lifetime } = occurrence(t);
  const hit = traitHit(1, firstTarget);
  openScholarlyInspection(host, [hit], lifetime.signal, id => ({
    id, type: 'Trait', get name() { throw Error('Independent label unavailable'); },
  }));
  await turn();
  const row = host.querySelector('p');
  assert.match(row.textContent, /unavailable/i);
  assert.ok(row.textContent.includes(firstTarget));
  assert.equal(hit.header.value, firstTarget);
});

test('unknown date metadata survives the visible dialog as literal text', t => {
  const { host, lifetime } = occurrence(t);
  const metadata = ['when|1495-12-08]', 'editor|<em>uncertain</em>'];
  const header = { id: 1, type: 'mutable/tei-date@1', value: null, meta: { authored: { metadata } } };
  openScholarlyInspection(host, [{ header }], lifetime.signal);
  const row = host.querySelector('p');
  assert.ok(row.textContent.includes(JSON.stringify(metadata)));
  assert.ok(row.textContent.includes('Date'));
  assert.equal(row.querySelector('em'), null);
  assert.equal(header.meta.authored.metadata, metadata);
});
