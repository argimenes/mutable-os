/** One private ELW review session. Only explicit confirmation lends chosen
 * ranges back to the existing Entity consent path.
 * Glossary. [Entity](../../../ontology/glossary.md#concept-entity) is the
 * nominee. [Text gaps](../../../ontology/glossary.md#term-text-gap) address
 * one exact Block during the captured revision. */
import { entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { el } from '../ui.mjs';
import type { KnowledgeTarget } from '../knowledge-contracts.mts';
import { exclusion, hasOverlap, type MentionReview, type MentionHit } from './flint-reviewed-mentions.mts';

type Results = Awaited<ReturnType<MentionReview['find']>>;

/** Select all spans every verified page. An excluded original stays excluded.
 * Undefined signifies missing authority, incomplete coverage or ambiguous overlap. */
export function bulkChoices(results: Results, original: MentionHit, includeOriginal: boolean, target?: KnowledgeTarget) {
  if (results.unreadable || !target) return;
  const eligible = results.rows.filter(hit => !exclusion(hit, target));
  if (includeOriginal && !exclusion(original, target)) eligible.unshift(original);
  if (original.spatialExclusion || !hasOverlap(eligible)) return eligible;
}

interface ReviewHost {
  /** Editor port for this exact selection only. */
  source: MentionReview;
  /** Closing the ELW also withdraws this child. */
  signal: AbortSignal;
  /** Original wording, independent from Entity lookup. */
  wording: string;
  /** Qualified Entity at explicit entry. */
  target: KnowledgeTarget;
  /** Human-readable nominee at entry. */
  label: string;
  /** Invalidate a waiting confirmation synchronously. */
  changed(): void;
  /** Return to ordinary single-passage actions. */
  back(): void;
  /** Validate current Entity observation before synchronous source admission. */
  confirm(write: (target: KnowledgeTarget) => void, count: number): Promise<void>;
}

/** Mount a detached pane and persistent actions in the current ELW. This session
 * retains one result generation, exact checks and at most one reviewed preview. */
/* <site id="scry.review-independent-mentions" contributes="assertion:ScryQuerySelectionIndependence assertion:FaithfulReferenceAuthorship"/> */
export function mountMentionReview(host: ReviewHost) {
  const { source, signal } = host;
  const { original } = source;
  const pane = el('section', 'scry-mentions');
  pane.setAttribute('aria-label', 'Review other mentions');
  const footer = el('div', 'scry-actions scry-review-actions');
  const nominee = el('strong', 'scry-nominee');
  const context = el('p', 'scry-context');
  const status = el('p', 'scry-coverage');
  status.setAttribute('role', 'status');
  const text = el('input');
  text.setAttribute('aria-label', 'Mention text');
  text.value = host.wording;
  const scope = el('select');
  scope.setAttribute('aria-label', 'Mention scope');
  source.scopes.forEach(label => scope.append(el('option', '', label)));
  scope.selectedIndex = source.initial;
  const pinned = el('div', 'scry-original');
  const rows = el('div', 'scry-mention-rows');
  const pageSize = 20;
  let page = 0;
  let target: KnowledgeTarget | undefined = host.target;
  let label = host.label;
  let results: Results | undefined;
  let request: AbortController | undefined;
  let busy = false;
  let closed = false;
  let revealed: MentionHit | undefined;
  let release: (() => void) | undefined;
  let checked = new Set<MentionHit>(exclusion(original, target) ? [] : [original]);
  let bulk: MentionHit[] | undefined;
  let state = 'Find other occurrences in the live text.';
  // Counts nominee changes, withdrawal and spatial suppression changes since entry.
  // A pending first Find cannot grant checks to a later return to the same name.
  let nominationVersion = 0;

  function action(caption: string, run: () => void) {
    const button = el('button', '', caption);
    button.type = 'button';
    button.onclick = () => { if (!closed && !signal.aborted) run(); };
    return button;
  }
  function toggle(caption: string, on: boolean, change: () => void) {
    const label = el('label');
    const input = el('input');
    input.type = 'checkbox';
    input.checked = on;
    input.onchange = change;
    label.append(input, caption);
    return { label, input };
  }
  const whole = toggle('Whole words', true, invalidate);
  const sensitive = toggle('Match case', false, invalidate);
  const highlight = toggle('Show highlight', true, () => reveal(revealed));
  const find = action('Find', () => void search(false));
  const initial = action('Find & select all eligible', () => void search(true));
  const all = action('Select all eligible', () => {
    if (bulk) { host.changed(); checked = new Set(bulk); render(); }
  });
  const none = action('Select none', () => { host.changed(); checked.clear(); updateBulk(); render(); });
  const previous = action('Previous mentions', () => showPage(page - 1));
  const next = action('Next mentions', () => showPage(page + 1));
  const number = el('span');
  const warning = el('span', 'scry-coverage');
  const submit = action('', async () => {
    if (busy || !target || !checked.size || !results) return;
    // Freeze object membership as well as cardinality. Equal-sized swaps
    // during the target check convey no consent for the new locations.
    const selection = [...checked];
    const generation = results;
    const nominated = target;
    busy = true;
    // Keep focus inside the hosted ELW so dismissal restores the directed selection.
    if (submit === submit.ownerDocument.activeElement) back.focus({ preventScroll: true });
    submit.disabled = true;
    try {
      await host.confirm(entity => {
        if (closed || results !== generation || target !== nominated || checked.size !== selection.length ||
            selection.some(hit => !checked.has(hit)) || entityReferenceKey(entity) !== entityReferenceKey(nominated))
          throw Error('Review choices changed. Confirm the current selection.');
        source.link(selection,entity,signal);
      }, selection.length);
    }
    finally { busy = false; if (!closed) render(); }
  });
  submit.className = 'scry-confirm';
  const back = action('Back to single Link', host.back);
  const options = el('div', 'scry-actions');
  options.append(scope, whole.label, sensitive.label, find, initial);
  const choices = el('div', 'scry-actions');
  choices.append(all, none, highlight.label);
  const pages = el('div', 'scry-actions');
  pages.append(previous, number, next);
  const field = el('label', 'scry-field', 'Mention text');
  field.append(text);
  pane.append(field, options, status, choices, pinned, rows, pages);
  footer.append(warning, back, submit);
  text.oninput = scope.onchange = invalidate;
  text.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing && !event.repeat && event.keyCode !== 229) {
      event.preventDefault();
      find.click();
    }
  };

  /** Release this review's highlight alone. Avoid scrolling a virtualised source
   * out of its lifetime. An excerpt remains available without mounted geometry. */
  function reveal(hit?: MentionHit) {
    release?.();
    release = undefined;
    revealed = hit;
    context.replaceChildren();
    if (!hit) return;
    const { before, wording, after } = source.excerpt(hit);
    context.append(location(hit), ' · ', before, el('mark', '', wording), after);
    if (highlight.input.checked) {
      try { release = source.preview(hit); } catch { /* No safe mounted preview. */ }
      if (!release) context.append(' · Excerpt only to keep the original view in place.');
    }
  }
  function location(hit: MentionHit) {
    return (hit === original ? 'Original · ' : '') + hit.block + ' · ' + hit.start + '–' + hit.end;
  }

  /** A filter change discards the generation immediately, preserving only the
   * original's explicit state. An in-flight select-all cannot survive re-nomination. */
  function invalidate() {
    host.changed();
    request?.abort();
    request = undefined;
    results = bulk = undefined;
    checked = new Set(checked.has(original) ? [original] : []);
    page = 0;
    rows.scrollTop = 0;
    state = 'Find other occurrences in the live text.';
    reveal();
    render();
  }
  function updateBulk() {
    bulk = results && bulkChoices(results, original, checked.has(original), target);
  }
  async function search(select: boolean) {
    invalidate();
    if (!text.value) return;
    initial.hidden = true;
    const version = nominationVersion;
    const current = request = new AbortController();
    state = 'Searching…';
    render();
    try {
      const found = await source.find({ literal: text.value, scope: scope.selectedIndex,
        whole: whole.input.checked, sensitive: sensitive.input.checked }, current.signal);
      if (current.signal.aborted) return;
      results = found;
      updateBulk();
      if (select && version === nominationVersion && bulk) checked = new Set(bulk);
    } catch (error) {
      if (current.signal.aborted) return;
      results = undefined;
      state = 'Find failed. ' + String(error instanceof Error ? error.message : error);
    }
    render();
  }
  function showPage(index: number) {
    page = index;
    reveal();
    render();
    rows.scrollTop = 0;
    rows.querySelector('button')?.focus();
  }

  /** Each visible row needs at most one pass over the selection. Never copy
   * the whole set or compare all pairs to render a page. */
  function overlapsChecked(hit: MentionHit) {
    // Folio permits overlap, even within the confirmed set. Keep Flint's
    // earlier exclusion for its continuous Edition policy.
    if (hit.spatialExclusion || checked.has(hit)) return false;
    for (const other of checked)
      if (other.block === hit.block && hit.start < other.end && other.start < hit.end) return true;
    return false;
  }

  /** Only the 20 visible additions and pinned original borrow context. Checks
   * use object identity from the Find generation, independent of DOM recycling. */
  function card(hit: MentionHit) {
    const row = el('div', 'scry-mention');
    const reason = exclusion(hit, target) || (overlapsChecked(hit) ? 'Overlaps a checked mention' : '');
    const { before, wording, after } = source.excerpt(hit);
    const choice = toggle('', checked.has(hit), () => {
      host.changed();
      if (choice.input.checked) checked.add(hit);
      else checked.delete(hit);
      if (hit === original) updateBulk();
      const offset = rows.scrollTop;
      render();
      rows.scrollTop = offset;
      pane.querySelectorAll<HTMLInputElement>('.scry-mention input')[visible.indexOf(hit)]?.focus({ preventScroll: true });
    });
    choice.input.disabled = !!reason;
    choice.input.setAttribute('aria-label', location(hit) + ' · ' + wording);
    const summary = el('small', '', location(hit) + (reason ? ' · ' + reason : ''));
    summary.id = 'mention-' + crypto.randomUUID();
    choice.input.setAttribute('aria-describedby', summary.id);
    const excerpt = el('span');
    excerpt.append(before, el('mark', '', wording), after);
    choice.label.append(excerpt);
    row.append(summary, choice.label, action('Reveal', () => reveal(hit)));
    return row;
  }
  let visible: MentionHit[] = [];
  function render() {
    const count = results?.rows.length ?? 0;
    const partial = !!results?.unreadable;
    const conflict = results && !partial && target && !bulk;
    nominee.textContent = target ? label + ' · ' + target.id : 'Choose an Entity to review eligibility.';
    status.textContent = scope.value + ' · ' + (results
      ? (partial ? 'Partial · ' + results.unreadable + ' unreadable Blocks. Check individually.' : 'Complete') +
        ' · ' + results.visited + ' text Blocks · ' + count + ' additional matches · ' +
        results.skipped + ' non-text or external leaves excluded.' + (conflict ? ' Overlapping choices. Choose individually.' : '')
      : state);
    find.disabled = !text.value;
    initial.disabled = !target || !text.value;
    all.disabled = !bulk?.length;
    none.disabled = !checked.size;
    previous.disabled = page === 0;
    next.disabled = (page + 1) * pageSize >= count;
    pages.hidden = count <= pageSize;
    number.textContent = (page + 1) + ' / ' + Math.ceil(count / pageSize);
    visible = [original, ...(results?.rows.slice(page * pageSize, (page + 1) * pageSize) ?? [])];
    pinned.replaceChildren(card(original));
    rows.replaceChildren(...visible.slice(1).map(card));
    submit.disabled = busy || !target || !results || !checked.size;
    submit.textContent = 'Link ' + checked.size + ' mentions to ' + (target ? label : '…');
    warning.textContent = partial ? 'Partial coverage · individual choices only' : '';
  }
  function close() {
    closed = true;
    signal.removeEventListener('abort', close);
    request?.abort();
    reveal();
    for (const node of [pane, footer, nominee, context]) node.remove();
  }
  signal.addEventListener('abort', close, { once: true });
  render();
  return { pane, nominee, context, footer, close, text, back,
    /** A policy change cannot extend a pending select-all or carry checks
     * forward. Reuse the current literal results with fresh exclusions. */
    policyChanged() {
      nominationVersion++;
      checked.clear();
      reveal();
      updateBulk();
      render();
    },
    nominate(next: KnowledgeTarget | undefined, name: string) {
      if (entityReferenceKey(next) === entityReferenceKey(target) && name === label) return;
      if (entityReferenceKey(next) !== entityReferenceKey(target)) {
        nominationVersion++;
        checked.clear();
        reveal();
      }
      target = next;
      label = name;
      updateBulk();
      render();
    },
  };
}
