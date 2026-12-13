/**
 * Supply the composite Block vocabulary and its logical navigation policies. Ordered
 * containers and tabs follow declared role order, margin traversal stays within its lane,
 * and grids use row-major positions and an admitted authored column count.
 *
 * Glossary
 * [Composite](../../ontology/glossary.md#term-composite) — Block owning document content.
 * [Lane](../../ontology/glossary.md#term-lane) — one margin role with independent reading order.
 * [Sequential](../../ontology/glossary.md#term-sequential) — vertical movement follows ordered children.
 * [Directional](../../ontology/glossary.md#term-directional) — vertical movement follows grid rows.
 * [Bounded](../../ontology/glossary.md#term-bounded-work) — navigation stops at the domain edge.
 */
import type { NavigationPolicy, Ref, Registry, Role } from '../sdk.ts';

export const composite = {
  /** Ordered content domain that admits child reordering. */

  container: 'core/container@1',
  /** Independent left, central and right text flows entered through the central lane. */
  margin: 'core/margin@1',
  /** Row-major content domain whose arrow traversal uses the authored column count. */
  grid: 'core/grid@1',
  /** Content domain whose mounted presentation gates focus through the active tab. */
  tabs: 'core/tab-row@1',
} as const;
const marginRoles = ['left', 'center', 'right'] as const;
/** Declare one endpoint of an owned relation. Individual membership roles admit at most one
 * parent; subjects can own multiple children. */
export const owned = (name: string, peer: string, end: Role['end']): Role => ({
  name,
  peer,
  end,
  kind: 'owned',
  min: 0,
  max: end === 'object' ? 1 : Infinity,
});
/** List the ownership endpoints supported by a Block that may appear in ordinary content or
 * any margin lane. */
export const membership = () => [
  owned('content', 'composition.host', 'object'),
  ...marginRoles.map((lane) => owned(lane, 'composition.margin', 'object')),
];
function orderChildrenForTraversal(children: readonly Ref[], advance: boolean) {
  return advance ? children : [...children].reverse();
}
/** Traverse children in role order (reversed when moving backward). A bounded domain
 * consumes its edge, while an unbounded one allows traversal to ascend. */
export function sequence(role: string, bounded = false): NavigationPolicy {
  return {
    enter: (context, advance) => orderChildrenForTraversal(context.children(role), advance),
    step(context, child, childRole, intent) {
      if (childRole !== role) {
        return 'delegate';
      }
      if (
        (intent.direction === 'up' || intent.direction === 'down') &&
        context.verticalTraversal !== 'sequential'
      ) {
        return bounded ? 'stop' : 'delegate';
      }
      const indexed = context.following?.(role, child, intent.advance);
      if (indexed) {
        const candidates = indexed[Symbol.iterator]();
        const first = candidates.next();
        if (first.done) return bounded ? 'stop' : 'delegate';
        return (function* () {
          yield first.value;
          for (let next = candidates.next(); !next.done; next = candidates.next()) yield next.value;
        })();
      }
      const list = orderChildrenForTraversal(context.children(role), intent.advance);
      const followingChildren = list.slice(list.findIndex((r) => r.id === child.id) + 1);
      if (followingChildren.length) {
        return followingChildren;
      }
      return bounded ? 'stop' : 'delegate';
    },
  };
}
/** Enter the center lane by default. Once inside a lane, stop at its edge so arrows cannot
 * jump across independent textual flows. */
const margin: NavigationPolicy = {
  verticalTraversal: 'sequential',
  enter: (context, advance) => orderChildrenForTraversal(context.children('center'), advance),
  step: (context, child, role, intent) => sequence(role, true).step(context, child, role, intent),
};
/** Use declared column count to translate a physical direction into a row-major sibling
 * index. A missing final-row cell or horizontal row boundary consumes movement. */
const grid: NavigationPolicy = {
  verticalTraversal: 'directional',
  enter: (context, advance) => orderChildrenForTraversal(context.children('content'), advance),
  step(context, child, role, { direction }) {
    if (role !== 'content') {
      return 'delegate';
    }
    const cells = context.children(role);
    const columns = Number(context.settings.columns);
    const index = cells.findIndex((r) => r.id === child.id);
    const row = Math.floor(index / columns);
    const column = index % columns;
    // Horizontal steps stop at row edges. A vertical step can land beyond
    // the final partial row, in which case the same absence check stops it.
    let destinationIndex: number;
    switch (direction) {
      case 'left':
        if (!column) {
          return 'stop';
        }
        destinationIndex = index - 1;
        break;
      case 'right':
        if (!(column + 1 < columns)) {
          return 'stop';
        }
        destinationIndex = index + 1;
        break;
      case 'up':
        if (!row) {
          return 'stop';
        }
        destinationIndex = index - columns;
        break;
      default:
        destinationIndex = index + columns;
    }
    return cells[destinationIndex] ? [cells[destinationIndex]] : 'stop';
  },
};
/** Register four composite definitions together. Grid admission limits columns to integers
 * from 1 through 64, the supported trial layout range; containers alone expose movable
 * content. */
export function installTopology(registry: Registry, kinds: readonly (keyof typeof composite)[] = Object.keys(composite) as (keyof typeof composite)[]) {
  const blocks = kinds.map((kind) => [kind, composite[kind]] as const).map(([kind, key]) => {
    const isMargin = kind === 'margin';
    return {
      key,
      capabilities: [
        'document.content',
        'composition.host',
        'visual.surface',
        'text.composite',
        ...(isMargin ? ['composition.margin'] : []),
      ],
      roles: [
        ...membership(),
        ...(isMargin ? marginRoles : ['content']).map((name) =>
          owned(name, 'document.content', 'subject'),
        ),
      ],
      navigation: isMargin ? margin : kind === 'grid' ? grid : sequence('content'),
      movableRoles: kind === 'container' ? ['content'] : [],
      validateData:
        kind === 'grid'
          ? (data: Readonly<Record<string, unknown>>) =>
              Number.isSafeInteger(data.columns) &&
              Number(data.columns) >= 1 &&
              Number(data.columns) <= 64
          : undefined,
    };
  });
  registry.install({ blocks });
}
