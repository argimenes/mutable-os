/** Independent Cabinet-switch fixture. Two temporary directories are selected by the
 * test driver. A headless proofreader borrows one native Document through the public
 * resource service, edits it locally and refuses to discard unsaved work.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — the selected directory owning this instance's filename.
 * [Lease](../../../ontology/glossary.md#term-lease) — expiring authority to read or change the proofreader's Document.
 */
import { startDesktop } from '@metamorphosis/chrysalis-i1/desktop/browser';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

const transport = {
  call: (op, body = {}) => window.dispatchCabinetOperation({ op, ...body }),
  storage(root, system = false) {
    return {
      read: (key) => this.call(system ? 'system-read' : 'read', { root, key }),
      replace: (key, expected, bytes) =>
        this.call(system ? 'system-write' : 'replace', { root, key, expected, bytes }),
    };
  },
};
const resources = createResourceService(transport, mediaServices());
const scopes = [];
const released = [];
const definition = {
  key: 'collation/proofreader@1',
  title: 'Proofreader',
  /** Acquire a single native Document. A missing provider can leave its route in the
   * arrangement until restored. No presentation or authored state is stored by the host. */
  async start(context, input) {
    const client = await resources.acquire({
      definition: this.key,
      owner: context.id,
      signal: context.signal,
      request: input.routes?.length
        ? { route: input.routes[0] }
        : { create: true, key: 'sheet.ink' },
      present() {
        throw Error('Headless proofreader does not mount a Window');
      },
    });
    context.own(() => client.release(true));
    const editor = client.lease.editor(client.lease.first);
    const scope = { signal: context.signal, lease: client.lease, editor };
    scopes.push(scope);
    client.lease.onClose(() => released.push(context.id));
    context.bind({
      key: 'collation/mark-sheet@1',
      run() {
        editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'folio A' }, editor.revision);
      },
    });
    context.bind({ key: 'collation/file-sheet@1', run: () => resources.save(client) });
    return {
      routes: () => (client.lease.stored ? [client.route] : []),
      dirty: () => client.lease.dirty,
      canClose: (closing) => !resources.wouldDiscard(client, closing),
    };
  },
};
const shell = await startDesktop({ definitions: [definition], services: resources });
// The driver consumes only public host/service operations. Retain expired editor
// handles so revocation can be tested after the new Cabinet has become active.
window.cabinetSwitch = { shell, scopes, released, resources, definition };
