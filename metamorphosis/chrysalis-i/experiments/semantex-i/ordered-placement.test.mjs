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

test('a refused collection gap changes nothing, and admission resumes at a contiguous delta or a newer snapshot', () => {
  const { window } = new JSDOM('<main></main>');
  try {
    const container = window.document.querySelector('main');
    const work = newPlacementWork();
    const collection = createOrderedPlacement({
      container, lifetime: new AbortController().signal, work, compareRank: (left, right) => left - right,
      mount(value) {
        const node = window.document.createElement('div');
        node.textContent = value;
        return { node, update(text) { node.textContent = text; }, dispose() {} };
      },
    });
    const row = (key, rank) => ({ key, rank, shown: true, value: key });
    const visible = () => [...container.children].map(node => node.textContent);
    const upsert = row => ({ kind: 'upsert', row });
    collection.replace(1, [row('a', 1)]);
    const anchor = container.firstElementChild;
    const firstWork = { ...work };
    assert.throws(() => collection.apply(3, [upsert(row('never-published', 0))]), /sequence gap/);
    assert.deepEqual(visible(), ['a']);
    assert.deepEqual(work, firstWork);
    assert.equal(container.firstElementChild, anchor);

    // Directly exercise the receiver's last-installed sequence. Native LER
    // never sends a future ordinal ahead of the pending one.
    assert.equal(collection.apply(2, [upsert(row('b', 2))]), true);
    assert.deepEqual(visible(), ['a', 'b']);
    assert.equal(collection.apply(3, [upsert(row('c', 3))]), true);
    assert.deepEqual(visible(), ['a', 'b', 'c']);
    assert.equal(collection.apply(3, [{ kind: 'remove', key: 'a' }]), false);
    assert.throws(() => collection.apply(5, [{ kind: 'remove', key: 'a' }]), /sequence gap/);
    assert.equal(collection.replace(6, [row('a', 1), row('d', 0)]), true);
    assert.equal(collection.replace(5, []), false);
    assert.equal(collection.apply(6, []), false);
    assert.deepEqual(visible(), ['d', 'a']);
    assert.equal(container.lastElementChild, anchor);
    collection.dispose();
  } finally { window.close(); }
});

test('snapshot preparation cannot publish a nested delta or reinstall a retired collection', () => {
  const { window } = new JSDOM('<main></main>');
  try {
    const container = window.document.querySelector('main');
    const scope = new AbortController();
    const released = [];
    const work = newPlacementWork();
    const collection = createOrderedPlacement({
      container, lifetime: scope.signal, work, compareRank: (left, right) => left - right,
      mount(value) {
        return { node: window.document.createElement('div'), update() {}, dispose() { released.push(value); } };
      },
    });
    const row = (key, rank = 0) => ({ key, rank, shown: true, value: key });
    collection.replace(1, [row('installed')]);
    const installed = container.firstElementChild;
    function* reentrantSnapshot() {
      collection.apply(2, [{ kind: 'upsert', row: row('nested') }]);
      yield row('replacement');
    }
    assert.throws(() => collection.replace(2, reentrantSnapshot()), /Reentrant ordered collection publication/);
    assert.equal(container.childElementCount, 1);
    assert.equal(container.firstElementChild, installed);
    assert.deepEqual(released, []);
    assert.equal(collection.apply(2, []), true);
    function* retiringSnapshot() {
      scope.abort();
      yield row('after-retirement');
    }
    const beforeRetirement = { ...work };
    assert.equal(collection.replace(3, retiringSnapshot()), false);
    assert.equal(container.childElementCount, 0);
    assert.deepEqual(released, ['installed']);
    assert.equal(work.indexAllocations, beforeRetirement.indexAllocations);
    assert.equal(collection.replace(4, [row('late')]), false);
  } finally { window.close(); }
});

test('an admitted content failure retires every root and refuses any later delivery', () => {
  const { window } = new JSDOM('<main></main>');
  try {
    const container = window.document.querySelector('main');
    const released = [];
    const collection = createOrderedPlacement({
      container, lifetime: new AbortController().signal, compareRank: (left, right) => left - right,
      mount(value) {
        return {
          node: window.document.createElement('div'),
          update() { throw Error('Admitted content failed'); },
          dispose() { released.push(value); },
        };
      },
    });
    const row = (key, rank, value = key) => ({ key, rank, shown: true, value });
    collection.replace(1, [row('removal', 0), row('survivor', 1), row('failure', 2)]);
    assert.throws(() => collection.apply(2, [
      { kind: 'remove', key: 'removal' },
      { kind: 'upsert', row: row('failure', 2, 'replacement') },
      { kind: 'upsert', row: row('mounted-during-apply', 3) },
    ]), /Admitted content failed/);
    assert.equal(container.childElementCount, 0);
    assert.deepEqual(released.sort(), ['failure', 'mounted-during-apply', 'removal', 'survivor']);
    assert.equal(collection.apply(3, []), false);
    assert.equal(collection.replace(4, [row('late', 0)]), false);
  } finally { window.close(); }
});

