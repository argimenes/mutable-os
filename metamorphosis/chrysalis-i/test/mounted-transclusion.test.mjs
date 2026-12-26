/** Exercise stock Flint tabs and their registered Text view with disposable native Documents.
 * Glossary
 * [Echo](../../ontology/glossary.md#term-echo) — A live dependent connection to authored Text.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One mounted editor and its local inputs.
 * [Lease](../../ontology/glossary.md#term-lease) — Revocable access to a native resident.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM, VirtualConsole } from 'jsdom';
import { memoryStorage, newDocument } from '../application/public.mts';
import { createApplicationHost } from '../desktop/host.mts';
import { createRenderingEnvironments } from '../html.ts';
import { mediaServices } from '../media/convert.mjs';
import { createDocumentGateway, requireDocumentGateway } from '../mutable/document-gateway.mts';
import { createResourceService } from '../mutable/resources.mts';
import { requestSource } from '../mutable/providers/source-navigation.mts';
import { createFlintTabs } from '../mutable/providers/flint-tabs.mts';

/** Mount the stock tab owner using real native leases, with DOM and storage supplied by the fixture.
 * Count physical storage operations so mounted typing cannot silently fall into persistence. */
async function openFlint(t) {
  const virtualConsole = new VirtualConsole();
  const unexpected = [];
  virtualConsole.on('jsdomError', error => {
    // The mounted Chromium stylesheet uses @scope, which jsdom does not parse.
    if (error.type !== 'css parsing' || !String(error.detail).includes('@scope')) unexpected.push(error);
  });
  const dom = new JSDOM('<main><nav></nav><div class="reading"><h1></h1><aside></aside></div></main>',
    { pretendToBeVisual: true, url: 'https://mutable.invalid', virtualConsole });
  const { window } = dom;
  const highlights = new Map();
  // jsdom predates the browser's AbortSignal.any. Use its native abort events
  // so the same realm can retire both Workspace connections and DOM listeners.
  window.AbortSignal.any ??= signals => {
    const controller = new window.AbortController();
    for (const signal of signals) {
      if (signal.aborted) { controller.abort(signal.reason); break; }
      signal.addEventListener('abort', () => controller.abort(signal.reason),
        { once: true, signal: controller.signal });
    }
    return controller.signal;
  };
  const restoreGlobals = [];
  const browserGlobals = {
    CSS: { highlights }, Highlight: Set, getComputedStyle: window.getComputedStyle.bind(window),
  };
  for (const name of ['document', 'navigator', 'Node', 'HTMLElement', 'HTMLButtonElement', 'HTMLInputElement',
    'Option', 'Range', 'DOMRect', 'AbortController', 'AbortSignal']) browserGlobals[name] = window[name];
  for (const [name, value] of Object.entries(browserGlobals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {
      configurable: true, value,
    });
    restoreGlobals.push(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
  }
  const disk = memoryStorage(), system = memoryStorage();
  const scope = 'fixture-cabinet';
  let storageCalls = 0;
  const service = createResourceService({
    storage(_root, internal) {
      const store = internal ? system : disk;
      return {
        read(key) { storageCalls++; return store.read(key); },
        replace(...args) { storageCalls++; return store.replace(...args); },
      };
    },
    async call(op, body) {
      if (op === 'activate') return { id: 'fixture', choice: 'fixture', name: 'Fixture', blockBindingScope: scope };
      if (op === 'inspect') return { name: body.key, text: (await disk.read(body.key)).bytes, token: 'fixture' };
      if (op === 'release-root' || op === 'release-source') return true;
      throw Error(op);
    },
  }, mediaServices());
  const cabinet = await service.prepare('fixture', 'open');
  service.use(cabinet);
  const documents = createDocumentGateway(service.participants);
  const host = createApplicationHost({ authorityManagedServices: [documents.authorityAdapter] });
  service.bindHost(host.authenticate);
  host.register(documents);
  // Capture the offers and connections issued by the actual native authority
  // so the witness can exercise its real downgrade and retirement methods.
  const offers = [], connections = [];
  const openGateway = cabinet.workspace.createTransclusionGateway;
  cabinet.workspace.createTransclusionGateway = function (...args) {
    const gateway = openGateway.apply(this, args);
    return {
      offerOriginator(request) {
        const delegation = gateway.offerOriginator(request);
        offers.push(delegation);
        return delegation;
      },
      connectEcho(offer, request) {
        const echo = gateway.connectEcho(offer, request);
        connections.push(echo);
        return echo;
      },
    };
  };
  let tabs, grant;
  host.register({
    key: 'mutable/flint@1', title: 'Flint',
    start(ctx) {
      grant = ctx.grant;
      const main = window.document.querySelector('main');
      tabs = createFlintTabs(ctx, requireDocumentGateway(ctx), { environment: createRenderingEnvironments() }, {
        tabbar: main.querySelector('nav'), reading: main.querySelector('.reading'),
        title: main.querySelector('h1'), fidelity: main.querySelector('aside'),
      });
      return tabs.instance;
    },
  });
  await host.startServices();
  await host.launch('mutable/flint@1');
  t.after(async () => {
    try {
      tabs.instance.dispose('shutdown');
      await host.shutdown();
      await service.release(cabinet);
      window.close();
      assert.deepEqual(unexpected, []);
    } finally {
      for (const restore of restoreGlobals) restore();
    }
  });
  async function open(key, text) {
    await disk.replace(key, null, JSON.stringify(newDocument(key + '-owner', text)));
    return tabs.openTab({ key });
  }
  return { window, cabinet, disk, scope, tabs, open, highlights, offers, connections,
    membership: client => service.participants.readDocumentMembership(grant, {
      route: client.route, document: client.lease.root, source: { kind: 'live' },
    }, new AbortController().signal),
    storageCalls: () => storageCalls };
}

function selectText(window, flow, start, end = start) {
  flow.focus();
  const text = window.document.createTreeWalker(flow, window.NodeFilter.SHOW_TEXT).nextNode();
  window.document.getSelection().setBaseAndExtent(text, start, text, end);
}
function input(window, flow, inputType, data) {
  const event = new window.InputEvent('beforeinput', { inputType, data, bubbles: true, cancelable: true });
  event.getTargetRanges = () => [];
  flow.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
}
const boundFlow = pane => pane.querySelector('.block-binding-body .flow');
function requireBoundFlow(pane) {
  const flow = boundFlow(pane);
  assert.ok(flow, pane.querySelector('[role=status]')?.textContent ?? 'Expected a mounted binding');
  return flow;
}

async function bindAcross(f) {
  const source = await f.open('source.ink', 'Source text');
  const writer = source.file.client.lease;
  selectText(f.window, source.pane.querySelector('.flow'), 0);
  const address = f.tabs.bindingControls.selectSource();
  const receiver = await f.open('receiver.ink', 'Receiver text');
  f.tabs.insertBinding();
  const receiving = receiver.file.client.lease;
  await receiving.save();
  return { source, writer, receiver, receiving, address, flow: requireBoundFlow(receiver.pane) };
}

/* <site id="transclusion-iii.mounted-delivery-witness" checks="assertion:MountedResidentTextEcho"/> */
test('Flint Echo input and Standoff follow one unmounted native Originator and two independent occurrences', async t => {
  const f = await openFlint(t);
  const { source, writer, receiver, flow } = await bindAcross(f);
  source.view.close();
  assert.equal(source.pane.querySelector('.flow'), null);
  const peer = f.window.document.createElement('article');
  f.window.document.querySelector('main').append(peer);
  const closePeer = receiver.file.client.session.mount(peer);
  t.after(closePeer);
  const second = requireBoundFlow(peer);
  assert.notEqual(second.firstChild, flow.firstChild);
  selectText(f.window, flow, 0, 6);
  const before = f.storageCalls();
  const beforeWork = writer.work();
  input(f.window, flow, 'insertReplacementText', 'Live');
  const afterWork = writer.work();
  assert.equal(afterWork.textReads, beforeWork.textReads);
  assert.equal(afterWork.markReads, beforeWork.markReads);
  assert.equal(writer.editor(writer.first).read(), 'Live text');
  assert.equal(second.textContent, 'Live text');
  assert.equal(f.window.document.activeElement, flow);
  assert.equal(f.storageCalls(), before);

  selectText(f.window, flow, 0, 4);
  const toolbar = flow.closest('section').querySelector('.tools');
  [...toolbar.querySelectorAll('button')].find(b => b.textContent.startsWith('Mark ')).click();
  assert.equal(writer.semantics.query(writer.first.id, { kind: 'block' }).length, 1);
  const native = writer.editor(writer.first);
  native.dispatch({ kind: 'replace', start: 4, end: 4, text: '!' }, writer.revision);
  assert.equal(second.textContent, 'Live! text');
  assert.equal(flow.textContent, 'Live! text');
  await new Promise(resolve => f.window.requestAnimationFrame(resolve));
  const ranges = [...f.highlights.get('trial-red')];
  assert.equal(ranges.length, 2);
  for (const occurrence of [flow, second]) {
    const range = ranges.find(candidate => occurrence.contains(candidate.startContainer));
    assert.equal(range?.toString(), 'Live');
  }

  // The receiving occurrence cannot invoke broad source history.
  const revision = writer.revision;
  selectText(f.window, second, 0);
  input(f.window, second, 'historyUndo');
  assert.equal(writer.revision, revision);
  assert.equal(second.textContent, 'Live! text');
});

/* <site id="transclusion-iii.mounted-authority-witness" checks="assertion:ResidentEchoWriterAuthority assertion:EchoPersistenceByReference"/> */
test('Flint Echo source history and dirty attribution survive downgrade and reference-only Save', async t => {
  const f = await openFlint(t);
  const { writer, receiving, address, flow } = await bindAcross(f);
  const binding = receiving.targets(receiving.root, 'content').at(-1);
  const baseline = receiving.revision;
  const sourceRevision = writer.revision;
  selectText(f.window, flow, 0);
  input(f.window, flow, 'insertText', 'X');
  assert.equal(writer.revision, sourceRevision + 1);
  assert.equal(writer.dirty, true);
  assert.equal(receiving.revision, baseline);
  assert.equal(receiving.dirty, false);
  const native = writer.editor(writer.first);
  for (const [kind, expected] of [['undo', 'Source text'], ['redo', 'XSource text']]) {
    native.dispatch({ kind }, writer.revision);
    assert.equal(flow.textContent, expected);
  }

  const [offer] = f.offers;
  assert.ok(offer, 'the actual Flint path issued a native Originator offer');
  offer.downgrade();
  selectText(f.window, flow, 0);
  const guarded = writer.revision;
  input(f.window, flow, 'insertText', 'denied');
  assert.equal(writer.revision, guarded);
  assert.equal(flow.textContent, 'XSource text');
  assert.equal(flow.getAttribute('aria-readonly'), 'true');
  native.dispatch({ kind: 'replace', start: 0, end: 1, text: 'Y' }, writer.revision);
  assert.equal(flow.textContent, 'YSource text');
  const stored = JSON.parse((await f.disk.read('receiver.ink')).bytes);
  assert.deepEqual(stored.blocks.find(block => block.id === binding.id).data, address);
  assert.deepEqual(stored.standoff, []);
  assert.ok(!JSON.stringify(stored).includes('Source text'));
});

/* <site id="transclusion-iii.mounted-lifetime-witness" checks="assertion:MountedResidentTextEcho assertion:ResidentEchoConnection"/> */
test('same-Document Flint binding rehoists independently and retires access with its native route', async t => {
  const f = await openFlint(t);
  const tab = await f.open('same.ink', 'Same Text');
  const client = tab.file.client, lease = client.lease;
  selectText(f.window, tab.pane.querySelector('.flow'), 0);
  const address = f.tabs.bindingControls.selectSource();
  f.tabs.insertBinding();
  const binding = lease.targets(lease.root, 'content').at(-1);
  assert.deepEqual(lease.settings(binding), address);
  const a = f.window.document.createElement('article'), b = f.window.document.createElement('article');
  f.window.document.querySelector('main').append(a, b);
  const releaseA = client.session.mount(a, lease.root);
  const releaseB = client.session.mount(b, lease.root);
  t.after(releaseB);
  const old = requireBoundFlow(a), peer = requireBoundFlow(b);
  const [aConnection, peerConnection] = f.connections.slice(-2);
  releaseA();
  assert.equal(a.querySelector('.flow'), null);
  assert.equal(aConnection.signal.aborted, true);
  assert.equal(peerConnection.signal.aborted, false);
  assert.ok(peer.isConnected);
  assert.deepEqual(lease.settings(binding), address);
  const unmount = client.session.mount(a, lease.root);
  t.after(unmount);
  const fresh = boundFlow(a);
  assert.notEqual(fresh, old);
  selectText(f.window, fresh, 0);
  input(f.window, fresh, 'insertText', 'new ');
  assert.equal(peer.textContent, 'new Same Text');
  await lease.save();
  const route = client.route;
  const epoch = lease.epoch;
  client.release(true);
  assert.equal(boundFlow(a), null);
  const reopened = await f.tabs.openTab({ route });
  const current = reopened.file.client.lease;
  assert.notEqual(current.epoch, epoch);
  assert.throws(() => aConnection.dispatch({ kind: 'replace', start: 0, end: 0, text: 'old' }, current.revision),
    /retired|expired|unavailable/i);
  assert.deepEqual(current.settings(binding), address);
  assert.equal(requireBoundFlow(reopened.pane).textContent, 'new Same Text');
  f.cabinet.workspace.removeResourceRoute(route, { id: client.owner, definition: client.session.definition });
  assert.equal(boundFlow(reopened.pane), null);
  assert.match(reopened.pane.textContent, /unavailable/i);
  assert.deepEqual(current.settings(binding), address);
  assert.equal(current.editor(current.first).read(), 'new Same Text');
});

/** Race two file Opens, then attach a further presentation to the first.
 * Observe each issued route while both native editors remain active. */
test('independent Flint Opens keep exact routes and New Window shares only its chosen editor', async t => {
  const f = await openFlint(t), key = 'twice.ink';
  await f.disk.replace(key, null, JSON.stringify(newDocument('original', 'Seed')));
  const [a, b] = await Promise.all([f.tabs.openTab({ key }), f.tabs.openTab({ key })]);
  const first = a.file.client.lease, second = b.file.client.lease;
  assert.deepEqual(first.root, second.root);
  assert.deepEqual(first.first, second.first);
  assert.notEqual(first.epoch, second.epoch);
  const view = await f.tabs.openTab({ duplicate: a.file.client });
  const shared = view.file.client.lease;
  assert.equal(shared.epoch, first.epoch);
  assert.notEqual(view.pane, a.pane);
  const before = f.storageCalls();
  selectText(f.window, view.pane.querySelector('.flow'), 0);
  input(f.window, view.pane.querySelector('.flow'), 'insertText', 'a');
  assert.equal(a.pane.querySelector('.flow').textContent, 'aSeed');
  assert.equal(b.pane.querySelector('.flow').textContent, 'Seed');
  assert.equal(first.needsCloseDecision, false);
  first.editor(first.first).dispatch({ kind: 'undo' }, first.revision);
  assert.equal(view.pane.querySelector('.flow').textContent, 'Seed');
  shared.editor(shared.first).dispatch({ kind: 'redo' }, shared.revision);
  assert.equal(f.storageCalls(), before);
  assert.equal(f.offers.length, 0);
  for (const { file: { client } } of [a, b, view]) {
    const page = await f.membership(client);
    assert.deepEqual(page.observation, { kind: 'live', epoch: client.lease.epoch, revision: client.lease.revision });
  }
  await f.tabs.closeSelected();
  assert.equal(first.needsCloseDecision, true);
  assert.equal((await f.membership(view.file.client)).status, 'unavailable');

  // A saved row has no live editor choice. Locate must not select the first
  // tab. Open document can still read the saved image through a fresh client.
  const offer = {
    signal: new AbortController().signal, target: { cabinet: f.scope },
    row: { kind: 'native', document: first.owner, path: key, coordinate: {}, blocks: [first.first.id] },
  };
  await assert.rejects(requestSource(f.tabs.instance, { ...offer, locate: true }), /ambiguous/i);
  await requestSource(f.tabs.instance, { ...offer, locate: false });
  const opened = f.tabs.currentFile().client.lease;
  assert.ok(opened.epoch !== first.epoch && opened.epoch !== second.epoch);
  assert.equal(opened.editor(opened.first).read(), 'Seed');
});

test('a selected Flint Echo follows its exact source through a sibling Open and withholds substitution', async t => {
  const f = await openFlint(t);
  const { source, writer, receiver, address, flow } = await bindAcross(f);
  const other = await f.tabs.openTab({ key: 'source.ink' });
  const sibling = other.file.client.lease;
  assert.equal(f.offers.length, 1);
  selectText(f.window, flow, 0);
  input(f.window, flow, 'insertText', 'X');
  assert.equal(writer.editor(writer.first).read(), 'XSource text');
  assert.equal(sibling.editor(sibling.first).read(), 'Source text');
  const restored = await f.tabs.openTab({ key: 'receiver.ink' });
  assert.equal(boundFlow(restored.pane), null);
  assert.throws(() => f.tabs.bindingControls.navigateSource(address), /ambiguous/i);
  await writer.save();
  source.button.click();
  await Promise.resolve();
  assert.equal(f.tabs.currentFile().client, source.file.client);
  await f.tabs.closeSelected();
  assert.equal(boundFlow(receiver.pane), null);
  assert.equal(f.offers.length, 1);
});

/** Each new placement must follow the selected tab. An unqualified Standoff
 * address cannot choose between two borrowed editors presenting the same mark. */
test('explicit sibling selection pins each placement and ambiguous borrowed Standoff is withheld', async t => {
  const f = await openFlint(t);
  const image = newDocument('marked', 'Text');
  image.standoff.push({ id: 'mark', type: 'mutable/entity-reference@1', value: crypto.randomUUID(),
    meta: {}, segments: [{ id: 'segment', block: 'text', anchor: { kind: 'range', start: 0, end: 4 } }] });
  await f.disk.replace('marks.ink', null, JSON.stringify(image));
  const a = await f.tabs.openTab({ key: 'marks.ink' });
  const b = await f.tabs.openTab({ key: 'marks.ink' });
  const receiver = await f.open('collection.ink', 'Collection');
  const address = { document: image.owner, property: 'mark' };
  for (const [tab, prefix] of [[b, 'B'], [a, 'A']]) {
    tab.button.click();
    await Promise.resolve();
    const flow = tab.pane.querySelector('.flow');
    selectText(f.window, flow, 0);
    input(f.window, flow, 'insertText', prefix);
    f.tabs.bindingControls.selectSource();
    receiver.button.click();
    await Promise.resolve();
    f.tabs.insertBinding();
    const flows = receiver.pane.querySelectorAll('.block-binding-body .flow');
    assert.equal(flows[flows.length - 1].textContent, prefix + 'Text');
    const result = receiver.view.standoff.resolve(address, f.scope);
    if (tab === b) assert.ok(result);
    else assert.equal(result, undefined);
  }
});
