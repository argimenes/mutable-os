/** Small DOM controls shared by independently mounted application panels.
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted presentation.
 */
/** Create the requested standard DOM element with an optional CSS class and label.
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {string} [cls]
 * @param {string} [text]
 * @returns {HTMLElementTagNameMap[K]}
 */
export function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
export function action(label, run, cls = '') {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', () => Promise.resolve().then(run).catch(report));
  return b;
}
export function report(error) {
  const n = document.querySelector('#notice');
  if (n) n.textContent = error?.message ?? String(error);
}
export function input(label, value = '') {
  const n = el('input');
  n.setAttribute('aria-label', label);
  n.placeholder = label;
  n.value = value;
  return n;
}
/** Observe commits for this panel. Checked ports automatically retire their
 * registrations with the borrow. Direct readers may still need explicit withdrawal. */
export function observeKnowledgeCommits(reader, receive, panel) {
  const lifetime = reader.lifetime;
  const stop = reader.observe(receive, panel);
  // An admitted provider may synchronously retire the caller before
  // returning a withdrawal. If its own borrow retired, it already withdrew.
  function withdraw() {
    if (lifetime?.aborted) return;
    try { stop(); }
    catch (error) { if (error?.name !== 'AbortError') throw error; }
  }
  if (panel.aborted) withdraw();
  else panel.addEventListener('abort', withdraw, { once: true });
}
/** Give each instrument a separate store diagnostic. Only explicit refresh
 * and initial presentation ask the pinned Knowledge acquisition for state. */
export function mountKnowledgeAvailability(panel, knowledge, signal) {
  if (!knowledge.availability) return;
  const status = el('small');
  status.setAttribute('role', 'status');
  const describe = {
    'no-cabinet': 'No Cabinet selected. Open a Cabinet and reopen this instrument.',
    'not-established': 'Cabinet Knowledge has not been established.',
    empty: 'Cabinet Knowledge is empty.',
    populated: 'Cabinet Knowledge is available.',
    unavailable: 'Cabinet Knowledge unavailable.',
  };
  const refresh = async () => {
    if (signal.aborted) return;
    const update = await knowledge.availability(signal);
    if (!signal.aborted) status.textContent = [describe[update.status], update.message].filter(Boolean).join(' ');
  };
  panel.append(status, action('Check Knowledge availability', refresh));
  refresh().catch(error => { if (!signal.aborted) status.textContent = error.message; });
  return refresh;
}
/** Cancel pending lookup on query replacement or panel close. Late results never
 * replace newer choices even when an underlying provider ignores cancellation. */
export function latestQuery(lifetime) {
  let current;
  lifetime.addEventListener('abort', () => current?.abort(), { once: true });
  return async (query, show) => {
    current?.abort();
    const request = new AbortController();
    current = request;
    if (lifetime.aborted) return;
    try {
      const value = await query(request.signal);
      if (!request.signal.aborted) show(value);
    } catch (error) {
      if (!request.signal.aborted) report(error);
    }
  };
}
