/**
 * Own the browser desktop for one local-host session. The Workspace owns persisted
 * placement and application routes. Each visible Window record connects one shell
 * projection, an optional live application lease and its Solid signals. Document text
 * changes update only the subscribed dirty indicator; persistence is explicit.
 *
 * Glossary
 * Window record — persisted Workspace placement and application route.
 * Window view — mounted pane, presentation signals and optional resource lease.
 * Session token — local server credential for this browser desktop.
 * Application session — running provider instance for a Document.
 */
import { navigatorFor } from '@metamorphosis/chrysalis-i1/navigation';
import { installTopology } from '@metamorphosis/chrysalis-i1/topology';
import { installTopologyViews } from '@metamorphosis/chrysalis-i1/topology/html';
import { interactionLab } from './interaction-lab.mjs';
import { installAuthoring } from './authoring-commands.mjs';
import { laboratory, installLabBlocks } from './topology-lab.mjs';
import { dialog, filename, styleBounds, gesture } from './window-controls.mjs';
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import html from 'solid-js/html';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
import {
  createResolver,
  commandRegistry,
  installCommands,
  installMoveCommand,
  openWorkspace,
  applicationRegistry,
  installEditorApplication,
} from '@metamorphosis/chrysalis-i1/application';

let sessionToken;
/** Call the bound local storage endpoint. Losing the connection during replacement is
 * uncertain because the host may already have installed the bytes. */
async function rpc(operation, data) {
  let response;
  try {
    response = await fetch('/' + operation, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Chrysalis-Session': sessionToken },
      body: JSON.stringify(data),
    });
  } catch (e) {
    throw Object.assign(e, { code: operation === 'replace' ? 'uncertain' : 'offline' });
  }
  const result = await response.json();
  if (!response.ok) {
    throw Object.assign(Error(result.error), { code: result.code });
  }
  return result;
}
const storage = {
  read: (key) => rpc('read', { key }),
  replace: (key, expected, bytes) => rpc('replace', { key, expected, bytes }),
};
const root = document.getElementById('app');

/** Compose registries and enabled features, open the manual-save Workspace, then restore
 * its Windows. Return the UI disposer after installing host keyboard and shell event
 * handlers. */
