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
import { createGraphGateway, graphGatewayKey, graphRead, graphReconcile, graphWrite } from './graph-gateway.mjs';
import { createDocumentGateway, requireDocumentGateway } from './document-gateway.mts';
import { createIdentificationGateway, localIdentification, writeParticipation } from './identification-gateway.mjs';
import { createLERDefinition, createScryDefinition, createMinimapDefinition, createCardexDefinition } from './providers/instruments.mts';
import { flintDefinition } from './providers/flint.mjs';
import { cabinetDefinition } from './providers/cabinet.mjs';
import { migrateBundledArrangement } from './providers/ib-migration.mjs';
import { createAgentsGateway, requireAgentExecution } from './agents-gateway.mts';
import { researchAgentDefinition } from './providers/research-agent.mts';
import { createEntityReferenceAgent, createEmphasisAgent } from './providers/agent-proposal-schemas.mts';
import { types as foundationTypes } from '@metamorphosis/chrysalis-i1/foundation';
import { editionProperties } from '../media/vocabulary.mjs';
import { report } from './ui.mjs';
/** Borrow a required role only for the requesting Application and its optional source. */
function requireKnowledge(context, role, source) {
  const port = context.service(role, source);
  if (!port) throw Error('Graph Gateway unavailable');
  return port;
}
async function startBundledDesktop() {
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
        createEmphasisAgent({
          provider: { id: 'mutable/scholarly-emphasis@1', name: 'Scholarly emphasis assistant' },
          schema: 'mutable/italic-proposal@1',
          type: foundationTypes.italic,
          label: 'italic emphasis',
          installed: 'Italic emphasis added.',
        }),
        createEmphasisAgent({
          provider: { id: 'mutable/structural-emphasis@1', name: 'Structural emphasis assistant' },
          schema: 'mutable/bold-proposal@1',
          type: foundationTypes.bold,
          label: 'bold emphasis',
          installed: 'Bold emphasis added.',
        }),
      ];
      const approvedCaptureEffects = Object.freeze(agentExtensions.flatMap(entry => entry.effect ? [entry.effect] : []));
      return [
        documents,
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
          return consumer === (role === 'writer' ? 'mutable/cardex@1' : 'mutable/ler@1');
        }),
        flintDefinition(requireDocumentGateway, environment, {
          saveLayout: shell.saveLayout,
          notice: shell.notice,
        }, context => {
          // One dialog lifetime can cover several overlapping annotations.
          // Its borrows share one ticket and keep no record data.
          const readers = new WeakMap();
          return {
            themes,
            approvedCaptureEffects,
            typography: context.service(localIdentification)?.typography,
            readKnowledge(source, target, inspection) {
              if (context.signal.aborted || inspection.aborted) return { status: 'unavailable' };
              let reader = readers.get(inspection);
              if (!reader) {
                reader = context.service(graphRead, inspection);
                if (!reader) return { status: 'unavailable' };
                readers.set(inspection, reader);
              }
              return reader.inspect('claims', target, inspection, source);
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
        createMinimapDefinition(),
        researchAgentDefinition(
          requireAgentExecution,
          agentExtensions,
          context => {
            const reviewer = context.service(localIdentification);
            if (!reviewer) return;
            return { name: reviewer.declaredActor()?.name, signal: reviewer.participationSignal() };
          },
        ),
        createCardexDefinition(context => requireKnowledge(context, graphWrite)),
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
startBundledDesktop().catch(report);
