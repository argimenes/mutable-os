import type { NavigationPolicy, Ref, Registry, Role } from '../sdk.ts';

export const composite = {
  container: 'core/container@1',
  margin: 'core/margin@1',
  grid: 'core/grid@1',
  tabs: 'core/tab-row@1',
} as const;
const lanes = ['left', 'center', 'right'] as const;
export const owned = (name: string, peer: string, end: Role['end']): Role => ({
  name,
  peer,
  end,
  kind: 'owned',
  min: 0,
  max: end === 'object' ? 1 : Infinity,
});
export const membership = () => [
  owned('content', 'composition.host', 'object'),
  ...lanes.map((lane) => owned(lane, 'composition.margin', 'object')),
];
function ordered(children: readonly Ref[], advance: boolean) {
  return advance ? children : [...children].reverse();
}
export function sequence(role: string, bounded = false): NavigationPolicy {
  return {
    enter: (ctx, advance) => ordered(ctx.children(role), advance),
    step(ctx, child, childRole, intent) {
      if (childRole !== role) return 'delegate';
      if (
        (intent.direction === 'up' || intent.direction === 'down') &&
        ctx.verticalTraversal !== 'sequential'
      )
        return bounded ? 'stop' : 'delegate';
      const list = ordered(ctx.children(role), intent.advance);
      const remaining = list.slice(list.findIndex((r) => r.id === child.id) + 1);
      return remaining.length ? remaining : bounded ? 'stop' : 'delegate';
    },
  };
}
const margin: NavigationPolicy = {
  verticalTraversal: 'sequential',
  enter: (ctx, advance) => ordered(ctx.children('center'), advance),
  step: (ctx, child, role, intent) => sequence(role, true).step(ctx, child, role, intent),
};
const grid: NavigationPolicy = {
  verticalTraversal: 'directional',
  enter: (ctx, advance) => ordered(ctx.children('content'), advance),
  step(ctx, child, role, { direction }) {
    if (role !== 'content') return 'delegate';
    const cells = ctx.children(role),
      columns = Number(ctx.settings.columns);
    const index = cells.findIndex((r) => r.id === child.id);
    const row = Math.floor(index / columns),
      col = index % columns;
    // Horizontal steps stop at row edges. A vertical step can land beyond
    // the final partial row, in which case the same absence check stops it.
    let next: number;
    switch (direction) {
      case 'left':
        if (!col) return 'stop';
        next = index - 1;
        break;
      case 'right':
        if (!(col + 1 < columns)) return 'stop';
        next = index + 1;
        break;
      case 'up':
        if (!row) return 'stop';
        next = index - columns;
        break;
      default:
        next = index + columns;
    }
    return cells[next] ? [cells[next]] : 'stop';
  },
};
export function installTopology(registry: Registry) {
  const blocks = Object.entries(composite).map(([kind, key]) => {
    const isMargin = kind === 'margin';
    return {
      key,
      capabilities: [
        'document.content',
        'composition.host',
        ...(isMargin ? ['composition.margin'] : []),
      ],
      roles: [
        ...membership(),
        ...(isMargin ? lanes : ['content']).map((name) =>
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
