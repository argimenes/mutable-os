/** Local type suggestions for one explicit panel. No ontology lookup or
 * Document edit is performed by this field.
 *
 * Glossary. A [Block Property](../../../ontology/glossary.md#term-block-property)
 * holds the optional authored spelling on a single root. */
import type { Resource } from '../../application/resource-contracts.mts';
import { gloss } from '../../extensions/gloss.mts';

/** Read exact committed local spellings once, including unattached roots.
 * A match offers only a spelling. Deliberate selection changes this field alone. */
export function mountGlossType(host: HTMLElement, lease: Resource | undefined, initial = '') {
  const doc = host.ownerDocument;
  const spellings = new Set<string>();
  if (lease && !lease.closed) for (const root of lease.targets(lease.root, gloss.role))
    for (const descriptor of lease.blockProperties(root))
      if (descriptor.type === gloss.type) spellings.add(String(descriptor.value));
  const label = doc.createElement('label');
  label.textContent = 'Gloss Type (optional)';
  // Retain line breaks in an existing authored string. A single-line input
  // strips them even when the author never changes the value.
  const input = doc.createElement('textarea');
  input.rows = 1;
  input.placeholder = 'Enter a type or leave blank';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-label', label.textContent);
  input.setAttribute('aria-autocomplete', 'list');
  const list = doc.createElement('div');
  list.id = 'gloss-types-' + crypto.randomUUID();
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Local Gloss types');
  input.setAttribute('aria-controls', list.id);
  label.append(input);
  host.append(label, list);
  let cursor = -1,
    composing = false;
  let matches: string[] = [];
  function hide() {
    cursor = -1;
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  function choose(value: string) {
    input.value = value;
    input.focus();
    hide();
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function filter() {
    hide();
    const prefix = input.value.toLowerCase();
    matches = [...spellings].filter((name) => name.toLowerCase().startsWith(prefix));
    list.replaceChildren();
    for (const [index, spelling] of matches.entries()) {
      const item = doc.createElement('div');
      item.id = list.id + '-' + index;
      item.textContent = spelling;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', 'false');
      item.onpointerdown = (e) => e.preventDefault();
      item.onclick = () => {
        if (!composing) choose(spelling);
      };
      list.append(item);
    }
    list.hidden = !matches.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
  }
  input.value = initial;
  hide();
  input.onfocus = filter;
  input.onblur = hide;
  input.oninput = () => {
    if (!composing) filter();
  };
  input.addEventListener('compositionstart', () => {
    composing = true;
    hide();
  });
  input.addEventListener('compositionend', () => {
    composing = false;
    filter();
  });
  input.onkeydown = (e) => {
    if (composing || e.isComposing || e.keyCode === 229 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey)
      return;
    if (e.key === 'Escape' && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      hide();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (cursor >= 0) choose(matches[cursor]);
      else hide();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (list.hidden) filter();
    if (!matches.length) return;
    e.preventDefault();
    e.stopPropagation();
    if (cursor >= 0) list.children[cursor].setAttribute('aria-selected', 'false');
    cursor =
      e.key === 'ArrowDown' ? (cursor + 1) % matches.length : cursor <= 0 ? matches.length - 1 : cursor - 1;
    const item = list.children[cursor];
    item.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', item.id);
    item.scrollIntoView({ block: 'nearest' });
  };
  return input;
}
