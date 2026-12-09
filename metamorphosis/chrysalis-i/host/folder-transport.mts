/** Adapt the desktop's authenticated folder connection to the public storage contract.
 * A replace request can reach disk before the response body arrives. Preserve that
 * uncertainty so the binding can compare captured bytes with a fresh read.
 *
 * Glossary
 * [Binding](../../ontology/glossary.md#term-binding) — A relative filename and its last confirmed storage token.
 * [Uncertain write](../../ontology/glossary.md#term-uncertain-write) — Replacement may have succeeded despite an unreadable acknowledgement.
 * [Read-back](../../ontology/glossary.md#term-read-back) — A new read that can verify the captured bytes.
 */
import type { StorageProvider } from '@metamorphosis/chrysalis-i1/application';

/** Bind requests to the live desktop session. The fetch dependency is the browser's normal
 * transport and can be substituted by a provider test that interrupts a response body. */
export function createFolderTransport(
  getSession: () => string | undefined,
  send: typeof fetch = fetch,
): StorageProvider {
  /** Send one validated local request and read its complete response. A server-declared
   * refusal preserves its code. An incomplete replacement acknowledgement requires read-back. */
  async function request(operation: 'read' | 'replace', data: object): Promise<unknown> {
    const session = getSession();
    if (!session) throw Error('Application session expired');
    const body = JSON.stringify(data);
    let response: Response;
    let result: unknown;
    try {
      response = await send('/' + operation, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Chrysalis-Session': session },
        body,
      });
      result = await response.json();
    } catch (cause) {
      throw Object.assign(new Error('Folder ' + operation + ' response unavailable', { cause }), {
        code: operation === 'replace' ? 'uncertain' : 'offline',
      });
    }
    if (!response.ok) {
      const fields = result && typeof result === 'object' ? result : {};
      const message =
        'error' in fields && typeof fields.error === 'string' ? fields.error : response.statusText;
      throw Object.assign(new Error(message), { code: 'code' in fields ? fields.code : undefined });
    }
    return result;
  }
  return {
    async read(key) {
      const result = await request('read', { key });
      if (result === null) return null;
      if (
        !result ||
        typeof result !== 'object' ||
        !('token' in result) ||
        typeof result.token !== 'string' ||
        !('bytes' in result) ||
        typeof result.bytes !== 'string'
      )
        throw Error('Invalid folder read receipt');
      return { bytes: result.bytes, token: result.token };
    },
    async replace(key, expected, bytes) {
      const result = await request('replace', { key, expected, bytes });
      if (
        !result ||
        typeof result !== 'object' ||
        !('token' in result) ||
        typeof result.token !== 'string' ||
        !('durability' in result) ||
        typeof result.durability !== 'string'
      ) {
        throw Object.assign(new Error('Incomplete folder replacement receipt'), {
          code: 'uncertain',
        });
      }
      return { token: result.token, durability: result.durability };
    },
  };
}
