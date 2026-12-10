/** Cabinet lifecycle and persistence. Each prepared root owns a Workspace, resolver and publication queue.
 * Clients acquire independent resource sessions. Selection, verification and publication
 * are independent of client presentation. Only explicit Save captures authored bytes.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — ordinary directory with a verified system marker.
 * [Lease](../../ontology/glossary.md#term-lease) — one client's revocable access to a resident writer.
 */
import { createResolver, openWorkspace } from '@metamorphosis/chrysalis-i1/application';
import type { StorageProvider } from '@metamorphosis/chrysalis-i1/application';
import type { ResourceService, CabinetTransport, PreparedCabinet } from './resource-contracts.mts';
import { fidelityForImage } from './working-images.mts';
/** Keep the accepted root distinct from a provisional selection. Publish the canonical
 * Workspace before its referencing Desktop arrangement under separate conditional writes. */
export function createCabinetPersistence(
  transport: CabinetTransport,
  media: ResourceService['media'],
  admitStoredRoutes: () => void,
) {
  let current: PreparedCabinet | undefined;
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
  /* <site id="persistence.publish" implements="concept:ArrangementPublication"/> */
  function saveArrangement(capture: Parameters<ResourceService['saveArrangement']>[0]) {
    const cabinet = current;
    if (!cabinet) return Promise.resolve();
    const task = cabinet.queue.then(async () => {
      // An independent actor may save its lease directly. Admit only acknowledged
      // bindings before asking providers which routes they want the layout to retain.
      /* <site id="persistence.admit-stored" contributes="assertion:FirstSaveAdmission"/> */
      admitStoredRoutes();
      const image = JSON.stringify(capture());
      const workspaceSave = cabinet.workspace.save();
      /* <site id="persistence.workspace-ack" contributes="assertion:WorkspaceBeforeDesktop"/> */
      await workspaceSave;
      /* <site id="persistence.desktop-write" contributes="assertion:WorkspaceBeforeDesktop"/> */
      const ack = await cabinet.system.replace('desktop.json', cabinet.token, image);
      cabinet.token = ack.token;
    });
    cabinet.queue = task.catch(() => {});
    return task;
  }
  return {
    root,
    prepare,
    release,
    saveArrangement,
    get current() {
      return current;
    },
    use(next?: PreparedCabinet) {
      current = next;
    },
  };
}
