/** Compose Mutable II Desktop. Browser resolvers own synchronous authoring and history.
 * A Flint tab owns one application session and mount. System layout and manual Document
 * Save use separate storage keys. Instruments borrow a tab for their own window lifetime.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — host-selected filesystem home.
 * [Lease](../../ontology/glossary.md#term-lease) — revocable access to one resident writer.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — independent mount and selection.
 */
import { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';
import {
  createResolver,
  memoryStorage,
  applicationRegistry,
  openWorkspace,
  commandKey,
  inputGateway,
} from '@metamorphosis/chrysalis-i1/application';
import { interpretDocument, mediaServices, documentAssetReferences } from '../media/convert.mjs';
import { dialog, filename } from '../host/window-controls.mjs';
import { connectDesktop } from './transport.mjs';
import { createWindowManager } from './windows.mjs';
import { mountFlintOccurrence } from './occurrence.mjs';
import { mountLER, mountMinimap, mountScry } from './instruments.mjs';
import { entityTypes } from './mentions.mjs';
import { mountCardex } from './cardex.mjs';
import { createKnowledgeService } from './knowledge.mjs';
import { action, el, report } from './ui.mjs';

async function startDesktop() {
  const transport = await connectDesktop(),
    environment = createRenderingEnvironments(),
    services = mediaServices(),
    knowledge = createKnowledgeService();
  const windows = createWindowManager(document.querySelector('#windows')),
    gateway = inputGateway();
  const panels = new Map(),
    flints = new Set(),
    drafts = new Map();
  // A tab holds one application lease. Accepted file operations pin their Cabinet until acknowledgement.
  let cabinet,
    activeFlint,
    switching = false,
    operations = 0;
  const notice = (text) => (document.querySelector('#notice').textContent = text);
  const launcher = document.querySelector('#launcher');
  const invoke = (job) => () => Promise.resolve().then(job).catch(report);
  function launch(label, icon, fn) {
    const b = action(label, fn),
      img = el('img');
    img.src = '/' + icon + '.png';
    img.alt = '';
    b.prepend(img);
    launcher.append(b);
  }
  const requireRoot = () => {
    if (!cabinet) throw Error('Open a Cabinet first');
    return cabinet;
  };
  const apps = applicationRegistry();
  apps.register('mutable/flint@1', async (options) => ({
    resource: await options.acquire(),
    present(lease, ref, host) {
      const view = mountFlintOccurrence(lease, host, {
        registry: services.registry,
        environment,
        demo: options.demo,
      });
      options.mounted(view);
      return () => view.close();
    },
  }));
  function current() {
    const tab = activeFlint?.active;
    if (!tab?.view) throw Error('Open a Document in Flint first');
    return tab;
  }
  function stopPanel(name) {
    const panel = panels.get(name);
    if (!panel) return;
    panels.delete(name);
    panel.life.abort();
    panel.win.close();
  }
  function retireSourceTools() {
    for (const name of ['LER', 'Scry', 'Minimap']) stopPanel(name);
  }
  function tool(name, restoreBounds) {
    if (panels.has(name)) {
      panels.get(name).win.activate();
      return;
    }
    const tab = name === 'Cardex' ? null : current(),
      life = new AbortController();
    const width = name === 'Minimap' ? 125 : Math.min(375, innerWidth - 20);
    const bounds = restoreBounds ?? {
      x: Math.max(12, innerWidth - width - 18),
      y: name === 'Scry' ? 98 : 44,
      width,
      height: Math.min(550, innerHeight - 130),
    };
    const w = windows.mount(
      name,
      name === 'Cardex' ? 'cardex' : name === 'Scry' ? 'search' : 'browse',
      bounds,
    );
    panels.set(name, { win: w, life, tab });
    w.body.classList.add('instrument');
    w.onClose = () => stopPanel(name);
    try {
      if (name === 'Cardex')
        mountCardex(w.body, knowledge, life.signal, () => {
          const source = activeFlint?.active;
          if (!source) return;
          const counts = new Map();
          for (const type of entityTypes)
            for (const h of source.lease.semantics.headers(type)) {
              const n = source.lease.semantics.property(h.id).segments.length;
              counts.set(h.value, (counts.get(h.value) ?? 0) + n);
            }
          return { title: source.name, rows: [...counts].map(([id, count]) => ({ id, count })) };
        });
      if (name === 'LER') mountLER(w.body, tab.view, knowledge.reader, life.signal);
      if (name === 'Minimap') mountMinimap(w.body, tab.view, life.signal);
      if (name === 'Scry') mountScry(w.body, tab.view, knowledge.reader, life.signal, w.onClose);
    } catch (e) {
      stopPanel(name);
      throw e;
    }
  }
  function activateFlint(f) {
    if (activeFlint !== f) {
      retireSourceTools();
      activeFlint = f;
    }
  }
  /** Show one tab and retire borrowing tools before a different source becomes current. */
  function selectTab(f, t) {
    if (f.active !== t) {
      retireSourceTools();
      if (f.active) f.active.pane.hidden = true;
      f.active = t;
    }
    activateFlint(f);
    t.pane.hidden = false;
    f.w.activate();
    for (const other of f.tabs) other.button.classList.toggle('current', other === t);
    f.title.textContent = t.name;
    f.fidelity.textContent = t.fidelity ?? '';
  }
  /** Each tab has its own persistent Workspace route. Preserve that route's unique
   * depth. Desktop grouping and visible window depth are captured separately. */
  function placeTab(t, f) {
    const route = cabinet.workspace.windows.find((r) => r.id === t.record);
    if (route) cabinet.workspace.place(t.record, { ...f.w.bounds(), z: route.bounds.z });
  }
  /** Release a tab and its Document lease after the final writer obtains its discard decision. */
  async function closeTab(f, t, force = false, keepWorkspace = false) {
    if (t.busy) throw Error('Wait for the accepted file operation');
    if (
      !force &&
      t.lease?.needsCloseDecision &&
      (await dialog('Discard unsaved changes to ' + t.name + '?', ['Keep editing', 'Discard']))
        .choice !== 'Discard'
    )
      return false;
    if (f.active === t) {
      if (f === activeFlint) retireSourceTools();
      f.active = undefined;
    }
    if (t.record && !keepWorkspace) cabinet?.workspace.close(t.record, { discardUnstored: true });
    t.session?.close({ discard: true });
    t.pane.remove();
    t.button.remove();
    f.tabs.delete(t);
    if (t.draft && --t.draft.count === 0) {
      drafts.delete(t.draft.identity);
      if (t.draft.source) await transport.call('release-source', { source: t.draft.source });
    }
    const next = [...f.tabs].at(-1);
    if (next && !f.active) selectTab(f, next);
    if (!next) {
      f.title.textContent = 'Flint';
      f.fidelity.textContent = '';
    }
    return true;
  }
  async function closeFlint(f, force = false, keep = false) {
    if ([...f.tabs].some((t) => t.busy)) throw Error('Wait for the accepted file operation');
    if (
      !force &&
      [...f.tabs].some(
        (t) =>
          t.lease.dirty &&
          ![...flints].some(
            (peer) =>
              peer !== f &&
              [...peer.tabs].some(
                (open) =>
                  open.draft === t.draft &&
                  open.key === t.key &&
                  open.lease.owner === t.lease.owner,
              ),
          ),
      ) &&
      (await dialog('Discard unsaved changes and close Flint?', ['Keep editing', 'Discard']))
        .choice !== 'Discard'
    )
      return false;
    for (const t of [...f.tabs]) await closeTab(f, t, true, keep);
    flints.delete(f);
    f.w.close();
    if (activeFlint === f) activeFlint = [...flints].at(-1);
    return true;
  }
  /** Report meanings that survive admission but lack a complete edition renderer. */
  function fidelityForImage(file) {
    const partial = new Set();
    for (const h of file.standoff ?? []) {
      if (/\/(?:page|manuscript-line|language|uppercase)@1$/.test(h.type)) partial.add(h.type);
    }
    if (file.blocks.some((b) => b.type === 'legacy/image@1')) partial.add('image captions only');
    return partial.size ? 'Partial visual fidelity · ' + [...partial].join(', ') : '';
  }
  /** Mount through the public application registry; the shared resolver decides writer identity. */
  async function addTab(f, model) {
    const t = { ...model, pane: el('article', 'folio'), button: null, view: null };
    t.button = action(t.name, () => selectTab(f, t));
    f.tabbar.append(t.button);
    f.reading.append(t.pane);
    try {
      t.session = await apps.start('mutable/flint@1', {
        acquire: t.acquire,
        demo: t.demo,
        mounted: (v) => (t.view = v),
        applicationId: model.applicationId,
      });
      if (!flints.has(f)) throw Error('The selected Flint window has closed');
      t.lease = t.session.resource;
      if (t.key && !t.fidelity) t.fidelity = cabinet?.fidelity.get(t.key);
      t.session.mount(t.pane, t.lease.root);
      if (t.draft) t.draft.count++;
      else if (cabinet && !t.record) {
        t.record = cabinet.workspace.add(t.session);
        placeTab(t, f);
      }
      const show = () => {
        t.button.textContent = t.name + (t.lease.dirty ? ' •' : '');
      };
      t.lease.subscribeOwner('dirty', show);
      show();
      f.tabs.add(t);
      selectTab(f, t);
      if (model.scroll) t.pane.scrollTop = model.scroll;
      return t;
    } catch (e) {
      t.session?.close({ discard: true });
      t.pane.remove();
      t.button.remove();
      throw e;
    }
  }
  /** Acquire a Cabinet binding through its shared resolver and check any restored owner identity. */
  async function openNative(f, key, record, openOptions = {}) {
    const root = requireRoot();
    return addTab(f, {
      name: key.split('/').pop(),
      key,
      record: record?.id,
      applicationId: record?.application,
      scroll: openOptions.scroll,
      acquire: async () => {
        const lease = await root.resolver.open(key);
        if (record && lease.owner !== record.document.owner) {
          lease.close();
          throw Error('The restored filename now identifies another Document');
        }
        return lease;
      },
      ...openOptions,
    });
  }
  /** Admit selected bytes for reading. Historical and external files acquire an isolated working writer. */
  async function openSelection(f, selection, key, root) {
    const { file, report: conversion } = await interpretDocument(selection.text, services);
    if (!file) {
      await transport.call('release-source', { source: selection.source });
      await dialog('Protected source · ' + conversion.uncertainties.join(' · '), ['Close']);
      return;
    }
    const nativeNotice = fidelityForImage(file);
    if (key && conversion.format === 'mutable.chrysalis') {
      await transport.call('release-source', { source: selection.source });
      return openNative(f, key, undefined, { fidelity: nativeNotice });
    }
    const identity =
      (root?.id ?? 'external') +
      '/' +
      (key ?? selection.choice ?? selection.name) +
      '/' +
      selection.token;
    let draft = drafts.get(identity);
    if (!draft) {
      const storage = memoryStorage();
      await storage.replace('working.ink', null, JSON.stringify(file));
      draft = { identity, source: selection.source, count: 0, busy: false };
      draft.resolver = createResolver({
        ...services,
        storage,
        authorize: ({ action }) => action !== 'save' && !draft.busy,
      });
      drafts.set(identity, draft);
    } else await transport.call('release-source', { source: selection.source });
    return addTab(f, {
      name: selection.name,
      draft,
      fidelity: 'Working copy · ' + (nativeNotice || 'Copy to Cabinet to save'),
      acquire: () => draft.resolver.open('working.ink'),
    });
  }
  async function inspect(f, key) {
    const root = requireRoot();
    const selection = await transport.call('inspect', { root: root.id, key });
    if (cabinet !== root || !flints.has(f)) {
      await transport.call('release-source', { source: selection.source });
      return;
    }
    return openSelection(f, selection, key, root);
  }
  async function newDoc(f, demo = false) {
    if (demo) {
      const storage = memoryStorage(),
        resolver = createResolver({
          ...services,
          storage,
          authorize: ({ action }) => action !== 'save',
        });
      const draft = { identity: crypto.randomUUID(), count: 0, resolver };
      return addTab(f, {
        name: 'Demonstration',
        demo: true,
        draft,
        fidelity: 'Session-only · temporary entity references are enabled here',
        acquire: () =>
          resolver.create('demo.ink', { text: 'Florence and Rome. Florence and its scholars.' }),
      });
    }
    const root = requireRoot(),
      key = await filename('New Document filename', 'Untitled.ink');
    if (key)
      await addTab(f, {
        key,
        name: key.split('/').pop(),
        acquire: () => root.resolver.create(key),
      });
  }
  /** Manually save the active native revision and then its independent Workspace references. */
  async function saveTab() {
    const t = current();
    if (t.busy) return;
    if (t.demo) throw Error('Demonstration content is session-only');
    if (t.draft) return adoptTab();
    t.busy = true;
    operations++;
    try {
      await t.lease.save();
      notice('Saved ' + t.name);
      await saveLayout();
    } finally {
      t.busy = false;
      operations--;
    }
  }
  /** Freeze the source writer for one exclusive publication and keep it available on refusal. */
  async function adoptTab() {
    const f = activeFlint,
      t = current(),
      root = requireRoot();
    if (!t.draft || t.demo) throw Error('Choose an external or converted working copy');
    const key = await filename(
      'Copy to Cabinet · new native filename',
      t.name.replace(/\.[^.]*$/, '') + '.chrysalis.ink',
    );
    if (!key) return;
    if (t.draft.busy) throw Error('Adoption already in progress');
    t.draft.busy = t.busy = true;
    operations++;
    try {
      if (
        [...flints].some((other) =>
          [...other.tabs].some(
            (tab) => !tab.draft && tab.lease.owner === t.lease.owner && tab.key !== key,
          ),
        )
      )
        throw Error(
          'Close the Cabinet Document with this identity before adopting its working copy.',
        );
      const bytes = t.draft.resolver.captureForAdoption('working.ink'),
        assets = [];
      for (const locator of documentAssetReferences(JSON.parse(bytes)).local) {
        notice('Select the dependency ' + locator);
        const id = await transport.call('pick', { kind: 'external' });
        assets.push([locator, id]);
      }
      await transport.call('adopt', { root: root.id, key, bytes, source: t.draft.source, assets });
      await openNative(f, key);
      t.busy = false;
      await closeTab(f, t, true);
      await saveLayout();
      notice('Verified Cabinet copy · ' + key);
    } finally {
      t.busy = t.draft.busy = false;
      operations--;
    }
  }
  /** Enumerate one expanded directory and ignore a result after refresh, close or Cabinet change. */
  async function browseFolder(f, container, key = '') {
    const root = cabinet;
    const ticket = Symbol();
    container.ticket = ticket;
    container.replaceChildren();
    if (!root) return;
    const entries = await transport.call('list', { root: root.id, key });
    if (root !== cabinet || container.ticket !== ticket || !container.isConnected) return;
    for (const e of entries) {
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
            if (!nested.hidden) await browseFolder(f, nested, child);
          },
          'folder',
        );
        container.append(b, nested);
      } else {
        const supported = /\.(ink|json)$/i.test(e.name);
        const b = action((supported ? '▤ ' : '◇ ') + e.name, () =>
          supported ? inspect(f, child) : dialog('Media file · ' + child, ['Close']),
        );
        b.title = child;
        container.append(b);
      }
    }
  }
  /** Create a Desktop window, file browser and independent tab set. Share writers through the Cabinet. */
  function openFlint(bounds) {
    const f = { tabs: new Set() };
    f.w = windows.mount(
      'Flint',
      'flint',
      bounds ?? {
        x: Math.min(96, innerWidth * 0.09) + flints.size * 15,
        y: 18 + flints.size * 14,
        width: Math.max(320, Math.min(1140, innerWidth - 125)),
        height: Math.max(280, innerHeight - 115),
      },
      () => {
        if (activeFlint !== f && flints.has(f)) activateFlint(f);
        for (const t of f.tabs) if (t.record && cabinet) placeTab(t, f);
      },
    );
    flints.add(f);
    activateFlint(f);
    f.w.onClose = () => closeFlint(f);
    const body = el('div', 'flint-body'),
      grid = el('div', 'flint-grid'),
      sidebar = el('aside', 'browser'),
      head = el('div', 'section-head', 'Cabinet files'),
      tree = el('div', 'tree'),
      toolbar = el('nav', 'toolbar');
    f.tabbar = el('div', 'tabbar');
    f.reading = el('div', 'reader');
    f.title = el('h1', 'edition-title', 'Flint');
    f.fidelity = el('div', 'fidelity');
    f.tree = tree;
    head.append(action('↻', () => browseFolder(f, tree)));
    sidebar.append(head, tree);
    f.reading.append(f.title, f.fidelity);
    grid.append(sidebar, f.reading);
    for (const [name, job] of [
      ['New', () => newDoc(f)],
      ['Open external', () => cabinetPanel('external')],
      ['Save', saveTab],
      ['Copy to Cabinet', adoptTab],
      ['Undo', () => historyAction('undo')],
      ['Redo', () => historyAction('redo')],
      ['LER', () => tool('LER')],
      ['Scry', () => tool('Scry')],
      ['Minimap', () => tool('Minimap')],
      ['New Window', duplicate],
      ['Close tab', () => f.active && closeTab(f, f.active)],
    ]) {
      const button = action(name, job);
      if (name === 'Scry') button.onpointerdown = (e) => e.preventDefault();
      toolbar.append(button);
    }
    body.append(f.tabbar, toolbar, grid);
    f.w.body.append(body);
    browseFolder(f, tree).catch(report);
    return f;
  }
  async function duplicate() {
    const t = current(),
      f = openFlint();
    if (t.draft) {
      await addTab(f, {
        name: t.name,
        draft: t.draft,
        demo: t.demo,
        acquire: () => t.draft.resolver.open(t.demo ? 'demo.ink' : 'working.ink'),
      });
    } else await openNative(f, t.key);
  }
  function historyAction(kind) {
    const t = current();
    t.lease.dispatch(
      t.view.activeSurface?.editor.target ?? t.lease.first,
      commandKey(kind),
      {},
      { epoch: t.lease.epoch, revision: t.lease.revision },
    );
  }
  /** Persist only workspace references, geometry and view state. Dirty text is never captured here. */
  async function saveLayout() {
    const root = cabinet;
    if (!root) return;
    const persist = async () => {
      await root.workspace.save();
      const layout = {
        windows: [...flints].map((f) => ({
          bounds: f.w.bounds(),
          tabs: [...f.tabs]
            .filter((t) => t.record && t.lease.stored)
            .map((t) => ({ id: t.record, scroll: t.pane.scrollTop })),
          active: f.active?.record,
        })),
        tools: [...panels]
          .filter(([n]) => !['Cabinet', 'Scry'].includes(n))
          .map(([name, p]) => ({ name, bounds: p.win.bounds() })),
        active: [...flints].indexOf(activeFlint),
      };
      const saved = await root.system.replace('desktop.json', root.token, JSON.stringify(layout));
      root.token = saved.token;
    };
    const write = root.queue.then(persist);
    root.queue = write.catch(() => {});
    await write;
  }
  /** Close all residents after an explicit dirty decision. Outstanding file operations hold this root. */
  async function detachCabinet() {
    if (operations) throw Error('Wait for the accepted Save or Adoption');
    if ([...flints].some((f) => [...f.tabs].some((t) => t.lease.dirty))) {
      if (
        (
          await dialog('Discard unsaved Documents and leave this Cabinet?', [
            'Keep editing',
            'Discard',
          ])
        ).choice !== 'Discard'
      )
        return false;
    }
    if (cabinet) await saveLayout();
    for (const name of [...panels.keys()]) stopPanel(name);
    for (const f of [...flints]) await closeFlint(f, true, true);
    if (cabinet) await transport.call('release-root', { root: cabinet.id });
    cabinet = undefined;
    document.querySelector('#cabinet-label').textContent = 'No Cabinet open';
    return true;
  }
  /** Verify a chosen directory, create its resolver and restore its saved application routes and layout. */
  async function activate(choice, mode, name) {
    if (switching || operations) throw Error('Cabinet operation in progress');
    switching = true;
    try {
      const chosen = await transport.call('activate', {
        choice,
        mode,
        name,
        consent: mode === 'initialise',
      });
      if (!(await detachCabinet())) {
        await transport.call('release-root', { root: chosen.id });
        return;
      }
      const rawDisk = transport.storage(chosen.id);
      const disk = {
          ...rawDisk,
          read: async (key) => {
            const record = await rawDisk.read(key);
            if (record) fidelity.set(key, fidelityForImage(JSON.parse(record.bytes)));
            return record;
          },
        },
        fidelity = new Map(),
        system = transport.storage(chosen.id, true),
        workspace = await openWorkspace(system, 'workspace.json', { registry: services.registry });
      const saved = await system.read('desktop.json'),
        layout = saved ? JSON.parse(saved.bytes) : {};
      cabinet = {
        ...chosen,
        fidelity,
        system,
        workspace,
        token: saved?.token ?? null,
        queue: Promise.resolve(),
        resolver: createResolver({ ...services, storage: disk }),
      };
      document.querySelector('#cabinet-label').textContent = chosen.name;
      localStorage.setItem('mutable-cabinet', chosen.choice);
      const records = new Map(workspace.windows.map((r) => [r.id, r]));
      const opened = [],
        stack = [];
      for (const group of layout.windows ?? []) {
        const f = openFlint(group.bounds);
        opened.push(f);
        stack.push({ window: f.w, depth: group.bounds.z });
        for (const item of group.tabs) {
          const r = records.get(item.id);
          if (r?.key) {
            try {
              await openNative(f, r.key, r, { scroll: item.scroll });
            } catch (e) {
              report(e);
            }
          }
        }
        const t = [...f.tabs].find((t) => t.record === group.active);
        if (t) selectTab(f, t);
      }
      if (!flints.size) openFlint();
      if (opened[layout.active]) {
        activeFlint = opened[layout.active];
        activeFlint.w.activate();
      }
      for (const p of layout.tools ?? [])
        if (p.name === 'Cardex' || activeFlint?.active) {
          tool(p.name, p.bounds);
          stack.push({ window: panels.get(p.name).win, depth: p.bounds.z });
        }
      windows.restoreStack(stack);
      notice('Cabinet open · ' + chosen.name);
    } finally {
      switching = false;
    }
  }
  /** List host-granted choices and native picker commands in an independently closable Desktop pane. */
  async function cabinetPanel(filter) {
    stopPanel('Cabinet');
    const w = windows.mount('Cabinet', 'browse', {
      x: Math.min(140, innerWidth * 0.12),
      y: 55,
      width: Math.min(350, innerWidth - 25),
      height: 420,
    });
    const life = new AbortController();
    panels.set('Cabinet', { win: w, life });
    w.onClose = () => stopPanel('Cabinet');
    const list = el('div', 'instrument cabinet-actions');
    w.body.append(list);
    async function operate(choice, kind) {
      if (kind === 'external') {
        const f = activeFlint ?? openFlint(),
          selection = await transport.call('external', { choice });
        selection.choice = choice;
        stopPanel('Cabinet');
        await openSelection(f, selection);
        return;
      }
      if (kind === 'folder') {
        const answer = await dialog('Use the selected ordinary folder', [
          'Initialise as Cabinet',
          'Create child Cabinet',
          'Cancel',
        ]);
        if (answer.choice === 'Cancel' || !answer.choice) return;
        if (answer.choice === 'Create child Cabinet') {
          const name = await filename('New Cabinet name', 'Research');
          if (name) await activate(choice, 'create', name);
        } else await activate(choice, 'initialise');
        return;
      }
      return activate(choice, kind === 'create' ? 'create' : 'open');
    }
    for (const g of await transport.call('choices'))
      if (!filter || g.kind === filter) list.append(action(g.name, () => operate(g.id, g.kind)));
    for (const [kind, label] of [
      ['cabinet', 'Open Cabinet…'],
      ['create', 'Create Cabinet…'],
      ['folder', 'Initialise folder…'],
      ['external', 'Open external file…'],
    ])
      if (!filter || kind === filter)
        list.append(
          action(label, async () => operate(await transport.call('pick', { kind }), kind)),
        );
    if (cabinet)
      list.append(
        action('Reveal in Finder', () => transport.call('reveal', { root: cabinet.id })),
        action('Close Cabinet', async () => {
          if (await detachCabinet()) localStorage.setItem('mutable-cabinet', 'closed');
        }),
      );
    list.append(
      action('Open demonstration Document', async () => {
        const f = activeFlint ?? openFlint();
        stopPanel('Cabinet');
        await newDoc(f, true);
      }),
    );
  }
  launch('Flint', 'flint', () => openFlint());
  launch('Cabinet', 'browse', () => cabinetPanel());
  launch('Cardex', 'cardex', () => tool('Cardex'));
  launch('Scry', 'search', () => tool('Scry'));
  document.querySelector('#cabinet-menu').onclick = invoke(() => cabinetPanel());
  document.querySelector('#workspace-save').onclick = invoke(async () => {
    await saveLayout();
    notice('Workspace saved');
  });
  for (const [gesture, fn] of [
    ['save', saveTab],
    ['scry', () => tool('Scry')],
  ])
    gateway.bind(gesture, () => {
      invoke(fn)();
      return 'consume';
    });
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || !(e.metaKey || e.ctrlKey)) return;
      const gesture =
        e.key.toLowerCase() === 's' ? 'save' : e.key.toLowerCase() === 'k' ? 'scry' : null;
      if (gesture && gateway.route({ gesture }, activeFlint) === 'consume') {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  addEventListener('beforeunload', (e) => {
    if (operations || [...flints].some((f) => [...f.tabs].some((t) => t.lease.dirty))) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  const choices = await transport.call('choices'),
    last = localStorage.getItem('mutable-cabinet'),
    initial =
      last === 'closed'
        ? undefined
        : (choices.find((g) => g.id === last) ?? choices.find((g) => g.kind === 'cabinet'));
  if (initial) await activate(initial.id, 'open');
  else {
    openFlint();
    notice('Choose a Cabinet or open an external file');
  }
}
startDesktop().catch(report);
