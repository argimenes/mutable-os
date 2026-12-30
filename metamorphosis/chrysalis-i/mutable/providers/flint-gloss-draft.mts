/** Panel-scoped occurrence and authoring controls. No draft state belongs to DOM nodes.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is one revocable view.
 * [Placement](../../../ontology/glossary.md#term-placement) uses post-detachment positions. */
import type {
  IndependentBlockReference as Address,
  InstalledVocabulary,
  CompositionCommand,
} from '../../sdk.ts';
import { createViews } from '../../html.ts';
import { navigatorFor } from '@metamorphosis/chrysalis-i1/navigation';
import { installGlossView } from '../../extensions/edition.mts';
import { installFoundationViews } from '../../extensions/foundation-html.ts';
import { installContainerView, appendElement } from '../../extensions/container-html.ts';
import type { GlossComposition } from '../../extensions/gloss-composition.mts';

/** Keep a provisional field only until completed. The graph owns committed Type. */
export interface HeldGloss {
  /** Exact issuer survives withdrawal of every presentation. */ draft: GlossComposition;
  /** Incomplete user input survives Hide and failed validation. */ provisional?: string;
  /** A fresh draft may have the same revision as its predecessor during a close prompt. */ identity: string;
}
/** Lend an ordinary ordered occurrence. Rebuild the small choice list only
 * for structural publications. Typing observes history availability alone.
 * Return a prompt-scoped focus capture for this occurrence only. */
