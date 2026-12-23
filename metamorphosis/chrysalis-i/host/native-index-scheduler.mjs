/** Own a single active native preparation and one waiting snapshot slot for the
 * Desktop host. Same-Cabinet jobs reuse the read-only foundation worker.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — scope of the worker's borrowed read connection.
 */
import { openSqliteFoundation } from '../../../src/knowledge-sqlite/client.mjs';

export function createNativeIndexScheduler() {
  /** One waiting job including any optional untransferred admitted image. */
  let waiting;
  /** True through worker preparation, host commit and matching cleanup. */
  let running = false;
  /** The current read-only worker, shared only while its Cabinet file identity matches. */
  let borrowed;

  async function prepare(binding, payload, signal) {
    signal?.throwIfAborted();
    if (borrowed?.binding.file !== binding.file || borrowed.binding.identity.ino !== binding.identity.ino ||
      borrowed.binding.identity.dev !== binding.identity.dev) {
      await borrowed?.client.close().catch(() => {});
      borrowed = undefined;
      const client = await openSqliteFoundation({ ...binding, readOnly: true, nativePreparation: true });
      borrowed = { binding, client };
    }
    try { return await (payload.linkedBackfill ? borrowed.client.prepareLinkedExtentBackfill(payload, signal)
      : borrowed.client.prepareNativeDelta(payload, signal)); }
    catch (error) {
      await borrowed.client.close().catch(() => {});
      borrowed = undefined;
      throw error;
    }
  }

  /** Return false when the one waiting slot is occupied. The caller keeps its
   * durable obligation or bounded live metadata and retries without the image. */
  function offer(key, run, settled, idleOnly = false) {
    if (waiting || (idleOnly && running)) return false;
    waiting = { key, run, settled };
    if (!running) {
      running = true;
      setImmediate(async () => {
        while (waiting) {
          const job = waiting;
          waiting = undefined;
          try {
            await new Promise(resolve => setImmediate(resolve));
            await job.run(prepare);
          }
          catch (error) { job.settled(error); continue; }
          job.settled();
        }
        running = false;
        // A close request can race a newly offered job. Detach the old borrow
        // before awaiting so the next job never sends a request to a closing worker.
        if (borrowed?.retire) {
          const previous = borrowed;
          borrowed = undefined;
          await previous.client.close().catch(() => {});
        }
      });
    }
    return true;
  }

  function release(key) {
    if (waiting?.key === key) waiting = undefined;
    if (borrowed?.binding.file !== key) return;
    if (running) borrowed.retire = true;
    else {
      const previous = borrowed;
      borrowed = undefined;
      void previous.client.close().catch(() => {});
    }
  }
  return { offer, release };
}
