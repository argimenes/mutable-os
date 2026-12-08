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

let desktopToken;
async function rpc(operation, data) {
  let response;
  try {
    response = await fetch('/' + operation, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Chrysalis-Session': desktopToken },
      body: JSON.stringify(data),
    });
  } catch (e) {
    throw Object.assign(e, { code: operation === 'replace' ? 'uncertain' : 'offline' });
  }
  const result = await response.json();
  if (!response.ok) throw Object.assign(Error(result.error), { code: result.code });
  return result;
}
const storage = {
  read: (key) => rpc('read', { key }),
  replace: (key, expected, bytes) => rpc('replace', { key, expected, bytes }),
};
const root = document.getElementById('app');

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
      if (gesture !== 'Escape') return 'delegate';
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
  const apps = applicationRegistry();
  installEditorApplication(
    apps,
    resolver,
    interactions ? { mount: (...args) => interactions.mount(views, ...args) } : views,
  );
  const ws = await openWorkspace(storage, config.workspace);
  const records = new Map();
  const [workspaceDirty, setWorkspaceDirty] = createSignal(ws.dirty);
  const [empty, setEmpty] = createSignal(!ws.windows.length);
  function run(action) {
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
          <button onClick=${run(() => open(true))}>New Document</button>
          <button onClick=${run(() => open(false))}>Open Document</button>
          <button hidden=${!topology} onClick=${run(openLab)}>Block Topology Laboratory</button>
          <button hidden=${!interactions} onClick=${run(openInteractionLab)}>
            Interaction Laboratory
          </button>
          <button onClick=${run(saveWorkspace)}>Save Workspace</button>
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
  function changed() {
    setWorkspaceDirty(ws.dirty);
    setEmpty(!records.size);
  }
  function activate(r) {
    if (active !== r) {
      if (active) active.pane.dataset.active = 'false';
      active = r;
      r.pane.dataset.active = 'true';
      ws.raise(r.w.id);
      r.w = ws.windows.find((w) => w.id === r.w.id);
      styleBounds(r.pane, r.w.bounds);
      changed();
    }
  }
  async function saveWorkspace() {
    const unbound = [...records.values()].some((r) => !r.lease?.stored);
    await ws.save();
    changed();
    setNotice(
      unbound ? 'Workspace saved with unresolved Document references.' : 'Workspace saved.',
    );
  }
  async function save(r) {
    if (!r?.lease) throw Error('Open a Document first');
    setNotice('Saving ' + r.lease.key + '…');
    const result = await r.lease.save();
    if (!r.lease.closed)
      setNotice('Saved ' + r.lease.key + ' at revision ' + result.revision + '.');
  }
  function attach(r, session) {
    const lease = session.resource;
    try {
      if (
        session.id !== r.w.application ||
        session.definition !== r.w.definition ||
        lease.root.owner !== r.w.document.owner ||
        lease.root.id !== r.w.document.id
      )
        throw Error('Application session does not match the saved Window target');
      if (r.w.surfaces.length) {
        for (const placement of r.w.surfaces) {
          const edge = lease.route(placement.via);
          if (
            edge?.subject !== lease.root.id ||
            edge.object.owner !== lease.owner ||
            edge.object.id !== placement.target.id
          )
            throw Error('Source placement changed. Locate or repair the saved route.');
          const surface = document.createElement('div');
          r.content.append(surface);
          session.mount(surface, placement.target);
        }
      } else session.mount(r.content, lease.root);
      r.releaseDirty = lease
        .editor(lease.first)
        .subscribeOwner('dirty', (s) => r.setDirty(s.dirty));
      r.setDirty(lease.dirty);
      r.lease = lease;
      r.session = session;
      r.setProblem('');
    } catch (e) {
      r.content.replaceChildren();
      session.close({ discard: true });
      throw e;
    }
  }
  async function resolve(r, key, repair = false) {
    if (r.lease) return;
    r.pending?.abort();
    const pending = new AbortController();
    r.pending = pending;
    const signal = AbortSignal.any([r.abort.signal, pending.signal]);
    let session;
    try {
      session = await apps.start(r.w.definition, {
        key,
        applicationId: r.w.application,
        ref: r.w.document,
        signal,
      });
      signal.throwIfAborted();
      attach(r, session);
      if (repair) ws.locate(session.resource);
    } catch (error) {
      if (session && r.session === session) r.releaseDirty?.();
      session?.close({ discard: true });
      if (r.session === session) {
        r.lease = undefined;
        r.session = undefined;
      }
      if (!signal.aborted) r.setProblem(error.message);
      return;
    }
    const lease = session.resource;
    if (repair) {
      r.w = ws.windows.find((w) => w.id === r.w.id);
      r.setKey(key);
      changed();
      for (const peer of records.values()) {
        if (peer === r || peer.lease || peer.w.document.owner !== lease.owner) continue;
        peer.w = ws.windows.find((w) => w.id === peer.w.id);
        peer.setKey(key);
        resolve(peer, key).catch((e) => {
          if (!peer.abort.signal.aborted) peer.setProblem(e.message);
        });
      }
    }
  }
  async function close(r) {
    if (!records.has(r.w.id)) return;
    let discard = false;
    if (r.lease?.needsCloseDecision) {
      const { choice } = await dialog('Save changes to ' + r.lease.key + '?', [
        'Save',
        'Discard',
        'Cancel',
      ]);
      if (choice === 'Save') {
        await save(r);
        if (r.lease.dirty) return;
      } else if (choice === 'Discard') discard = true;
      else return;
    }
    const discardUnstored = r.lease && !r.lease.stored;
    let cleanupError;
    try {
      r.session?.close({ discard });
    } catch (error) {
      if (!r.session?.closed) throw error;
      cleanupError = error;
    }
    r.abort.abort();
    r.releaseDirty?.();
    ws.close(r.w.id, { discardUnstored });
    records.delete(r.w.id);
    r.dispose();
    r.pane.remove();
    if (active === r) {
      active = undefined;
      const top = ws.windows.sort((a, b) => b.bounds.z - a.bounds.z)[0];
      if (top) activate(records.get(top.id));
    }
    changed();
    if (cleanupError) throw cleanupError;
  }
  function mount(w, session) {
    const pane = document.createElement('article');
    pane.className = 'pane';
    pane.dataset.window = w.id;
    desk.append(pane);
    styleBounds(pane, w.bounds);
    const [dirty, setDirty] = createSignal(false),
      [problem, setProblem] = createSignal('');
    const [key, setKey] = createSignal(w.key || w.document.owner);
    const r = { w, pane, setDirty, setProblem, setKey, abort: new AbortController() };
    records.set(w.id, r);
    async function repair() {
      const path = await filename('Locate the original Document', key());
      if (path) await resolve(r, path, true);
    }
    r.dispose = render(
      () =>
        html`<div class="bar">
            <b title="Drag Window">${key}${() => (dirty() ? ' · Modified' : '')}</b>
            <button onClick=${run(() => duplicate(r))}>New view</button>
            <button onClick=${run(() => save(r))}>Save</button
            ><button onClick=${run(() => close(r))}>Close</button>
          </div>
          <div class="problem" hidden=${() => !problem()}>
            ${problem}<button onClick=${run(repair)}>Locate / retry</button>
          </div>
          <div class="content"></div>
          <button class="grip" aria-label="Resize Window">◢</button>`,
      pane,
    );
    r.content = pane.querySelector('.content');
    pane.addEventListener('pointerdown', () => activate(r), { capture: true });
    pane.addEventListener('focusin', () => activate(r));
    for (const [selector, resize] of [
      ['.bar b', false],
      ['.grip', true],
    ]) {
      gesture(
        pane.querySelector(selector),
        pane,
        () => r.w.bounds,
        (bounds) => {
          ws.place(w.id, bounds);
          r.w = { ...r.w, bounds };
          changed();
        },
        resize,
        interactions && ((cancel) => interactions.gateway.enter(null, 'window-gesture', cancel)),
      );
    }
    if (session) attach(r, session);
    else if (!w.key) setProblem('Missing Document location.');
    else
      resolve(r, w.key).catch((e) => {
        if (!r.abort.signal.aborted) setProblem(e.message);
      });
    changed();
    return r;
  }
  function present(session, focus) {
    let id;
    try {
      id = ws.add(session);
      const r = mount(
        ws.windows.find((w) => w.id === id),
        session,
      );
      if (focus) {
        activate(r);
        r.content.querySelector('.flow')?.focus();
      } else if (active) {
        ws.raise(active.w.id);
        active.w = ws.windows.find((w) => w.id === active.w.id);
        styleBounds(active.pane, active.w.bounds);
      }
    } catch (e) {
      session.close({ discard: true });
      if (id && records.has(id)) {
        const r = records.get(id);
        r.setProblem(e.message);
      }
      throw e;
    }
  }
  let requested = 0;
  async function launch(definition, config) {
    const request = ++requested,
      focused = document.activeElement;
    const session = await apps.start(definition, config);
    present(session, request === requested && focused === document.activeElement);
  }
  async function openLab() {
    const path = await filename('Filename for the Block Topology Laboratory', 'Topology.ink');
    if (path && path !== config.workspace)
      await launch('core/editor@1', { key: path, create: true, seed: laboratory() });
    else if (path) throw Error('Choose a separate Document filename');
  }
  async function openInteractionLab() {
    const path = await filename('Filename for the Interaction Laboratory', 'Interaction.ink');
    if (!path) return;
    if (path === config.workspace) throw Error('Choose a separate Document filename');
    const seed = laboratory();
    seed.blocks.find((b) => b.id === 'opening').data.text =
      'Dodgson taught mathematics. Dodgson also wrote as Lewis Carroll.';
    await launch('core/editor@1', { key: path, create: true, seed });
    setNotice(
      'At a passage start type / for commands. Right-click for the menu. Select Dodgson and press Ctrl/⌘-Shift-E for lookup.',
    );
  }
  async function open(create) {
    const path = await filename(
      create ? 'Filename for the new Document' : 'Open Document by filename',
      create ? 'Untitled.ink' : '',
    );
    if (!path) return;
    if (path === config.workspace) throw Error('Choose a separate Document filename');
    await launch('core/editor@1', { key: path, create });
  }
  async function duplicate(r) {
    if (!r.lease) throw Error('Locate the source Document first');
    await launch(r.w.definition, {
      applicationId: r.w.application,
      key: r.lease.key,
      ref: r.lease.root,
    });
  }
  for (const w of ws.windows) mount(w);
  const top = ws.windows.sort((a, b) => b.bounds.z - a.bounds.z)[0];
  if (top) activate(records.get(top.id));
  function saveShortcut(e, target = active) {
    if (e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]'))
      return 'delegate';
    run(() => (e.shiftKey ? saveWorkspace() : save(target)))();
    return 'consume';
  }
  if (interactions) {
    for (const key of ['Mod+s', 'Mod+Shift+s'])
      interactions.gateway.bind(key, ({ event }, scope) =>
        saveShortcut(event, scope?.source?.mount ?? active),
      );
  } else
    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && saveShortcut(e) === 'consume')
        e.preventDefault();
    });
  window.addEventListener('beforeunload', (e) => {
    if (ws.dirty || [...records.values()].some((r) => r.lease?.dirty)) {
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
  if (!session.ok) throw Error((await session.json()).error);
  const reader = session.body.pipeThrough(new TextDecoderStream()).getReader();
  let greeting = '';
  while (!greeting.includes('\n')) {
    const { value, done } = await reader.read();
    if (done) throw Error('Application host disconnected');
    greeting += value;
  }
  desktopToken = greeting.trim();
  await desktop(config);
  try {
    await reader.read();
  } catch {
    /* The host process exited. */
  }
  desktopToken = undefined;
  const error = document.createElement('p');
  error.textContent =
    'Application host disconnected. Copy any unsaved text before restarting the host and reloading saved work.';
  root.before(error);
} catch (e) {
  root.textContent = 'Chrysalis could not open this Workspace. ' + e.message;
}
