/** Independently check exact order, retained nodes and bounded candidate work.
 * Glossary. [Bounded work](../../../ontology/glossary.md#term-bounded-work)
 * holds a placement operation constant while unrelated rows increase.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { createOrderedPlacement, newPlacementWork } from './ordered-placement.ts';

test('fixed local operations retain nodes and exact order at 64, 512 and 1,024 peers', () => {
  for (const population of [64, 512, 1024]) {
    const { window } = new JSDOM('<main></main>');
    const container = window.document.querySelector('main');
    const scope = new AbortController();
    const work = newPlacementWork();
    const retained = new Map();
    let releases = 0;
    const collection = createOrderedPlacement({
      container, lifetime: scope.signal, work,
      compareRank: (a, b) => a - b,
      mount(value) {
        const node = window.document.createElement('button');
        node.textContent = value;
        retained.set(value, node);
        return { node, update: text => { node.textContent = text; }, dispose: () => { releases++; } };
      },
    });
    const row = (key, rank, shown = true) => ({ key, rank, shown, value: key });
    const source = new Map(Array.from({ length: population }, (_, index) => {
      const key = String(index).padStart(4, '0');
      return [key, row(key, index)];
    }));
    collection.replace(1, source.values());
    const survivor = retained.get('0000');
    const neutral = retained.get('0001');
    const verifyOrder = () => assert.deepEqual(
      Array.from(container.children, element => element.textContent),
      [...source.values()].filter(item => item.shown)
        .sort((a, b) => a.rank - b.rank || a.key.localeCompare(b.key)).map(item => item.key),
    );
    verifyOrder();
    assert.equal(collection.apply(1, [{ kind: 'remove', key: '0000' }]), false);
    assert.throws(() => collection.apply(3, []), /sequence/);

    const mutation = new window.MutationObserver(() => {});
    mutation.observe(container, { childList: true });
    const before = { ...work };
    survivor.focus();
    source.set('0000', row('0000', population));
    collection.apply(2, [{ kind: 'upsert', row: source.get('0000') }]);
    verifyOrder();
    assert.equal(container.lastElementChild, survivor);
    assert.equal(window.document.activeElement, survivor);
    for (const record of mutation.takeRecords())
      assert.ok([...record.addedNodes, ...record.removedNodes].every(node => node === survivor));
    assert.equal(work.bulkRows, before.bulkRows);
    assert.equal(work.indexAllocations - before.indexAllocations, 1);
    assert.ok(work.indexVisits - before.indexVisits < 5 * Math.ceil(Math.log2(population + 1)));
    assert.equal(work.moves - before.moves, 1);

    source.set('0000', row('0000', 0));
    collection.apply(3, [{ kind: 'upsert', row: source.get('0000') }]);
    assert.equal(container.firstElementChild, survivor);
    const afterReturn = { ...work };
    collection.apply(4, [{ kind: 'upsert', row: source.get('0000') }]);
    assert.equal(work.moves, afterReturn.moves);
    assert.equal(work.indexVisits, afterReturn.indexVisits);
    const first = row('start', -1), end = row('end', population + 1);
    source.set('start', first);
    source.set('end', end);
    source.set('0000', row('0000', 1));
    collection.apply(5, [
      { kind: 'upsert', row: first }, { kind: 'upsert', row: end },
      { kind: 'upsert', row: source.get('0000') },
    ]);
    verifyOrder();
    source.delete('start');
    source.delete('end');
    source.set('0000', row('0000', 1, false));
    collection.apply(6, [
      { kind: 'remove', key: 'start' }, { kind: 'remove', key: 'end' },
      { kind: 'upsert', row: source.get('0000') },
    ]);
    assert.equal(releases, 2);
    verifyOrder();
    source.set('0000', row('0000', 1));
    collection.replace(7, source.values());
    verifyOrder();
    assert.equal(container.firstElementChild, survivor);
    assert.equal(container.firstElementChild?.nextElementSibling, neutral);
    scope.abort();
    assert.equal(container.childElementCount, 0);
    assert.equal(releases, population + 2);
    assert.equal(collection.apply(8, []), false);
    mutation.disconnect();
    window.close();
  }
});

test('retirement during a row mount releases both the installed roots and the unfinished root', () => {
  const { window } = new JSDOM('<main></main>');
  const container = window.document.querySelector('main');
  const scope = new AbortController();
  const releases = [];
  const collection = createOrderedPlacement({
    container, lifetime: scope.signal, compareRank: (a, b) => a - b,
    mount(value) {
      if (value === 'late') scope.abort();
      return { node: window.document.createElement('div'), update() {}, dispose() { releases.push(value); } };
    },
  });
  const row = (key, rank) => ({ key, rank, shown: true, value: key });
  collection.replace(1, [row('first', 0), row('second', 1)]);
  assert.equal(collection.apply(2, [{ kind: 'upsert', row: row('late', 2) }]), false);
  assert.deepEqual(releases.sort(), ['first', 'late', 'second']);
  assert.equal(container.childElementCount, 0);
  window.close();
});

test('presenter disposal failure still releases every other mounted row', () => {
  const { window } = new JSDOM('<main></main>');
  const container = window.document.querySelector('main');
  const releases = [];
  const collection = createOrderedPlacement({
    container, lifetime: new AbortController().signal, compareRank: (a, b) => a - b,
    mount(value) {
      return { node: window.document.createElement('div'), update() {}, dispose() {
        releases.push(value);
        if (value === 'broken') throw Error('Presenter release failed');
      } };
    },
  });
  collection.replace(1, ['broken', 'healthy'].map((key, rank) => ({ key, rank, shown: true, value: key })));
  assert.throws(() => collection.dispose(), AggregateError);
  assert.deepEqual(releases, ['broken', 'healthy']);
  assert.equal(container.childElementCount, 0);
  assert.equal(collection.apply(2, []), false);
  window.close();
});
