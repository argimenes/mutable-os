/** Browser composition using real Flint, Desktop and resource authorities. Only storage and
 * the native file picker are substituted. The independent reader borrows participant ports.
 * Glossary: [Lease](../../../ontology/glossary.md#term-lease) belongs to the acquiring client.
 */
import { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { startDesktop } from '@metamorphosis/chrysalis-i1/desktop/browser';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { flintDefinition } from '../../mutable/providers/flint.mts';

const system = memoryStorage(),
  disk = memoryStorage();
const resources = createResourceService(
  {
    storage: (_root, internal) => (internal ? system : disk),
    async call(op, body) {
      if (op === 'choices') return [{ id: 'native', kind: 'cabinet' }];
      if (op === 'activate') return { id: 'active', choice: 'native', name: 'Fixture' };
      if (op === 'inspect')
        return { name: body.key, text: (await disk.read(body.key)).bytes, token: 'f' };
      if (op === 'list') return [];
      if (op !== 'release-root' && op !== 'release-source') throw Error(op);
    },
  },
  mediaServices(),
);

/** The headless provider acquires a native client, records only its route identifier and
 * disposes through the Application lifetime. No trusted method or presenter is used. */
function independentRegister(ports, evidence) {
  return {
    key: 'independent/register@1',
    title: 'Register',
    async start(ctx) {
      const client = await ports.acquire({
        grant: ctx.grant,
        request: { create: true, key: 'register.ink' },
        present() {
          evidence.mounts++;
          throw Error('Unexpected presenter');
        },
      });
      const cancel = client.onRouteAdmitted((route) => evidence.routes.push(route));
      ctx.own(() => {
        cancel();
        client.release(true);
      });
      ctx.bind({ key: 'register/file', run: () => ports.save(client) });
      return { routes: () => (client.route ? [client.route] : []) };
    },
  };
}

export async function runJourney() {
  const files = new Map(),
    headless = { mounts: 0, routes: [] };
  // Borrow the public Flint clients solely to exercise background direct lease Save.
  let refuseContext = false,
    partialDisposals = 0;
  const legacyClients = new WeakMap();
  const flintPorts = {
    ...resources.participants,
    get current() {
      return resources.participants.current;
    },
    save(client) {
      // The fixture provider resolves its own public handle before calling the native authority.
      return resources.participants.save(legacyClients.get(client) ?? client);
    },
    async acquire(request) {
      const c = await resources.participants.acquire(request);
      files.set(c.key, c);
      if (c.key === 'legacy.ink') {
        // Model an older structural provider at the public boundary. Copy descriptors
        // so the live route getter and the original lease/release contract still work.
        const members = Object.getOwnPropertyDescriptors(c);
        delete members.onRouteAdmitted;
        const legacy = Object.freeze(Object.defineProperties({}, members));
        legacyClients.set(legacy, c);
        return legacy;
      }
      if (!refuseContext) return c;
      // Count disposal through the public capability when later tab construction fails.
      return Object.create(c, {
        onRouteAdmitted: {
          value: (observer) => {
            const cancel = c.onRouteAdmitted(observer);
            return () => {
              partialDisposals++;
              cancel();
            };
          },
        },
      });
    },
  };
  const shell = await startDesktop({
    services: resources,
    definitions: (shell) => [
      (() => {
        const flint = flintDefinition(flintPorts, createRenderingEnvironments(), shell);
        return {
          ...flint,
          start(ctx, input) {
            return flint.start(
              {
                ...ctx,
                publish(offers) {
                  if (refuseContext) throw Error('Fixture refused context');
                  return ctx.publish(offers);
                },
              },
              input,
            );
          },
        };
      })(),
      independentRegister(resources.participants, headless),
    ],
  });
  const { host } = shell;
  const reader = await host.launch('independent/register@1');
  await host.execute('register/file', reader);
  await shell.saveLayout();
  const published = JSON.parse((await system.read('workspace.json')).bytes);
  const windowBlocks = published.blocks.filter((row) => row.type === 'core/window@1').length;
  const headlessPanes = document.querySelectorAll('.pane').length;
  const flint = await host.launch('mutable/flint@1', {
    argument: { key: 'first.ink', create: true },
  });
  await host.open({ kind: 'document', value: { key: 'next.ink', create: true } });
  const [first, next] = document.querySelectorAll('.tabbar button');
  const status = (button) => button.getAttribute('aria-description');
  const before = [status(first), status(next)];
  const current = () => document.querySelector('.tabbar button.current');
  const firstFile = files.get('first.ink');
  await firstFile.lease.save();
  const editor = firstFile.lease.editor(firstFile.lease.first);
  editor.dispatch(
    { kind: 'replace', start: 0, end: 0, text: 'edited after saving' },
    editor.revision,
  );
  const dirtyBefore = first.textContent.includes('•'),
    pendingAfterSave = status(first);
  const focus = document.activeElement,
    selection = host.snapshot().sourceId;
  await shell.saveLayout();
  const background = {
    first: status(first),
    second: status(next),
    current: current() === next,
    focus: document.activeElement === focus,
    selection: host.snapshot().sourceId === selection,
    dirtyBefore,
    dirtyAfter: first.textContent.includes('•'),
  };
  await files.get('next.ink').lease.save();
  // Hold just the admission turn's microtasks until Flint's real close command completes.
  const original = globalThis.queueMicrotask,
    queued = [];
  globalThis.queueMicrotask = (run) => queued.push(run);
  try {
    await resources.saveArrangement(() => {
      globalThis.queueMicrotask = original;
      return host.snapshot();
    });
  } finally {
    globalThis.queueMicrotask = original;
  }
  await host.execute('resource.close', flint);
  for (const run of queued) run();
  const retired = !next.isConnected,
    retiredStatus = status(next);
  refuseContext = true;
  let partialError;
  try {
    await host.open({ kind: 'document', value: { key: 'partial.ink', create: true } });
  } catch (error) {
    partialError = error.message;
  } finally {
    refuseContext = false;
  }
  const partial = {
    error: partialError,
    cancellations: partialDisposals,
    closed: files.get('partial.ink').lease.closed,
    restored: current() === first && !first.closest('.flint-body').querySelector('.folio').hidden,
    buttons: document.querySelectorAll('.tabbar button').length,
  };
  await host.open({
    kind: 'document',
    value: { seed: { key: 'sample.ink', name: 'Sample', text: 'a', notice: '' } },
  });
  const draftStatus = status(current());
  await host.open({ kind: 'document', value: { key: 'first.ink' } });
  const initialAssigned = status(current());
  await host.open({ kind: 'document', value: { key: 'legacy.ink', create: true } });
  const oldProviderTab = current();
  const legacy = {
    label: status(oldProviderTab),
    membershipBadges: oldProviderTab.querySelectorAll('.route-membership').length,
  };
  await host.execute('resource.save', flint);
  legacy.savedRoute = files.get('legacy.ink').route;
  legacy.labelAfterSave = status(oldProviderTab);
  return {
    headless,
    headlessPanes,
    legacy,
    windowBlocks,
    before,
    pendingAfterSave,
    background,
    partial,
    draftStatus,
    initialAssigned,
    held: queued.length,
    retired,
    retiredStatus,
  };
}
