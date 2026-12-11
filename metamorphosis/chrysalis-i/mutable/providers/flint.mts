/** One Flint instance owns one reading Window, its tab order and the selected occurrence.
 * Native writers, Workspace routes and external grants remain with the resource service.
 * Other Applications see only the public edition ports published by the selected pane.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — independent mounted edition.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — authoritative route references across providers.
 */
import type { ParticipantResources } from '@metamorphosis/chrysalis-i1/desktop/resources';
import type { DesktopShell } from '@metamorphosis/chrysalis-i1/desktop/browser';
import type { ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import type {
  EditionOptions,
  EditionPresentationServices,
} from '@metamorphosis/chrysalis-i1/edition';
import { venetian, contemporary } from '@metamorphosis/chrysalis-i1/edition';
import { commandKey } from '@metamorphosis/chrysalis-i1/application';
import { filename } from '../../host/window-controls.mjs';
import { action } from '../ui.mjs';
import { mountFlintWindow } from './flint-window.mts';
import { createFlintTabs } from './flint-tabs.mts';
import { createFlintFileCommands } from './flint-files.mts';
const definition = 'mutable/flint@1';
/** Compose independently owned tab state, file operations and Window controls. The
 * provider defines its own commands; the host owns instance activation and input routing. */
export function flintDefinition(
  resources: ParticipantResources,
  environment: EditionOptions['environment'],
  shell: Pick<DesktopShell, 'saveLayout' | 'notice'>,
  readers: Omit<EditionPresentationServices, 'environment'> = {},
): ApplicationDefinition {
  return {
    key: definition,
    title: 'Flint',
    icon: 'flint',
    handles: ['document'],
    suppliesContext: true,
    async start(ctx, input) {
      const window = mountFlintWindow(ctx, resources);
      const tabs = createFlintTabs(
        ctx,
        resources,
        { ...readers, environment },
        window,
        input.routes,
      );
      const { save, adopt } = createFlintFileCommands(tabs, resources, shell, ctx.signal);
      const { toolbar } = window;
      const history = (direction: 'undo' | 'redo') => {
        const t = tabs.currentFile(),
          lease = t.client.lease;
        const target = tabs.currentTarget() ?? lease.first;
        if (target)
          lease.dispatch(
            target,
            commandKey(direction),
            {},
            { epoch: lease.epoch, revision: lease.revision },
          );
      };
      function control(
        label: string,
        key: string,
        run: () => unknown,
        gesture?: string,
        available?: () => boolean,
      ) {
        ctx.bind({ key, run, gesture, available });
        toolbar.append(action(label, () => ctx.execute(key)));
      }
      control('New', 'resource.new', () =>
        tabs.performFileWork(async () => {
          const key = await filename('New Document filename', 'Untitled.ink');
          if (key) await tabs.openTab({ key, create: true });
        }),
      );
      if (ctx.discover().some((d) => d.key === 'mutable/cabinet@1'))
        control('Open external', 'resource.external', () =>
          ctx.launch('mutable/cabinet@1', { argument: 'external' }),
        );
      control(
        'Save',
        'resource.save',
        () => tabs.performFileWork(save),
        'Mod+s',
        () => tabs.hasSelection(),
      );
      control(
        'Copy to Cabinet',
        'resource.adopt',
        () => tabs.performFileWork(adopt),
        undefined,
        () => tabs.hasSelection(),
      );
      const inspect = action('Inspect annotation', () => ctx.execute('edition.inspect'));
      ctx.bind({
        key: 'edition.inspect',
        gesture: 'Alt+Enter',
        available: () =>
          !!tabs.currentEdition()?.canInspect(inspect.ownerDocument.activeElement === inspect),
        run: () => tabs.currentEdition()?.inspectSelection(),
      });
      inspect.onpointerdown = (event: PointerEvent) => event.preventDefault();
      toolbar.append(inspect);
      control('Venetian', 'reading.venetian', () => tabs.currentEdition()?.setTypography(venetian));
      control('Contemporary', 'reading.contemporary', () =>
        tabs.currentEdition()?.setTypography(contemporary),
      );
      control('125% text', 'reading.enlarge', () => tabs.currentEdition()?.setReadingScale(1.25));
      control('Reading defaults', 'reading.defaults', () =>
        tabs.currentEdition()?.setTypography(undefined, 1),
      );
      control('Undo', 'history.undo', () => history('undo'));
      control('Redo', 'history.redo', () => history('redo'));
      for (const d of ctx.discover().filter((d) => d.requires?.length)) {
        const button = action(d.title, () => ctx.launch(d.key));
        button.onpointerdown = (e: PointerEvent) => e.preventDefault();
        toolbar.append(button);
      }
      control('New Window', 'occurrence.duplicate', () =>
        tabs.performFileWork(() =>
          ctx.launch(definition, { argument: { duplicate: tabs.currentFile().client } }),
        ),
      );
      control('Close tab', 'resource.close', () => tabs.closeSelected());
      await window.loadFolders();
      await tabs.restoreTabs(input);
      return tabs.instance;
    },
  };
}
