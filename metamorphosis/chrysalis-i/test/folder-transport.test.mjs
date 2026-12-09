/** Simulate an HTTP replacement that reached storage but lost its response body.
 * The independent storage image determines whether the captured identity may be acknowledged.
 *
 * Glossary
 * [Read-back](../../ontology/glossary.md#term-read-back) — Read the stored bytes again after ambiguous transport completion.
 * [Binding](../../ontology/glossary.md#term-binding) — A filename and the most recently verified provider token.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFolderTransport } from '../host/folder-transport.mts';
import { boundFile } from '../application/storage.mjs';

test('truncated or incomplete successful HTTP receipts verify bytes or report a competing replacement', async () => {
  for (const responseBody of ['{"token":', '{"token":"t1"}']) {
    for (const competingWriter of [false, true]) {
      const operations = [];
      let stored;
      let acknowledged = 0;
      const transport = createFolderTransport(
        () => 'test-session',
        async (url, init) => {
          assert.equal(init.headers['X-Chrysalis-Session'], 'test-session');
          operations.push(url);
          if (url === '/read') return Response.json(stored);
          const request = JSON.parse(init.body);
          assert.equal(request.expected, null);
          stored = competingWriter
            ? { bytes: 'newer file', token: 't2' }
            : { bytes: request.bytes, token: 't1' };
          return new Response(responseBody, { status: 200 });
        },
      );
      const file = boundFile(transport, 'sample.ink', null);
      const written = file.write('captured file', () => acknowledged++);
      if (competingWriter) await assert.rejects(written, (error) => error.code === 'conflict');
      else assert.deepEqual(await written, { token: 't1', durability: 'verified-content' });
      assert.equal(acknowledged, competingWriter ? 0 : 1);
      assert.deepEqual(operations, ['/replace', '/read']);
    }
  }
});
