/** Lend the built-in Workspace shell the same revision, history, checkpoint and
 * publication discipline used by Document owners. The shell retains its own
 * wire records. It receives no editor, semantic catalogue or Document capability.
 *
 * Glossary
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — Owner of the shell and its placements.
 * [Checkpoint](../../ontology/glossary.md#term-checkpoint) — Content identity captured for an explicit save.
 * [Publication](../../ontology/glossary.md#term-publication) — Observation after installation and history agree.
 */
import type { Registry } from '../sdk.ts';
import { DocumentWriter } from './document.ts';
import { createRuntimeCounters } from './runtime-counters.ts';
import { Channel } from './subscriptions.ts';

/** Create an isolated writer for one loaded shell. The application shares the
 * interactive Document retention limit of 512 entries. Placement channels
 * belong to the shell that creates them and end on withdrawal or retirement.
 *
 * Pseudocode
 * Start a writer at the shell’s loaded revision. Offer its checkpoint, replay and commit operations.
 * Give each observed placement its own channel. Publishing a placement revision wakes that channel.
 * Example: moving a panel can be undoable and mark the shell dirty even though its Document text
 *   belongs to a different writer.
 */
/* <site id="workspace.create-component-authority" contributes="concept:Workspace"/> */
export function createWorkspaceAuthority(owner: string, registry: Registry, revision: number) {
  const { work, detail } = createRuntimeCounters();
  const writer = new DocumentWriter(owner, registry, work, detail, { revision, historyLimit: 512 });
  function countDelivery() {
    work.deliveries++;
  }
  function countFailure() {
    work.listenerFailures++;
  }
  return {
    get revision() {
      return writer.authority.revision;
    },
    get dirty() {
      return writer.authority.dirty;
    },
    checkpoint: writer.history.checkpoint,
    replay: writer.authority.replay,
    commitComponentEdit: writer.commitComponentEdit.bind(writer),
    /** Deliver only this placement's revision. Closing drains its subscribers once. */
    createPlacementChannel() {
      const channel = new Channel<number>();
      return {
        get size() {
          return channel.size;
        },
        registerListener: channel.registerListener.bind(channel),
        publish(revision: number) {
          channel.notifyEligibleListeners(revision, countDelivery, countFailure);
        },
        close() {
          channel.withdrawAndCloseListeners(countFailure);
        },
      };
    },
  };
}