test('mixed multi-key deltas settle final neighbours and dispose only removed roots', () => {
  const { window } = new JSDOM('<main></main>');
  try {
    const container = window.document.querySelector('main');
    const scope = new AbortController();
    const work = newPlacementWork();
    const mounts = new Map();
    const releases = new Map();
    const collection = createOrderedPlacement({
      container, lifetime: scope.signal, work, compareRank: (left, right) => left - right,
      mount(value) {
        const node = window.document.createElement('button');
        const { key } = value;
        node.dataset.key = key;
        node.textContent = value.label;
        mounts.set(key, node);
        return { node, update(next) { node.textContent = next.label; }, dispose() {
          releases.set(node, (releases.get(node) ?? 0) + 1);
        } };
      },
    });
    const row = (key, rank, shown = true, label = key) => ({ key, rank, shown, value: { key, label } });
    const upsert = row => ({ kind: 'upsert', row });
    const remove = key => ({ kind: 'remove', key });
    const model = new Map([
      row('a', 0), row('b', 1), row('c', 2), row('d', 3), row('e', 4), row('f', 5), row('g', 6), row('h', 7, false),
    ].map(row => [row.key, row]));
    const verifyOrder = () => assert.deepEqual(
      [...container.children].map(node => [node.dataset.key, node.textContent]),
      [...model.values()].filter(row => row.shown).sort((left, right) => left.rank - right.rank
        || left.key.localeCompare(right.key)).map(row => [row.key, row.value.label]),
    );
    collection.replace(1, model.values());
    const initial = new Map(mounts);
    verifyOrder();
    assert.equal(mounts.has('h'), false);
    const changes = new window.MutationObserver(() => {});
    changes.observe(container, { childList: true });
    let delivery = 1;

    /** Apply an independently modelled batch and inspect native mutations
     * before the next admitted change. Each root must retain its interval. */
    function verifyBatch(edits, allowedKeys) {
      const before = { ...work };
      for (const edit of edits) {
        if (edit.kind === 'remove') model.delete(edit.key);
        else model.set(edit.row.key, edit.row);
      }
      assert.equal(collection.apply(++delivery, edits), true);
      verifyOrder();
      for (const record of changes.takeRecords()) {
        for (const node of [...record.removedNodes, ...record.addedNodes])
          assert.ok(allowedKeys.includes(node.dataset.key), 'unexpected structural change: ' + node.dataset.key);
      }
      assert.equal(work.bulkRows, before.bulkRows);
    }

    initial.get('b').focus();
    verifyBatch([
      upsert(row('b', 7)), upsert(row('f', 1)), remove('a'), upsert(row('h', 2)),
      upsert(row('d', 8, false)), upsert(row('e', 4, true, 'updated')), upsert(row('z', -1)),
    ], ['a', 'b', 'd', 'f', 'h', 'z']);
    assert.equal(window.document.activeElement, initial.get('b'));
    assert.equal(container.querySelector('[data-key="e"]'), initial.get('e'));
    assert.equal(releases.get(initial.get('a')), 1);
    assert.equal(releases.has(initial.get('d')), false);

    // The sequence stays available when duplicate keys refuse the whole batch.
    assert.throws(() => collection.apply(delivery + 1, [remove('g'), upsert(row('g', 3))]), /Duplicate key/);
    verifyOrder();
    assert.equal(changes.takeRecords().length, 0);
    const previousH = mounts.get('h');
    verifyBatch([
      upsert(row('d', 2)), upsert(row('h', -2)), remove('z'), upsert(row('b', -2)), remove('f'),
    ], ['b', 'd', 'f', 'h', 'z']);
    assert.equal(container.querySelector('[data-key="d"]'), initial.get('d'));
    assert.equal(container.querySelector('[data-key="h"]'), previousH);
    assert.equal(releases.get(initial.get('f')), 1);
    verifyBatch([upsert(row('a', 7)), remove('d'), upsert(row('c', 2, false))], ['a', 'c', 'd']);
    assert.notEqual(mounts.get('a'), initial.get('a'));
    assert.equal(releases.get(initial.get('d')), 1);
    scope.abort();
    changes.disconnect();
    assert.equal(container.childElementCount, 0);
    assert.equal(work.mounts, work.disposals);
    assert.ok([...releases.values()].every(count => count === 1));
    assert.equal(releases.size, work.mounts);
  } finally { window.close(); }
});
