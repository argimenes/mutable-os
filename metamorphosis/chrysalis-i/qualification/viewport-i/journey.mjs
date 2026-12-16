/** Install the stock Flint composition over disposable native files.
 * Glossary: [Viewport](../../../ontology/glossary.md#term-viewport) is one Flint folio's visible area.
 */
import { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { makeBlock, memoryStorage, newDocument, relation } from '@metamorphosis/chrysalis-i1/application';
import { startDesktop } from '@metamorphosis/chrysalis-i1/desktop/browser';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { blockBindingType } from '@metamorphosis/chrysalis-i1/edition';
import { flintDefinition } from '../../mutable/providers/flint.mts';
import { createDocumentGateway, requireDocumentGateway } from '../../mutable/document-gateway.mts';

const scope = 'viewport-fixture';
const disk = memoryStorage(), system = memoryStorage();
const clients = new Map();
const media = mediaServices();
let host;
let workspace;
let watchedRoutes = 0;
// Count writes through the stock Document storage port. Seeding the disposable
// fixture uses disk.replace directly and does not contribute to this count.
let documentWrites = 0;
const connections = [];

export async function setup() {
  const services = createResourceService({
    storage: (_root, internal) => internal ? system : {
      ...disk,
      replace(...args) {
        documentWrites++;
        return disk.replace(...args);
      },
    },
    async call(op, body) {
      if (op === 'choices') return [];
      if (op === 'activate') return { id: 'root', name: 'Viewport', choice: 'test', blockBindingScope: scope };
      if (op === 'inspect') return { name: body.key, text: (await disk.read(body.key)).bytes, token: 'fixture' };
      if (op === 'list') return [];
      if (op !== 'release-root' && op !== 'release-source') throw Error(op);
    },
  }, media);
  const documents = createDocumentGateway(services.participants);
  const desktop = await startDesktop({
    services, authorityManagedServices: [documents.authorityAdapter],
    definitions: shell => [documents, flintDefinition(ctx => {
      const ports = requireDocumentGateway(ctx);
      return Object.create(ports, {
        acquire: { value: async request => {
          const client = await ports.acquire(request);
          clients.set(client.key, client);
          watchedRoutes++;
          return client;
        } },
        connectBlockEcho: { value: request => {
          const echo = ports.connectBlockEcho(request);
          connections.push(echo);
          return echo;
        } },
      });
    }, createRenderingEnvironments(), shell)],
  });
  await desktop.activate('test');
  host = desktop.host;
  workspace = services.current.workspace;
}

/** Open a disposable native Document through stock Flint. The fixture can
 * include an Echo with a pre-authored range, or heterogeneous heights with
 * one tall native Text for wheel and same-Block caret qualification. */
export async function openFixture(key, count, echo = false, varied = false) {
  const owner = key + '-owner';
  const file = newDocument(owner, 'Paragraph 0 sample');
  file.blocks[1].id = 'p0';
  file.relations[0].object.id = 'p0';
  for (let i = 1; i < count; i++) {
    const id = 'p' + i;
    const label = 'Paragraph ' + i + ' sample';
    const text = varied && i === 4 ? Array(46).fill('Repeated native line for caret and viewport continuity.').join('\n')
      : varied && i % 4 === 2 ? label + '\nSecond line\nThird line'
      : i === 22 ? label + '\nMeasured second line' : label;
    file.blocks.push(makeBlock(id, echo && i === 23 ? blockBindingType : 'core/text@1',
      echo && i === 23 ? { scope, owner: 'source.ink-owner', block: 'p0', hint: 'source.ink' } : { text }));
    file.relations.push(relation(id + '-placement', 'owned', 'content', owner, owner, id, i));
  }
  if (count > 22) file.standoff.push({ id: 'witness', type: 'trial/red@1', value: true, meta: {},
    segments: [{ id: 'extent', block: 'p22', anchor: { kind: 'range', start: 0, end: 9 } }] });
  await disk.replace(key, null, JSON.stringify(file));
  if (!echo) await host.launch('mutable/flint@1', { argument: { key } });
  else {
    // Invoke stock file opening in the already admitted Flint Application.
    await host.open({ kind: 'document', value: { key } });
  }
}
export function nativeEdit(key, block, text) {
  const lease = clients.get(key).lease;
  const editor = lease.editor({ owner: lease.owner, id: block });
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text }, lease.revision);
}
export function readNative(key, block) {
  const lease = clients.get(key).lease;
  const ref = { owner: lease.owner, id: block };
  const text = lease.type(ref) === 'core/text@1';
  return { revision: lease.revision, dirty: lease.dirty, oldest: lease.oldestUndoableRevision,
    settings: lease.settings(ref), ref, routes: watchedRoutes, documentWrites,
    epoch: lease.epoch, workspaceRoutes: workspace.routes.length,
    text: text ? lease.editor(ref).read() : undefined,
    standoff: text ? lease.semantics.query(block, { kind: 'block' }).map(hit => hit.segment.anchor) : undefined };
}
export function replay(key, kind, block) {
  const lease = clients.get(key).lease;
  lease.editor({ owner: lease.owner, id: block }).dispatch({ kind }, lease.revision);
}
export function echoes() {
  return connections.map(echo => ({ id: echo.id, retired: echo.signal.aborted }));
}
