/** Capture complete /file request spans in the disposable stock host.
 * The original loading witness supplies full-read and Document decode counts.
 * Glossary. [Witness](../../../ontology/glossary.md#term-witness) — scoped execution evidence.
 */
import http from 'node:http';
import { appendFileSync } from 'node:fs';
import '../../../chrysalis-i/qualification/native-document-loading-i/host-witness.mjs';

const { RESTORE_REQUEST_TRACE: trace } = process.env;
const originalEmit = http.Server.prototype.emit;

/** Observe a /file request from Node request delivery through response finish.
 * Milliseconds use the local monotonic clock. Observe a copy of the small
 * diagnostic requests. Keep only operation, optional filename and status. */
http.Server.prototype.emit = function (event, ...args) {
  const [request, response] = args;
  if (event === 'request' && request.url === '/file') {
    const start = performance.now();
    const pieces = [];
    request.on('data', chunk => pieces.push(chunk));
    response.once('finish', () => {
      const ms = performance.now() - start;
      const { op, key } = JSON.parse(Buffer.concat(pieces));
      appendFileSync(trace, JSON.stringify({ op, key, status: response.statusCode, ms }) + '\n');
    });
  }
  return originalEmit.call(this, event, ...args);
};