export function mountDraftContent(
  host: HTMLElement,
  registry: InstalledVocabulary,
  draft: GlossComposition,
  signal: AbortSignal,
  button: (parent: HTMLElement, label: string, run: () => void) => HTMLButtonElement,
) {
  const graph = draft.borrow(signal);
  const commands = appendElement('div', host);
  const chosen = appendElement('select', commands);
  chosen.setAttribute('aria-label', 'Selected Block');
  const members = new Map<string, Address>();
  const subscriptions = new Map<Address, () => void>();
  const selected = () => members.get(chosen.value)!;
  const children = (ref: Address) => graph.targets(ref, 'content');
  const structural = (ref: Address) => graph.type(ref) !== 'core/text@1';
  const dispatch = (command: CompositionCommand) => graph.dispatch(command, graph.revision);
  const action = (label: string, run: () => void) => button(commands, label, run);
  const body = appendElement('div', host);
  body.className = 'folio gloss-draft';
  body.setAttribute('role', 'region');
  body.setAttribute('aria-label', 'Content');
  const back = action('Undo', () => dispatch({ kind: 'undo' }));
  const forward = action('Redo', () => dispatch({ kind: 'redo' }));
  function history() {
    back.disabled = !graph.canUndo;
    forward.disabled = !graph.canRedo;
  }
  function select(id: string) {
    if (!members.has(id)) return;
    chosen.value = id;
    update();
  }
  /** Place after Text or at the selected host's end. Focus follows the new Text. */
  function insert(container: boolean) {
    const ref = selected(),
      inside = structural(ref),
      parent = inside ? ref : graph.parent(ref)!.parent;
    const list = children(parent);
    const id = crypto.randomUUID();
    dispatch({
      kind: 'insert',
      parent,
      index: inside ? list.length : list.indexOf(ref) + 1,
      block: container ? { id, type: 'core/container@1' } : { id, type: 'core/text@1', text: '' },
    });
    select(id);
    body.querySelector<HTMLElement>('[data-block="' + id + '"] .flow')?.focus();
  }
  const add = action('Insert Text', () => insert(false));
  action('Insert Container', () => insert(true));
  function shift(offset: number) {
    const child = selected(),
      parent = graph.parent(child)!.parent;
    dispatch({ kind: 'move', parent, child, index: children(parent).indexOf(child) + offset });
  }
  const earlier = action('Move earlier', () => shift(-1));
  const later = action('Move later', () => shift(1));
  const destination = appendElement('select', commands);
  destination.setAttribute('aria-label', 'Destination');
  const move = action('Move to Container', () => {
    const parent = members.get(destination.value)!;
    dispatch({ kind: 'move', child: selected(), parent, index: children(parent).length });
  });
  const remove = action('Remove', () => {
    const child = selected();
    const editor = structural(child) ? undefined : graph.editor(child);
    const summary = editor
      ? JSON.stringify(editor.read()) + ' (' + editor.marks().length + ' marks)'
      : 'empty Container';
    if (confirm('Remove ' + summary + '? Undo restores it.')) dispatch({ kind: 'remove', child });
  });
  /** Withhold root moves, non-leaf deletion and destinations below the selection. */
  function update() {
    const ref = selected(),
      parent = graph.parent(ref)?.parent;
    const peers = parent ? children(parent) : [],
      index = peers.indexOf(ref);
    earlier.disabled = index <= 0;
    later.disabled = index < 0 || index === peers.length - 1;
    remove.disabled = !parent || (structural(ref) && children(ref).length > 0);
    destination.replaceChildren();
    for (const option of chosen.options) {
      const candidate = members.get(option.value)!;
      if (candidate === parent || !structural(candidate)) continue;
      let ancestor: Address | undefined = candidate;
      while (ancestor && ancestor !== ref) ancestor = graph.parent(ancestor)?.parent;
      if (!ancestor) destination.add(new Option(option.text, candidate.id));
    }
    move.disabled = !parent || !destination.value;
  }
  /** Rebuild the panel's path labels after a change of ownership or order.
   * Release listeners of retired activations even if the same ID reappears. */
  function refresh() {
    const previous = chosen.value;
    members.clear();
    chosen.replaceChildren();
    function visit(ref: Address, path: string) {
      members.set(ref.id, ref);
      const label = ref === graph.root ? 'Gloss' : path + (structural(ref) ? ' Container' : ' Text');
      chosen.add(new Option(label, ref.id));
      if (!structural(ref)) return;
      if (!subscriptions.has(ref))
        subscriptions.set(
          ref,
          graph.subscribeStructure(ref, (event) => {
            if (event.phase !== 'release') refresh();
          }),
        );
      children(ref).forEach((child, i) => visit(child, (path ? path + '.' : '') + (i + 1)));
    }
    visit(graph.root, '');
    for (const [ref, off] of subscriptions)
      if (members.get(ref.id) !== ref) {
        off();
        subscriptions.delete(ref);
      }
    select(members.has(previous) ? previous : graph.root.id);
  }
  chosen.onchange = update;
  for (const event of ['focusin', 'click'])
    body.addEventListener(
      event,
      (e) => {
        const id = (e.target as HTMLElement).closest<HTMLElement>('[data-block]')?.dataset.block;
        if (id && chosen.value !== id) select(id);
      },
      { signal },
    );
  graph.subscribe(history);
  refresh();
  history();
  const views = createViews((tree, root) => navigatorFor(registry, tree, root));
  installFoundationViews(views, registry, {}, 'emphasis');
  installContainerView(views);
  installGlossView(views);
  const release = views.mountComposition(graph, graph.root, body);
  signal.addEventListener('abort', release, { once: true });
  /** Entry stays inside this mount. A removed Text cannot regain authority
   * through its ID after Undo. Empty content offers ordinary insertion. */
  function focusEntry() {
    if (signal.aborted || !body.isConnected) return;
    const first = body.querySelector<HTMLElement>('.flow[contenteditable="plaintext-only"]');
    const id = first?.closest<HTMLElement>('[data-block]')?.dataset.block;
    const ref = id && members.get(id);
    if (first?.isContentEditable && ref && !structural(ref)) first.focus();
    else add.focus();
  }
  focusEntry();

  /** Hold the browser's directed endpoints only while the discard question
   * is open. Offsets are native DOM offsets in those exact nodes, never
   * scalar gaps in another Text. No selection is fabricated for controls. */
  return function rememberDraftFocus() {
    const doc = host.ownerDocument;
    const target = doc.activeElement;
    if (!(target instanceof HTMLElement) || !host.contains(target)) return focusEntry;
    if (!body.contains(target) || !target.isContentEditable) {
      return () => {
        if (signal.aborted) return;
        if (host.contains(target) && target.isConnected && !target.matches(':disabled')) target.focus();
        if (doc.activeElement !== target) focusEntry();
      };
    }
    const id = target.closest<HTMLElement>('[data-block]')?.dataset.block;
    const address = id && members.get(id);
    const selection = doc.getSelection();
    if (!selection) return focusEntry;
    const { anchorNode: anchor, focusNode: head, anchorOffset, focusOffset } = selection;
    const revision = graph.revision;
    return () => {
      if (signal.aborted) return;
      if (
        !address ||
        members.get(address.id) !== address ||
        !body.contains(target) ||
        !target.isConnected ||
        !target.isContentEditable
      )
        return focusEntry();
      target.focus();
      if (
        doc.activeElement === target &&
        graph.revision === revision &&
        anchor &&
        head &&
        target.contains(anchor) &&
        target.contains(head)
      )
        selection.setBaseAndExtent(anchor, anchorOffset, head, focusOffset);
    };
  };
}
