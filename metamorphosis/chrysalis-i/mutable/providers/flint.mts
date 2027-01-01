/** One Flint instance owns one reading Window, its tab order and the selected occurrence.
 * Native writers, Workspace routes and external grants remain with the resource service.
 * Other Applications see only the public edition ports published by the selected pane.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — independent mounted edition.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — authoritative route references across providers.
 */
import { sourceKind } from './source-navigation.mts';
import type { ParticipantResources } from '@metamorphosis/chrysalis-i1/desktop/resources';
import type { DesktopShell } from '@metamorphosis/chrysalis-i1/desktop/browser';
import type { ApplicationDefinition, ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import type {
  EditionOptions,
  EditionPresentationServices, BlockBindingPanelPort,
} from '@metamorphosis/chrysalis-i1/edition';
import { editionThemes } from '@metamorphosis/chrysalis-i1/edition';
import { commandKey } from '@metamorphosis/chrysalis-i1/application';
import { filename } from '../../host/window-controls.mjs';
import { action, report } from '../ui.mjs';
import { decorateControl } from '../icons.mjs';
import { mountFlintWindow } from './flint-window.mts';
import { createFlintTabs } from './flint-tabs.mts';
import { flintPaneLimit } from './flint-panes.mts';
import { createFlintFileCommands } from './flint-files.mts';
import { mountFlintGloss } from './flint-gloss.mts';
import { mountFlintInkAuthoring } from './flint-ink-authoring.mts';
import { createAnnotationDrawer } from '../annotation-drawer/controller.mts';
import { createInkDrawerProviders } from '../annotation-drawer/providers.mts';
import { capturePassage } from '../../extensions/ink-ghost.mts';
import { formattingControls, toggleInkFormatting } from './flint-context-menu.mts';
import { paintContextControl } from './context-menu.mts';
import { contextualScryKey } from './scry-context.mts';
// Visible labels remain the command names. The decoration is chosen once at
// Window mount and never reacts to selection, typing or file state.
const controlIcons: Readonly<Record<string, string | undefined>> = {
  'resource.new': 'new-file', 'resource.external': 'open-folder',
  'resource.save': 'save', 'resource.adopt': 'copy',
  'history.undo': 'undo', 'history.redo': 'redo',
  'resource.close': 'close',
};

const definition = 'mutable/flint@1';
/** Compose independently owned tab state, file operations and Window controls. The
 * provider defines its own commands; the host owns instance activation and input routing. */
export function flintDefinition(
  documentAccess: ParticipantResources | ((context: ApplicationContext) => ParticipantResources),
  environment: EditionOptions['environment'],
  shell: Pick<DesktopShell, 'saveLayout' | 'notice'>,
  readers: Omit<EditionPresentationServices, 'environment'> |
    ((context: ApplicationContext) => Omit<EditionPresentationServices, 'environment'>) = {},
  presentBindingPanel?: (host: HTMLElement, port: BlockBindingPanelPort, lifetime: AbortSignal) => () => void,
): ApplicationDefinition {
  return {
    key: definition,
    title: 'Flint',
    icon: 'flint',
    handles: ['document', sourceKind],
    suppliesContext: true,
    async start(ctx, input) {
      const resources = typeof documentAccess === 'function' ? documentAccess(ctx) : documentAccess;
      const presentation = typeof readers === 'function' ? readers(ctx) : readers;
      const window = mountFlintWindow(ctx, resources);
      const releaseChrome = environment.acquireStylesheet(window.toolbar.parentElement!, {
        id: 'flint/window@1', scope: 'component',
        rules: `:scope {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.flint-grid {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}

.tabbar .route-membership { margin-inline-start: .55em; font-size: .78em; }
@media (max-width:720px) {  .flint-grid {
    grid-template-columns: 110px 1fr;
  }
}
.toolbar { background:var(--surface); color:var(--ink); gap:3px; }
.toolbar > button, .toolbar summary { min-height:28px; }
.toolbar > details > summary { padding:5px 8px; cursor:pointer; }
.reader { background:var(--paper); }
.folio { padding-top:18px; }
`,
      });
      ctx.signal.addEventListener('abort', releaseChrome, { once: true });
      const drawerProviders = createInkDrawerProviders(ctx);
      const tabs = createFlintTabs(
        ctx,
        resources,
        { ...(presentation), environment },
        window,
        input.routes,
        source => createAnnotationDrawer(source, drawerProviders),
      );
      const { save, adopt, saveAs } = createFlintFileCommands(tabs, resources, shell, ctx.signal);
      ctx.bind({
        key: 'resource.save-as',
        run: () => tabs.performFileWork(saveAs),
        available: () => tabs.hasSelection() && tabs.currentFile().client.lease.stored &&
          !tabs.currentFile().client.draft && !!tabs.currentFile().client.blockBindingScope,
      });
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
        const button = action(label, () => ctx.execute(key));
        const icon = controlIcons[key];
        toolbar.append(icon ? decorateControl(button, icon) : button);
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
      const bindingStatus = toolbar.ownerDocument.createElement('output');
      bindingStatus.setAttribute('aria-live', 'polite');
      function announceBinding(run: () => void, message: string) {
        try { run(); bindingStatus.textContent = message; }
        catch (error) { bindingStatus.textContent = error instanceof Error ? error.message : String(error); }
      }
      const bindingControls = toolbar.ownerDocument.createElement('details');
      const bindingMenu = toolbar.ownerDocument.createElement('summary');
      bindingMenu.textContent = 'Block binding';
      bindingControls.append(bindingMenu,
        action('Select source Block', () => announceBinding(() => tabs.selectBindingSource(false), 'Source Block selected.')),
        action('Select source container', () => announceBinding(() => tabs.selectBindingSource(true), 'Source container selected.')),
        action('Insert live binding', () => announceBinding(tabs.insertBinding, 'Live binding inserted.')),
        action('Duplicate source Block', () => announceBinding(tabs.duplicateBlock, 'Independent copy inserted.')),
        bindingStatus);
      toolbar.append(bindingControls);
      mountFlintInkAuthoring(toolbar, tabs, ctx.signal);
      const gloss = mountFlintGloss(toolbar, tabs, ctx.signal);
      if (presentBindingPanel) {
        const panel = toolbar.ownerDocument.createElement('details');
        const label = toolbar.ownerDocument.createElement('summary');
        label.textContent = 'Block Binding · Semantex';
        const body = toolbar.ownerDocument.createElement('div');
        panel.append(label, body);
        toolbar.append(panel);
        ctx.own(presentBindingPanel(body, tabs.bindingControls, ctx.signal));
      }
      const inspect = decorateControl(action('Inspect annotation', () => ctx.execute('edition.inspect')), 'inspect');
      ctx.bind({
        key: 'edition.inspect',
        gesture: 'Alt+Enter',
        available: () =>
          !!tabs.currentEdition()?.canInspect(inspect.ownerDocument.activeElement === inspect),
        run: () => tabs.currentEdition()?.inspectSelection(),
      });
      inspect.onpointerdown = (event: PointerEvent) => event.preventDefault();
      toolbar.append(inspect);
      const annotations = decorateControl(action('Annotations…', () => ctx.execute('edition.annotations')), 'annotations');
      annotations.onpointerdown = (event: PointerEvent) => event.preventDefault();
      ctx.bind({
        key: 'edition.annotations',
        gesture: 'Mod+/',
        available: () => !!tabs.currentEdition()?.annotationDrawer,
        run: () => {
          tabs.closePivot();
          tabs.closeContextInstrument();
          if (!tabs.currentEdition()?.annotationDrawer?.toggle()) shell.notice('Place the caret in editable Text first.');
        },
      });
      toolbar.append(annotations);
      if (ctx.discover().some(candidate => candidate.key === contextualScryKey)) {
        const linkEntity = decorateControl(action('Link to Entity…', () => {
          if (!tabs.openEntityLink()) shell.notice('Select text in this Flint document first.');
        }), 'search');
        // Pointer activation must preserve the native directed selection.
        linkEntity.onpointerdown = event => event.preventDefault();
        toolbar.append(linkEntity);
      }
      // A toolbar click is an alternative to the selection menu on keyboards
      // where macOS consumes F10. Preserve the live range through pointerdown.
      // Never cut a dormant pane's remembered selection. Inspect only the active
      // Text on invocation, then recheck its directed scalar gaps at admission.
      const unwrite = action('Unwrite', () => {
        const edition = tabs.currentEdition();
        const target = edition?.activeTarget();
        const surface = target && edition?.surfaceFor(target.id);
        const selection = surface?.selection();
        if (!surface || !selection || selection.anchor === selection.head) {
          shell.notice('Select a passage in this Flint document first.');
          return;
        }
        const { anchor, head } = selection;
        const { element, signal, editor } = surface;
        const { lease } = tabs.currentFile().client;
        const revision = lease.revision;
        const requireSelection = () => {
          signal.throwIfAborted();
          const native = element.ownerDocument.getSelection();
          const current = surface.selection();
          if (tabs.currentEdition() !== edition || edition?.surfaceFor(editor.target.id) !== surface ||
              !element.isConnected || element.closest('[hidden],[inert]') || surface.composing() ||
              !native || native.isCollapsed || !element.contains(native.anchorNode) ||
              !element.contains(native.focusNode) || current?.anchor !== anchor || current.head !== head)
            throw Error('Select a passage in this Flint document first.');
        };
        requireSelection();
        capturePassage(lease, editor.target, anchor, head, requireSelection).unwrite();
        const gap = Math.min(anchor, head);
        if (!signal.aborted && tabs.currentEdition() === edition && lease.revision === revision + 1)
          surface.restore(gap, gap, true);
        shell.notice('Passage retained as Ghost Text.');
      });
      unwrite.onpointerdown = event => event.preventDefault();
      unwrite.title = 'Retain the selected passage as Ghost Text';
      const retained = action('Retained passages…', () => tabs.inspectRetained(retained));
      toolbar.append(unwrite, retained);
      const formatting = toolbar.ownerDocument.createElement('div');
      formatting.className = 'context-menu-segment embedded-formatting';
      formatting.setAttribute('role', 'group');
      formatting.setAttribute('aria-label', 'Formatting');
      for (const control of formattingControls) {
        const button = toolbar.ownerDocument.createElement('button');
        paintContextControl(button, control, true);
        button.onpointerdown = event => event.preventDefault();
        button.onclick = () => {
          try {
            const capture = tabs.currentEdition()?.captureSelection(ctx.signal);
            const range = capture?.selection;
            if (!range || !capture.current?.()) throw Error('Select text in this Flint reading first.');
            const { lease } = tabs.currentFile().client;
            toggleInkFormatting(lease, { owner: lease.owner, id: range.block }, range, control.type, lease.revision, ctx.signal);
          } catch (error) { report(error); }
        };
        formatting.append(button);
      }
      toolbar.append(formatting);
      for (const theme of (presentation.themes ?? editionThemes).discover('typography')) {
        // Preserve the original edition's version-one command addresses. Other
        // publishers and versions keep their entire namespaced package identity.
        const legacy = /^edition\/(venetian|contemporary)@1$/.exec(theme.id);
        const key = legacy ? 'reading.' + legacy[1] : 'reading.theme.' + theme.id;
        control(theme.title, key, () => tabs.currentEdition()?.setTypography(theme.id));
      }
      control('125% text', 'reading.enlarge', () => tabs.currentEdition()?.setReadingScale(1.25));
      control('Reading defaults', 'reading.defaults', () =>
        tabs.currentEdition()?.setTypography(undefined, 1),
      );
      control('Undo', 'history.undo', () => history('undo'));
      control('Redo', 'history.redo', () => history('redo'));
      const splitControls = toolbar.ownerDocument.createElement('details');
      splitControls.className = 'flint-split-controls';
      const splitMenu = toolbar.ownerDocument.createElement('summary');
      splitMenu.textContent = 'Split view';
      splitControls.append(splitMenu);
      const canSplit = () => tabs.hasSelection() && tabs.paneCount() < flintPaneLimit;
      const hasPeers = () => tabs.paneCount() > 1;
      const paneCommands = [
        { label: 'Split side by side', key: 'reading.split-columns', run: () => tabs.addPane('columns'), available: canSplit },
        { label: 'Split above and below', key: 'reading.split-rows', run: () => tabs.addPane('rows'), available: canSplit },
        { label: 'Focus next pane', key: 'reading.focus-next-pane', run: tabs.focusNextPane, available: hasPeers },
        { label: 'Close pane', key: 'reading.close-pane', run: tabs.closePane, available: hasPeers },
      ];
      const paneButtons = paneCommands.map(({ label, key, run, available }) => {
        ctx.bind({ key, available, run: () => {
          if (run()) ctx.selectContext();
        } });
        const button = action(label, async () => {
          await ctx.execute(key);
          refreshPaneControls();
        });
        button.onpointerdown = event => event.preventDefault();
        splitControls.append(button);
        return { button, available };
      });
      function refreshPaneControls() {
        for (const { button, available } of paneButtons) button.disabled = !available();
      }
      splitControls.addEventListener('toggle', refreshPaneControls, { signal: ctx.signal });
      splitControls.addEventListener('focusin', refreshPaneControls, { signal: ctx.signal });
      toolbar.append(splitControls);
      for (const d of ctx.discover().filter((d) => d.requires?.length && d.launcher !== false)) {
        const button = action(d.title, () => ctx.launch(d.key));
        button.onpointerdown = (e: PointerEvent) => e.preventDefault();
        toolbar.append(button);
      }
      control('Close tab', 'resource.close', () => tabs.closeSelected());
      await window.loadFolders();
      await tabs.restoreTabs(input);
      // The same Window close decision covers volatile draft revisions.
      // A tab switch releases only the presentation and its source preview.
      const instance = tabs.instance;
      return {
        ...instance,
        dirty: () => tabs.notes.dirty() || gloss.dirty() || !!instance.dirty?.(),
        closeRevision: closing => JSON.stringify([instance.closeRevision?.(closing),gloss.closeRevision(), tabs.notes.closeRevision()]),
        canClose: async (closing,reason) => tabs.notes.canClose() && gloss.canClose() && (await instance.canClose!(closing,reason)),
      };
    },
  };
}
