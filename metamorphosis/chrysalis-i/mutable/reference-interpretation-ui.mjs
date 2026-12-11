/** LER's local proposal and evidence state for one mounted Document.
 * Scry supplies a candidate. The reconciler capability supplies commitment.
 *
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) — one authored annotation.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — the presentation whose revision qualifies a proposal.
 */
import { action, el, latestQuery } from './ui.mjs';
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';

/** Match a live Property to a server-read saved Property. Coordinates are
 * half-open scalar gaps in each named Block. Point anchors carry affinity. */
function selectorKey({ order, segments }, lexical) {
  return JSON.stringify([lexical, order, ...segments.map(({ block, anchor }) =>
    anchor.kind === 'range' ? [block, anchor.start, anchor.end] : [block, anchor.at, anchor.affinity])]);
}

function describeEvidence(row) {
  return row.evidence.map(item => item.kind === 'confirmation'
    ? 'Confirmed interpretation · Actor ' + item.actor + ' · ' + item.at + ' · ' + item.id
    : 'Verified historical import · ' + item.snapshot + ' · source SHA-256 ' + item.archiveHash).join(' | ');
}

/** Bind an evidence lookup and optional independent confirmation to this LER
 * borrow. The refresh path reads a single saved file on explicit inspection,
 * and no editor event performs filesystem or Knowledge I/O through this port. */
