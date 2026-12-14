/** Production composition root. The chosen catalogue and default launch policy are
 * configuration. Each factory owns its operations and its view of the injected services.
 *
 * Glossary
 * [Desktop](../../ontology/glossary.md#term-desktop) — host of the configured Applications.
 */
import { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';
import { createThemeCatalogue, mountInterfaceTheme } from '@metamorphosis/chrysalis-i1/themes';
import { registerContemporaryTypography, registerVenetianTypography } from '@metamorphosis/chrysalis-i1/edition';
import { slate } from '../extensions/typography/slate.mts';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { startDesktop } from '@metamorphosis/chrysalis-i1/desktop/browser';
import { createResourceService } from './resources.mjs';
import { connectDesktop } from './transport.mjs';
import { createGraphGateway, graphGatewayKey, graphRead, graphReconcile, graphWrite, graphClaimWrite, graphStandoffWrite, graphInquiryRead, graphInquiryWrite } from './graph-gateway.mjs';
import { relationshipInspection } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createDocumentGateway, requireDocumentGateway } from './document-gateway.mts';
import { createIdentificationGateway, localIdentification, writeParticipation } from './identification-gateway.mjs';
import { createLERDefinition, createScryDefinition, createMinimapDefinition, createCardexDefinition, createRelationshipCitationDefinition } from './providers/instruments.mts';
import { createContextMenuDefinition } from '@metamorphosis/chrysalis-i1/instruments/context-menu';
import { flintDefinition } from './providers/flint.mjs';
import { cabinetDefinition } from './providers/cabinet.mjs';
import { migrateBundledArrangement } from './providers/ib-migration.mjs';
import { createAgentsGateway, requireAgentExecution } from './agents-gateway.mts';
import { researchAgentDefinition } from './providers/research-agent.mts';
import { createEntityReferenceAgent } from './providers/agent-proposal-schemas.mts';
import { editionProperties } from '../media/vocabulary.mjs';
/** Borrow a required role only for the requesting Application and its optional source. */
function requireKnowledge(context, role, source) {
  const port = context.service(role, source);
  if (!port) throw Error('Graph Gateway unavailable');
  return port;
}
/** Start the real local Desktop around the installed Entity matching workflow.
 * An independent entry may supply additional registrations at composition;
 * their task, review and native roles still pass the individual authorities.
 * @param {readonly import('./providers/agent-proposal-schemas.mts').AgentProposalExtension[]} additionalAgents
 * @param {import('./research-presentation-contract.mts').ResearchPresenter} [researchPresenter] Registered view for the same review authority.
 */
export async function startBundledDesktop(additionalAgents = [], researchPresenter) {
  const transport = await connectDesktop();
  const resources = createResourceService(transport, mediaServices());
  const environment = createRenderingEnvironments();
  const themes = createThemeCatalogue();
  registerVenetianTypography(themes);
  registerContemporaryTypography(themes);
  themes.registerPackage(slate);
  const palette = mountInterfaceTheme(document.documentElement, environment, themes);
  const documents = createDocumentGateway(resources.participants);
  const desktop = await startDesktop({
    services: resources,
    authorityManagedServices: [documents.authorityAdapter],
    startup: ['mutable/flint@1'],
    menu: { cabinet: 'mutable/cabinet@1' },
    migration: migrateBundledArrangement,
    definitions: (shell) => {
      const agentExtensions = [
        createEntityReferenceAgent(editionProperties.entityReference,
          (context, signal) => requireKnowledge(context, graphRead, signal)),
        ...additionalAgents,
      ];
      const approvedCaptureEffects = Object.freeze(agentExtensions.flatMap(entry => entry.effect ? [entry.effect] : []));
      return [
        documents,
        createContextMenuDefinition(document),
        createAgentsGateway(
          agentExtensions.map(extension => extension.provider),
          grant => shell.host.authenticate(grant)?.definition === 'mutable/research-agent@1',
        ),
        createIdentificationGateway(transport, themes, palette,
          grant => shell.host.authenticate(grant)?.definition === graphGatewayKey),
        createGraphGateway(transport, () => resources.knowledgeActivation, context => {
          const token = context.service(writeParticipation);
          if (!token) throw Error('Writer participation unavailable');
          return token();
        }, (grant, role) => {
          const consumer = shell.host.authenticate(grant)?.definition;
          if (role === 'reconciler') return consumer === 'mutable/ler@1';
          return ['writer', 'claim-writer', 'standoff-writer', 'inquiry-writer'].includes(role) && consumer === 'mutable/cardex@1';
        }),
        flintDefinition(requireDocumentGateway, environment, {
          saveLayout: shell.saveLayout,
          notice: shell.notice,
        }, context => {
          // One dialog lifetime can cover several overlapping annotations.
          // Its borrows share one ticket and keep no record data.
          const readers = new WeakMap();
          function borrowInspectionReader(inspection) {
            if (context.signal.aborted || inspection.aborted) return;
            let reader = readers.get(inspection);
            if (!reader) {
              reader = context.service(graphRead, inspection);
              if (reader) readers.set(inspection, reader);
            }
            return reader;
          }
          return {
            themes,
            approvedCaptureEffects,
            typography: context.service(localIdentification)?.typography,
            readKnowledge(source, target, inspection) {
              const reader = borrowInspectionReader(inspection);
              return reader ? reader.inspect('claims', target, inspection, source) : { status: 'unavailable' };
            },
            readRelationship(value, inspection) {
              const reader = borrowInspectionReader(inspection);
              const request = relationshipInspection(value);
              return reader && request
                ? reader.inspect('relationships', request.target, inspection, request.source)
                : { status: 'unavailable' };
            },
          };
        }),
        cabinetDefinition(requireDocumentGateway, { activate: shell.activate }, environment),
        createLERDefinition(context => requireKnowledge(context, graphReconcile, context.sourceSignal), {
          environment,
          declaredActor: context => context.service(localIdentification)?.declaredActor(),
          authoringLifetime: context => context.service(localIdentification)?.participationSignal() ?? AbortSignal.abort(),
        }),
        createScryDefinition(context => requireKnowledge(context, graphRead, context.sourceSignal)),
        createRelationshipCitationDefinition(context => requireKnowledge(context, graphRead, context.sourceSignal)),
        createMinimapDefinition(),
        researchAgentDefinition(
          requireAgentExecution,
          agentExtensions,
          context => {
            const reviewer = context.service(localIdentification);
            if (!reviewer) return;
            return { name: reviewer.declaredActor()?.name, signal: reviewer.participationSignal() };
          },
          researchPresenter,
        ),
        createCardexDefinition(context => ({
          ...requireKnowledge(context, graphWrite), claimWriter: context.service(graphClaimWrite),
          standoffWriter: context.service(graphStandoffWrite),
          inquiryReader: context.service(graphInquiryRead), inquiryWriter: context.service(graphInquiryWrite),
          inquiryParticipation: () => context.service(localIdentification)?.participationSignal(),
        })),
      ];
    },
  });
  // The production page owns this palette lease for its browsing lifetime.
  // A suspended back/forward-cache page retains the same mounted Desktop.
  window.addEventListener('pagehide', event => {
    if (!event.persisted) palette.close();
  });
  return desktop;
}