async function desktop(config) {
  const registry = createRegistry();
  installFoundation(registry, config.topology !== false && config.interactions !== false);
  const commands = commandRegistry();
  installCommands(commands, config.topology !== false && config.interactions !== false);
  const resolver = createResolver({ registry, commands, storage });
  const topology = config.topology !== false;
  const [notice, setNotice] = createSignal('');
  const interactions =
    topology && config.interactions !== false ? interactionLab(setNotice) : undefined;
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
    topology ? (graph, root) => navigatorFor(registry, graph, root) : undefined,
    interactions?.block,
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
  const applications = applicationRegistry();
  installEditorApplication(
    applications,
    resolver,
    interactions ? { mount: (...args) => interactions.mount(views, ...args) } : views,
  );
  const workspace = await openWorkspace(storage, config.workspace);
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
          <button onClick=${reportActionFailure(() => open(true))}>New Document</button>
          <button onClick=${reportActionFailure(() => open(false))}>Open Document</button>
          <button hidden=${!topology} onClick=${reportActionFailure(openLab)}>
            Block Topology Laboratory
          </button>
          <button hidden=${!interactions} onClick=${reportActionFailure(openInteractionLab)}>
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
      workspace.raise(windowView.w.id);
      windowView.w = workspace.windows.find((windowRecord) => windowRecord.id === windowView.w.id);
      styleBounds(windowView.pane, windowView.w.bounds);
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
        session.id !== windowView.w.application ||
        session.definition !== windowView.w.definition ||
        lease.root.owner !== windowView.w.document.owner ||
        lease.root.id !== windowView.w.document.id
      ) {
        throw Error('Application session does not match the saved Window target');
      }
      if (windowView.w.surfaces.length) {
        for (const placement of windowView.w.surfaces) {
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
          session.mount(surface, placement.target);
        }
      } else {
        session.mount(windowView.content, lease.root);
      }
      windowView.releaseDirty = lease
        .editor(lease.first)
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
      session = await applications.start(windowView.w.definition, {
        key,
        applicationId: windowView.w.application,
        ref: windowView.w.document,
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
      windowView.w = workspace.windows.find((windowRecord) => windowRecord.id === windowView.w.id);
      windowView.setKey(key);
      refreshShellIndicators();
      for (const peer of windowsById.values()) {
        if (peer === windowView || peer.lease || peer.w.document.owner !== lease.owner) {
          continue;
        }
        peer.w = workspace.windows.find((windowRecord) => windowRecord.id === peer.w.id);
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
    if (!windowsById.has(windowView.w.id)) {
      return;
    }
    let discard = false;
    if (windowView.lease?.needsCloseDecision) {
      const { choice } = await dialog('Save changes to ' + windowView.lease.key + '?', [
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
    workspace.close(windowView.w.id, { discardUnstored });
    windowsById.delete(windowView.w.id);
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
      w: windowRecord,
      pane,
      setDirty,
      setProblem,
      setKey,
      abort: new AbortController(),
    };
    windowsById.set(windowRecord.id, windowView);
    async function repair() {
      const path = await filename('Locate the original Document', key());
      if (path) {
        await resolveWindow(windowView, path, true);
      }
    }
    windowView.dispose = render(
      () =>
        html`<div class="bar">
            <b title="Drag Window">${key}${() => (dirty() ? ' · Modified' : '')}</b>
            <button onClick=${reportActionFailure(() => duplicate(windowView))}>New view</button>
            <button onClick=${reportActionFailure(() => saveDocument(windowView))}>Save</button
            ><button onClick=${reportActionFailure(() => closeWindow(windowView))}>Close</button>
          </div>
          <div class="problem" hidden=${() => !problem()}>
            ${problem}<button onClick=${reportActionFailure(repair)}>Locate / retry</button>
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
      gesture(
        pane.querySelector(selector),
        pane,
        () => windowView.w.bounds,
        (bounds) => {
          workspace.place(windowRecord.id, bounds);
          windowView.w = { ...windowView.w, bounds };
          refreshShellIndicators();
        },
        resize,
        interactions && ((cancel) => interactions.gateway.enter(null, 'window-gesture', cancel)),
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
        workspace.raise(active.w.id);
        active.w = workspace.windows.find((windowRecord) => windowRecord.id === active.w.id);
        styleBounds(active.pane, active.w.bounds);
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
  async function launch(definition, config) {
    const request = ++latestLaunchRequest;
    const focused = document.activeElement;
    const session = await applications.start(definition, config);
    presentApplication(
      session,
      request === latestLaunchRequest && focused === document.activeElement,
    );
  }
  async function openLab() {
    const path = await filename('Filename for the Block Topology Laboratory', 'Topology.ink');
    if (path && path !== config.workspace) {
      await launch('core/editor@1', { key: path, create: true, seed: laboratory() });
    } else if (path) {
      throw Error('Choose a separate Document filename');
    }
  }
  /** Seed the topology fixture with the repeated lookup phrase before starting the editor
   * application. The filename must differ from the Workspace shell. */
  async function openInteractionLab() {
    const path = await filename('Filename for the Interaction Laboratory', 'Interaction.ink');
    if (!path) {
      return;
    }
    if (path === config.workspace) {
      throw Error('Choose a separate Document filename');
    }
    const seed = laboratory();
    seed.blocks.find((b) => b.id === 'opening').data.text =
      'Dodgson taught mathematics. Dodgson also wrote as Lewis Carroll.';
    await launch('core/editor@1', { key: path, create: true, seed });
    setNotice(
      'At a passage start type / for commands. Right-click for the menu. Select Dodgson and press Ctrl/⌘-Shift-E for lookup.',
    );
  }
  /** Collect an explicit Document filename, reject the Workspace binding and request creation
   * or normal acquisition through the same starter. */
  async function open(create) {
    const path = await filename(
      create ? 'Filename for the new Document' : 'Open Document by filename',
      create ? 'Untitled.ink' : '',
    );
    if (!path) {
      return;
    }
    if (path === config.workspace) {
      throw Error('Choose a separate Document filename');
    }
    await launch('core/editor@1', { key: path, create });
  }
  /** Start a second Window for the same application and bound Document. Resolution shares the
   * resident writer while presentation gets a fresh occurrence. */
  async function duplicate(windowView) {
    if (!windowView.lease) {
      throw Error('Locate the source Document first');
    }
    await launch(windowView.w.definition, {
      applicationId: windowView.w.application,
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
  function saveShortcut(e, target = active) {
    if (e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]')) {
      return 'delegate';
    }
    reportActionFailure(() => (e.shiftKey ? saveWorkspace() : saveDocument(target)))();
    return 'consume';
  }
  if (interactions) {
    for (const key of ['Mod+s', 'Mod+Shift+s']) {
      interactions.gateway.bind(key, ({ event }, scope) =>
        saveShortcut(event, scope?.source?.mount ?? active),
      );
    }
  } else {
    window.addEventListener('keydown', (e) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 's' &&
        saveShortcut(e) === 'consume'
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
  await desktop(config);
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
