// Qualification only. Each adapter returns immutable-looking numeric values to
// its caller. A stamp identifies a single experimental Block in scalar units.
export function transform(m, a, b, k) {
  let { start: s, end: e } = m;
  const d = k - (b - a);
  if (a === b) {
    if (s > a || (s === a && !m.left)) s += k;
    if (e > a || (e === a && m.right)) e += k;
  } else if (s >= b) {
    s += d;
    e += d;
  } else if (e > a) {
    if (s >= a && e <= b) {
      if (!k) return;
      s = a;
      e = a + k;
    } else {
      if (s >= a) s = a + k;
      e = e <= b ? a : e + d;
    }
  }
  return { ...m, start: s, end: e };
}
const fresh = () => ({
  examined: 0,
  written: 0,
  rebound: 0,
  relocated: 0,
  indexOps: 0,
  allocated: 0,
  released: 0,
  resolutions: 0,
  queryVisits: 0,
  slotsMoved: 0,
});
export class Numeric {
  constructor() {
    this.records = new Map();
    this.work = fresh();
  }
  add(m) {
    this.records.set(m.id, m);
  }
  remove(id) {
    this.records.delete(id);
  }
  values() {
    return [...this.records.values()];
  }
  edit(a, b, k) {
    const touched = [];
    for (const [id, m] of this.records) {
      this.work.examined++;
      const n = transform(m, a, b, k);
      if (!n || n.start !== m.start || n.end !== m.end) {
        this.work.written++;
        if (n) this.add(n);
        else this.remove(id);
      }
      if ((m.start >= a && m.start <= b) || (m.end >= a && m.end <= b)) touched.push(m);
    }
    return touched;
  }
  query(a, b) {
    return this.values().filter((m) => {
      this.work.queryVisits++;
      return m.start < b && m.end > a;
    });
  }
}
// Sorted small pages permit a whole suffix page to translate as one unit.
// Numeric mode gives each endpoint its own entry; sparse mode interns gaps.
class Endpoints {
  pages = [];
  constructor(shared, work) {
    this.shared = shared;
    this.work = work;
  }
  position(h) {
    this.work.resolutions++;
    return h.page.base + h.offset;
  }
  pageAt(pos) {
    let lo = 0,
      hi = this.pages.length;
    while (lo < hi) {
      this.work.indexOps++;
      const mid = (lo + hi) >>> 1,
        p = this.pages[mid];
      if (p.base + p.items.at(-1).offset < pos) lo = mid + 1;
      else hi = mid;
    }
    return Math.min(lo, this.pages.length - 1);
  }
  acquire(pos, id) {
    let p = this.pages[this.pageAt(pos)];
    if (!p) {
      p = { base: 0, items: [] };
      this.pages.push(p);
    }
    let i = 0;
    const offset = pos - p.base;
    while (i < p.items.length && p.items[i].offset < offset) {
      i++;
      this.work.indexOps++;
    }
    let h = p.items[i];
    if (!this.shared || !h || h.offset !== offset) {
      h = { page: p, offset, users: new Set() };
      this.work.slotsMoved += p.items.length - i;
      p.items.splice(i, 0, h);
      this.work.allocated++;
      if (p.items.length > 128) {
        const next = { base: p.base, items: p.items.splice(64) };
        for (const item of next.items) item.page = next;
        const index = this.pages.indexOf(p);
        this.work.indexOps += index + 1;
        this.work.slotsMoved += this.pages.length - index - 1;
        this.pages.splice(index + 1, 0, next);
        this.work.indexOps += next.items.length;
      }
    }
    h.users.add(id);
    return h;
  }
  release(h, id) {
    h.users.delete(id);
    if (h.users.size) return;
    const p = h.page,
      index = p.items.indexOf(h);
    this.work.indexOps += index + 1;
    this.work.slotsMoved += p.items.length - index - 1;
    p.items.splice(index, 1);
    this.work.released++;
    if (!p.items.length) {
      const i = this.pages.indexOf(p);
      this.work.indexOps += i + 1;
      this.work.slotsMoved += this.pages.length - i - 1;
      this.pages.splice(i, 1);
    }
  }
  affected(a, b) {
    const ids = new Set();
    for (let i = Math.max(0, this.pageAt(a)); i < this.pages.length; i++) {
      const p = this.pages[i];
      for (const h of p.items) {
        this.work.indexOps++;
        const pos = p.base + h.offset;
        if (pos > b) return ids;
        if (pos >= a) for (const id of h.users) ids.add(id);
      }
    }
    return ids;
  }
  translateAfter(b, d) {
    if (!d) return;
    for (let i = Math.max(0, this.pageAt(b)); i < this.pages.length; i++) {
      const p = this.pages[i];
      this.work.indexOps++;
      if (p.base + p.items[0].offset > b) {
        p.base += d;
        continue;
      }
      for (const h of p.items) {
        this.work.indexOps++;
        if (p.base + h.offset > b) {
          h.offset += d;
          this.work.relocated++;
        }
      }
    }
  }
}
export class Indexed extends Numeric {
  constructor(shared) {
    super();
    this.ends = new Endpoints(shared, this.work);
  }
  add(m) {
    const { start, end, ...meta } = m;
    this.records.set(m.id, {
      ...meta,
      start: this.ends.acquire(start, m.id),
      end: this.ends.acquire(end, m.id),
    });
    this.work.rebound += 2;
  }
  remove(id) {
    const m = this.records.get(id);
    if (m) {
      this.ends.release(m.start, id);
      this.ends.release(m.end, id);
      this.records.delete(id);
    }
  }
  resolve(m) {
    return { ...m, start: this.ends.position(m.start), end: this.ends.position(m.end) };
  }
  values() {
    return [...this.records.values()].map((m) => this.resolve(m));
  }
  edit(a, b, k) {
    const before = [];
    for (const id of this.ends.affected(a, b)) {
      const m = this.resolve(this.records.get(id));
      before.push(m);
      this.remove(id);
      this.work.examined++;
    }
    this.ends.translateAfter(b, k - (b - a));
    for (const m of before) {
      const next = transform(m, a, b, k);
      if (next) this.add(next);
      this.work.written++;
    }
    return before;
  }
}
export class CellReferences extends Numeric {
  constructor(length) {
    super();
    this.cells = Array.from({ length }, (_, i) => ({ i }));
    this.work.allocated = length;
  }
  add(m) {
    const s = this.cells[m.start],
      e = this.cells[m.end - 1];
    (s.users ??= new Set()).add(m.id);
    (e.users ??= new Set()).add(m.id);
    this.records.set(m.id, { ...m, start: s, end: e });
    this.work.rebound += 2;
  }
  remove(id) {
    const m = this.records.get(id);
    if (m) {
      m.start.users.delete(id);
      m.end.users.delete(id);
      this.records.delete(id);
    }
  }
  resolve(m) {
    this.work.resolutions += 2;
    return { ...m, start: m.start.i, end: m.end.i + 1 };
  }
  values() {
    return [...this.records.values()].map((m) => this.resolve(m));
  }
  edit(a, b, k) {
    const ids = new Set();
    for (let i = Math.max(0, a - 1); i < Math.min(this.cells.length, b + 1); i++) {
      this.work.indexOps++;
      for (const id of this.cells[i].users ?? []) ids.add(id);
    }
    const before = [...ids].map((id) => this.resolve(this.records.get(id)));
    for (const m of before) this.remove(m.id);
    const added = Array.from({ length: k }, (_, i) => ({ i: a + i }));
    this.cells = this.cells.slice(0, a).concat(added, this.cells.slice(b));
    this.work.slotsMoved += 2 * (this.cells.length - k) + k;
    this.work.allocated += k;
    this.work.released += b - a;
    for (let i = a + k; i < this.cells.length; i++) {
      this.cells[i].i = i;
      this.work.indexOps++;
    }
    for (const m of before) {
      const next = transform(m, a, b, k);
      if (next) this.add(next);
    }
    this.work.examined += before.length;
    this.work.written += before.length;
    return before;
  }
}
export const anchorTypes = {
  numeric: (n) => new Numeric(),
  indexed: (n) => new Indexed(false),
  sparse: (n) => new Indexed(true),
  cells: (n) => new CellReferences(n),
};
export function fixture(n, count, distribution) {
  return Array.from({ length: count }, (_, id) => {
    const mid = Math.floor(n / 2),
      i = id % Math.max(1, mid - 10);
    let a, b;
    switch (distribution) {
      case 'suffix':
        a = mid + i;
        b = a + 3;
        break;
      case 'shared':
        a = mid;
        b = mid + 5;
        break;
      case 'long':
        a = i;
        b = n - i;
        break;
      case 'dense':
        a = mid - (id % 9);
        b = mid + 1 + (id % 11);
        break;
      case 'crossing':
        a = mid - 5 - (id % 7);
        b = mid + 6 + (id % 11);
        break;
      case 'hot':
        a = mid - 4 + (id % 8);
        b = a + 3;
        break;
      default:
        a = Math.floor((id * n) / Math.max(1, count));
        b = Math.min(n, a + 1);
    }
    return { id, start: a, end: b, left: !!(id % 2), right: !!(id % 3) };
  });
}
