export function fileKey(key) {
  if (
    typeof key !== 'string' ||
    !/\.(ink|json)$/i.test(key) ||
    key.split('/').some((p) => !p || p === '.' || p === '..' || /[\\:\u0000-\u001f]/.test(p))
  )
    throw Error('Choose a relative .ink or .json filename within the application folder');
  return key;
}
export function storageError(code, message) {
  return Object.assign(new Error(message), { code });
}
// Queue writes by binding. A rejection cannot poison the next explicit Save.
export function bindingQueue() {
  const tails = new Map();
  return (key, work) => {
    const next = (tails.get(key) ?? Promise.resolve()).then(work);
    const tail = next.catch(() => {});
    tails.set(key, tail);
    void tail.then(() => {
      if (tails.get(key) === tail) tails.delete(key);
    });
    return next;
  };
}
export function boundFile(storage, key, initialToken) {
  const enqueue = bindingQueue();
  let token = initialToken,
    uncertain;
  async function reconcile() {
    let actual;
    try {
      actual = await storage.read(key);
    } catch {
      throw storageError(
        'uncertain',
        'Read-back unavailable. Retry Save to verify the previous replacement.',
      );
    }
    const previous = uncertain;
    if (actual?.bytes === previous.bytes) {
      token = actual.token;
      uncertain = undefined;
      previous.acknowledge();
      return { token, durability: 'verified-content' };
    }
    if ((actual?.token ?? null) !== token)
      throw storageError('conflict', 'Uncertain write conflicts with current file');
    uncertain = undefined;
  }
  return {
    get stored() {
      return token !== null;
    },
    write(bytes, acknowledge) {
      return enqueue(key, async () => {
        if (uncertain) await reconcile();
        let result;
        try {
          result = await storage.replace(key, token, bytes);
        } catch (error) {
          if (error.code !== 'uncertain') throw error;
          uncertain = { bytes, acknowledge };
          const checked = await reconcile();
          if (checked) return checked;
          throw error;
        }
        token = result.token;
        acknowledge();
        return result;
      });
    },
  };
}
export function memoryStorage(before = async () => {}) {
  const files = new Map();
  const queue = bindingQueue();
  let token = 0;
  return {
    async read(key) {
      fileKey(key);
      await before('read', key);
      const value = files.get(key);
      return value && { ...value };
    },
    replace(key, expected, bytes) {
      fileKey(key);
      return queue(key, async () => {
        await before('flush', key);
        if ((files.get(key)?.token ?? null) !== expected)
          throw storageError('conflict', 'Destination changed');
        await before('replace', key);
        const next = { bytes, token: String(++token) };
        files.set(key, next);
        try {
          await before('ack', key);
        } catch {
          throw storageError('uncertain', 'Acknowledgment lost');
        }
        return { token: next.token, durability: 'memory' };
      });
    },
  };
}
