/** Present a catalogue of independent Applications. Cabinet activation exchanges hosting
 * arrangements only after every outgoing participant grants closure. State interpretation,
 * document input and presentation construction belong to registered providers.
 *
 * Glossary
 * [Desktop](../../ontology/glossary.md#term-desktop) — visual Application host.
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — saved routes and arrangement.
 */
import { createApplicationHost, reconcileArrangement } from '@metamorphosis/chrysalis-i1/desktop';
import { createWindowManager } from './windows.mjs';
import { action, el, report } from './ui.mjs';
import type { ApplicationDefinition, HostOptions, Arrangement } from '@metamorphosis/chrysalis-i1/desktop';
import type { ResourceService, CabinetMode, PreparedCabinet } from './resource-contracts.mts';
export interface DesktopShell {
  /** Ends installations owned by this Desktop after a successful shutdown. */
  readonly lifetime: AbortSignal;
  /** Registered Applications and the instances owned by this Desktop. */ host: ReturnType<
    typeof createApplicationHost
  >;
  /** Switch Cabinet after all close guards accept, preserving the previous arrangement. */ activate(
    choice?: string,
    mode?: CabinetMode,
    name?: string,
  ): Promise<boolean>;
  /** Explicitly publish current arrangement and canonical Workspace. */ saveLayout(): Promise<void>;
  /** Report short status to the user. */ notice(text: string): void;
}
export interface DesktopOptions {
  /** Explicit native adapter policies selected by Desktop composition. */
  authorityManagedServices?: HostOptions['authorityManagedServices'];
  /** Independent definitions, or a composition that borrows shell operations. */ definitions?:
    | readonly ApplicationDefinition[]
    | ((shell: DesktopShell) => readonly ApplicationDefinition[]);
  /** Optional Cabinet adapter. Headless filesystem access is unnecessary to present a catalogue. */ services?: Pick<
    ResourceService,
    'transport' | 'current' | 'busy' | 'release' | 'prepare' | 'use' | 'saveArrangement' | 'bindHost' | 'abandonRoutes'
  >;
  /** Definition keys to launch when the incoming arrangement is empty. */ startup?: readonly string[];
  /** Composition-owned decoder for a historical arrangement. */ migration?: (
    old: unknown,
  ) => Arrangement;
  /** Optional key for the Cabinet launcher menu. */ menu?: {
    /** Registered picker definition. */ cabinet?: string;
  };
}
/** Select an element from the known shell document and diagnose missing chrome at startup. */
function shellElement(id: string): HTMLElement {
  const n = document.getElementById(id);
  if (!n) throw Error('Missing Desktop element ' + id);
  return n;
}
/** Require an object claiming the current schema; the host validates identities and route ownership. */
function currentArrangement(value: unknown): value is Arrangement {
  return (
    typeof value === 'object' &&
    value !== null &&
    'schema' in value &&
    value.schema === 2 &&
    'instances' in value &&
    Array.isArray(value.instances)
  );
}
/** Start with the supplied catalogue and optional Cabinet service. The caller selects
 * launch defaults and migration at composition. Empty installations are fully usable. */
