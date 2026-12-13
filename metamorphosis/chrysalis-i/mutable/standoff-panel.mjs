/** Stock presentation for the shared Standoff Explorer controller.
 * It renders detached source and Graph observations and forwards gestures.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one presentation of an authored source.
 */
import { action, el, input } from './ui.mjs';

/** Render exact capture choices for overlapping marks in the stock view. */
function mountStandoffCaptureChoices(host, controller) {
  function render() {
    const choices = controller.hasMultipleCaptureChoices() ? controller.captureChoiceRows() : [];
    host.replaceChildren(...choices.map(choice => {
      const select = action(choice.label(), choice.select);
      select.disabled = !choice.enabled();
      return select;
    }));
  }
  const stop = controller.observe(render);
  render();
  return stop;
}

/** Mount the stock commands and keep the two editable fields mounted while
 * the draft changes. No control observes ordinary Ink input. */
export function mountStandoffPanel(host, controller) {
  const status = el('p');
  status.setAttribute('role', 'status');
  const choices = el('div'), source = el('section'), inverse = el('section'), results = el('section');
  const record = el('section'), draft = el('fieldset'), guidance = el('p'), candidates = el('div'), chosen = el('p');
  source.setAttribute('aria-label', 'Annotation source');
  inverse.setAttribute('aria-label', 'Find enrolled annotations');
  record.setAttribute('aria-label', 'Graph annotation and outgoing enrichments');
  results.setAttribute('aria-label', 'Enrolled annotation results');
  const term = input('Find Entity or Claim'), role = input('Enrichment role');
  term.oninput = () => controller.setTargetTerm(term.value);
  role.oninput = () => controller.setRole(role.value);
  const mode = el('select');
  mode.setAttribute('aria-label', 'Enrolled annotation query');
  for (const [key, title] of [['authored-target', 'Authored referent'], ['enrichment-target', 'Enrichment target']]) {
    const option = el('option', '', title);
    option.value = key;
    mode.append(option);
  }
  mode.onchange = () => controller.setInverseMode(mode.value);
  const inverseTarget = el('p');
  inverseTarget.setAttribute('role', 'status');
  const capture = action('Inspect selected Ink annotation', controller.capture);
  const enrol = action('Make available in Graph', controller.enrol);
  const query = action('Find enrolled annotations', controller.runInverse);
  const refresh = action('Refresh source observation', controller.refreshSource);
  const navigate = action('Navigate to exact current mark', controller.navigateSource);
  const create = action('Add enrichment', controller.newAssociation);
  const find = action('Find enrichment target', controller.searchTargets);
  const commit = action('Commit enrichment', controller.commit);
  const withdraw = action('Withdraw selected enrichment', controller.withdraw);
  const cancel = action('Cancel enrichment draft', controller.cancel);
  const recover = action('Recover unchanged Standoff request', controller.recover);
  inverse.append(inverseTarget, mode, query);
  draft.append(el('legend', '', 'Graph enrichment'), role, term, find, candidates, chosen, guidance, commit, withdraw, cancel, recover);
  host.append(el('h3', '', 'Standoff exploration'), status, capture, choices, source, enrol, inverse, results, record,
    refresh, navigate, create, draft);
  const stopChoices = mountStandoffCaptureChoices(choices, controller);
  function render() {
    status.textContent = controller.panelStatus();
    capture.disabled = !controller.canCapture();
    enrol.disabled = !controller.canEnrol();
    refresh.disabled = !controller.canRefresh();
    navigate.disabled = !controller.canNavigate();
    create.disabled = !controller.canAdd();
    query.disabled = !controller.canRunInverse();
    const observation = controller.source();
    source.replaceChildren();
    if (observation) {
      source.append(
        el('p', '', observation.status + ' · ' + observation.observation),
        el('p', '', observation.document + ' · ' + observation.property));
      if (observation.excerpt) source.append(el('p', '', 'Excerpt at capture: ' + observation.excerpt));
      if (observation.authoredTarget) source.append(action('Open authored referent ' + observation.authoredTarget.label,
        () => controller.openKnowledge(observation.authoredTarget.target)));
    }
    const criteria = controller.inverseQuery();
    mode.value = criteria.mode;
    inverseTarget.textContent = (criteria.target?.label ?? 'Choose an inspected Entity or Claim as the starting record')
      + (criteria.status ? ' · ' + criteria.status : '');
    const page = controller.page();
    results.replaceChildren(...page.rows.map(row => action(row.label + ' · ' + row.status,
      () => controller.inspectMark(row.target))));
    if (page.hasPrevious) results.append(action('Previous enrolled page', controller.previousPage));
    if (page.hasNext) results.append(action('Next enrolled page', controller.nextPage));
    const graph = controller.record();
    record.replaceChildren();
    if (graph) {
      record.append(el('p', '', 'Graph annotation ' + graph.target.id));
      for (const relation of graph.associations) {
        const row = el('div', '', relation.role + ' · outgoing · ');
        row.append(action(relation.target.label, () => controller.openKnowledge(relation.target.target)));
        if (relation.canEdit) row.append(action('Edit enrichment ' + relation.id, () => controller.editAssociation(relation.id)));
        record.append(row);
      }
      if (!graph.associationsComplete) record.append(el('p', '', 'First 32 outgoing enrichments displayed.'));
    }
    const edit = controller.draft();
    draft.hidden = !controller.hasDraft();
    if (role.value !== edit.role) role.value = edit.role;
    if (term.value !== edit.term) term.value = edit.term;
    term.disabled = role.disabled = !edit.editable;
    find.disabled = !edit.canSearch;
    commit.disabled = !controller.canCommit();
    withdraw.disabled = !controller.canWithdraw();
    cancel.disabled = !edit.canCancel;
    recover.hidden = !controller.canRecover();
    chosen.textContent = edit.selected ? 'Selected ' + edit.selected.label : '';
    guidance.textContent = edit.status;
    candidates.replaceChildren(...edit.candidates.map(candidate =>
      action(candidate.label + ' · ' + candidate.target.family, () => controller.selectTarget(candidate.target))));
  }
  const stop = controller.observe(render);
  render();
  return () => { stop(); stopChoices(); };
}
