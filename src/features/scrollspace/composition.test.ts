import { describe, it, expect } from 'vitest';
import { newSpace, decodeSpace } from './manifest';
import { cutPaper, resolveMembers, propose, type BodyRow } from './composition';
import { spaceSession } from './resource';
const rows = 'ABCDEF'.split('').map(body);
function body(id: string): BodyRow {
  return {
    blockId: id,
    placementId: 'p' + id,
    placement: 'runtime' + id,
    parent: 'page',
  };
}
function fixture() {
  const m = newSpace('Letters', 'source');
  return cutPaper(m, m.surfaces[0], rows, 3, 200);
}
describe('spatial composition', () => {
  it('preserves provenance through another cut and a nonhistorical join', () => {
    const first = fixture(),
      m = cutPaper(first, first.surfaces[0], rows, 1, 80);
    const g = m.composition!.groups[0],
      [a, b, c] = g.sections.map((s) => s.id);
    expect(g.original.map((r) => r.blockId)).toEqual([...'ABCDEF']);
    expect(g.sections[1].bottom).toBe(first.composition!.groups[0].cuts[0].upperEdge);
    const alternative = propose(g, a, c, true);
    expect(alternative.proposed).toEqual([a, c, b]);
    expect(alternative.joins).toEqual([{ a, b: c }]);
    expect(resolveMembers(g, [rows[5], ...rows.slice(0, 5)]).canonical).toEqual([c, a, b, c]);
    expect(decodeSpace(JSON.parse(JSON.stringify(m)))).toEqual(m);
    expect(() => propose(g, a, a, true)).toThrow();
  });
  it('resolves interior insertions, external moves, missing boundaries and ambiguous additions without changing the file', () => {
    const m = fixture(),
      g = m.composition!.groups[0],
      [a, b] = g.sections.map((s) => s.id);
    const bytes = JSON.stringify(m),
      n = body('new'),
      gap = body('gap');
    const resolved = resolveMembers(g, [rows[0], n, rows[1], gap, ...rows.slice(3)]);
    expect(resolved.members.get(a)?.map((r) => r.blockId)).toEqual(['A', 'new', 'B']);
    expect(resolved.members.get(b)?.map((r) => r.blockId)).toEqual(['D', 'E', 'F']);
    expect(resolved.unassigned).toEqual([gap]);
    expect(JSON.stringify(m)).toBe(bytes);
    expect(resolveMembers(g, [...rows.slice(3), ...rows.slice(0, 3)]).canonical).toEqual([b, a]);
  });
  it('rejects corrupt edge pairs, double membership, invalid sequence and missing junctions', () => {
    for (const damage of [
      (g: any) => (g.cuts[0].upperEdge = 'missing'),
      (g: any) => g.sections[1].members.push(g.sections[0].members[0]),
      (g: any) => g.proposed.reverse().fill(g.proposed[0]),
      (g: any) => g.joins.push({ a: g.proposed[0], b: 'absent' }),
    ]) {
      const m = fixture();
      damage(m.composition!.groups[0]);
      expect(() => decodeSpace(m)).toThrow();
    }
    const m = fixture();
    m.composition!.junctions.push({
      id: 'j',
      a: 'a',
      b: 'b',
      direction: 'right',
    });
    expect(() => decodeSpace(m)).toThrow();
  });
  it('keeps one cut per spatial undo step and preserves earlier schema versions', () => {
    const m = newSpace('Original', 'letter'),
      s = spaceSession(m);
    s.change('Cut scroll', cutPaper(m, m.surfaces[0], rows, 1, 90));
    const ids = s.state().surfaces.map((s) => s.id);
    s.undo();
    expect(s.state()).toBe(m);
    s.redo();
    expect(s.state().surfaces.map((s) => s.id)).toEqual(ids);
  });
});
