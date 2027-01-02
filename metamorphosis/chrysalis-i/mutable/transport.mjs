/** Browser transport owns a single stream-backed Desktop credential. Storage closures
 * pin the root at creation, so changing the active Cabinet cannot redirect a Save.
 *
 * Glossary
 * [Binding](../../ontology/glossary.md#term-binding) — rooted destination of explicit persistence.
 * [Uncertain write](../../ontology/glossary.md#term-uncertain-write) — storage may have installed the file before its acknowledgement was lost.
 */
/** Open the Desktop's file session. Each storage adapter pins its root and namespace
 * for its lifetime, including a read-back after a lost reply. */
export async function connectDesktop() {
  const launch = location.hash.slice(1) || sessionStorage.getItem('mutable-launch');
  sessionStorage.setItem('mutable-launch', launch);
  const res = await fetch('/session', { method: 'POST', headers: { 'x-launch': launch } });
  if (!res.ok) throw Error(await res.text());
  const stream = res.body.getReader();
  let text = '';
  const decoder = new TextDecoder();
  while (!text.includes('\n')) {
    const part = await stream.read();
    if (part.done) throw Error('Desktop disconnected');
    text += decoder.decode(part.value, { stream: true });
  }
  const boundary = text.indexOf('\n');
  const session = text.slice(0, boundary).trim();
  text = text.slice(boundary + 1);
  const notices = new Set();
  const connection = new AbortController();
  /** Consume the host's ordered commit notices. The stream belongs to the
   * Desktop session and closes all borrowed Knowledge capabilities on loss. */
  async function readCommitNotices() {
    try {
      for (;;) {
        let end;
        while ((end = text.indexOf('\n')) !== -1) {
          const notice = JSON.parse(text.slice(0, end));
          text = text.slice(end + 1);
          for (const receive of notices) receive(notice);
        }
        const part = await stream.read();
        if (part.done) break;
        text += decoder.decode(part.value, { stream: true });
        if (text.length > 131072) throw Error('Knowledge notice stream overflow');
      }
    } finally {
      connection.abort();
      await stream.cancel().catch(() => {});
    }
  }
  void readCommitNotices().catch(() => {});
  function observeKnowledge(receive) {
    notices.add(receive);
    return () => notices.delete(receive);
  }
  /** Send a Cabinet request. Preserve a decoded refusal from the host. A broken
   * connection after a write starts leaves the binding responsible for verification. */
  async function call(op, body = {}, signal) {
    /* <site id="transport.send-cancellable-knowledge-read" contributes="assertion:GatewayKnowledgeReadCoalescence"/> */
    const request = {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'x-launch': launch, 'x-session': session },
      body: JSON.stringify({ ...body, op }),
    };
    const replacing = op === 'replace' || op === 'system-write';
    let response;
    let value;
    try {
      response = await fetch('/file', request);
      value = await response.json();
    } catch (cause) {
      // The host sends 403 before storage admission and 409 for a conditional conflict.
      // A 400 can also mean the file was installed and its acknowledgement failed.
      if (response?.status === 409)
        throw Object.assign(Error('Destination changed on disk', { cause }), { code: 'conflict' });
      if (['knowledge-write', 'knowledge-confirm-reference', 'knowledge-commit-claim', 'knowledge-write-relationship', 'knowledge-standoff-write', 'knowledge-inquiry-write'].includes(op) &&
          response?.status !== 403)
        throw Object.assign(Error('Knowledge acknowledgement lost. Retry the same unchanged operation.', { cause }), {
          code: 'uncertain',
        });
      if (op === 'identity-update' && Object.hasOwn(body, 'background') && response?.status !== 403)
        throw Object.assign(Error('Background acknowledgement unavailable', {cause}), {code:'uncertain'});
      if (op === 'identity-select' && response?.status !== 403)
        throw Object.assign(Error('Profile selection acknowledgement unavailable', { cause }), { code: 'uncertain' });
      if (replacing && response?.status !== 403)
        throw Object.assign(Error('Folder replacement acknowledgement unavailable', { cause }), {
          code: 'uncertain',
        });
      if (op === 'folio-publish' && response?.status !== 403)
        throw Object.assign(Error('Publication acknowledgement lost. Verify before retrying.'), {code:'uncertain'});
      if (op === 'save-as' && response?.status !== 403)
        throw Object.assign(Error('Save As acknowledgement unavailable. Verify the destination before retrying.', { cause }),
          { code: 'uncertain' });
      throw cause;
    }
    if (!response.ok)
      throw Object.assign(Error(value?.error ?? String(value)), { code: value?.code });
    return value;
  }
  /** Expose complete records from one Cabinet namespace. Its conditional writer accepts
   * only a receipt carrying the installed token and the provider's durability claim. */
  const storage = (root, system = false) => ({
    async read(key) {
      const record = await call(system ? 'system-read' : 'read', { root, key });
      if (record === null) return null;
      if (typeof record?.bytes !== 'string' || typeof record?.token !== 'string')
        throw Error('Incomplete folder read receipt');
      return record;
    },
    async replace(key, expected, bytes) {
      const receipt = await call(system ? 'system-write' : 'replace', { root, key, expected, bytes });
      /* <site id="transport.verify-replacement-receipt" contributes="assertion:ConditionalReplacementAcknowledgement"/> */
      if (typeof receipt?.token !== 'string' || typeof receipt?.durability !== 'string')
        throw Object.assign(Error('Incomplete folder replacement receipt'), { code: 'uncertain' });
      return receipt;
    },
  });
  addEventListener('pagehide', () => stream.cancel(), { once: true });
  return {
    call, storage, observeKnowledge, signal: connection.signal,
    /** Stream only an explicitly retained File. The caller can withdraw the
     * exact pending stage even if its response never reaches this session. */
    async stageBackground(interval, file, choice, signal) {
      const requestId = crypto.randomUUID();
      const discard = () => { void call('identity-discard-background',{requestId}).catch(() => {}); };
      signal.addEventListener('abort',discard,{once:true});
      const response = await fetch('/profile-background',{
        method:'POST', body:file, signal, headers:{
          'x-launch':launch,'x-session':session,'x-request':requestId,
          'x-profile':interval.profileId,'x-participation':interval.expectedParticipation,
          'x-kind':choice.kind,'x-fit':choice.fit,'x-name':encodeURIComponent(file.name),
        },
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Copy unavailable.');
      return result;
    },
    supportsCheckedDocumentSources: /** @type {const} */ (true),
  };
}
