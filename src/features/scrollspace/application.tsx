import { editorInputBoundary } from '../../runtime/editor-input';
import { dispatchEditorSave } from '../../input/editor-global-input';
import { createSignal, createMemo, createEffect, For, Show, onCleanup, onMount, untrack } from 'solid-js';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import type { CodexFeature } from '../../feature-api';
import { applicationKey } from '../../feature-api/application-presentation';
import {
  applicationPresentations,
  RegisteredApplicationView,
  originPresentationHost,
} from '../../application/application-presentations';
import { documentApplicationPorts } from '../../application/document-application-ports';
import { openDesktopWindow } from '../../application/desktop-applications';
import { createDocumentSave } from '../../application/document-save';
import { vaultPath, vaultContains, vaultLeaf, type VaultLocation, type VaultDiscovery } from '../../application/document-vault';
import { nativeDocumentSession } from '../../persistence/native-session';
import { RetainedDocumentHost } from '../../rendering/retained-document-view';
import { TransientDocumentView, type DocumentViewBookmark } from '../../rendering/transient-document-view';
import { useManagedWindowOwner } from '../../rendering/window-manager';
import { newSpace, isSpaceFilename } from './manifest';
import { readSpace, listSpaces, spaceSession, type SpaceListing, type SpaceSession } from './resource';

type OpenRequest = {
  vaultRoot?: string;
  documentId?: string;
  location?: VaultLocation;
  originSession?: string;
  transfer?: boolean;
};
type Tab = { space: SpaceSession; root: string; bookmark?: DocumentViewBookmark };
type Instance = { nodeKey: string; windowId?: string };
const key = applicationKey<Instance>('scrollspace');
const locationOf = (path: string): VaultLocation => {
  const at = path.lastIndexOf('/');
  return { folder: at < 0 ? '.' : path.slice(0, at), filename: vaultLeaf(path.slice(at + 1)) };
};