export async function startDesktop({
  definitions = [],
  authorityManagedServices,
  services,
  startup = [],
  migration,
  menu = {},
}: DesktopOptions = {}) {
  const manager = createWindowManager(shellElement('windows')),
    launcher = shellElement('launcher'),
    events = new AbortController();
  const notice = (text: string) => {
    shellElement('notice').textContent = text;
  };
  let switching = false;
  const host = createApplicationHost({
    report,
    authorityManagedServices,
    changed: drawLauncher,
    abandonRoutes: services?.abandonRoutes,
    present(request) {
      const surface = manager.mount(
        request.title,
        request.icon,
        request.bounds ?? { x: 100, y: 30, width: 460, height: 420 },
        request,
      );
      surface.onClose = request.close;
      return { ...surface, restoreDepth: (z) => surface.setDepth(z) };
    },
  });
  services?.bindHost(host.authenticate);
  function drawLauncher() {
    launcher.replaceChildren();
    for (const d of host.discover()) {
      if (d.launcher === false) continue;
      const button = action(d.title, () => host.launch(d.key));
      if (d.icon) {
        const img = el('img');
        img.src = '/' + d.icon + '.png';
        img.alt = '';
        button.prepend(img);
      }
      launcher.append(button);
    }
  }
  const saveLayout = async () => {
    await services?.saveArrangement(host.snapshot);
  };
  async function startDefaults() {
    for (const key of startup)
      if (host.discover().some((d) => d.key === key)) await host.launch(key);
  }
  /** Preserve the old root and users' working state when validation or a close guard fails. */
  async function activate(
    choice?: string,
    mode: CabinetMode = 'open',
    name?: string,
  ): Promise<boolean> {
    if (!services) throw Error('Cabinet service unavailable');
    if (switching || services?.busy) throw Error('Cabinet operation in progress');
    switching = true;
    let prepared: PreparedCabinet | undefined;
    try {
      prepared = choice ? await services.prepare(choice, mode, name) : undefined;
      const previous = services.current;
      // The fresh grant verifies the selection. Reopening the same Cabinet keeps
      // the live Workspace, including edits and arrangements newer than its last save.
      if (prepared && previous && prepared.choice === previous.choice && mode === 'open') {
        await previous.system.read('workspace.json');
        await services.release(prepared);
        return true;
      }
      const raw = prepared?.layout;
      const layout = reconcileArrangement(
        currentArrangement(raw)
          ? raw
          : raw !== undefined
            ? (migration?.(raw) ??
              (() => {
                throw Error('Unknown saved Desktop format');
              })())
            : { schema: 2, instances: [] },
        prepared?.workspace.routes ?? [],
      );
      if (!(await host.retireWorkspace(previous ? saveLayout : undefined))) {
        await services.release(prepared);
        return false;
      }
      await services.release(previous);
      services.use(prepared);
      prepared = undefined;
      const current = services.current;
      shellElement('cabinet-label').textContent = current?.name ?? 'No Cabinet open';
      localStorage.setItem('mutable-cabinet', current?.choice ?? 'closed');
      await host.restore(layout);
      if (!layout.instances.length) await startDefaults();
      notice(current ? 'Cabinet open · ' + current.name : 'Cabinet closed');
      return true;
    } catch (error) {
      await services.release(prepared);
      throw error;
    } finally {
      switching = false;
    }
  }
  const shell = { host, activate, saveLayout, notice, lifetime: events.signal };
  for (const definition of typeof definitions === 'function' ? definitions(shell) : definitions)
    host.register(definition);
  await host.startServices();
  const menuButton = document.getElementById('cabinet-menu');
  if (menuButton) {
    menuButton.hidden = !menu.cabinet;
    menuButton.onclick = menu.cabinet ? () => host.launch(menu.cabinet!).catch(report) : null;
  }
  const saveButton = document.getElementById('workspace-save');
  if (saveButton) {
    saveButton.hidden = !services;
    saveButton.onclick = async () => {
      try {
        await saveLayout();
        notice('Workspace saved');
      } catch (e) {
        report(e);
      }
    };
  }
  document.addEventListener(
    'keydown',
    (event) => {
      // The focused Component's own gateway gets first refusal during bubbling.
      if (event.isComposing || event.defaultPrevented) return;
      const gesture = [
        event.metaKey || event.ctrlKey ? 'Mod' : '',
        event.altKey ? 'Alt' : '',
        event.shiftKey ? 'Shift' : '',
        event.key.length === 1 ? event.key.toLowerCase() : event.key,
      ]
        .filter(Boolean)
        .join('+');
      if (host.route(gesture) === 'consume') {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    { signal: events.signal },
  );
  window.addEventListener(
    'beforeunload',
    (e) => {
      if (services?.busy || host.dirty()) {
        e.preventDefault();
        e.returnValue = '';
      }
    },
    { signal: events.signal },
  );
  const choices = services ? await services.transport.call('choices') : [],
    last = localStorage.getItem('mutable-cabinet');
  const initial =
    last === 'closed'
      ? undefined
      : (choices.find((g) => g.id === last) ?? choices.find((g) => g.kind === 'cabinet'));
  if (initial) await activate(initial.id);
  else {
    await startDefaults();
    notice('Desktop ready');
  }
  return Object.assign(shell, {
    async dispose() {
      if (!(await host.shutdown())) return false;
      events.abort();
      menuButton && (menuButton.onclick = null);
      saveButton && (saveButton.onclick = null);
      await services?.release(services.current);
      return true;
    },
  });
}
