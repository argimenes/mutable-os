/** Browser-side Cabinet resource service. The selected root owns its resolver and Workspace.
 * Clients acquire independent resource sessions. Selection, verification and publication
 * are independent of client presentation. Only explicit Save captures authored bytes.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — ordinary directory with a verified system marker.
 * [Lease](../../ontology/glossary.md#term-lease) — one client's revocable access to a resident writer.
 */
import {
  applicationRegistry,
  createResolver,
  memoryStorage,
  openWorkspace,
} from '@metamorphosis/chrysalis-i1/application';
import { interpretDocument, documentAssetReferences } from '@metamorphosis/chrysalis-i1/media';
import type { ApplicationSession, StorageProvider } from '@metamorphosis/chrysalis-i1/application';
import type { DocumentFile } from '../application/wire.mts';
import type {
  PreparedCabinet,
  ResourceClient,
  ResourceRequest,
  ResolvedModel,
  Draft,
  ResourceService,
  CabinetTransport,
  SelectedFile,
} from './resource-contracts.mts';
export type * from './resource-contracts.mts';
/** Report preserved descriptors for which the installed edition has partial visual fidelity. */
function fidelityForImage(file: Pick<DocumentFile, 'standoff' | 'blocks'>) {
  const missing = new Set();
  for (const h of file.standoff ?? [])
    if (/\/(?:page|manuscript-line|language|uppercase)@1$/.test(h.type)) missing.add(h.type);
  if (file.blocks.some((b) => b.type === 'legacy/image@1')) missing.add('image captions only');
  return missing.size ? 'Partial visual fidelity · ' + [...missing].join(', ') : '';
}
/** Return Cabinet, publication and resource-session capabilities for any registered participant. */
export function createResourceService(
  transport: CabinetTransport,
  media: ResourceService['media'],
): ResourceService {
  const clients = new Set<ResourceClient>(),
    drafts = new Map<string, Draft>(),
    clientDrafts = new WeakMap<ResourceClient, Draft>();
  // New filename bindings have no canonical Workspace reference until the writer acknowledges its first Save.
  const pendingRoutes = new Map<ResourceClient, () => void>();
  let current: PreparedCabinet | undefined;
  // Current accepted Save and Adoption operations. Reads, mounts and background queries do not change this count.
  let operations = 0;
  function root() {
    if (!current) throw Error('Open a Cabinet first');
    return current;
  }
  /** Verify a new root and read both system generations before closing the previous one. */
  async function prepare(
    choice: string,
    mode: Parameters<ResourceService['prepare']>[1],
    name?: string,
  ): Promise<PreparedCabinet> {
    const chosen = await transport.call('activate', {
      choice,
      mode,
      name,
      consent: mode === 'initialise',
    });
    try {
      const system = transport.storage(chosen.id, true),
        raw = transport.storage(chosen.id),
        fidelity = new Map<string, string>();
      const storage: StorageProvider = {
        ...raw,
        read: async (key) => {
          const r = await raw.read(key);
          if (r) fidelity.set(key, fidelityForImage(JSON.parse(r.bytes)));
          return r;
        },
      };
      const workspace = await openWorkspace(system, 'workspace.json', { registry: media.registry });
      const layout = await system.read('desktop.json');
      return {
        ...chosen,
        workspace,
        system,
        resolver: createResolver({ ...media, storage }),
        fidelity,
        layout: layout ? JSON.parse(layout.bytes) : undefined,
        token: layout?.token ?? null,
        queue: Promise.resolve(),
      };
    } catch (error) {
      await transport.call('release-root', { root: chosen.id });
      throw error;
    }
  }
  async function release(prepared?: PreparedCabinet) {
    if (!prepared) return;
    if (current === prepared) current = undefined;
    await transport.call('release-root', { root: prepared.id });
  }
  /** Save the canonical Workspace first. Recovery enumerates all valid routes, including
   * ones absent from a previous arrangement if the second conditional write failed. */
  function saveArrangement(capture: Parameters<ResourceService['saveArrangement']>[0]) {
    const cabinet = current;
    if (!cabinet) return Promise.resolve();
    const task = cabinet.queue.then(async () => {
      // An independent actor may save its lease directly. Admit only acknowledged
      // bindings before asking providers which routes they want the layout to retain.
      for (const ensure of pendingRoutes.values()) ensure();
      const image = JSON.stringify(capture());
      const workspaceSave = cabinet.workspace.save();
      await workspaceSave;
      const ack = await cabinet.system.replace('desktop.json', cabinet.token, image);
      cabinet.token = ack.token;
    });
    cabinet.queue = task.catch(() => {});
    return task;
  }
  async function selectedModel(
    selection: SelectedFile,
    key?: string,
    owner?: PreparedCabinet,
  ): Promise<ResolvedModel> {
    let retained = false;
    try {
      const { file, report } = await interpretDocument(selection.text, media);
      if (!file)
        throw Object.assign(Error('Protected source · ' + report.uncertainties.join(' · ')), {
          code: 'protected',
        });
      if (key && report.format === 'mutable.chrysalis') return { key };
      const identity =
        (owner?.id ?? 'external') +
        '/' +
        (key ?? selection.choice ?? selection.name) +
        '/' +
        selection.token;
      let draft = drafts.get(identity);
      if (!draft) {
        const storage = memoryStorage();
        await storage.replace('working.ink', null, JSON.stringify(file));
        // Another opener can finish conversion while the local image is seeded.
        // Share its resident and retain only the winning external source grant.
        const winner = drafts.get(identity);
        if (winner) return { draft: winner };
        const resolver = createResolver({
          ...media,
          storage,
          authorize: ({ action }) => action !== 'save' && !draft?.busy,
        });
        draft = {
          identity,
          resolver,
          count: 0,
          source: selection.source,
          key: 'working.ink',
          name: selection.name,
          fidelity: 'Working copy · ' + (fidelityForImage(file) || 'Copy to Cabinet to save'),
        };
        drafts.set(identity, draft);
        retained = true;
      }
      return { draft };
    } finally {
      if (!retained) await transport.call('release-source', { source: selection.source });
    }
  }
  async function resolveModel(
    request: ResourceRequest,
    cabinet?: PreparedCabinet,
  ): Promise<ResolvedModel> {
    if (request.duplicate) {
      if (!clients.has(request.duplicate)) throw Error('Resource client expired');
      return { key: request.duplicate.key, draft: clientDrafts.get(request.duplicate) };
    }
    if (request.seed) {
      const { name, key, text, notice } = request.seed;
      const resolver = createResolver({
        ...media,
        storage: memoryStorage(),
        authorize: ({ action }) => action !== 'save',
      });
      return {
        draft: { identity: crypto.randomUUID(), count: 0, name, key, fidelity: notice, resolver },
        create: true,
        text,
      };
    }
    if (request.external) {
      const selection = await transport.call('external', { choice: request.external });
      return selectedModel({ ...selection, choice: request.external });
    }
    if (!cabinet) throw Error('Open a Cabinet first');
    if (request.route) {
      const route = cabinet.workspace.windows.find((r) => r.id === request.route);
      if (!route?.key) throw Error('Unavailable Workspace route');
      return { key: route.key, route };
    }
    if (!request.key) throw Error('Expected a Cabinet-relative filename');
    if (request.create) return { key: request.key, create: true };
    const selection = await transport.call('inspect', { root: cabinet.id, key: request.key });
    return selectedModel(selection, request.key, cabinet);
  }
  async function forgetUnusedDraft(draft: Draft) {
    if (draft && !draft.count) {
      if (drafts.get(draft.identity) === draft) drafts.delete(draft.identity);
      if (draft.source) await transport.call('release-source', { source: draft.source });
    }
  }
  /** Allocate a leased resource session for the supplied provider. The caller owns presentation
   * and decides when to release the live client; route retention is independent of mount lifetime. */
  async function acquire({
    definition,
    owner,
    request,
    present,
    signal,
  }: Parameters<ResourceService['acquire']>[0]): Promise<ResourceClient> {
    const cabinet = current;
    signal.throwIfAborted();
    const model = await resolveModel(request, cabinet),
      draft = model.draft;
    let session: ApplicationSession<HTMLElement> | undefined,
      routeId = model.route?.id;
    if (draft) draft.count++;
    try {
      signal.throwIfAborted();
      if (cabinet !== current) throw Error('Cabinet changed');
      const resolver = draft?.resolver ?? cabinet?.resolver,
        key = draft?.key ?? model.key;
      if (!resolver || !key) throw Error('Resource binding unavailable');
      // The resolver shares its writer. Each independent mount factory belongs to
      // this one acquisition and cannot be accidentally reused for another client.
      const sessions = applicationRegistry<HTMLElement>();
      sessions.register(definition, async () => ({
        resource: await (model.create
          ? resolver.create(key, { text: model.text })
          : resolver.open(key)),
        present,
      }));
      const opened = await sessions.start(definition, {
        key,
        applicationId: model.route?.application,
      });
      session = opened;
      signal.throwIfAborted();
      if (cabinet !== current) throw Error('Cabinet changed');
      const lease = session.resource;
      if (model.route && lease.owner !== model.route.document.owner)
        throw Error('The restored filename now identifies another Document');
      if (!draft && !routeId && lease.stored) routeId = cabinet!.workspace.add(session);
      const client: ResourceClient = {
        owner,
        session,
        lease,
        draft: draft ? Object.freeze({ adoptable: !!draft.source }) : undefined,
        get route() {
          return routeId;
        },
        key: model.key,
        name: draft?.name ?? key.split('/').at(-1) ?? key,
        fidelity: draft?.fidelity ?? cabinet?.fidelity.get(key),
        release(keepRoute = false) {
          if (!clients.delete(client)) return;
          clientDrafts.delete(client);
          pendingRoutes.delete(client);
          try {
            if (!keepRoute && client.route)
              cabinet!.workspace.close(client.route, { discardUnstored: true });
          } finally {
            opened.close({ discard: true });
            if (draft) {
              draft.count--;
              void forgetUnusedDraft(draft).catch(console.error);
            }
          }
        },
      };
      if (!draft && !routeId)
        pendingRoutes.set(client, () => {
          if (!lease.stored) return;
          routeId = cabinet!.workspace.add(opened);
          pendingRoutes.delete(client);
        });
      if (draft) clientDrafts.set(client, draft);
      Object.freeze(client);
      clients.add(client);
      return client;
    } catch (error) {
      session?.close({ discard: true });
      if (draft) {
        draft.count--;
        await forgetUnusedDraft(draft);
      }
      throw error;
    }
  }
  /** Detect whether the proposed set of closing instances contains every participating
   * client of a dirty resident. This query occurs only on explicit lifecycle decisions. */
  function wouldDiscard(client: ResourceClient, closing: ReadonlySet<string>) {
    return (
      client.lease.dirty &&
      ![...clients].some(
        (c) =>
          !closing.has(c.owner) &&
          clientDrafts.get(c) === clientDrafts.get(client) &&
          c.key === client.key &&
          c.lease.owner === client.lease.owner,
      )
    );
  }
  async function save(client: ResourceClient) {
    if (!clients.has(client)) throw Error('Resource client expired');
    if (client.draft) throw Error('This Document requires Adoption');
    operations++;
    try {
      await client.lease.save();
      pendingRoutes.get(client)?.();
    } finally {
      operations--;
    }
  }
  async function adopt(
    client: ResourceClient,
    key: string,
    chooseAsset: (locator: string) => Promise<string>,
  ) {
    const cabinet = root(),
      draft = clientDrafts.get(client);
    if (!draft?.source) throw Error('Choose an external or converted working copy');
    if (draft.busy) throw Error('Adoption already in progress');
    if ([...clients].some((c) => !c.draft && c.lease.owner === client.lease.owner && c.key !== key))
      throw Error(
        'Close the Cabinet Document with this identity before adopting its working copy.',
      );
    draft.busy = true;
    operations++;
    try {
      const bytes = draft.resolver.captureForAdoption(draft.key),
        assets = [];
      for (const locator of documentAssetReferences(JSON.parse(bytes)).local)
        assets.push([locator, await chooseAsset(locator)]);
      await transport.call('adopt', { root: cabinet.id, key, bytes, source: draft.source, assets });
    } finally {
      operations--;
      draft.busy = false;
    }
  }
  return {
    transport,
    media,
    isClient: (value): value is ResourceClient => clients.has(value as ResourceClient),
    acquire,
    wouldDiscard,
    save,
    adopt,
    prepare,
    release,
    saveArrangement,
    get current() {
      return current;
    },
    get busy() {
      return operations > 0;
    },
    use(prepared) {
      current = prepared;
    },
    list: (key = '') => transport.call('list', { root: root().id, key }),
  };
}
