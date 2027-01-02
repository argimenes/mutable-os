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
import { classicInterface, classicReading } from '../extensions/typography/classic.mts';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { installBackgroundControls } from './background-controls.mjs';
import { startDesktop } from '@metamorphosis/chrysalis-i1/desktop/browser';
import { createResourceService } from './resources.mjs';
import { connectDesktop } from './transport.mjs';
import { createGraphGateway, graphGatewayKey, graphRead, graphReconcile, graphWrite, graphCreateEntity, graphClaimWrite, graphRelationshipWrite, graphStandoffWrite, graphInquiryRead, graphInquiryWrite } from './graph-gateway.mjs';
import { relationshipInspection } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createDocumentGateway, requireDocumentGateway } from './document-gateway.mts';
import { createIdentificationGateway, localIdentification, writeParticipation } from './identification-gateway.mjs';
import { entityListDefinition } from './entity-list.mjs';
import { createLERDefinition, createScryDefinition, createMinimapDefinition, createCardexDefinition, createRelationshipCitationDefinition } from './providers/instruments.mts';
import { createPivotDefinition } from './providers/pivot-context.mts';
import { createContextualScryDefinition, contextualScryKey } from './providers/scry-context.mts';
import { installScryInputProvider } from './providers/scry-input.mts';
import { folioDefinition } from './providers/folio.mjs';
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
  themes.registerPackage(classicInterface);
  themes.registerPackage(classicReading);
  const palette = mountInterfaceTheme(document.documentElement, environment, themes);
  // The desktop owns the initial paint. The Profile picker still stores an
  // empty choice for contextual defaults and skips unavailable package IDs.
  /* <site id="classic.resolve-stock-appearance" contributes="assertion:ClassicIndependentDefaults"/> */
  const appearance = { select: (id) => palette.select(id ?? classicInterface.id) };
  appearance.select();
  // The production page owns this palette lease for its browsing lifetime.
  // A suspended back/forward-cache page retains the same mounted Desktop.
  window.addEventListener('pagehide', event => {
    if (!event.persisted) palette.close();
  });
  const documents = createDocumentGateway(resources.participants);
  const desktop = await startDesktop({
    services: resources,
    authorityManagedServices: [documents.authorityAdapter],
    startup: ['mutable/flint@1'],
    menu: { cabinet: 'mutable/cabinet@1' },
    migration: migrateBundledArrangement,
    definitions: (shell) => {
      const scryInput = installScryInputProvider(shell.lifetime);
      const agentExtensions = [
        createEntityReferenceAgent(editionProperties.entityReference,
          (context, signal) => requireKnowledge(context, graphRead, signal)),
        ...additionalAgents,
      ];
      const approvedCaptureEffects = Object.freeze(agentExtensions.flatMap(entry => entry.effect ? [entry.effect] : []));
      return [
        documents,
        folioDefinition(requireDocumentGateway, shell.host, transport,
          (context, signal) => requireKnowledge(context, graphRead, signal)),
        createAgentsGateway(
          agentExtensions.map(extension => extension.provider),
          grant => shell.host.authenticate(grant)?.definition === 'mutable/research-agent@1',
        ),
        createIdentificationGateway(transport, themes, appearance,
          grant => shell.host.authenticate(grant)?.definition === graphGatewayKey, installBackgroundControls),
        createGraphGateway(transport, () => resources.knowledgeActivation, context => {
          const token = context.service(writeParticipation);
          if (!token) throw Error('Writer participation unavailable');
          return token();
        }, (grant, role) => {
          const consumer = shell.host.authenticate(grant)?.definition;
          if (role === 'reconciler') return consumer === 'mutable/ler@1';
          if (role === 'entity-creator') return consumer === contextualScryKey;
          return ['writer', 'claim-writer', 'relationship-writer', 'standoff-writer', 'inquiry-writer'].includes(role) && consumer === 'mutable/cardex@1';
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
          const preferences = context.service(localIdentification)?.typography;
          return {
            themes,
            approvedCaptureEffects,
            typography: {
              observePreferences: preferences?.observePreferences,
              // The edition must still withdraw its observation when the
              // underlying port expires. The stock fallback remains available.
              lifetime: preferences?.lifetime,
              // Stock fallback occupies the last position. An eligible Profile
              // choice still feeds the existing edition precedence resolution.
              /* <site id="classic.resolve-stock-reading" contributes="assertion:ClassicIndependentDefaults"/> */
              readPreferences() {
                const personal = preferences?.lifetime.aborted ? undefined : preferences?.readPreferences();
                const theme = personal?.theme && themes.find(personal.theme) ? personal.theme : classicReading.id;
                return { ...personal, theme };
              },
            },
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
        entityListDefinition(graphRead),
        createLERDefinition(context => requireKnowledge(context, graphReconcile, context.sourceSignal), {
          environment,
          declaredActor: context => context.service(localIdentification)?.declaredActor(),
          authoringLifetime: context => context.service(localIdentification)?.participationSignal() ?? AbortSignal.abort(),
        }),
        createScryDefinition(context => requireKnowledge(context, graphRead, context.sourceSignal)),
        createPivotDefinition((context, signal) => requireKnowledge(context, graphRead, signal), shell.lifetime),
        createContextualScryDefinition(
          (context, signal) => requireKnowledge(context, graphRead, signal),
          (context, signal) => requireKnowledge(context, graphCreateEntity, signal),
          shell.lifetime, scryInput,
        ),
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
          relationshipWriter: context.service(graphRelationshipWrite),
          standoffWriter: context.service(graphStandoffWrite),
          inquiryReader: context.service(graphInquiryRead), inquiryWriter: context.service(graphInquiryWrite),
          inquiryParticipation: () => context.service(localIdentification)?.participationSignal(),
        }), undefined, { cabinetLabel: () => resources.current?.name }),
      ];
    },
  });
  return desktop;
}
