/** Register independent laboratory instruments through normal Desktop ports.
 * The host owns Window and resource retirement. Each registration owns one
 * Solid root and tears it down even when the source retires independently.
 *
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — the
 * separately mounted source borrowed by one Application.
 */
import { render } from 'solid-js/web';
import { createComponent } from 'solid-js';
import { editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import type { ApplicationContext, ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import type { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';
import { graphReconcile } from '../../mutable/graph-gateway.mjs';
import { localIdentification } from '../../mutable/identification-gateway.mjs';
import { report } from '../../mutable/ui.mjs';
import { lerStylesheet } from '../../mutable/ler.mjs';
import type { KnowledgeReader, KnowledgeRecord, KnowledgeTarget } from '../../mutable/knowledge-contracts.mts';
import { LER } from './LER.generated';
import { MentionSummary } from './MentionSummary.generated';
import { createLERController } from './ler-controller';
import { readMentionSummary } from './summary';

export const semantexLERKey = 'mutable/semantex-ler@1';

interface IdentificationRead {
  /** Detached declaration for the current Profile. */ declaredActor(): { name: string; id: string } | undefined;
  /** Lifetime of the currently selected participation interval. */ participationSignal(): AbortSignal;
}

function mountForSource(context: ApplicationContext, mount: (signal: AbortSignal) => () => void) {
  // Release the Solid owner independently from the edition's source borrows.
  const lifetime = AbortSignal.any([context.signal, context.sourceSignal]);
  lifetime.throwIfAborted();
  const local = new AbortController();
  const signal = AbortSignal.any([lifetime, local.signal]);
  const dispose = mount(signal);
  function releaseMountedInstrument() {
    if (local.signal.aborted) return;
    local.abort();
    dispose();
  }
  if (lifetime.aborted) releaseMountedInstrument();
  else lifetime.addEventListener('abort', releaseMountedInstrument, { once: true });
  context.own(releaseMountedInstrument);
}

/** Supply only the admitted edition and Graph roles to the generated view. */
/* <site id="semantex.admit-ler-application" contributes="assertion:MentionProjectionConsumerIndependence"/> */
export function semantexLERDefinition(
  environment: ReturnType<typeof createRenderingEnvironments>,
  besideLegacy: boolean,
): ApplicationDefinition {
  return {
    key: semantexLERKey, title: 'LER · Semantex', icon: 'browse', persistent: false,
    requires: [editionPorts.mentions.key],
    start(context) {
      const source = editionPorts.mentions.read(context);
      if (!source) throw Error('Reference index unavailable');
      const reader = context.service(graphReconcile, context.sourceSignal) as KnowledgeReader | undefined;
      if (!reader) throw Error('Graph Gateway unavailable');
      const panel = context.window({ x: Math.max(20, innerWidth - (besideLegacy ? 805 : 405)), y: 44, width: 395, height: 550, z: 0 }).body;
      panel.classList.add('instrument');
      context.own(environment.acquireStylesheet(panel, lerStylesheet));
      const identification = () => context.service(localIdentification) as IdentificationRead | undefined;
      const chooseCandidate = (request: { signal: AbortSignal; label: string; choose(record: KnowledgeRecord): void }) =>
        context.open({ kind: 'mutable/entity-candidate@1', value: request });
      const inspect = (target: KnowledgeTarget) => {
        void Promise.resolve().then(() => {
          context.sourceSignal.throwIfAborted();
          return context.open({ kind: 'mutable/knowledge-entity@1', value: target });
        }).catch(report);
      };
      mountForSource(context, signal => render(() => {
        const controller = createLERController({
          panel, source, reader, signal, inspect,
          passages: editionPorts.passages.read(context),
          historical: {
            chooseCandidate, knowledgeLifetime: reader.lifetime,
            declaredActor: () => identification()?.declaredActor(),
          },
          authoring: () => AbortSignal.any([reader.lifetime ?? signal,
            identification()?.participationSignal() ?? AbortSignal.abort()]),
        });
        return createComponent(LER, { controller });
      }, panel));
      return {};
    },
  };
}

export function mentionSummaryDefinition(): ApplicationDefinition {
  return {
    key: 'mutable/semantex-summary@1', title: 'Mention Summary · Semantex', icon: 'browse', persistent: false,
    requires: [editionPorts.summary.key],
    start(context) {
      const source = editionPorts.summary.read(context);
      if (!source) throw Error('Document summary unavailable');
      const panel = context.window({ x: 24, y: 44, width: 330, height: 190, z: 0 }).body;
      panel.classList.add('instrument');
      mountForSource(context, () => render(() => createComponent(MentionSummary, { controller: readMentionSummary(source) }), panel));
      return {};
    },
  };
}
