// @ts-check
/**
 * Provide the filename and replacement contracts shared by memory and folder storage. A
 * binding remembers the last acknowledged token for a filename. Explicit saves queue in
 * order and acknowledge only bytes that were installed or verified by read-back.
 *
 * Glossary
 * [Binding](../../ontology/glossary.md#term-binding) — storage key with its last acknowledged token.
 * [Token](../../ontology/glossary.md#term-token) — opaque identity tested before replacement; null denotes absence.
 * [Uncertain write](../../ontology/glossary.md#term-uncertain-write) — replacement may have succeeded without an acknowledgement.
 * [Read-back](../../ontology/glossary.md#term-read-back) — re-read used to establish which bytes reached storage.
 */
/** Validate a relative .ink or .json binding. Reject empty components, traversal, drive
 * separators and control characters before handing a key to a provider. */
/** @param {string} key */
export function fileKey(key) {
  if (
    typeof key !== 'string' ||
    !/\.(ink|json)$/i.test(key) ||
    key.split('/').some((p) => !p || p === '.' || p === '..' || /[\\:\u0000-\u001f]/.test(p))
  ) {
    throw Error('Choose a relative .ink or .json filename within the application folder');
  }
  return key;
}
/** Create a provider failure whose code distinguishes a conflict, an uncertain installation or another storage refusal. */
/** @param {string} code @param {string} message */
export function storageError(code, message) {
  return Object.assign(new Error(message), { code });
}
// Queue writes by binding. A rejection cannot poison the next explicit Save.
/** Return a per-key scheduler. Give the caller the original result, but retain a settled
 * tail so a failed operation cannot strand future saves or delete a newer queue entry. */
export function bindingQueue() {
  /** @type {Map<string, Promise<unknown>>} Settled writer tails by filename. */
  const tailByKey = new Map();
  /** @template T @param {string} key @param {() => Promise<T>} work */
  return function enqueueBindingWork(key, work) {
    const queuedResult = (tailByKey.get(key) ?? Promise.resolve()).then(work);
    const settledTail = queuedResult.catch(() => {});
    tailByKey.set(key, settledTail);
    void settledTail.then(() => {
      if (tailByKey.get(key) === settledTail) {
        tailByKey.delete(key);
      }
    });
    return queuedResult;
  };
}
/** Bind one key to its current token (null means absence). The acknowledgement covers the
 * captured bytes even when newer edits arrive before I/O completes. */
