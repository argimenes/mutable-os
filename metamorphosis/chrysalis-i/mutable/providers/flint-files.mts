/** Carry out manual Save and Adoption for the selected Flint resource. A copied
 * binding and revision remain with the originating tab until a successful handover.
 * File commands receive only the tab operations they need to complete that handover.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — an independently mounted Document view.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — owner of durable participation routes.
 */
import type { ParticipantResources } from '@metamorphosis/chrysalis-i1/desktop/resources';
import type { FlintTabs } from './flint-tabs.mts';
import type { DesktopShell } from '@metamorphosis/chrysalis-i1/desktop/browser';
import { filename } from '../../host/window-controls.mjs';
/** Bind file commands to one Window and its participant-level resources. The tab owner
 * guards final closure while work or an acknowledged copy awaits handover. */
export function createFlintFileCommands(
  tabs: Pick<FlintTabs, 'currentFile' | 'selectStoredBinding' | 'openTab' | 'finishAdoption'>,
  resources: Pick<ParticipantResources, 'save' | 'adopt' | 'transport'>,
  shell: Pick<DesktopShell, 'saveLayout' | 'notice'>,
  signal: AbortSignal,
) {
  /** Save or adopt the selected Document through its file owner. Authored
   * references take part in bytes and history like other Properties. */
  /* <site id="flint.save-independent-document" contributes="assertion:DocumentReferentialIndependence assertion:ReferenceMutabilityContinuity"/> */
  async function save() {
    const t = tabs.currentFile();
    if (t.client.draft) return adopt();
    if (t.busy) return;
    t.busy = true;
    try {
      await resources.save(t.client);
      await shell.saveLayout();
      shell.notice('Saved ' + t.client.name);
    } finally {
      t.busy = false;
    }
  }
  /** Publish a working copy once and transfer its presentation to the verified native
   * binding. Failure opening the new lease preserves the original tab and the receipt. */
  async function adopt() {
    const t = tabs.currentFile(),
      draft = t.client.draft;
    if (!draft?.adoptable)
      throw Error(draft ? 'Demonstration content is session-only' : 'Choose a working copy');
    if (t.busy) return;
    t.busy = true;
    try {
      if (t.adopted && t.adopted.revision !== t.client.lease.revision) t.adopted = undefined;
      if (!t.adopted) {
        const key = await filename(
          'Copy to Cabinet · new native filename',
          t.client.name.replace(/\.[^.]*$/, '') + '.chrysalis.ink',
        );
        if (!key) return;
        signal.throwIfAborted();
        const revision = t.client.lease.revision;
        await resources.adopt(t.client, key, async (locator) => {
          shell.notice('Select the dependency ' + locator);
          return resources.transport.call('pick', { kind: 'external' });
        });
        t.adopted = { key, revision };
      }
      const { key, revision } = t.adopted;
      if (!tabs.selectStoredBinding(key)) await tabs.openTab({ key });
      if (revision !== t.client.lease.revision)
        throw Error('The working copy changed after Adoption and remains open');
      t.busy = false;
      await tabs.finishAdoption(t);
      await shell.saveLayout();
      shell.notice('Verified Cabinet copy · ' + key);
    } finally {
      t.busy = false;
    }
  }
  return { save, adopt };
}
