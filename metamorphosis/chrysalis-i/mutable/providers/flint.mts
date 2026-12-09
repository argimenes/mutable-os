/** One Flint instance owns one reading Window, its tab order and the selected occurrence.
 * Native writers, Workspace routes and external grants remain with the resource service.
 * Other Applications see only the public edition ports published by the selected pane.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — independent mounted edition.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — authoritative route references across providers.
 */
import { mountEditionOccurrence } from '@metamorphosis/chrysalis-i1/edition';
import { commandKey } from '@metamorphosis/chrysalis-i1/application';
import { action, el, report } from '../ui.mjs';
import { dialog, filename } from '../../host/window-controls.mjs';
import type {
  ResourceClient,
  ResourceRequest,
  ResourceService,
} from '@metamorphosis/chrysalis-i1/desktop/resources';
import type { DesktopShell } from '@metamorphosis/chrysalis-i1/desktop/browser';
import type { ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import type { MountedEdition, EditionOptions } from '@metamorphosis/chrysalis-i1/edition';
interface FlintTab {
  /** One independently acquired resource lease. */ client: ResourceClient;
  /** Per-occurrence scroll container. */ pane: HTMLElement;
  /** Public edition presenter for the Document. */ view: MountedEdition;
  /** True during an accepted Save or Adoption request. */ busy: boolean;
  /** A successful publication awaiting handover to its native lease. A retry can resume
   * handover without a second Adoption or discarding subsequent edits to the old copy. */ adopted?: {
    /** Already acknowledged native binding. */ key: string;
    /** Source revision actually copied to this native binding. */ revision: number;
  };
  /** Selector in this instance's tab bar. */ button: HTMLButtonElement;
}
interface SavedTab {
  /** Canonical Workspace route ID. */ id: string;
  /** Saved vertical offset in occurrence-local CSS pixels. */ scroll: number;
}
/** Decode saved state owned by Flint. Unsupported or malformed state remains recoverable through the host's dormant record. */
function readFlintState(value: unknown) {
  if (value == null) return { tabs: [] as SavedTab[], active: undefined };
  if (
    typeof value !== 'object' ||
    !('version' in value) ||
    value.version !== 1 ||
    !('tabs' in value) ||
    !Array.isArray(value.tabs)
  )
    throw Error('Unsupported Flint state version');
  const tabs: SavedTab[] = value.tabs.map((entry: unknown) => {
    if (
      typeof entry !== 'object' ||
      entry === null ||
      !('id' in entry) ||
      typeof entry.id !== 'string'
    )
      throw Error('Invalid Flint tab');
    return {
      id: entry.id,
      scroll:
        'scroll' in entry && typeof entry.scroll === 'number' && Number.isFinite(entry.scroll)
          ? entry.scroll
          : 0,
    };
  });
  return {
    tabs,
    active: 'active' in value && typeof value.active === 'string' ? value.active : undefined,
  };
}
/** Validate a resource offer from another installed definition before asking the service to acquire it. */
function readResourceOffer(value: unknown): ResourceRequest {
  if (!value || typeof value !== 'object') throw Error('Invalid Document offer');
  if ('key' in value && typeof value.key === 'string')
    return { key: value.key, create: 'create' in value && value.create === true };
  if ('external' in value && typeof value.external === 'string')
    return { external: value.external };
  if ('seed' in value && value.seed && typeof value.seed === 'object') {
    const seed = value.seed;
    if (
      'key' in seed &&
      typeof seed.key === 'string' &&
      'name' in seed &&
      typeof seed.name === 'string' &&
      'text' in seed &&
      typeof seed.text === 'string' &&
      'notice' in seed &&
      typeof seed.notice === 'string'
    )
      return { seed: { key: seed.key, name: seed.name, text: seed.text, notice: seed.notice } };
  }
  throw Error('Unsupported Document offer');
}
// Duplicate requests originate inside this factory; the handle itself stays in
// memory and is verified by the resource service before acquiring another lease.
const definition = 'mutable/flint@1';
/** Supply the browser, reading defaults and commands to any public Application host. */
export function flintDefinition(
  resources: ResourceService,
  environment: EditionOptions['environment'],
  shell: DesktopShell,
): ApplicationDefinition {
  return {
    key: definition,
    title: 'Flint',
    icon: 'flint',
    handles: ['document'],
    async start(ctx, input) {
      const saved = readFlintState(input.state);
      const tabs = new Set<FlintTab>(),
        unresolved = new Set(input.routes ?? []);
      let active: FlintTab | undefined;
      // Counts accepted asynchronous operations still owned by this instance, including
      // file prompts and acquisition. A nested operation has a separate completion.
      let pending = 0;
      // Cumulative changes of operation lifetime; asynchronous close guards compare this
      // with current membership and resource revisions only at lifecycle boundaries.
      let operationRevision = 0;
      async function performFileWork<T>(operation: () => Promise<T>): Promise<T> {
        ctx.signal.throwIfAborted();
        pending++;
        operationRevision++;
        try {
          return await operation();
        } finally {
          pending--;
          operationRevision++;
        }
      }
      /** Capture the version a discard decision would authorise. This scan is exclusive
       * to explicit closure and Cabinet transitions. Typing only updates the lease's revision. */
      function closeRevision() {
        return JSON.stringify([
          operationRevision,
          pending,
          ...[...tabs].map((t) => [
            t.client.route,
            t.client.lease.epoch,
            t.client.lease.revision,
            t.client.lease.dirty,
            t.busy,
          ]),
        ]);
      }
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
      function current() {
        if (!active) throw Error('Open a Document in Flint first');
        return active;
      }
      /** Move selection within this instance and revoke the old occurrence generation. */
      function select(tab: FlintTab) {
        if (active && active !== tab) active.pane.hidden = true;
        active = tab;
        tab.pane.hidden = false;
        win.activate();
        for (const t of tabs) t.button.classList.toggle('current', t === tab);
        title.textContent = tab.client.name;
        fidelity.textContent = tab.client.fidelity ?? '';
        ctx.publish(tab.view.capabilities);
      }
      /** Acquire first, then mount and publish. Failure releases partially acquired leases. */
      function openTab(request: ResourceRequest, scroll = 0) {
        return performFileWork(() => acquireTab(request, scroll));
      }
      /** Mount only after acquisition succeeds; a failed presenter releases its partially opened client. */
      async function acquireTab(request: ResourceRequest, scroll: number) {
        let client: ResourceClient | undefined, view: MountedEdition | undefined;
        const pane = el('article', 'folio');
        try {
          client = await resources.acquire({
            owner: ctx.id,
            definition,
            request,
            signal: ctx.signal,
            present(lease, ref, element) {
              if (!client) throw Error('Resource client unavailable for mounting');
              const mounted = mountEditionOccurrence(lease, element, {
                registry: resources.media.registry,
                environment,
                demo: !!client.draft && !client.draft.adoptable,
                title: client.name,
              });
              view = mounted;
              return mounted.close;
            },
          });
          ctx.signal.throwIfAborted();
          reading.append(pane);
          client.session.mount(pane, client.lease.root);
          if (!view) throw Error('Edition presenter did not mount');
          const tab: FlintTab = {
            client,
            pane,
            view,
            busy: false,
            button: action(client.name, () => select(tab)),
          };
          tabbar.append(tab.button);
          tabs.add(tab);
          if (client.route) unresolved.delete(client.route);
          const showDirty = () => {
            tab.button.textContent = tab.client.name + (tab.client.lease.dirty ? ' •' : '');
          };
          client.lease.subscribeOwner('dirty', showDirty);
          showDirty();
          select(tab);
          pane.scrollTop = scroll;
          return tab;
        } catch (error) {
          pane.remove();
          client?.release(!!request.route);
          if (error instanceof Error && 'code' in error && error.code === 'protected') {
            await dialog(error.message, ['Close']);
            return;
          }
          throw error;
        }
      }
      function releaseTab(t: FlintTab, keep = false) {
        if (t === active) {
          ctx.signal.aborted || ctx.publish(undefined);
          active = undefined;
        }
        tabs.delete(t);
        t.client.release(keep);
        t.button.remove();
        t.pane.remove();
      }
      async function closeTab(t: FlintTab | undefined, force = false) {
        if (!t) return;
        if (t.busy) throw Error('Wait for the accepted file operation');
        if (!force && t.client.lease.needsCloseDecision) {
          const version = closeRevision();
          if (
            (
              await dialog('Discard unsaved changes to ' + t.client.name + '?', [
                'Keep editing',
                'Discard',
              ])
            ).choice !== 'Discard'
          )
            return;
          if (version !== closeRevision())
            throw Error('Document changed during the close decision');
        }
        if (!tabs.has(t)) return;
        releaseTab(t);
        if (!active) {
          const next = [...tabs].at(-1);
          if (next) select(next);
          else {
            title.textContent = 'Flint';
            fidelity.textContent = '';
          }
        }
      }
      async function save() {
        const t = current();
        if (t.client.draft) return adopt();
        if (t.busy) return;
        t.busy = true;
        try {
          await resources.save(t.client);
          await shell.saveLayout();
          shell.notice('Saved ' + t.client.name);
        } finally {
          t.busy = false;
        }
      }
      /** Publish a working copy once and transfer its presentation to the verified native
       * binding. Failure opening the new lease preserves the original tab and the receipt. */
      async function adopt() {
        const t = current(),
          draft = t.client.draft;
        if (!draft?.adoptable)
          throw Error(draft ? 'Demonstration content is session-only' : 'Choose a working copy');
        if (t.busy) return;
        t.busy = true;
        try {
          if (t.adopted && t.adopted.revision !== t.client.lease.revision) t.adopted = undefined;
          if (!t.adopted) {
            const key = await filename(
              'Copy to Cabinet · new native filename',
              t.client.name.replace(/\.[^.]*$/, '') + '.chrysalis.ink',
            );
            if (!key) return;
            ctx.signal.throwIfAborted();
            const revision = t.client.lease.revision;
            await resources.adopt(t.client, key, async (locator) => {
              shell.notice('Select the dependency ' + locator);
              return resources.transport.call('pick', { kind: 'external' });
            });
            t.adopted = { key, revision };
          }
          const { key, revision } = t.adopted;
          const existing = [...tabs].find((tab) => !tab.client.draft && tab.client.key === key);
          if (existing) select(existing);
          else await openTab({ key });
          if (revision !== t.client.lease.revision)
            throw Error('The working copy changed after Adoption and remains open');
          t.busy = false;
          await closeTab(t, true);
          await shell.saveLayout();
          shell.notice('Verified Cabinet copy · ' + key);
        } finally {
          t.busy = false;
        }
      }
      /** Enumerate one expanded folder; retired or refreshed views ignore late responses. */
      async function browse(container: HTMLElement, key = '') {
        const ticket = Symbol();
        folderRequests.set(container, ticket);
        container.replaceChildren();
        if (!resources.current) return;
        const rows = await resources.list(key);
        if (
          ctx.signal.aborted ||
          folderRequests.get(container) !== ticket ||
          !container.isConnected
        )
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
      const history = (direction: 'undo' | 'redo') => {
        const t = current(),
          lease = t.client.lease;
        const target = t.view.activeTarget() ?? lease.first;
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
        performFileWork(async () => {
          const key = await filename('New Document filename', 'Untitled.ink');
          if (key) await openTab({ key, create: true });
        }),
      );
      if (ctx.discover().some((d) => d.key === 'mutable/cabinet@1'))
        control('Open external', 'resource.external', () =>
          ctx.launch('mutable/cabinet@1', { argument: 'external' }),
        );
      control(
        'Save',
        'resource.save',
        () => performFileWork(save),
        'Mod+s',
        () => !!active,
      );
      control(
        'Copy to Cabinet',
        'resource.adopt',
        () => performFileWork(adopt),
        undefined,
        () => !!active,
      );
      control('Undo', 'history.undo', () => history('undo'));
      control('Redo', 'history.redo', () => history('redo'));
      for (const d of ctx.discover().filter((d) => d.requires?.length)) {
        const button = action(d.title, () => ctx.launch(d.key));
        button.onpointerdown = (e: PointerEvent) => e.preventDefault();
        toolbar.append(button);
      }
      control('New Window', 'occurrence.duplicate', () =>
        performFileWork(() =>
          ctx.launch(definition, { argument: { duplicate: current().client } }),
        ),
      );
      control('Close tab', 'resource.close', () => closeTab(active));
      // Failed/aborted initialization releases all acquired clients without deleting stored routes.
      ctx.own(() => {
        for (const t of [...tabs]) releaseTab(t, true);
      });
      await browse(tree);

      for (const id of [...unresolved])
        try {
          await openTab({ route: id }, saved.tabs.find((s) => s.id === id)?.scroll ?? 0);
        } catch (error) {
          report(error);
        }
      if (input.argument) {
        const offer = input.argument;
        if (
          typeof offer === 'object' &&
          'duplicate' in offer &&
          resources.isClient(offer.duplicate)
        )
          await openTab({ duplicate: offer.duplicate });
        else await openTab(readResourceOffer(offer));
      }
      const selected = [...tabs].find((t) => t.client.route === saved.active);
      if (selected) select(selected);
      return {
        open: async (request) => {
          await openTab(readResourceOffer(request.value));
        },
        routes: () => [
          ...unresolved,
          ...[...tabs]
            .filter((t) => t.client.route && t.client.lease.stored)
            .map((t) => t.client.route!),
        ],
        capture: () => ({
          version: 1,
          tabs: [...tabs]
            .filter((t) => t.client.route && t.client.lease.stored)
            .map((t) => ({ id: t.client.route, scroll: t.pane.scrollTop })),
          active: active?.client.route,
        }),
        dirty: () => pending > 0 || [...tabs].some((t) => t.busy || t.client.lease.dirty),
        closeRevision,
        async canClose(closing) {
          if (pending || [...tabs].some((t) => t.busy) || resources.busy) return false;
          if (![...tabs].some((t) => resources.wouldDiscard(t.client, closing))) return true;
          return (
            (await dialog('Discard unsaved changes and close Flint?', ['Keep editing', 'Discard']))
              .choice === 'Discard'
          );
        },
        dispose(reason) {
          for (const t of [...tabs]) releaseTab(t, reason !== 'close');
        },
      };
    },
  };
}