/** @param {import('./resource-contracts.mts').StorageProvider} storage @param {string} key @param {string|null} initialToken */
export function boundFile(storage, key, initialToken) {
  const enqueueBoundWrite = bindingQueue();
  let token = initialToken;
  /** @type {{bytes:string, acknowledge:()=>void, origin?:object}|undefined} Last replacement awaiting read-back. */
  let unconfirmedWrite;
  /** Read back a possibly installed replacement. Exact bytes acknowledge its checkpoint, an
   * unrelated token signals conflict, and the original token lets the caller retry. */
  /** @param {{bytes:string, acknowledge:()=>void}} pendingWrite */
  async function reconcileUnconfirmedReplacement(pendingWrite) {
    let storedRecord;
    try {
      storedRecord = await storage.read(key);
    } catch {
      throw storageError(
        'uncertain',
        'Read-back unavailable. Retry Save to verify the previous replacement.',
      );
    }
    /* <site id="storage.reconcile-captured-bytes" contributes="assertion:ConditionalReplacementAcknowledgement"/> */
    if (storedRecord?.bytes === pendingWrite.bytes) {
      token = storedRecord.token;
      unconfirmedWrite = undefined;
      pendingWrite.acknowledge();
      return { token, durability: 'verified-content' };
    }
    if ((storedRecord?.token ?? null) !== token) {
      throw storageError('conflict', 'Uncertain write conflicts with current file');
    }
    unconfirmedWrite = undefined;
  }
  return {
    /** Token of the actual acknowledged bytes. An unconfirmed replacement
     * keeps the previous token until exact read-back or normal acknowledgement. */
    get acknowledgedToken() {
      return token;
    },
    get stored() {
      return token !== null;
    },
    /** A still-live sibling needs the uncertain bytes for verification. Drop
     * only the retired editor's callback and its captured runtime.
     * @param {object} origin Exact editor whose last pin has gone. */
    retireCheckpoint(origin) {
      if (unconfirmedWrite?.origin === origin) {
        unconfirmedWrite.acknowledge = () => {};
        delete unconfirmedWrite.origin;
      }
    },
    /** Serialize save attempts and reconcile any earlier uncertain write before replacing the
     * file. Ordinary provider failures propagate without advancing the checkpoint. */
    /** @param {string} bytes @param {()=>void} acknowledge
     * @param {object} [origin] Optional editor for releasing an unresolved checkpoint. */
    write(bytes, acknowledge, origin) {
      return enqueueBoundWrite(key, async () => {
        if (unconfirmedWrite) {
          await reconcileUnconfirmedReplacement(unconfirmedWrite);
        }
        let result;
        try {
          result = await storage.replace(key, token, bytes);
        } catch (error) {
          if (
            !error ||
            typeof error !== 'object' ||
            !('code' in error) ||
            error.code !== 'uncertain'
          ) {
            throw error;
          }
          unconfirmedWrite = {
            /** Identity used only for detaching a retired checkpoint. */
            origin,
            /** Exact serialized contents to compare with a fresh read after an uncertain write. */
            bytes,
            /** Checkpoint captured with these bytes; invoke only if read-back matches. */
            acknowledge,
          };
          const checked = await reconcileUnconfirmedReplacement(unconfirmedWrite);
          if (checked) {
            return checked;
          }
          throw error;
        }
        token = result.token;
        acknowledge();
        return result;
      });
    },
  };
}
/** Give a storage client a conditional writer for a single key in its own provider.
 * Start at the token from the client's read, or null for known absence. Retain the
 * returned writer across explicit saves so a lost acknowledgement can be reconciled
 * before a later capture replaces it. The provider retains authority over the bytes.
 * This client has no Document checkpoint. The binding alone maintains its generation.
 * @param {import('./resource-contracts.mts').StorageProvider} storage
 * @param {string} key
 * @param {string|null} initialToken
 * @returns {(capturedBytes: string) => Promise<import('./resource-contracts.mts').StoredReceipt>}
 */
export function bindConditionalFileWriter(storage, key, initialToken) {
  const binding = boundFile(storage, key, initialToken);
  return (capturedBytes) => binding.write(capturedBytes, () => {});
}

/** Create an isolated provider with monotonically allocated string tokens. Optional stage
 * hooks expose the same conflict and lost-acknowledgement boundaries used in storage
 * qualification. */
/** @param {(stage:'read'|'flush'|'replace'|'ack',key:string)=>void|Promise<void>} [atStage]
 * @returns {import('./resource-contracts.mts').StorageProvider} */
export function memoryStorage(atStage = async () => {}) {
  /** @type {Map<string, import('./resource-contracts.mts').StoredFile>} */
  const files = new Map();
  const enqueueFileReplacement = bindingQueue();
  let token = 0;
  return {
    async read(key) {
      fileKey(key);
      await atStage('read', key);
      const value = files.get(key);
      return value && { ...value };
    },
    replace(key, expected, bytes) {
      fileKey(key);
      return enqueueFileReplacement(key, async () => {
        await atStage('flush', key);
        if ((files.get(key)?.token ?? null) !== expected) {
          throw storageError('conflict', 'Destination changed');
        }
        await atStage('replace', key);
        token++;
        const installedRecord = { bytes, token: String(token) };
        files.set(key, installedRecord);
        try {
          await atStage('ack', key);
        } catch {
          throw storageError('uncertain', 'Acknowledgment lost');
        }
        return { token: installedRecord.token, durability: 'memory' };
      });
    },
  };
}
