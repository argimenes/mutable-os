/** Browser transport owns a single stream-backed Desktop credential. Storage closures
 * pin the root at creation, so changing the active Cabinet cannot redirect a Save.
 *
 * Glossary
 * [Binding](../../ontology/glossary.md#term-binding) — rooted destination of explicit persistence.
 */
export async function connectDesktop() {
  const launch = location.hash.slice(1) || sessionStorage.getItem('mutable-launch');
  sessionStorage.setItem('mutable-launch', launch);
  const res = await fetch('/session', { method: 'POST', headers: { 'x-launch': launch } });
  if (!res.ok) throw Error(await res.text());
  const stream = res.body.getReader();
  let text = '';
  while (!text.includes('\n')) {
    const part = await stream.read();
    if (part.done) throw Error('Desktop disconnected');
    text += new TextDecoder().decode(part.value);
  }
  const session = text.trim();
  async function call(op, body = {}) {
    const res = await fetch('/file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-launch': launch, 'x-session': session },
      body: JSON.stringify({ op, ...body }),
    });
    const value = await res.json();
    if (!res.ok) throw Object.assign(Error(value.error ?? String(value)), { code: value.code });
    return value;
  }
  const storage = (root, system = false) => ({
    read: (key) => call(system ? 'system-read' : 'read', { root, key }),
    replace: (key, expected, bytes) =>
      call(system ? 'system-write' : 'replace', { root, key, expected, bytes }),
  });
  addEventListener('pagehide', () => stream.cancel(), { once: true });
  return { call, storage };
}
