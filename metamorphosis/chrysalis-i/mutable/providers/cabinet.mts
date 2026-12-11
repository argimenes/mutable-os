/** Directory picker Application. It submits media offers to registered handlers and
 * requests Cabinet transitions through the workspace controller. It owns no editor.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — verified directory grant.
 */
import { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';
import { action, el } from '../ui.mjs';
import { dialog, filename } from '../../host/window-controls.mjs';
import type {
  ParticipantResources,
  ChoiceKind,
} from '@metamorphosis/chrysalis-i1/desktop/resources';
import type { DesktopShell } from '@metamorphosis/chrysalis-i1/desktop/browser';
import type { ApplicationDefinition, ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
/** Offer directory selection, native grants and the explicitly requested demonstration through the public hosting and resource ports. */
export function cabinetDefinition(
  documentAccess: ParticipantResources | ((context: ApplicationContext) => ParticipantResources),
  shell: Pick<DesktopShell, 'activate'>,
  environment = createRenderingEnvironments(),
): ApplicationDefinition {
  return {
    key: 'mutable/cabinet@1',
    title: 'Cabinet',
    icon: 'browse',
    persistent: false,
    singleton: true,
    start(ctx, input) {
      const resources = typeof documentAccess === 'function' ? documentAccess(ctx) : documentAccess;
      const { body } = ctx.window({
        x: Math.min(140, innerWidth * 0.12),
        y: 55,
        width: Math.min(350, innerWidth - 25),
        height: 420,
        z: 0,
      });
      const list = el('div', 'instrument cabinet-actions');
      const releaseChrome = environment.acquireStylesheet(body, {
        id: 'cabinet/picker@1', scope: 'component',
        rules: `.cabinet-actions {
  display: grid;
  gap: 6px;
}

.cabinet-actions button {
  border-bottom: 1px solid var(--line);
}

.cabinet-actions {background:var(--surface);color:var(--ink)}`,
      });
      ctx.signal.addEventListener('abort', releaseChrome, { once: true });
      body.append(list);
      const filter = input.argument;
      async function operate(choice: string, kind: ChoiceKind) {
        if (kind === 'external') {
          await ctx.open({ kind: 'document', value: { external: choice } });
          await ctx.close();
          return;
        }
        if (kind === 'folder') {
          const answer = await dialog('Use the selected ordinary folder', [
            'Initialise as Cabinet',
            'Create child Cabinet',
            'Cancel',
          ]);
          if (answer.choice === 'Initialise as Cabinet')
            return shell.activate(choice, 'initialise');
          if (answer.choice === 'Create child Cabinet') {
            const name = await filename('New Cabinet name', 'Research');
            if (name) return shell.activate(choice, 'create', name);
          }
          return;
        }
        return shell.activate(choice, kind === 'create' ? 'create' : 'open');
      }
      async function populate() {
        for (const g of await resources.transport.call('choices'))
          if (!filter || g.kind === filter)
            list.append(action(g.name, () => operate(g.id, g.kind)));
        for (const [kind, name] of [
          ['cabinet', 'Open Cabinet…'],
          ['create', 'Create Cabinet…'],
          ['folder', 'Initialise folder…'],
          ['external', 'Open external file…'],
        ] as const)
          if (!filter || kind === filter)
            list.append(
              action(name, async () =>
                operate(await resources.transport.call('pick', { kind }), kind),
              ),
            );
        if (resources.current)
          list.append(
            action('Reveal in Finder', () =>
              resources.transport.call('reveal', { root: resources.current?.id }),
            ),
            action('Close Cabinet', () => shell.activate()),
          );
        if (ctx.discover().some((d) => d.handles?.includes('document')))
          list.append(
            action('Open demonstration Document', async () => {
              await ctx.open({
                kind: 'document',
                value: {
                  seed: {
                    key: 'demo.ink',
                    name: 'Demonstration',
                    text: 'Florence and Rome. Florence and its scholars.',
                    notice: 'Session-only · temporary entity references are enabled here',
                  },
                },
              });
              await ctx.close();
            }),
          );
      }
      return populate().then(() => ({}));
    },
  };
}
