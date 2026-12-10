/** Compile-only independent consumer of the actual public browser and resource factories.
 * The normal strict build checks the implementations reached from those same exports.
 *
 * Glossary
 * [Definition](../../../ontology/glossary.md#term-definition) — supplied starter that runs within a host lifetime.
 * [Lease](../../../ontology/glossary.md#term-lease) — authority acquired through the injected resource service.
 */
import {
  startDesktop,
  type DesktopOptions,
  type DesktopShell,
} from '@metamorphosis/chrysalis-i1/desktop/browser';
import {
  createResourceService,
  type CabinetTransport,
  type ResourceService,
  type ResourceClient,
} from '@metamorphosis/chrysalis-i1/desktop/resources';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import type { ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import { flintDefinition } from '../../mutable/providers/flint.mjs';
import { cabinetDefinition } from '../../mutable/providers/cabinet.mjs';
import { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';

/** Exercise parameter and return inference across package exports and bundled consumers. */
export async function checkBrowserComposition(transport: CabinetTransport) {
  const resources: ResourceService = createResourceService(transport, mediaServices());
  const options: DesktopOptions = {
    services: resources,
    definitions(shell: DesktopShell): ApplicationDefinition[] {
      return [
        flintDefinition(resources.participants, createRenderingEnvironments(), {
          saveLayout: shell.saveLayout,
          notice: shell.notice,
        }),
        cabinetDefinition(resources.participants, { activate: shell.activate }),
      ];
    },
  };
  const browser = await startDesktop(options);
  const [description] = browser.host.discover();
  if (description) {
    // @ts-expect-error a discoverer receives portable metadata, never an executable starter
    void description.start;
  }
  await browser.activate();
  await browser.dispose();
  // The host cannot receive an arbitrary callback or malformed Window definition.
  await startDesktop({
    // @ts-expect-error a definition must start an Application instance
    definitions: [{ key: 'unsupported', title: 'Unsupported', start: () => 7 }],
  });
  // @ts-expect-error this resource request does not identify a typed filename
  await resources.acquire({ request: { key: 7 } });
}

/** Old structural implementations may omit the capability. A new consumer narrows
 * once, uses only the route identifier, and owns the returned cancellation. */
export function checkAdmissionCompatibility(legacy: Omit<ResourceClient, 'onRouteAdmitted'>) {
  const client: ResourceClient = legacy;
  return client.onRouteAdmitted?.(async (route) => {
    route.toUpperCase();
    // @ts-expect-error observing an identifier grants no Workspace writer.
    route.removeResourceRoute();
  });
}
