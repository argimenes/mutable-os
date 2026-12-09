/** Serialise participating local writers across processes during generation comparison
 * and installation. The kernel releases a loopback listener on process termination.
 *
 * Glossary
 * [Binding](../../ontology/glossary.md#term-binding) — one validated direct parent and filename.
 * [Storage token](../../ontology/glossary.md#term-token) — digest required for replacement.
 */
import { createServer } from 'node:net';
import { createHash } from 'node:crypto';
import { stat } from 'node:fs/promises';
import path from 'node:path';
/** Reserve this file's direct parent through comparison, installation and directory
 * sync. Directory-level exclusion covers all filesystem spellings of the same entry
 * without guessing a volume's case-folding rules. Its deliberate cost is a retry
 * for concurrent saves of siblings. The finite port space can also cause false
 * contention between unrelated directories. Kernel release survives process death. */
export async function reserveFileReplacement(target) {
  const parent = await stat(path.dirname(target), { bigint: true });
  const hash = createHash('sha256').update([parent.dev, parent.ino].join('/')).digest();
  const port = 38000 + (hash.readUInt32BE() % 26000);
  const server = createServer((socket) => socket.destroy());
  await new Promise((resolve, reject) => {
    server.once('error', (error) =>
      reject(
        error.code === 'EADDRINUSE'
          ? Object.assign(Error('The destination directory is reserved. Retry Save.'), {
              code: 'conflict',
            })
          : error,
      ),
    );
    server.listen({ port, host: '127.0.0.1', exclusive: true }, resolve);
  });
  return () => new Promise((resolve) => server.close(resolve));
}
