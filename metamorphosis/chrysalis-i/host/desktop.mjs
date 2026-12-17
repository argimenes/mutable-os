/**
 * Own the browser desktop for one local-host session. The Workspace owns persisted
 * placement and application routes. Each visible Window record connects one shell
 * projection, an optional live application lease and its Solid signals. Document text
 * changes update only the subscribed dirty indicator; persistence is explicit.
 *
 * Glossary
 * [Window record](../../ontology/glossary.md#term-window-record) — persisted Workspace placement and application route.
 * [Window view](../../ontology/glossary.md#term-window-view) — mounted pane, presentation signals and optional resource lease.
 * [Session token](../../ontology/glossary.md#term-session-token) — local server credential for this browser desktop.
 * [Application session](../../ontology/glossary.md#term-application-session) — running provider instance for a Document.
 */
import { navigatorFor as createNavigationResolver } from '@metamorphosis/chrysalis-i1/navigation';
import { installTopology } from '@metamorphosis/chrysalis-i1/topology';
import { installTopologyViews } from '@metamorphosis/chrysalis-i1/topology/html';
import { interactionLab as installScopedInteractionLab } from './interaction-lab.mjs';
import { installAuthoring } from './authoring-commands.mjs';
import { laboratory as createTopologyLabSeed, installLabBlocks } from './topology-lab.mjs';
import {
  dialog as showChoiceDialog,
  filename as promptForFilename,
  styleBounds,
  gesture as bindWindowPointerGesture,
} from './window-controls.mjs';
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import html from 'solid-js/html';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
import {
  createResolver,
  commandRegistry as createCommandRegistry,
  installCommands,
  installBlockPropertyCommands,
  installMoveCommand,
  openWorkspace,
  applicationRegistry as createApplicationRegistry,
  installEditorApplication,
} from '@metamorphosis/chrysalis-i1/application';

import { createFolderTransport } from './folder-transport.mts';

let sessionToken;
const storage = createFolderTransport(() => sessionToken);
const root = document.getElementById('app');

/** Compose registries and enabled features, open the manual-save Workspace, then restore
 * its Windows. Return the UI disposer after installing host keyboard and shell event
 * handlers. */
