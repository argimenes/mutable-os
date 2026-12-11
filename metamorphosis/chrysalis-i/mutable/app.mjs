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
import { createArchiveTraitReader } from '@metamorphosis/chrysalis-i1/media/providers';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { startDesktop } from '@metamorphosis/chrysalis-i1/desktop/browser';
import { createResourceService } from './resources.mjs';
import { connectDesktop } from './transport.mjs';
import { createKnowledgeService } from './knowledge.mjs';
import { createInstrumentDefinitions } from './providers/instruments.mts';
import { flintDefinition } from './providers/flint.mjs';
import { cabinetDefinition } from './providers/cabinet.mjs';
import { migrateBundledArrangement } from './providers/ib-migration.mjs';
import { report } from './ui.mjs';
async function startBundledDesktop() {
  const resources = createResourceService(await connectDesktop(), mediaServices());
  const environment = createRenderingEnvironments(),
    knowledge = createKnowledgeService();
  const readTrait = createArchiveTraitReader(async () => {
    const response = await fetch('/trait-labels.json');
    if (!response.ok) throw Error('Historical Trait catalogue unavailable');
    return response.json();
  });
  const themes = createThemeCatalogue();
  registerVenetianTypography(themes);
  registerContemporaryTypography(themes);
  themes.registerPackage(slate);
  const desktop = await startDesktop({
    services: resources,
    startup: ['mutable/flint@1'],
    menu: { cabinet: 'mutable/cabinet@1' },
    migration: migrateBundledArrangement,
    definitions: (shell) => [
      flintDefinition(resources.participants, environment, {
        saveLayout: shell.saveLayout,
        notice: shell.notice,
      }, { readTrait, themes }),
      cabinetDefinition(resources.participants, { activate: shell.activate }, environment),
      ...createInstrumentDefinitions(knowledge),
    ],
  });
  // The production page owns this palette lease for its browsing lifetime.
  // A suspended back/forward-cache page retains the same mounted Desktop.
  const picker = document.querySelector('#interface-theme');
  const palette = mountInterfaceTheme(document.documentElement, environment, themes);
  for (const theme of themes.discover('interface')) picker.add(new Option(theme.title, theme.id));
  let current = '';
  picker.onchange = () => {
    try {
      palette.select(picker.value || undefined);
      current = picker.value;
    } catch (error) {
      picker.value = current;
      report(error);
    }
  };
  window.addEventListener('pagehide', event => {
    if (!event.persisted) palette.close();
  });
  return desktop;
}
startBundledDesktop().catch(report);
