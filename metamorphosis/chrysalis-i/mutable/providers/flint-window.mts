/** Construct one Flint Window and its Cabinet file tree. Each expanded folder owns
 * one request ticket. The caller receives only the surfaces it must fill and a refresh operation.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — an independently mounted Document view.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — owner of durable participation routes.
 */
import { action, el } from '../ui.mjs';
import { dialog } from '../../host/window-controls.mjs';
import type { ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import type { ParticipantResources } from '@metamorphosis/chrysalis-i1/desktop/resources';
/** Create this instance's frame and its folder browser. An older or detached folder
 * ignores late list results. Clicking a file offers that binding to the host. */
export function mountFlintWindow(
  ctx: ApplicationContext,
  resources: Pick<ParticipantResources, 'list' | 'current'>,
) {
  const folderRequests = new WeakMap<HTMLElement, symbol>();
  const win = ctx.window({
    x: Math.min(96, innerWidth * 0.09),
    y: 18,
    width: Math.max(320, Math.min(1140, innerWidth - 125)),
    height: Math.max(280, innerHeight - 115),
    z: 0,
  });
  const body = el('div', 'flint-body'),
    grid = el('div', 'flint-grid'),
    sidebar = el('aside', 'browser'),
    head = el('div', 'section-head', 'Cabinet files'),
    tree = el('div', 'tree'),
    toolbar = el('nav', 'toolbar');
  const tabbar = el('div', 'tabbar'),
    reading = el('div', 'reader'),
    title = el('h1', 'edition-title', 'Flint'),
    fidelity = el('div', 'fidelity');
  reading.append(title, fidelity);
  head.append(action('↻', () => browse(tree)));
  sidebar.append(head, tree);
  grid.append(sidebar, reading);
  body.append(tabbar, toolbar, grid);
  win.body.append(body);
  /** Enumerate one expanded folder; retired or refreshed views ignore late responses. */
  async function browse(container: HTMLElement, key = '') {
    const ticket = Symbol();
    folderRequests.set(container, ticket);
    container.replaceChildren();
    if (!resources.current) return;
    const rows = await resources.list(key);
    if (ctx.signal.aborted || folderRequests.get(container) !== ticket || !container.isConnected)
      return;
    for (const e of rows) {
      const child = key ? key + '/' + e.name : e.name;
      if (e.kind === 'folder') {
        const nested = el('div', 'tree');
        nested.style.paddingLeft = '9px';
        nested.hidden = true;
        const b = action(
          '▸ ' + e.name,
          async () => {
            nested.hidden = !nested.hidden;
            b.textContent = (nested.hidden ? '▸ ' : '▾ ') + e.name;
            if (!nested.hidden) await browse(nested, child);
          },
          'folder',
        );
        container.append(b, nested);
      } else {
        const supported = /\.(ink|json)$/i.test(e.name);
        const b = action((supported ? '▤ ' : '◇ ') + e.name, () =>
          supported
            ? ctx.open({ kind: 'document', value: { key: child } })
            : dialog('Media file · ' + child, ['Close']),
        );
        b.title = child;
        container.append(b);
      }
    }
  }
  return { toolbar, tabbar, reading, title, fidelity, loadFolders: () => browse(tree) };
}
export type FlintWindow = ReturnType<typeof mountFlintWindow>;
