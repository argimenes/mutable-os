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
import { createCabinetKnowledgeAccess } from './persistent-knowledge.mjs';
import { createLERDefinition, createScryDefinition, createMinimapDefinition, createCardexDefinition } from './providers/instruments.mts';
import { flintDefinition } from './providers/flint.mjs';
import { cabinetDefinition } from './providers/cabinet.mjs';
import { migrateBundledArrangement } from './providers/ib-migration.mjs';
import { connectProfileControls } from './profile-controls.mjs';
import { report } from './ui.mjs';
async function startBundledDesktop() {
  const transport = await connectDesktop();
  const resources = createResourceService(transport, mediaServices());
  const environment = createRenderingEnvironments();
  const themes = createThemeCatalogue();
  registerVenetianTypography(themes);
  registerContemporaryTypography(themes);
  themes.registerPackage(slate);
  const palette = mountInterfaceTheme(document.documentElement, environment, themes);
  const profile = await connectProfileControls(transport, themes, palette);
  const acquireKnowledge = createCabinetKnowledgeAccess(transport, () => resources.knowledgeActivation, profile.participation);
  const desktop = await startDesktop({
    services: resources,
    startup: ['mutable/flint@1'],
    menu: { cabinet: 'mutable/cabinet@1' },
    migration: migrateBundledArrangement,
    definitions: (shell) => {
      const borrow = (role, context) => {
        const owner = shell.host.authenticate(context.grant);
        if (!owner || owner.signal.aborted) throw Error('Knowledge grant retired');
        return acquireKnowledge(role === 'writer' ? owner.signal : AbortSignal.any([owner.signal, context.sourceSignal]), role);
      };
      return [
        flintDefinition(resources.participants, environment, {
          saveLayout: shell.saveLayout,
          notice: shell.notice,
        }, context => {
          // One dialog lifetime can cover several overlapping annotations.
          // Its borrows share one ticket and keep no record data.
          const readers = new WeakMap();
          return {
            themes,
            typography: profile.typography,
            readKnowledge(source, target, inspection) {
              const owner = shell.host.authenticate(context.grant);
              if (!owner || owner.signal.aborted || inspection.aborted) return { status: 'unavailable' };
              let reader = readers.get(inspection);
              if (!reader) {
                reader = acquireKnowledge(AbortSignal.any([owner.signal, inspection]), 'reader');
                readers.set(inspection, reader);
              }
              return reader.inspect('claims', target, inspection, source);
            },
          };
        }),
        cabinetDefinition(resources.participants, { activate: shell.activate }, environment),
        createLERDefinition(context => borrow('reconciler', context), {
          environment,
          declaredActor: profile.declaredActor,
          knowledgeLifetime: () => AbortSignal.any([transport.signal,
            ...(resources.knowledgeActivation ? [resources.knowledgeActivation.signal] : [])]),
          authoringLifetime: () => AbortSignal.any([transport.signal, profile.participationSignal(),
            ...(resources.knowledgeActivation ? [resources.knowledgeActivation.signal] : [])]),
        }),
        createScryDefinition(context => borrow('reader', context)),
        createMinimapDefinition(),
        createCardexDefinition(context => borrow('writer', context)),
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