async function mountDesktop(config) {
  const registry = createRegistry();
  installFoundation(registry, config.topology !== false && config.interactions !== false);
  const commands = createCommandRegistry();
  installCommands(commands, config.topology !== false && config.interactions !== false);
  const blockProperties = config.blockProperties !== false;
  if (blockProperties) installBlockPropertyCommands(commands);
  const resolver = createResolver({ registry, commands, storage, blockProperties });
  const topology = config.topology !== false;
  const [notice, setNotice] = createSignal('');
  const interactions =
    topology && config.interactions !== false ? installScopedInteractionLab(setNotice) : undefined;
  if (interactions) {
    installAuthoring(commands);
    interactions.gateway.register('window-gesture', ({ gesture }, cancel) => {
      if (gesture !== 'Escape') {
        return 'delegate';
      }
      cancel();
      return 'consume';
    });
  }
  const views = createViews(
    topology ? (graph, root) => createNavigationResolver(registry, graph, root) : undefined,
    interactions?.block,
    {semanticPresentation: config.semanticPresentation !== false},
  );
  if (topology) {
    installMoveCommand(commands);
    installTopology(registry);
    installTopologyViews(views);
    installLabBlocks(registry, views, !!interactions);
  }
  installFoundationViews(views, registry, {
    showOwnerStatus: false,
    clipboard: navigator.clipboard,
    surface: interactions?.surface,
    restoreFocus: interactions?.restoreFocus,
    keyScope: interactions?.keyScope,
  });
  const applications = createApplicationRegistry();
  installEditorApplication(
    applications,
    resolver,
    interactions ? { mount: (...args) => interactions.mount(views, ...args) } : views,
  );
  const workspace = await openWorkspace(storage, config.workspace, { registry, blockProperties: config.blockProperties });
  const windowsById = new Map();
  const [workspaceDirty, setWorkspaceDirty] = createSignal(workspace.dirty);
  const [empty, setEmpty] = createSignal(!workspace.windows.length);
  function reportActionFailure(action) {
    return () =>
      Promise.resolve()
        .then(action)
        .catch((e) => setNotice(e.message));
  }
  let active;
  const dispose = render(
    () =>
      html`<div>
        <header class="mast">
          <h1>Chrysalis</h1>
          <button onClick=${reportActionFailure(() => promptAndOpenDocument(true))}>
            New Document
          </button>
          <button onClick=${reportActionFailure(() => promptAndOpenDocument(false))}>
            Open Document
          </button>
          <button hidden=${!topology} onClick=${reportActionFailure(createTopologyLabDocument)}>
            Block Topology Laboratory
          </button>
          <button
            hidden=${!interactions}
            onClick=${reportActionFailure(createInteractionLabDocument)}
          >
            Interaction Laboratory
          </button>
          <button onClick=${reportActionFailure(saveWorkspace)}>Save Workspace</button>
        </header>
        <div class="location">
          ${config.directory} /
          ${config.workspace}${() => (workspaceDirty() ? ' · Modified' : '')}<span
            role="status"
            class="notice"
            >${notice}</span
          >
        </div>
        <div class="desk">
          <div class="empty" hidden=${() => !empty()}>Create or open a Document to begin.</div>
        </div>
      </div>`,
    root,
  );
  const desk = root.querySelector('.desk');
  function refreshShellIndicators() {
    setWorkspaceDirty(workspace.dirty);
    setEmpty(!windowsById.size);
  }
  /** Bring this mounted Window to the front and apply its persisted z placement. Update only
   * when activation changes. */
  function activateWindow(windowView) {
    if (active !== windowView) {
      if (active) {
        active.pane.dataset.active = 'false';
      }
      active = windowView;
      windowView.pane.dataset.active = 'true';
      workspace.raise(windowView.windowRecord.id);
      windowView.windowRecord = workspace.windows.find(
        (windowRecord) => windowRecord.id === windowView.windowRecord.id,
      );
      styleBounds(windowView.pane, windowView.windowRecord.bounds);
      refreshShellIndicators();
    }
  }
  /** Write shell placement and location metadata. Document durability is independent, so an
   * unresolved reference can still appear in a saved Workspace. */
  async function saveWorkspace() {
    const unbound = [...windowsById.values()].some((windowView) => !windowView.lease?.stored);
    await workspace.save();
    refreshShellIndicators();
    setNotice(
      unbound ? 'Workspace saved with unresolved Document references.' : 'Workspace saved.',
    );
  }
  /** Request a snapshot/save on this exact lease and report its captured revision when the
   * still-open Window receives acknowledgement. */
  async function saveDocument(windowView) {
    if (!windowView?.lease) {
      throw Error('Open a Document first');
    }
    setNotice('Saving ' + windowView.lease.key + '…');
    const result = await windowView.lease.save();
    if (!windowView.lease.closed) {
      setNotice('Saved ' + windowView.lease.key + ' at revision ' + result.revision + '.');
    }
  }
  /** Check the saved Application and Document identities, then verify and mount each saved
   * route. Install the dirty-field subscription only after mounting succeeds. Close a
   * partially mounted session on failure. */
  function attachApplication(windowView, session) {
    const lease = session.resource;
    try {
      if (
        session.id !== windowView.windowRecord.application ||
        session.definition !== windowView.windowRecord.definition ||
        lease.root.owner !== windowView.windowRecord.document.owner ||
        lease.root.id !== windowView.windowRecord.document.id
      ) {
        throw Error('Application session does not match the saved Window target');
      }
      /** Bind this one Workspace placement to its mounted source. Reads and
       * subscriptions end with the mount. A Document save only captures source values. */
      function placementContext(client, target) {
        if (!blockProperties) return undefined;
        return { occurrence: {
          id: client, target,
          properties: () => workspace.placementProperties(client, lease),
          subscribe: changed => workspace.subscribePlacementProperties(client, changed),
        }};
      }
      if (windowView.windowRecord.surfaces.length) {
        for (const placement of windowView.windowRecord.surfaces) {
          const edge = lease.route(placement.via);
          if (
            edge?.subject !== lease.root.id ||
            edge.object.owner !== lease.owner ||
            edge.object.id !== placement.target.id
          ) {
            throw Error('Source placement changed. Locate or repair the saved route.');
          }
          const surface = document.createElement('div');
          windowView.content.append(surface);
          session.mount(surface, placement.target, placementContext(placement.client, placement.target));
        }
      } else {
        session.mount(windowView.content, lease.root, placementContext(windowView.windowRecord.documentClient, lease.root));
      }
      windowView.releaseDirty = lease
        .subscribeOwner('dirty', (s) => windowView.setDirty(s.dirty));
      windowView.setDirty(lease.dirty);
      windowView.lease = lease;
      windowView.session = session;
      windowView.setProblem('');
    } catch (e) {
      windowView.content.replaceChildren();
      session.close({ discard: true });
      throw e;
    }
  }
  /** Cancel any previous resolution for this Window. Bind its saved identity to a newly
   * acquired session; an explicit repair can update sibling Windows pointing to the same
   * owner. */
  async function resolveWindow(windowView, key, repair = false) {
    if (windowView.lease) {
      return;
    }
    windowView.pending?.abort();
    const pending = new AbortController();
    windowView.pending = pending;
    const signal = AbortSignal.any([windowView.abort.signal, pending.signal]);
    let session;
    try {
      session = await applications.start(windowView.windowRecord.definition, {
        key,
        applicationId: windowView.windowRecord.application,
        ref: windowView.windowRecord.document,
        signal,
      });
      signal.throwIfAborted();
      attachApplication(windowView, session);
      if (repair) {
        workspace.locate(session.resource);
      }
    } catch (error) {
      if (session && windowView.session === session) {
        windowView.releaseDirty?.();
      }
      session?.close({ discard: true });
      if (windowView.session === session) {
        windowView.lease = undefined;
        windowView.session = undefined;
      }
      if (!signal.aborted) {
        windowView.setProblem(error.message);
      }
      return;
    }
    const lease = session.resource;
    if (repair) {
      windowView.windowRecord = workspace.windows.find(
        (windowRecord) => windowRecord.id === windowView.windowRecord.id,
      );
      windowView.setKey(key);
      refreshShellIndicators();
      for (const peer of windowsById.values()) {
        if (peer === windowView || peer.lease || peer.windowRecord.document.owner !== lease.owner) {
          continue;
        }
        peer.windowRecord = workspace.windows.find(
          (windowRecord) => windowRecord.id === peer.windowRecord.id,
        );
        peer.setKey(key);
        resolveWindow(peer, key).catch((e) => {
          if (!peer.abort.signal.aborted) {
            peer.setProblem(e.message);
          }
        });
      }
    }
  }
  /** Prompt only when the final dirty lease needs a decision. After handling save/discard,
   * retire the Window, release its UI and select the highest remaining Window. */
  async function closeWindow(windowView) {
    if (!windowsById.has(windowView.windowRecord.id)) {
      return;
    }
    let discard = false;
    if (windowView.lease?.needsCloseDecision) {
      const { choice } = await showChoiceDialog('Save changes to ' + windowView.lease.key + '?', [
        'Save',
        'Discard',
        'Cancel',
      ]);
      if (choice === 'Save') {
        await saveDocument(windowView);
        if (windowView.lease.dirty) {
          return;
        }
      } else if (choice === 'Discard') {
        discard = true;
      } else {
        return;
      }
    }
    const discardUnstored = windowView.lease && !windowView.lease.stored;
    let cleanupError;
    try {
      windowView.session?.close({ discard });
    } catch (error) {
      if (!windowView.session?.closed) {
        throw error;
      }
      cleanupError = error;
    }
    windowView.abort.abort();
    windowView.releaseDirty?.();
    workspace.close(windowView.windowRecord.id, { discardUnstored });
    windowsById.delete(windowView.windowRecord.id);
    windowView.dispose();
    windowView.pane.remove();
    if (active === windowView) {
      active = undefined;
      const top = workspace.windows.sort((a, b) => b.bounds.z - a.bounds.z)[0];
      if (top) {
        activateWindow(windowsById.get(top.id));
      }
    }
    refreshShellIndicators();
    if (cleanupError) {
      throw cleanupError;
    }
  }
  /** Allocate pane, local signals and cancellation scope for one stored Window record. Mount
   * the supplied session or display a recoverable binding failure. */
  function mountWindow(windowRecord, session) {
    const pane = document.createElement('article');
    pane.className = 'pane';
    pane.dataset.window = windowRecord.id;
    desk.append(pane);
    styleBounds(pane, windowRecord.bounds);
    const [dirty, setDirty] = createSignal(false);
    const [problem, setProblem] = createSignal('');
    const [key, setKey] = createSignal(windowRecord.key || windowRecord.document.owner);
    const windowView = {
      /** Shell record last installed for this Window; presentation resources live alongside it. */
      windowRecord,
      /** Window container owned by this mount and removed when the Window closes. */
      pane,
      /** Update only this Window’s dirty indicator when owner save state changes. */

      setDirty,
      /** Display a failure or recovery prompt scoped to this Window. */

      setProblem,
      /** Refresh the filename shown when locating or rebinding the Document. */

      setKey,
      /** Cancels outstanding Document acquisition when the Window closes or its binding changes. */
      abort: new AbortController(),
    };
    windowsById.set(windowRecord.id, windowView);
    async function promptForDocumentLocation() {
      const path = await promptForFilename('Locate the original Document', key());
      if (path) {
        await resolveWindow(windowView, path, true);
      }
    }
    windowView.dispose = render(
      () =>
        html`<div class="bar">
            <b title="Drag Window">${key}${() => (dirty() ? ' · Modified' : '')}</b>
            <button onClick=${reportActionFailure(() => openAnotherWindowForDocument(windowView))}>
              New view
            </button>
            <button onClick=${reportActionFailure(() => saveDocument(windowView))}>Save</button
            ><button onClick=${reportActionFailure(() => closeWindow(windowView))}>Close</button>
          </div>
          <div class="problem" hidden=${() => !problem()}>
            ${problem}<button onClick=${reportActionFailure(promptForDocumentLocation)}>
              Locate / retry
            </button>
          </div>
          <div class="content"></div>
          <button class="grip" aria-label="Resize Window">◢</button>`,
      pane,
    );
    windowView.content = pane.querySelector('.content');
    pane.addEventListener('pointerdown', () => activateWindow(windowView), { capture: true });
    pane.addEventListener('focusin', () => activateWindow(windowView));
    for (const [selector, resize] of [
      ['.bar b', false],
      ['.grip', true],
    ]) {
      bindWindowPointerGesture(
        pane.querySelector(selector),
        pane,
        () => windowView.windowRecord.bounds,
        (bounds) => {
          workspace.place(windowRecord.id, bounds);
          windowView.windowRecord = { ...windowView.windowRecord, bounds };
          refreshShellIndicators();
        },
        resize,
        interactions && { captureEscape: (cancel) => interactions.gateway.enter(null, 'window-gesture', cancel) },
      );
    }
    if (session) {
      attachApplication(windowView, session);
    } else if (!windowRecord.key) {
      setProblem('Missing Document location.');
    } else {
      resolveWindow(windowView, windowRecord.key).catch((e) => {
        if (!windowView.abort.signal.aborted) {
          setProblem(e.message);
        }
      });
    }
    refreshShellIndicators();
    return windowView;
  }
  /** Add a Workspace occurrence, mount it and conditionally focus it. Preserve active Window
   * ordering when a later async launch already claimed focus. */
  function presentApplication(session, focus) {
    let id;
    try {
      id = workspace.add(session);
      const windowView = mountWindow(
        workspace.windows.find((windowRecord) => windowRecord.id === id),
        session,
      );
      if (focus) {
        activateWindow(windowView);
        windowView.content.querySelector('.flow')?.focus();
      } else if (active) {
        workspace.raise(active.windowRecord.id);
        active.windowRecord = workspace.windows.find(
          (windowRecord) => windowRecord.id === active.windowRecord.id,
        );
        styleBounds(active.pane, active.windowRecord.bounds);
      }
    } catch (e) {
      session.close({ discard: true });
      if (id && windowsById.has(id)) {
        const windowView = windowsById.get(id);
        windowView.setProblem(e.message);
      }
      throw e;
    }
  }
  let latestLaunchRequest = 0;
  /** Tie asynchronous start to the requesting focus and sequence so a slow open cannot steal
   * a newer selection. */
  async function startAndPresentApplication(definition, config) {
    const request = ++latestLaunchRequest;
    const focused = document.activeElement;
    const session = await applications.start(definition, config);
    presentApplication(
      session,
      request === latestLaunchRequest && focused === document.activeElement,
    );
  }
  async function createTopologyLabDocument() {
    const path = await promptForFilename(
      'Filename for the Block Topology Laboratory',
      'Topology.ink',
    );
    if (path && path !== config.workspace) {
      await startAndPresentApplication('core/editor@1', {
        key: path,
        create: true,
        seed: createTopologyLabSeed(),
      });
    } else if (path) {
      throw Error('Choose a separate Document filename');
    }
  }
  /** Seed the topology fixture with the repeated lookup phrase before starting the editor
   * application. The filename must differ from the Workspace shell. */
  async function createInteractionLabDocument() {
    const path = await promptForFilename(
      'Filename for the Interaction Laboratory',
      'Interaction.ink',
    );
    if (!path) {
      return;
    }
    if (path === config.workspace) {
      throw Error('Choose a separate Document filename');
    }
    const seed = createTopologyLabSeed();
    seed.blocks.find((b) => b.id === 'opening').data.text =
      'Dodgson taught mathematics. Dodgson also wrote as Lewis Carroll.';
    await startAndPresentApplication('core/editor@1', { key: path, create: true, seed });
    setNotice(
      'At a passage start type / for commands. Right-click for the menu. Select Dodgson and press Ctrl/⌘-Shift-E for lookup.',
    );
  }
  /** Collect an explicit Document filename, reject the Workspace binding and request creation
   * or normal acquisition through the same starter. */
  async function promptAndOpenDocument(create) {
    const path = await promptForFilename(
      create ? 'Filename for the new Document' : 'Open Document by filename',
      create ? 'Untitled.ink' : '',
    );
    if (!path) {
      return;
    }
    if (path === config.workspace) {
      throw Error('Choose a separate Document filename');
    }
    await startAndPresentApplication('core/editor@1', { key: path, create });
  }
  /** Start a second Window for the same application and bound Document. Resolution shares the
   * resident writer while presentation gets a fresh occurrence. */
  async function openAnotherWindowForDocument(windowView) {
    if (!windowView.lease) {
      throw Error('Locate the source Document first');
    }
    await startAndPresentApplication(windowView.windowRecord.definition, {
      applicationId: windowView.windowRecord.application,
      key: windowView.lease.key,
      ref: windowView.lease.root,
    });
  }
  for (const windowRecord of workspace.windows) {
    mountWindow(windowRecord);
  }
  const top = workspace.windows.sort((a, b) => b.bounds.z - a.bounds.z)[0];
  if (top) {
    activateWindow(windowsById.get(top.id));
  }
  /** Dispatch an explicit save to the selected Document or Workspace. IME and open dialogs
   * retain control of their own input. */
  function handleSaveShortcut(e, target = active) {
    if (e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]')) {
      return 'delegate';
    }
    reportActionFailure(() => (e.shiftKey ? saveWorkspace() : saveDocument(target)))();
    return 'consume';
  }
  if (interactions) {
    for (const key of ['Mod+s', 'Mod+Shift+s']) {
      interactions.gateway.bind(key, ({ event }, scope) =>
        handleSaveShortcut(event, scope?.source?.mount ?? active),
      );
    }
  } else {
    window.addEventListener('keydown', (e) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 's' &&
        handleSaveShortcut(e) === 'consume'
      ) {
        e.preventDefault();
      }
    });
  }
  window.addEventListener('beforeunload', (e) => {
    if (
      workspace.dirty ||
      [...windowsById.values()].some((windowView) => windowView.lease?.dirty)
    ) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  return () => {
    interactions?.dispose();
    dispose();
  };
}
try {
  const config = await (await fetch('/config')).json();
  const session = await fetch('/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!session.ok) {
    throw Error((await session.json()).error);
  }
  const reader = session.body.pipeThrough(new TextDecoderStream()).getReader();
  let greeting = '';
  while (!greeting.includes('\n')) {
    const { value, done } = await reader.read();
    if (done) {
      throw Error('Application host disconnected');
    }
    greeting += value;
  }
  sessionToken = greeting.trim();
  await mountDesktop(config);
  try {
    await reader.read();
  } catch {
    /* The host process exited. */
  }
  sessionToken = undefined;
  const error = document.createElement('p');
  error.textContent =
    'Application host disconnected. Copy any unsaved text before restarting the host and reloading saved work.';
  root.before(error);
} catch (e) {
  root.textContent = 'Chrysalis could not open this Workspace. ' + e.message;
}
