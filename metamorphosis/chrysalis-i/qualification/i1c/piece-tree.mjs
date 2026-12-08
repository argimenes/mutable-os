// Implicit treap of immutable spans. Buffers index scalar/UTF-16 positions
// once. Each node caches the two subtree totals. Pieces do not copy text.
import { LeafTextCoordinates } from '../../core/coordinates.ts';
const size = (n) => n?.size ?? 0,
  units = (n) => n?.units ?? 0;
export class PieceTree {
  constructor(text) {
    this.seed = 17;
    this.buffers = [];
    this.work = { coordinateSteps: 0, pairWrites: 0, nodesMade: 0, visits: 0, aggregates: 0 };
    this.root = this.buffer(text);
  }
  node(buf, start, end) {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    this.work.nodesMade++;
    return this.update({
      buf,
      start,
      end,
      chars: end - start,
      width: buf.c.scalarGapToUtf16Gap(end) - buf.c.scalarGapToUtf16Gap(start),
      rank: this.seed,
      l: null,
      r: null,
    });
  }
  update(n) {
    n.size = size(n.l) + n.chars + size(n.r);
    n.units = units(n.l) + n.width + units(n.r);
    this.work.aggregates++;
    return n;
  }
  buffer(text) {
    if (!text) return null;
    const buf = { text, c: new LeafTextCoordinates(text, this.work) };
    this.buffers.push(buf);
    return this.node(buf, 0, buf.c.scalarLength);
  }
  merge(a, b) {
    if (!a || !b) return a ?? b;
    this.work.visits++;
    if (a.rank > b.rank) {
      a.r = this.merge(a.r, b);
      return this.update(a);
    }
    b.l = this.merge(a, b.l);
    return this.update(b);
  }
  split(n, at) {
    if (!n) return [null, null];
    this.work.visits++;
    const local = at - size(n.l);
    if (local < 0) {
      const [a, b] = this.split(n.l, at);
      n.l = null;
      return [a, this.merge(b, this.update(n))];
    }
    if (local > n.chars) {
      const [a, b] = this.split(n.r, local - n.chars);
      n.r = null;
      return [this.merge(this.update(n), a), b];
    }
    if (local === 0) {
      const l = n.l;
      n.l = null;
      return [l, this.update(n)];
    }
    if (local === n.chars) {
      const r = n.r;
      n.r = null;
      return [this.update(n), r];
    }
    const cut = n.start + local;
    return [
      this.merge(n.l, this.node(n.buf, n.start, cut)),
      this.merge(this.node(n.buf, cut, n.end), n.r),
    ];
  }
  get count() {
    const count = (n) => (n ? 1 + count(n.l) + count(n.r) : 0);
    return count(this.root);
  }
  get length() {
    return size(this.root);
  }
  locate(at, utf) {
    const total = utf ? units : size;
    if (!Number.isInteger(at) || at < 0 || at > total(this.root)) throw Error('invalid gap');
    let n = this.root,
      base = 0;
    while (n) {
      this.work.visits++;
      const left = total(n.l),
        width = utf ? n.width : n.chars;
      if (at < left) {
        n = n.l;
        continue;
      }
      base += utf ? size(n.l) : units(n.l);
      at -= left;
      if (at <= width) {
        const first = n.buf.c.scalarGapToUtf16Gap(n.start);
        return (
          base + (utf ? n.buf.c.utf16GapToScalarGap(first + at) - n.start : n.buf.c.scalarGapToUtf16Gap(n.start + at) - first)
        );
      }
      at -= width;
      base += utf ? n.chars : n.width;
      n = n.r;
    }
    return base;
  }
  unit(at) {
    return this.locate(at, false);
  }
  scalar(at) {
    return this.locate(at, true);
  }
  slice(a, b) {
    const out = [];
    const visit = (n, base) => {
      if (!n || base >= b || base + n.size <= a) return;
      this.work.visits++;
      visit(n.l, base);
      const pos = base + size(n.l);
      const left = Math.max(0, a - pos),
        right = Math.min(n.chars, b - pos);
      if (left < right)
        out.push(n.buf.text.slice(n.buf.c.scalarGapToUtf16Gap(n.start + left), n.buf.c.scalarGapToUtf16Gap(n.start + right)));
      visit(n.r, pos + n.chars);
    };
    visit(this.root, 0);
    return out.join('');
  }
  read() {
    return this.slice(0, this.length);
  }
  prepare(a, b, text) {
    const piece = this.buffer(text);
    return {
      scalars: size(piece),
      install: () => {
        const [left, rest] = this.split(this.root, a),
          [, right] = this.split(rest, b - a);
        this.root = this.merge(this.merge(left, piece), right);
      },
    };
  }
  compact() {
    const text = this.read();
    this.buffers = [];
    this.root = this.buffer(text);
  }
}
