/** Mount actions for one published lookup row inside the interaction panel that owns it.
 *
 * Glossary
 * [Candidate](../../ontology/glossary.md#term-candidate) — A row published under a particular lookup request.
 * [Captured invocation](../../ontology/glossary.md#term-invocation) — Authority checked against the originating target when the action is invoked.
 * [Tool scope](../../ontology/glossary.md#term-tool-scope) — The parent panel’s temporary keyboard routing scope.
 */

/**
 * @typedef {object} LookupMenuHost
 * @property {HTMLElement} element Parent dialog that contains the nested menu.
 * @property {HTMLInputElement} field Query field that regains focus if the nested menu still owns it.
 * @property {object} scope Parent mode's input scope. Its closure also unwinds the nested frame.
 * @property {object} gateway Existing input gateway through which the nested frame receives its gestures.
 * @property {(message: string) => void} report Show an action failure in the parent panel.
 */

/**
 * @typedef {object} CapturedLookupResult
 * @property {object} invocation Captured source and revision used to discover and execute actions for this row.
 * @property {AbortSignal} lifetime Expires on a new query, provider withdrawal or parent closure.
 * @property {string} type Annotation type offered by the selected row.
 */

/** Open the captured row’s action menu in the parent input scope. Expiry immediately withdraws
 * the menu, disables retained buttons and resumes the parent. Restore focus only when it was
 * still inside this menu. A closing parent handles its own focus destination.
 * @param {LookupMenuHost} host
 * @param {CapturedLookupResult} result
 */
export function openLookupResultMenu(host, result) {
  if (result.lifetime.aborted) return;
  const commands = result.invocation.discover({ modality: 'tool-menu' });
  if (result.lifetime.aborted) return;
  const document = host.element.ownerDocument;
  const section = document.createElement('div');
  section.setAttribute('role', 'menu');
  const menu = { accept: () => section.querySelector('button:not(:disabled)')?.click() };
  const expireMenu = () => menu.close('result expired');
  const events = new document.defaultView.AbortController();
  menu.close = host.gateway.enter(host.scope, 'result-menu', menu, (reason) => {
    const heldFocus = section.contains(document.activeElement);
    result.lifetime.removeEventListener('abort', expireMenu);
    events.abort();
    section.remove();
    if (heldFocus && reason !== 'parent closed' && host.field.isConnected) host.field.focus();
  });
  result.lifetime.addEventListener('abort', expireMenu, { once: true });
  for (const command of commands) {
    const button = document.createElement('button');
    button.textContent = command.title;
    button.disabled = command.status !== 'available';
    button.addEventListener('click', () => {
      try {
        result.invocation.invoke(command.key, { type: result.type }, undefined, result.lifetime);
      } catch (error) {
        host.report(error.message);
      }
      menu.close();
    }, { signal: events.signal });
    section.append(button);
  }
  host.element.append(section);
  section.querySelector('button')?.focus();
}
