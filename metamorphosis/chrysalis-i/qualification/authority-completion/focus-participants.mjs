/** Independently authored Applications for the real browser focus witness. The writer
 * acquires an editable lease before it ever asks for a Window. A second participant
 * opens immediately and can receive native input while the writer is headless.
 *
 * Glossary
 * [Window](../../../ontology/glossary.md#term-window-pane) — a mounted presentation which the owner can relinquish.
 * [Lease](../../../ontology/glossary.md#term-lease) — access to one resident Document independent of its presentation.
 * [Command](../../../ontology/glossary.md#term-command) — callable operation on one live participant.
 */
import { startDesktop } from '@metamorphosis/chrysalis-i1/desktop/browser';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

// The seed lives entirely in the production resolver's memory storage. No Cabinet is selected.
const resources = createResourceService(
  {
    async call(operation) {
      if (operation === 'choices') return [];
      throw Error('Unexpected Cabinet operation ' + operation);
    },
  },
  mediaServices(),
);
// Current generation by reusable host ID. The witness separately retains the initial writer.
const generations = new Map();
// One owner ID per command entry, whether addressed directly or routed from a keypress.
const receivers = [];
const publications = (key) => new Map([['review/description', key]]);

/** Mount two named native inputs in this generation's optional presentation. Retain
 * the old public handles for stale-notification probes after relinquishment. */
function mountInputs(resident) {
  const { ctx } = resident;
  const win = ctx.window({ x: ctx.id === 'writer' ? 20 : 420, y: 20, width: 365, height: 175 });
  const pane = win.body.closest('.pane');
  pane.dataset.owner = ctx.id;
  const fields = ['title', 'body'].map((field) => {
    const input = document.createElement('input');
    input.setAttribute('aria-label', ctx.id + ' ' + field);
    win.body.append(input);
    return input;
  });
  win.preferFocus(fields[0]);
  const view = { win, pane, fields };
  resident.views.push(view);
  return view;
}

/** Start one independent generation, install its keyboard operation and retain its
 * exact target for the witness. Only the writer acquires a headless resource. */
function participant(key, mountDuringStartup) {
  return {
    key,
    title: key,
    async start(ctx) {
      // Views retain every mounted Window in order so old adapter notifications can be replayed.
      // Disposals count provider cleanup calls across this one Application generation.
      const resident = { ctx, views: [], disposals: 0 };
      generations.set(ctx.id, resident);
      ctx.bind({
        key: 'review/mark',
        gesture: 'Mod+j',
        run() {
          receivers.push(ctx.id);
        },
      });
      ctx.publish(publications(key));
      if (key === 'writer')
        resident.client = await resources.participants.acquire({
          grant: ctx.grant,
          request: {
            seed: {
              name: 'Headless notebook',
              key: 'notes.ink',
              text: 'Meeting',
              notice: 'Working notebook',
            },
          },
          present() {
            throw Error('The focus witness does not mount the Document');
          },
        });
      if (mountDuringStartup) mountInputs(resident);
      return {
        dispose() {
          resident.disposals++;
        },
      };
    },
  };
}

const { host } = await startDesktop({
  definitions: [
    participant('peer', true),
    participant('writer', false),
    participant('reader', true),
  ],
  services: resources,
});
await host.launch('peer', { id: 'peer' });
await host.launchBackground('writer', { id: 'writer' });
await host.launchBackground('reader', { id: 'reader' });
const firstWriter = generations.get('writer');
const writerTarget = host.captureTarget('writer');
window.focusWitness = { host, generations, receivers, mountInputs, firstWriter, writerTarget };