export function mountReferenceInterpretations(panel, view, knowledge, signal, options) {
  const { chooseCandidate, declaredActor, changed } = options;
  const available = options.knowledgeLifetime ? AbortSignal.any([signal, options.knowledgeLifetime]) : signal;
  const status = el('small', 'mention-diagnostic');
  status.hidden = true;
  const announcement = el('p');
  announcement.setAttribute('role', 'status');
  announcement.hidden = true;
  const proposal = el('section', 'mention-proposal');
  proposal.hidden = true;
  panel.append(status, announcement, proposal);
  const lookup = latestQuery(available);
  let bySelector = new Map();
  let displayedLexicals = new Set();
  let active;
  let binding;

  function refresh() {
    if (available.aborted) return;
    binding = view.savedReferenceSource?.();
    if (!binding || !knowledge.historicalReferences) return;
    lookup(async scope => {
      try { return { values: await knowledge.historicalReferences(binding, scope) }; }
      catch (error) { return { error }; }
    }, ({ values, error }) => {
      const affected = displayedLexicals;
      displayedLexicals = new Set();
      bySelector = new Map();
      if (error) {
        status.textContent = 'Historical reference evidence unavailable. ' + error.message;
        status.hidden = false;
        changed(affected);
        return;
      }
      status.hidden = true;
      for (const row of values) {
        const key = selectorKey(row.selector, row.source.lexical);
        // Equal saved selectors are ambiguous. No runtime handle may choose one.
        bySelector.set(key, bySelector.has(key) ? null : row);
        displayedLexicals.add(row.source.lexical);
        affected.add(row.source.lexical);
      }
      changed(affected);
    });
  }

  function getProperty(handle) {
    const current = view.historicalProperty?.(handle);
    if (!current) return;
    const key = selectorKey(current, current.lexical);
    const record = bySelector.get(key);
    if (record === null) return { status: 'ambiguous', evidence: [] };
    return record;
  }

  function summarise(properties) {
    const rows = [...properties.keys()].map(getProperty);
    if (!rows.some(Boolean)) return;
    const targets = new Set(rows.map(row => row?.record?.id ?? ''));
    if (rows.some(row => row?.status === 'ambiguous') || targets.size > 1)
      return { status: 'ambiguous' };
    const first = rows.find(Boolean);
    const status = rows.every(row => row?.status === first.status) ? first.status : 'ambiguous';
    return { status, record: first.record };
  }

  function retireProposal() {
    active?.controller.abort();
    active = undefined;
    proposal.hidden = true;
    proposal.replaceChildren();
  }

  /** Show one captured source Property and offer a distinct Scry search. An
   * equivalent retry reuses the exact target, source and operation identity. */
  /* <site id="ler.propose-reference-interpretation" contributes="assertion:AttributedReferenceReconciliation"/> */
  function propose(handle, row, segments) {
    if (active?.busy || active?.attempt) throw Error('Resolve the current interpretation attempt first.');
    const current = view.historicalProperty?.(handle);
    if (!current?.saved || !row.source) throw Error('Open the unchanged saved source before confirming an interpretation.');
    retireProposal();
    announcement.hidden = true;
    const controller = new AbortController();
    const scope = AbortSignal.any([controller.signal, available]);
    const openedBinding = { ...binding, token: row.source.fingerprint };
    const state = { controller, candidate: undefined, attempt: undefined, busy: false };
    active = state;
    const original = row.source;
    const excerpt = view.rows(segments).map(segment => segment.text).join(' … ');
    const target = el('p');
    const message = el('p');
    message.setAttribute('role', 'status');
    let actor, origin;
    const choose = action('Find candidate in Scry', () => chooseCandidate({
      signal: scope,
      label: original.lexical,
      choose(record) {
        scope.throwIfAborted();
        if (!isCabinetKnowledgeTarget(record.target, 'entities') || !Number.isSafeInteger(record.revision)) return;
        state.candidate = record;
        actor = declaredActor?.();
        origin = knowledge.captureOrigin?.();
        target.textContent = 'Associate this Property with ' + record.name + ' · ' + record.id +
          (actor ? ' · Locally declared Actor ' + actor.name + ' · ' + actor.id : ' · Select a Profile and choose the candidate again.');
        confirm.disabled = !actor;
      },
    }));
    const cancel = action('Dismiss interpretation', () => retireProposal());
    const confirm = action('Confirm interpretation', async () => {
      scope.throwIfAborted();
      if (state.busy || !state.candidate || !actor) return;
      if (!state.attempt) {
        const now = view.historicalProperty?.(handle);
        if (!now?.saved || now.revision !== current.revision || getProperty(handle)?.source?.property !== original.property)
          throw Error('Source reference changed. Dismiss and inspect the saved Property again.');
        if (knowledge.captureOrigin?.() !== origin) throw Error('Profile changed. Choose the candidate again.');
        state.attempt = {
          operationId: crypto.randomUUID(), source: original, target: state.candidate.target, expected: state.candidate.revision,
        };
      }
      state.busy = true;
      choose.disabled = cancel.disabled = confirm.disabled = true;
      try {
        const saved = await knowledge.confirmReference(openedBinding, state.attempt, origin);
        if (scope.aborted) return;
        retireProposal();
        refresh();
        announcement.textContent = 'Interpretation recorded in Cabinet Knowledge · ' + saved.guid;
        announcement.hidden = false;
      } catch (error) {
        if (scope.aborted) return;
        message.textContent = error.message;
        if (error.code !== 'uncertain') {
          state.attempt = undefined;
          cancel.disabled = choose.disabled = false;
        }
        confirm.textContent = state.attempt ? 'Retry the same interpretation' : 'Confirm interpretation';
        confirm.disabled = false;
      } finally { state.busy = false; }
    });
    confirm.disabled = true;
    proposal.append(
      el('strong', '', 'Reconcile one historical Property'),
      el('p', '', openedBinding.key + ' · ' + original.property),
      el('p', '', 'Original identifier ' + original.lexical), el('blockquote', '', excerpt),
      el('p', '', 'Confirmation records an interpretation in Cabinet Knowledge and preserves the saved Document.'),
      choose, target, confirm, cancel, message,
    );
    proposal.hidden = false;
    choose.focus({ preventScroll: true });
  }

  function addPropertyEvidence(container, properties) {
    container.replaceChildren();
    for (const [handle, segments] of properties) {
      const row = getProperty(handle);
      if (!row) continue;
      const evidence = describeEvidence(row);
      if (evidence) container.append(el('small', 'mention-diagnostic', [row.record?.name, evidence].filter(Boolean).join(' · ')));
      if (chooseCandidate && knowledge.confirmReference && row.source && !row.evidence.some(item => item.kind === 'confirmation') &&
          ['unqualified', 'missing', 'retired', 'ambiguous'].includes(row.status))
        container.append(action('Reconcile this reference', () => propose(handle, row, segments)));
    }
  }

  available.addEventListener('abort', () => {
    bySelector.clear();
    displayedLexicals.clear();
    retireProposal();
  }, { once: true });
  return { refresh, summarise, addPropertyEvidence };
}
