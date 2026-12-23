/** Borrow a pinned SQLite file for one native preparation at a time. All connections
 * here are read-only. The Cabinet host owns mutation, file and participation checks.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — scope of the admitted database and native owner keys.
 */
import fs from 'node:fs';
import { parentPort, workerData } from 'node:worker_threads';
import Database from 'better-sqlite3';
import { validateSchema } from '../../../src/knowledge-sqlite/schema.mjs';
import { mediaServices } from '../media/convert.mjs';
import { prepareLinkedExtentBackfill } from './native-linked-projection.mjs';
import { prepareNativeDocumentDelta } from './native-index-projection.mjs';

/** Accept detached admitted images and return delta plans. Release the transaction
 * before replying and close the connection when the host ends this borrow. */
export function runNativePreparation(port, { file, identity, cabinet }) {
  let db;
  function verifyFile() {
    const node = fs.lstatSync(file);
    if (fs.realpathSync(file) !== file || !node.isFile() || node.nlink !== 1 ||
      node.ino !== identity.ino || node.dev !== identity.dev) throw Error('Native preparation store changed');
  }
  try {
    verifyFile();
    db = new Database(file, { readonly: true, fileMustExist: true });
    validateSchema(db, 'mutable', cabinet);
    verifyFile();
    const { registry } = mediaServices();
    port.on('message', ({ id, operation, payload }) => {
      try {
        if (operation === 'close') {
          db.close();
          port.postMessage({ id, value: { closed: true } });
          port.close();
          return;
        }
        if (!['prepare-native-delta','prepare-linked-extent-backfill'].includes(operation) || payload.cabinet !== cabinet)
          throw Error('Invalid native preparation request');
        const checkCancellation = () => {
          if (payload.cancellation && Atomics.load(payload.cancellation, 0))
            throw Error('Native preparation was cancelled');
        };
        const check = () => {checkCancellation();verifyFile();};
        check();
        const value = db.transaction(() => operation === 'prepare-native-delta'
          ? prepareNativeDocumentDelta(db, payload, registry) : prepareLinkedExtentBackfill(db, payload.head, checkCancellation))();
        check();
        port.postMessage({ id, value });
      } catch (error) {
        port.postMessage({ id, error: error.message });
      }
    });
    port.postMessage({ ready: true });
  } catch (error) {
    db?.close();
    port.postMessage({ startupError: error.message });
    port.close();
  }
}

runNativePreparation(parentPort, workerData);
