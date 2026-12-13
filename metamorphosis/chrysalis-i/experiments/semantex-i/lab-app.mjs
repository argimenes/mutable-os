/** Isolated Desktop composition for Semantex. It keeps production Applications
 * and the normal SDK host while explicitly admitting the experimental roles.
 *
 * Glossary. [Desktop](../../../ontology/glossary.md#term-desktop) — one
 * browser-mounted presentation of the workspace and all registered controls.
 */
import { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';
import { createThemeCatalogue, mountInterfaceTheme } from '@metamorphosis/chrysalis-i1/themes';
import { registerContemporaryTypography, registerVenetianTypography } from '@metamorphosis/chrysalis-i1/edition';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { startDesktop } from '@metamorphosis/chrysalis-i1/desktop/browser';
import { slate } from '../../extensions/typography/slate.mts';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { connectDesktop } from '../../mutable/transport.mjs';
import { createGraphGateway, graphGatewayKey, graphRead, graphReconcile, graphWrite, graphStandoffWrite } from '@metamorphosis/chrysalis-i1/desktop/graph-access';
import { createDocumentGateway, requireDocumentGateway } from '@metamorphosis/chrysalis-i1/desktop/document-access';
import { createIdentificationGateway, localIdentification, writeParticipation } from '@metamorphosis/chrysalis-i1/desktop/identification';
import { createLERDefinition, createScryDefinition, createCardexDefinition } from '../../mutable/providers/instruments.mts';
import { flintDefinition } from '../../mutable/providers/flint.mjs';
import { cabinetDefinition } from '../../mutable/providers/cabinet.mjs';
import { migrateBundledArrangement } from '../../mutable/providers/ib-migration.mjs';
import { report } from '../../mutable/ui.mjs';
import { cabinetDirectoryDefinition, exactRecordDefinition, mentionSummaryDefinition, semantexLERDefinition, semantexLERKey, semantexIIALERKey, semantexIIBLERKey, semantexIICLERKey } from './definitions.mts';

import { mountExperimentalBlockBindings } from './block-binding-view';
import { experimentalClaimAuthoring, realignmentClaimAuthoringDefinition } from './claim-authoring-view';
import { realignmentRelationshipCitationDefinition } from './relationship-citation-view';
import { realignmentClaimInquiryDefinition } from './claim-inquiry-view';
import { presentGeneratedStandoff } from './standoff-view';
import { newPlacementWork } from './ordered-placement.ts';

function borrowGraphRole(context, role, scope) {
  const port = context.service(role, scope);
  if (!port) throw Error('Graph Gateway unavailable');
  return port;
}

async function startSemantexLaboratory() {
  const transport = await connectDesktop();
  const resources = createResourceService(transport, mediaServices());
  const environment = createRenderingEnvironments();
  const themes = createThemeCatalogue();
  registerVenetianTypography(themes);
  registerContemporaryTypography(themes);
  themes.registerPackage(slate);
  const palette = mountInterfaceTheme(document.documentElement, environment, themes);
  const documents = createDocumentGateway(resources.participants);
  // Used by the laboratory admission witness. Its default registers Graph.
  const options = new URLSearchParams(location.search);
  const withGraph = !options.has('without-graph');
  const counters = options.has('measure') ? { membership: 0, excerpts: 0, knowledge: 0, rowVisits: 0, orderComparisons: 0, affectedPlacements: 0, copiedRowReferences: 0, placement: newPlacementWork() } : undefined;
  if (counters) window.semantexQualification = counters;
  // The deterministic browser witness uses only command-line-authorised
  // choices. Switch actual Cabinet resources without replacing the windows so
  // installed projections remain observable across the admission boundary.
  if (options.has('cabinet-reactivation-witness')) {
    const prepared = new Map();
    window.semantexSelectCabinet = async name => {
      const current = resources.current;
      if (current) prepared.set(current.name, current);
      let next = prepared.get(name);
      if (!next) {
        const choice = (await transport.call('choices')).find(item => item.kind === 'cabinet' && item.name === name);
        if (!choice) throw Error('Cabinet is outside the qualification inputs');
        next = await resources.prepare(choice.id, 'open');
        prepared.set(name, next);
      }
      resources.use(next);
    };
  }
  await startDesktop({
    services: resources, authorityManagedServices: [documents.authorityAdapter],
    startup: ['mutable/flint@1'], menu: { cabinet: 'mutable/cabinet@1' },
    migration: migrateBundledArrangement,
    definitions: shell => [
      documents,
      createIdentificationGateway(transport, themes, palette,
        grant => shell.host.authenticate(grant)?.definition === graphGatewayKey),
      ...(withGraph ? [createGraphGateway(transport, () => resources.knowledgeActivation,
        context => context.service(writeParticipation)(),
        (grant, role) => {
          const consumer = shell.host.authenticate(grant)?.definition;
          if (role === 'claim-writer') return consumer === experimentalClaimAuthoring;
          if (role === 'standoff-writer') return options.has('standoff') && consumer === 'mutable/cardex@1';
          return role === 'writer' ? consumer === 'mutable/cardex@1' :
            consumer === 'mutable/ler@1' || consumer === semantexLERKey || consumer === semantexIIALERKey || consumer === semantexIIBLERKey || consumer === semantexIICLERKey;
        })] : []),
      flintDefinition(requireDocumentGateway, environment, { saveLayout: shell.saveLayout, notice: shell.notice },
        context => ({ themes, typography: context.service(localIdentification)?.typography }),
        options.has('realignment') ? mountExperimentalBlockBindings : undefined),
      cabinetDefinition(requireDocumentGateway, { activate: shell.activate }, environment),
      createLERDefinition(context => borrowGraphRole(context, graphReconcile, context.sourceSignal), {
        environment,
        declaredActor: context => context.service(localIdentification)?.declaredActor(),
        authoringLifetime: context => context.service(localIdentification)?.participationSignal() ?? AbortSignal.abort(),
      }),
      createCardexDefinition(context => ({
        ...borrowGraphRole(context, graphWrite),
        standoffWriter: options.has('standoff') ? context.service(graphStandoffWrite) : undefined,
      }), options.has('standoff') ? presentGeneratedStandoff : undefined),
      createScryDefinition(context => borrowGraphRole(context, graphRead, context.sourceSignal)),
      semantexLERDefinition(environment, options.has('compare'), counters),
      semantexLERDefinition(environment, options.has('compare'), counters, true),
      semantexLERDefinition(environment, options.has('compare'), counters, 'ii-b'),
      semantexLERDefinition(environment, options.has('compare'), counters, 'ii-c'),
      exactRecordDefinition(options.has('reader-retirement-witness')
        ? withdraw => { window.semantexWithdrawExactReader = withdraw; }
        : undefined),
      mentionSummaryDefinition(),
      cabinetDirectoryDefinition(() => resources.knowledgeActivation),
      ...(options.has('realignment') ? [realignmentClaimInquiryDefinition(), realignmentClaimAuthoringDefinition(), realignmentRelationshipCitationDefinition()] : []),
    ],
  });
  window.addEventListener('pagehide', event => { if (!event.persisted) palette.close(); });
}
startSemantexLaboratory().catch(report);
