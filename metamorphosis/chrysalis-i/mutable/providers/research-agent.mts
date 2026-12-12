/** Mount the registered Research Application and its admitted edition source.
 * Glossary. [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal)
 * is an uncommitted suggestion with its own origin.
 */
import type { ApplicationContext, ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import { editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import { action, el } from '../ui.mjs';
import type { AgentExecution } from '../agents-gateway.mts';
import { instrumentPanel } from './instruments.mts';
import type { AgentProposalExtension } from './agent-proposal-schemas.mts';
import { createResearchReviewController, type ResearchView, type ReviewerParticipation } from './research-review-controller.mts';

/** Mount one trusted view over detached state, returning its presentation cleanup. */
export type ResearchPresenter = (mount: HTMLElement, view: ResearchView) => () => void;

/** Present the legacy picker and approval actions with the original launch
 * and selection gestures. The shared controller supplies all native effects. */
function mountLegacyResearchView(mount: HTMLElement, view: ResearchView) {
  const picker = el('select');
  picker.setAttribute('aria-label', 'Research provider');
  for (const provider of view.providers) picker.add(new Option(provider.name, provider.id));
  const status = el('p');
  status.setAttribute('role', 'status');
  const details = el('div');
  mount.append(picker, status, details);
  const release = view.observe(state => {
    status.textContent = state.phase === 'authored'
      ? state.status + ' Save the Document to persist it.' : state.status;
    picker.disabled = state.phase === 'approving';
    details.replaceChildren();
    if (state.phase === 'running')
      details.append(action('Cancel investigation', view.close));
    if (state.explanation) details.append(el('p', '', state.explanation));
    if (state.accept)
      details.append(action(state.accept.label, state.accept.run), action('Reject suggestion', view.close));
  });
  picker.onchange = () => view.investigate(picker.value);
  if (picker.value) view.investigate(picker.value);
  return release;
}

/** Register one Research Application. Its presenter choice conveys no task,
 * Graph, Document or approval authority. */
export function researchAgentDefinition(
  executionFrom: (context: ApplicationContext) => AgentExecution,
  extensions: readonly AgentProposalExtension[],
  currentReviewer: (context: ApplicationContext) => ReviewerParticipation | undefined,
  present: ResearchPresenter = mountLegacyResearchView,
): ApplicationDefinition {
  const registrations = new Map(extensions.map(extension => [extension.provider.id, extension]));
  if (registrations.size !== extensions.length) throw Error('Duplicate review registration');
  return {
    key: 'mutable/research-agent@1',
    title: 'Research Agent',
    icon: 'search',
    persistent: false,
    singleton: true,
    requires: [editionPorts.passages.key],
    start(context) {
      const source = editionPorts.passages.read(context);
      if (!source) throw Error('Select text in an Ink Document first');
      const view = createResearchReviewController({
        context, source, execution: executionFrom(context), registrations, currentReviewer,
      });
      return { dispose: present(instrumentPanel(context, 375, 110), view) };
    },
  };
}
