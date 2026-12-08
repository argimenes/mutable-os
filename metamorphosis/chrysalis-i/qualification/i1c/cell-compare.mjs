import assert from 'node:assert/strict';
import { CellRuns } from '../../core/cell-runs.ts';
import { source, timed, rng, stats, sequences } from './workloads.mjs';
const result = [];
const heap = () => {
  global.gc();
  return process.memoryUsage().heapUsed;
};
for (const n of [1000, 10000, 100000, 1000000]) {
  for (const kind of ['array', 'linked', 'runs', 'sparse']) {
    const text = sequences.chunk(source(n)),
      base = heap(),
      pick = rng(551),
      work = { allocated: 0, copied: 0, released: 0, indexWrites: 0, lookups: 0 };
    const make = (scalar) => {
      work.allocated++;
      return { scalar };
    };
    let at, splice, close;
    const [buildMs] = timed(() => {
      if (kind === 'runs') {
        const r = new CellRuns(n, (a, b) => text.slice(a, b), work);
        at = (i) => r.at(i);
        splice = (a, d, s) => r.splice(a, d, [...s].length);
        close = () => r.close();
      } else if (kind === 'array') {
        let cells = Array.from(text.read(), make);
        at = (i) => cells[i];
        splice = (a, d, s) => {
          cells = cells.slice(0, a).concat(Array.from(s, make), cells.slice(a + d));
          work.copied += cells.length;
          work.released += d;
        };
        close = () => {
          cells = [];
        };
      } else if (kind === 'linked') {
        const head = {},
          tail = { prev: head };
        head.next = tail;
        function insert(after, scalar) {
          const item = make(scalar);
          item.prev = after;
          item.next = after.next;
          item.next.prev = item;
          after.next = item;
          return item;
        }
        for (const c of text.read()) insert(tail.prev, c);
        let finger = head,
          pos = -1;
        at = (i) => {
          while (pos < i) {
            finger = finger.next;
            pos++;
            work.lookups++;
          }
          while (pos > i) {
            finger = finger.prev;
            pos--;
            work.lookups++;
          }
          return finger;
        };
        splice = (a, d, s) => {
          let cursor = at(a - 1);
          while (d--) {
            const old = cursor.next;
            cursor.next = old.next;
            old.next.prev = cursor;
            old.next = old.prev = null;
            work.released++;
          }
          for (const c of s) cursor = insert(cursor, c);
        };
        close = () => {
          finger = head;
          head.next = tail;
          tail.prev = head;
        };
      } else {
        let map = new Map();
        at = (i) => {
          if (!map.has(i)) map.set(i, make(text.slice(i, i + 1)));
          return map.get(i);
        };
        splice = (a, d, s) => {
          const next = new Map(),
            shift = [...s].length - d;
          for (const [p, cell] of map) {
            work.lookups++;
            if (p < a) next.set(p, cell);
            else if (p >= a + d) next.set(p + shift, cell);
            else work.released++;
          }
          map = next;
        };
        close = () => map.clear();
      }
    });
    const initialBytes = heap() - base;
    const [sequentialMs] = timed(() => {
      for (let i = 0; i < Math.min(2048, n); i++) at(i);
    });
    const coord = [],
      mutation = [];
    for (let i = 0; i < 20; i++) {
      const p = pick(n - 2),
        [ms, original] = timed(() => at(p));
      coord.push(ms);
      const before = at(p + 1);
      text.prepare(p, p, 'G').install();
      mutation.push(timed(() => splice(p, 0, 'G'))[0]);
      assert.equal(at(p + 1), original);
      assert.equal(at(p + 2), before);
      text.prepare(p, p + 1, '').install();
      splice(p, 1, '');
      assert.equal(at(p), original);
    }
    const retained = heap() - base,
      [releaseMs] = timed(close);
    const afterClose = heap() - base;
    result.push({
      kind,
      n,
      buildMs,
      initialBytes,
      sequentialMs,
      index: stats(coord),
      insert: stats(mutation),
      retained,
      afterClose,
      releaseMs,
      work,
    });
  }
}
console.log(JSON.stringify(result, null, 2));