export function createPersistentSpaceFeature(editor: ReactiveEditor): CodexFeature {
  return {
    id: 'scrollspace',
    activate(scope) {
      const native = nativeDocumentSession(editor);
      const [tabs, setTabs] = createSignal<Tab[]>([]),
        [active, select] = createSignal<Tab>();
      const [listing, listed] = createSignal<SpaceListing[]>([]),
        [message, notify] = createSignal('');
      const [choice, choose] = createSignal<string>(),
        [instances, mounted] = createSignal<Instance[]>([]);
      const [browsing, browse] = createSignal(false);
      const [sources, setSources] = createSignal<VaultDiscovery['documents']>();
      const [libraryRoot, setLibraryRoot] = createSignal('.');
      const flint = () =>
        documentApplicationPorts(editor)
          .ports()
          .filter((p) => p.applicationId === 'flint');
      const flintPort = (id?: string) =>
        flint().find((p) => id && p.application.activeDocumentId?.() === id) ?? flint()[0];
      const rootFor = (id?: string) => flintPort(id)?.application.vault?.state()?.root ?? active()?.root ?? libraryRoot();
      const desktop = () => [...editor.projections.values()][0];
      const life = new AbortController();
      scope.own(() => life.abort());
      if (typeof window !== 'undefined') {
        const unload = (e: BeforeUnloadEvent) => {
          if (tabs().some((t) => t.space.dirty())) {
            e.preventDefault();
            e.returnValue = '';
          }
        };
        window.addEventListener('beforeunload', unload);
        scope.own(() => window.removeEventListener('beforeunload', unload));
      }
      const [transfer, setTransfer] = createSignal<{ origin: string; id: string; bookmark?: DocumentViewBookmark }>();
      let openGeneration = 0, listingGeneration = 0;
      const sourceRef = (tab: Tab) => {
        const m = tab.space.state();
        return m.resources.find((ref) => ref.ref === m.surfaces[0]?.ref);
      };
      const sourceId = (tab: Tab) => sourceRef(tab)?.resourceId;
      function checkInteraction() {
        const current = active();
        const session =
          current &&
          editor.documentSessions?.sessions().find((s) => s.host.slotKey === current.space.state().spaceId);
        if (session) editor.documentSessions!.presentations.check(session);
      }
      function selectTab(tab: Tab | undefined) {
        checkInteraction();
        if (transfer() && (!tab || sourceId(tab)!==transfer()?.id)) setTransfer(undefined);
        select(tab);
        choose(undefined);
        browse(false);
        notify('');
        ++openGeneration;
      }
      function add(tab: Tab) {
        ++openGeneration;
        checkInteraction();
        setTabs([...tabs(), tab]);
        select(tab);
        choose(undefined);
        browse(false);
        notify('');
      }
      function create(id: string, root = rootFor(id), bookmark?: DocumentViewBookmark, source?: VaultDiscovery['documents'][number]) {
        const location = native.location(id) ?? source?.location;
        const doc = flintPort(id)
          ?.application.documents()
          .find((d) => d.id === id);
        const title = source?.title || doc?.title || location?.filename || 'Document';
        add({
          space: spaceSession(newSpace(title + ' Space', id, location && vaultPath(location))),
          root,
          bookmark,
        });
      }
      async function refresh(root: string, current: () => boolean = () => true) {
        const request = ++listingGeneration;
        setSources(undefined);
        const rows = await listSpaces(root, life.signal);
        if (request === listingGeneration && current() && !life.signal.aborted) listed(rows);
        return rows;
      }
      async function openFile(
        location: VaultLocation,
        root: string,
        rows: SpaceListing[],
        current: () => boolean,
      ) {
        const file = await readSpace(location, life.signal);
        if (!current() || life.signal.aborted) return;
        const id = file.manifest.spaceId;
        if (rows.filter((row) => row.spaceId === id).length > 1)
          throw Error('Duplicate Space identity. Resolve the duplicate files before opening.');
        const live = tabs().find((t) => t.space.state().spaceId === id);
        if (live) {
          if (vaultPath(live.space.binding()?.location ?? location) !== vaultPath(location))
            throw Error('A different file with this Space identity is already open.');
          selectTab(live);
          return;
        }
        add({ space: spaceSession(file.manifest, file), root });
      }
      async function launch(args: OpenRequest = {}) {
        const generation = ++openGeneration,
          current = () => openGeneration === generation && !life.signal.aborted;
        const preferredRoot = args.vaultRoot ?? flintPort(args.documentId)?.application.vault?.state()?.root;
        const origin =
          args.originSession && editor.documentSessions?.sessions().find((s) => s.id === args.originSession);
        const focused = [editor.focus.state.focusedKey, editor.focus.state.lastFocusedKey].find(k=>k && origin && origin.projection.node(k));
        const point = origin && focused ? origin.projection.node(focused) : undefined;
        const bookmark = point
          ? {
              placement: point.placementKey,
              version: editor.repository.state.contents[point.contentKey].revision,
              inline: editor.mounts.get(point.key)?.captureInlineSelection?.(),
            }
          : undefined;
        if (origin) editor.documentSessions!.presentations.check(origin);
        if (args.transfer && origin && args.documentId) setTransfer({origin:origin.id,id:args.documentId,bookmark});
        else if (!args.location || !choice()) setTransfer(undefined);
        openDesktopWindow(
          editor,
          desktop().viewId,
          { id: 'scrollspace', name: 'Scrollspace' },
          { type: 'scrollspace-application-block' },
          {
            w: Math.min(1150, Math.max(320, window.innerWidth - 90)),
            h: Math.min(830, Math.max(280, window.innerHeight - 120)),
          },
        );
        if (!args.location && !args.documentId && active()) return;
        browse(true);
        choose(args.documentId);
        notify('Opening Space library…');
        listed([]);
        try {
          const root = preferredRoot ?? await native.defaultVault(life.signal) ?? '.';
          if (!current()) return;
          setLibraryRoot(root);
          const rows = await refresh(root, current);
          if (!current()) return;
          if (args.location) {
            await openFile(args.location, root, rows, current);
            return;
          }
          if (args.documentId) {
            const id = args.documentId,
              matches = rows.filter((r) => r.sourceId === id);
            const live = tabs().filter((t) => sourceId(t) === id);
            const ids = new Set([
              ...matches.map((r) => r.spaceId),
              ...live.map((t) => t.space.state().spaceId),
            ]);
            if (!ids.size) {
              create(id, root, bookmark);
              return;
            }
            if (ids.size === 1 && matches.length <= 1) {
              if (live[0]) selectTab(live[0]);
              else await openFile(matches[0].location, root, rows, current);
              return;
            }
          }
          notify('');
        } catch (e) {
          if (current()) notify(String(e));
        }
      }
      const run = (fn: () => unknown) => {
        try {
          void Promise.resolve(fn()).catch((e) => notify(String(e)));
        } catch (e) {
          notify(String(e));
        }
      };
      scope.own(
        editor.commandRegistry.register(
          {
            id: 'scrollspace.open',
            label: 'Open Scrollspace',
            canExecute: () => !!editor.documentSessions,
            execute: ({ args }) => launch((args ?? {}) as OpenRequest),
          },
          scope.owner,
        ),
      );
      const registry = applicationPresentations(editor);
      if (editor.features.applicationPresentations) {
        scope.own(
          registry.registerApplication(key, {
            name: 'Scrollspace',
            instances,
            key: (i) => i.nodeKey,
            windowId: (i) => i.windowId,
            open: () => launch(),
          }),
        );
        scope.own(
          registry.registerPresentation(key, {
            id: 'scrollspace.desktop',
            workspace: 'desktop',
            default: true,
            interaction: 'exclusive-instance',
            view: (p) => <Shell instance={p.instance} />,
          }),
        );
      }
      async function resolve(tab: Tab, signal: AbortSignal) {
        const ref = sourceRef(tab);
        if (!ref) return;
        const id = ref.resourceId;
        const boundary = () => editor.repository.readCanonicalResourceBoundary(id);
        const local = boundary();
        if (local.status !== 'ready' && local.status !== 'missing') throw Error(local.reason);
        if (!tab.space.binding() && local.status === 'ready') return local.rootPlacementKey;
        if (!ref.locationHint && !native.location(id) && local.status === 'ready')
          return local.rootPlacementKey;
        const scan = await native.discoverVault(tab.root, signal);
        signal.throwIfAborted();
        const rows = scan.documents.filter((d: { resourceId: string }) => d.resourceId === id);
        if (
          !scan.complete ||
          rows.length > 1 ||
          rows.some((d: { state: string }) => d.state === 'ambiguous' || d.state === 'pending')
        )
          throw Error('Source identity could not be verified in this vault.');
        if (rows.length === 1) {
          const row = rows[0];
          const hash = row.byteHash ?? row.baseline?.nativeHash;
          if (!hash) throw Error('Source identity has no verified baseline.');
          if (local.status === 'ready') {
            const location = native.location(id);
            if (!location || vaultPath(location) !== vaultPath(row.location))
              throw Error(
                'Loaded source binding differs from the verified file. Reconcile its native file binding before opening this Space.',
              );
            await native.verifySelected(row.location, { resourceId: id, byteHash: hash }, signal);
          } else
            await native.openVerified(
              row.location,
              { resourceId: id, byteHash: hash },
              () => signal.throwIfAborted(),
              signal,
            );
        } else {
          const path = ref.locationHint;
          if (!path || !vaultContains(tab.root, path) || !scan.other?.includes(path))
            throw Error('Source Document unavailable. Restore the file or relink its verified identity.');
          await native.openCompatible(locationOf(path), tab.root, signal, id);
        }
        signal.throwIfAborted();
        const result = boundary();
        if (result.status !== 'ready') throw Error('Source Document unavailable.');
        return result.rootPlacementKey;
      }
      function Shell(props: { instance: Instance }) {
        const owner = useManagedWindowOwner();
        let shell!: HTMLElement;
        const [resolvedPlacement, showSource] = createSignal<string>(),
          [sourceError, sourceFailed] = createSignal(''),
          [retry, recheck] = createSignal(0);
        const [filename, name] = createSignal(''),
          [sourceBusy, setSourceBusy] = createSignal(false);
        const docId = createMemo(() => {
          const tab = active();
          return tab && sourceId(tab);
        });
        const placement = createMemo(() => {
          const p = resolvedPlacement();
          if (!p) return;
          const edge = editor.repository.state.placements[p];
          const block = edge && editor.repository.state.contents[edge.contentKey];
          const id =
            block &&
            ((block.payload.metadata as { documentId?: string } | undefined)?.documentId ?? block.payload.id);
          return block?.viewType === 'document-block' && id === docId() ? p : undefined;
        });
        const unavailable = () =>
          sourceError() ||
          (resolvedPlacement() && !placement() ? 'The canonical source is no longer available.' : '');
        const sourceDirty = () => !!docId() && native.isDirty(docId()!);
        const sourceSaver = createDocumentSave(editor, {
          guard: () => life.signal.throwIfAborted(),
          vault: async () => ({ root: active()?.root ?? rootFor() }),
        });
        createEffect(() => {
          const tab = active();
          retry();
          const controller = new AbortController();
          onCleanup(() => controller.abort());
          untrack(() => {
            showSource(undefined);
            sourceFailed('');
            if (!tab) return;
            name(
              tab.space.binding()?.location.filename ??
                tab.space.state().title.replace(/[\\/:]/g, '-') + '.scroll',
            );
            void resolve(tab, controller.signal).then(
              (p) => {
                if (!controller.signal.aborted) showSource(p);
              },
              (e) => {
                if (!controller.signal.aborted) sourceFailed(String(e));
              },
            );
          });
        });
        createEffect(() => {
          const request = transfer(),
            ready = placement(),
            tab = active();
          if (
            !request ||
            !ready ||
            !tab ||
            browsing() ||
            docId() !== request.id ||
            (owner && owner.manager.registry.activeWindowId !== owner.windowId)
          )
            return;
          let cancelled = false;
          onCleanup(() => {
            cancelled = true;
          });
          queueMicrotask(async () => {
            if (cancelled) return;
            const sessions = editor.documentSessions!;
            const destination = sessions
              .sessions()
              .find((s) => s.host.slotKey === tab.space.state().spaceId);
            const origin = sessions.sessions().find((s) => s.id === request.origin);
            const port = flint().find((p) => p.session() === origin);
            const current = () =>
              !cancelled &&
              transfer() === request &&
              !!destination?.current() &&
              destination.host.activity().active;
            if (
              !current() ||
              !origin ||
              !port ||
              !destination ||
              !sessions.transfers.atOrigin(origin)
            ) {
              if (transfer() === request) setTransfer(undefined);
              return;
            }
            try {
              const saved = request.bookmark,
                target = saved && destination.projection.nodeForPlacement(saved.placement);
              if (target) {
                if (!(await editor.focus.ensureRendered(target.key, current)) || !current()) return;
                editor.focus.request(target.key, {
                  reason: 'switch-to-scrollspace',
                  valid: current,
                });
                if (
                  saved.inline &&
                  editor.repository.state.contents[target.contentKey]?.revision === saved.version
                )
                  editor.mounts.get(target.key)?.restoreInlineSelection?.(saved.inline);
              }
              if (!current() || port.session() !== origin) return;
              sessions.presentations.checkInteraction(origin);
              port.closeTab?.(origin.host.slotKey, { preserveFocus: true });
            } catch (e) {
              notify(String(e));
            } finally {
              if (!cancelled && transfer() === request) setTransfer(undefined);
            }
          });
        });
        const saveSource = async (tab: Tab) => {
          const id = sourceId(tab);
          if (!id || !placement()) throw Error('Source Document unavailable.');
          if (sourceBusy()) throw Error('Source Save in progress.');
          setSourceBusy(true);
          try {
            if (!(await sourceSaver.save(id))) throw Error('Save cancelled.');
          } finally {
            setSourceBusy(false);
          }
        };
        const saveSpace = async (tab: Tab, requestedName: string) => {
          const target = tab.space.binding()?.location ?? {
            folder: tab.root,
            filename: vaultLeaf(requestedName),
          };
          if (!isSpaceFilename(target.filename)) throw Error('Choose a .scroll filename.');
          await tab.space.save(target, life.signal);
          const vault = flintPort(sourceId(tab))?.application.vault;
          if (vault?.state()?.root === tab.root)
            void vault.refresh().catch((e) => notify('Space saved. Library refresh failed. ' + String(e)));
        };
        const save = async (which: 'Space' | 'Source' | 'All') => {
          const tab = active();
          if (!tab) return;
          const requestedName = filename(),
            result: string[] = [];
          for (const target of which === 'All' ? ['Source', 'Space'] : [which]) {
            try {
              if (target === 'Source') {
                if (which === 'All' && !sourceDirty()) continue;
                await saveSource(tab);
              } else {
                if (which === 'All' && !tab.space.dirty()) continue;
                await saveSpace(tab, requestedName);
              }
              result.push(target + ' saved');
            } catch (e) {
              result.push(target + ' Save failed. ' + String(e));
            }
          }
          if (active() === tab) notify(result.join(' · ') || 'All changes saved');
        };
        function closeTab() {
          const tab = active();
          if (!tab || tab.space.saving() || sourceBusy()) return;
          checkInteraction();
          if (tab.space.dirty() && !confirm('Discard unsaved changes to this Space arrangement?')) return;
          const rest = tabs().filter((t) => t !== tab);
          ++openGeneration;
          setTabs(rest);
          selectTab(rest.at(-1));
          if (!rest.length) run(() => launch());
        }
        const openFlint = (switchContext = false) =>
          run(async () => {
            const id = docId(),
              tab = active();
            if (!id || !tab) return;
            const session = editor.documentSessions
              ?.sessions()
              .find((s) => s.host.slotKey === tab.space.state().spaceId);
            if (!session) return;
            editor.documentSessions!.presentations.check(session);
            const focused = [editor.focus.state.focusedKey, editor.focus.state.lastFocusedKey].find(
              (k) => k && session.projection.node(k),
            );
            const node = focused ? session.projection.node(focused) : undefined;
            const selection = focused
              ? editor.mounts.get(focused)?.captureInlineSelection?.()
              : undefined;
            if (!flintPort(id))
              await editor.commandRegistry.execute('flint.open', {
                targetKey: desktop().state.rootKey,
                args: { documentId: id },
              });
            const port = flintPort(id),
              windowId = port?.windowId();
            if (!port || !windowId || active() !== tab) return;
            editor.windowManager?.lifecycle.reveal(windowId);
            const current = editor.windowManager?.lifecycle.readyTicket(windowId);
            if (
              typeof node?.payload.id === 'string' &&
              selection &&
              port.application.revealPosition
            )
              await port.application.revealPosition(
                id,
                node.payload.id,
                Math.min(selection.anchor, selection.head),
                Math.max(selection.anchor, selection.head),
              );
            else port.application.openDocument(id);
            // Keep even an unsaved arrangement in its existing tab with its local history.
            if (
              switchContext &&
              active() === tab &&
              current?.() &&
              port.application.activeDocumentId?.() === id &&
              port.session()?.host.activity().active
            ) {
              selectTab(undefined);
              browse(true);
              setLibraryRoot(tab.root);
              await refresh(tab.root);
            }
          });
        onMount(() => {
          const keydown = (event: KeyboardEvent) => {
            if (
              event.defaultPrevented ||
              event.isComposing ||
              !(event.ctrlKey || event.metaKey) ||
              event.altKey ||
              !(event.target instanceof Element) ||
              !shell.contains(event.target)
            )
              return;
            if (editorInputBoundary(event)) {
              dispatchEditorSave(event, editor.bindings, () => void save('Source'));
              return;
            }
            const k = event.key.toLowerCase(),
              text =
                !!event.target.closest('.scrollspace-paper,.document-style-bar') &&
                !event.target.closest('.space-move');
            if (k === 's' && !event.shiftKey) {
              event.preventDefault();
              event.stopImmediatePropagation();
              void save(text ? 'Source' : 'Space');
              return;
            }
            if (text || event.target.closest('input,textarea,select,[contenteditable=true]')) return;
            if (k === 'z' || k === 'y') {
              event.preventDefault();
              event.stopImmediatePropagation();
              const s = active()?.space;
              if (k === 'y' || event.shiftKey) s?.redo();
              else s?.undo();
            }
          };
          window.addEventListener('keydown', keydown, true);
          onCleanup(() => window.removeEventListener('keydown', keydown, true));
          if (owner)
            onCleanup(
              owner.manager.lifecycle.guard(
                owner.windowId,
                () => !sourceBusy() && !tabs().some((t) => t.space.saving()),
              ),
            );
        });
        return (
          <section ref={shell} class="persistent-space" aria-label="Scrollspace application">
            <header class="space-header">
              <strong>Scrollspace</strong>
              <select
                aria-label="Open Space tabs"
                value={active()?.space.state().spaceId ?? ''}
                onChange={(e) =>
                  run(() => selectTab(tabs().find((t) => t.space.state().spaceId === e.currentTarget.value)))
                }
              >
                <option value="" disabled>
                  Open Spaces
                </option>
                <For each={tabs()}>
                  {(tab) => (
                    <option value={tab.space.state().spaceId}>
                      {tab.space.binding()?.location.filename ?? tab.space.state().title}
                      {tab.space.dirty() ? ' •' : ''}
                    </option>
                  )}
                </For>
              </select>
              <button
                onClick={() =>
                  run(async () => {
                    checkInteraction();
                    browse(!browsing());
                    choose(undefined);
                    if (browsing()) {
                      const root = active()?.root ?? libraryRoot();
                      setLibraryRoot(root);
                      await refresh(root);
                    }
                  })
                }
              >
                Library
              </button>
              <Show when={active()}>
                <button onClick={() => run(closeTab)}>Close Space</button>
              </Show>
            </header>
            <Show when={browsing()}>
              <div class="space-library">
                <h3>{choice() ? 'Choose an associated Space' : 'Space library'}</h3>
                <For each={listing().filter((r) => !choice() || r.sourceId === choice())}>
                  {(row) => (
                    <button
                      disabled={!!row.error}
                      title={row.error ?? vaultPath(row.location)}
                      onClick={() => run(() => launch({ location: row.location, vaultRoot: libraryRoot() }))}
                    >
                      {row.title ?? row.location.filename} · {vaultPath(row.location)}
                    </button>
                  )}
                </For>
                <For
                  each={tabs().filter((t) => !t.space.binding() && (!choice() || sourceId(t) === choice()))}
                >
                  {(t) => (
                    <button onClick={() => run(() => selectTab(t))}>{t.space.state().title} · Unsaved</button>
                  )}
                </For>
                <Show when={choice() ?? docId()}>
                  {(id) => (
                    <button onClick={() => run(() => create(id(), rootFor(id())))}>
                      New Space for this Document
                    </button>
                  )}
                </Show>
                <Show when={!choice() && !docId()}>
                  <button onClick={() => run(async () => {
                    const version=listingGeneration, generation=openGeneration, root=libraryRoot();
                    const result:VaultDiscovery=await native.discoverVault(root,life.signal);
                    if (version!==listingGeneration || generation!==openGeneration || !browsing()) return;
                    if (!result.complete) throw Error('Document listing is incomplete.');
                    setSources(result.documents);
                    if (!result.documents.length) notify('No native Documents found in this vault.');
                  })}>Choose Source Document</button>
                  <For each={sources()}>{source=>
                    <button disabled={source.state==='ambiguous' || source.state==='pending'}
                      onClick={()=>run(()=>create(source.resourceId,libraryRoot(),undefined,source))}>
                      New Space for {source.title || source.location.filename} · {vaultPath(source.location)}
                    </button>
                  }</For>
                  <For each={sources() ? [] : flintPort()?.application.documents()}>
                    {(doc) => (
                      <button onClick={() => run(() => create(doc.id))}>New Space for {doc.title}</button>
                    )}
                  </For>
                </Show>
                <Show when={!listing().length && !choice() && !flintPort()?.application.documents().length}>
                  <p>No saved Spaces in this vault.</p>
                </Show>
              </div>
            </Show>
            <Show when={active()} keyed>
              {(tab) => (
                <>
                  <div class="space-toolbar">
                    <label>
                      Space{' '}
                      <input
                        aria-label="Space filename"
                        value={filename()}
                        disabled={!!tab.space.binding()}
                        onInput={(e) => name(e.currentTarget.value)}
                      />
                    </label>
                    <span data-space-dirty={tab.space.dirty()}>
                      {tab.space.dirty() ? 'Unsaved arrangement' : 'Arrangement saved'}
                    </span>
                    <button onClick={() => void save('Space')} disabled={tab.space.saving()}>
                      Save Space
                    </button>
                    <button onClick={() => void save('Source')} disabled={!placement() || sourceBusy()}>
                      Save Source Document
                    </button>
                    <span
                      title={docId() && (native.location(docId()!)?.filename ?? docId())}
                      data-source-dirty={sourceDirty()}
                    >
                      {unavailable()
                        ? 'Source unavailable'
                        : sourceDirty()
                          ? 'Unsaved source'
                          : docId()
                            ? 'Source saved'
                            : 'No source'}
                    </span>
                    <button onClick={() => void save('All')} disabled={tab.space.saving() || sourceBusy()}>
                      Save All
                    </button>
                  </div>
                  <div class="space-tools">
                    <label>
                      Grid{' '}
                      <select
                        aria-label="Space grid"
                        value={tab.space.state().grid.style}
                        onChange={(e) => {
                          const m = tab.space.state();
                          tab.space.change('Grid Change', {
                            ...m,
                            grid: { ...m.grid, style: e.currentTarget.value as typeof m.grid.style },
                          });
                        }}
                      >
                        <option value="dots">Dots</option>
                        <option value="graph">Graph</option>
                        <option value="plain">Plain</option>
                      </select>
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={tab.space.state().grid.snap}
                        onChange={(e) => {
                          const m = tab.space.state();
                          tab.space.change('Grid Change', {
                            ...m,
                            grid: { ...m.grid, snap: e.currentTarget.checked },
                          });
                        }}
                      />{' '}
                      Snap
                    </label>
                    <button disabled={!tab.space.undoLabel()} onClick={tab.space.undo}>
                      Undo {tab.space.undoLabel() ?? 'arrangement'}
                    </button>
                    <button disabled={!tab.space.redoLabel()} onClick={tab.space.redo}>
                      Redo {tab.space.redoLabel() ?? 'arrangement'}
                    </button>
                    <output aria-label="Scroll position">
                      {tab.space.state().surfaces[0]?.x ?? 0}, {tab.space.state().surfaces[0]?.y ?? 0}
                    </output>
                  </div>
                  <main class="space-stage flint-application">
                    <Show
                      when={placement()}
                      keyed
                      fallback={
                        <div class="space-placeholder">
                          <strong>
                            {tab.space.state().resources[0]?.locationHint ?? docId() ?? 'Empty Space'}
                          </strong>
                          <p>{unavailable() || (docId() ? 'Resolving source…' : 'No principal scroll')}</p>
                          <Show when={unavailable()}>
                            <button onClick={() => recheck((n) => n + 1)}>Retry source resolution</button>
                          </Show>
                        </div>
                      }
                    >
                      {(p) => (
                        <RetainedDocumentHost
                          ownerKey={props.instance.nodeKey}
                          slotKey={tab.space.state().spaceId}
                          placement={p}
                          selected={true}
                          kind="scrollspace"
                          sourceDocumentId={sourceId(tab)}
                          render={() => (
                            <TransientDocumentView
                              editor={editor}
                              placement={p}
                              space={tab.space}
                              selected={true}
                              bookmark={() => tab.bookmark}
                              remember={(v) => (tab.bookmark = v)}
                              openFlint={openFlint}
                            />
                          )}
                        />
                      )}
                    </Show>
                  </main>
                </>
              )}
            </Show>
            <Show when={message()}>
              <div class="space-status" role="status">
                {message()}
              </div>
            </Show>
            <sourceSaver.Dialogs />
          </section>
        );
      }
      const App = (props: { nodeKey: string }) => {
        const owner = useManagedWindowOwner(),
          instance = { nodeKey: props.nodeKey, windowId: owner?.windowId };
        onMount(() => {
          mounted([...instances(), instance]);
          onCleanup(() => mounted(instances().filter((i) => i !== instance)));
        });
        return editor.features.applicationPresentations ? (
          <RegisteredApplicationView
            editor={editor}
            application={key}
            workspace="desktop"
            instance={instance}
            host={originPresentationHost}
          />
        ) : (
          <Shell instance={instance} />
        );
      };
      scope.own(
        editor.registry.register(
          { type: 'scrollspace-application-block', capabilities: ['container'], view: App },
          scope.owner,
        ),
      );
    },
  };
}
