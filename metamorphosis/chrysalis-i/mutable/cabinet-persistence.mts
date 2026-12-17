/** Cabinet lifecycle and persistence. Each prepared root owns a Workspace, resolver and publication queue.
 * Clients acquire independent resource sessions. Selection, verification and publication
 * are independent of client presentation. Only explicit Save captures authored bytes.
 *
 * Glossary
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — uninterrupted selection interval used for observation eligibility.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — ordinary directory with a verified system marker.
 * [Lease](../../ontology/glossary.md#term-lease) — one client's revocable access to a resident writer.
 */
import { bindConditionalFileWriter, createResolver, openWorkspace } from '@metamorphosis/chrysalis-i1/application';
import { requireMediaProviders } from '@metamorphosis/chrysalis-i1/media';
import type { DocumentFile } from '../application/wire.mts';
import type { ReadCheckedDocumentSource } from '../application/resolver.mts';
import type { ResourceService, CabinetTransport, PreparedCabinet } from './resource-contracts.mts';
import { fidelityForImage } from './working-images.mts';
/** Keep the accepted root distinct from a provisional selection. Publish the canonical
 * Workspace before its referencing Desktop arrangement under separate conditional writes. */
export function createCabinetPersistence(
  transport: CabinetTransport,
  media: ResourceService['media'],
  admitStoredRoutes: () => void,
  withdrawObservations: () => void,
) {
  // This private record is the sole selection. Its identity lasts from one actual
  // selection change to the next, including an interval with no Cabinet selected.
  // The controller retires consumers immediately, including pending I/O and tickets.
  let selection: { readonly cabinet?: PreparedCabinet; readonly controller: AbortController } = {
    controller: new AbortController(),
  };
  /** Install a different selection and retire the previous interval's observations in
   * one synchronous turn. Reusing the active object without withdrawal keeps its interval. */
  /* <site id="persistence.select-cabinet" represents="concept:ContinuousCabinetActivation" contributes="assertion:ContinuousActivationIsolation"/> */
  function selectCabinet(next?: PreparedCabinet) {
    if (selection.cabinet === next) return;
    const prior = selection;
    selection = { cabinet: next, controller: new AbortController() };
    prior.controller.abort();
    next?.resolver.selectClosedWireActivation(selection.controller.signal);
    withdrawObservations();
  }
  function root() {
    if (!selection.cabinet) throw Error('Open a Cabinet first');
    return selection.cabinet;
  }
  /** Check installed browser media providers and derive the open-time notice
   * from the same admitted image used to build the live runtime. */
  function describeFidelity(file: DocumentFile) {
    if (transport.supportsCheckedDocumentSources) requireMediaProviders(file, media.registry);
    return fidelityForImage(file);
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
      const system = transport.storage(chosen.id, true);
      const storage = transport.storage(chosen.id);
      // Strict native callers cannot receive a media selection grant. Addressed
      // file verification is pinned to this prepared root at dispatch.
      const readDocumentSource: ReadCheckedDocumentSource | undefined =
        transport.supportsCheckedDocumentSources ? (key, { observation, previousToken, signal }) =>
          transport.call('read-document-source', { root: chosen.id, key, observation, previousToken }, signal) : undefined;
      const workspace = await openWorkspace(system, 'workspace.json', { registry: media.registry });
      const layout = await system.read('desktop.json');
      return {
        ...chosen,
        workspace,
        system,
        resolver: createResolver({ ...media, storage, readDocumentSource, describeFidelity }),
        layout: layout ? JSON.parse(layout.bytes) : undefined,
        saveLayoutImage: bindConditionalFileWriter(system, 'desktop.json', layout?.token ?? null),
        queue: Promise.resolve(),
      };
    } catch (error) {
      await transport.call('release-root', { root: chosen.id });
      throw error;
    }
  }
  async function release(prepared?: PreparedCabinet) {
    if (!prepared) return;
    if (selection.cabinet === prepared) selectCabinet(undefined);
    await transport.call('release-root', { root: prepared.id });
  }
  /** Save the canonical Workspace first. Recovery enumerates all valid routes, including
   * ones absent from a previous arrangement if the second conditional write failed. */
  /* <site id="persistence.publish" implements="concept:ArrangementPublication"/> */
  function saveArrangement(capture: Parameters<ResourceService['saveArrangement']>[0]) {
    const cabinet = selection.cabinet;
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
      await cabinet.saveLayoutImage(image);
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
      return selection.cabinet;
    },
    /** Borrow identity for comparison only. The participant SDK never receives this record. */
    get observationInterval(): object {
      return selection;
    },
    /** Expose only the local interval signal and its server route to host composition. */
    get knowledgeActivation() {
      return selection.cabinet && { root: selection.cabinet.id, signal: selection.controller.signal };
    },
    use: selectCabinet,
  };
}
