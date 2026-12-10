/** Bound navigation work against the actual sequential policy and solver. This harness
 * supplies the ordered role directory a mounted view maintains during reconciliation.
 * It independently counts canonical role scans, ordinal lookups and yielded candidates.
 *
 * Glossary
 * [Role](../../ontology/glossary.md#term-role-list) — one ordered set of children of a mounted parent.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — measured work as unrelated siblings are added.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { navigatorFor } from '@metamorphosis/chrysalis-i1/navigation';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

test('moving between adjacent mounted paragraphs visits one candidate regardless of sibling count', () => {
  const { registry } = mediaServices();
  for (const count of [16, 8192]) {
    const root = { owner: 'edition', id: 'root' },
      children = Array.from({ length: count }, (_, i) => ({ owner: 'edition', id: String(i) }));
    let roleScans = 0,
      positions = 0,
      candidates = 0;
    const graph = {
      parent: (ref) => (ref === root ? undefined : { parent: root, role: 'content' }),
      settings: () => ({}),
      type: (ref) => (ref === root ? 'core/document@1' : 'core/text@1'),
      targets() {
        roleScans++;
        return children;
      },
    };
    const solver = navigatorFor(registry, graph, root),
      index = new Map(children.map((ref, i) => [JSON.stringify([ref.owner, ref.id]), i]));
    const counted = new Proxy(children, {
      get(target, name) {
        if (typeof name === 'string' && /^\d+$/.test(name)) candidates++;
        return Reflect.get(target, name);
      },
    });
    const release = solver.rememberMountedRole(root, 'content', counted, {
      get(key) {
        positions++;
        return index.get(key);
      },
    });
    const mid = count / 2;
    for (const advance of [false, true]) {
      const result = solver.resolve(children[mid], { direction: advance ? 'down' : 'up', advance });
      assert.equal(result.path.at(-1), children[mid + (advance ? 1 : -1)]);
      assert.deepEqual([roleScans, positions, candidates], [0, 1, 1]);
      positions = candidates = 0;
    }
    release();
    // A retired directory is unusable. The original pure topology provider still
    // supports arbitrary/headless callers by querying the authoritative role.
    assert.equal(
      solver.resolve(children[mid], { direction: 'down', advance: true }).path.at(-1),
      children[mid + 1],
    );
    assert.equal(roleScans, 1);
  }
});
