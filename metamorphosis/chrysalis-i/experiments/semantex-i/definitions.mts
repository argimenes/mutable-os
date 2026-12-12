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
import { graphRead, graphReconcile } from '../../mutable/graph-gateway.mjs';
import { localIdentification } from '../../mutable/identification-gateway.mjs';
import { report } from '../../mutable/ui.mjs';
import { lerStylesheet } from '../../mutable/ler.mjs';
import type { KnowledgeReader, KnowledgeRecord, KnowledgeTarget } from '../../mutable/knowledge-contracts.mts';
import { LER } from './LER.generated';
import { MentionSummary } from './MentionSummary.generated';
import { createLERController } from './ler-controller';
import { LERIIA, createLERIIAState, bindLERIIAReads } from './LERIIA.generated';
import { ExactRecord, createExactRecordState, bindExactRecordReads } from './ExactRecord.generated';
import { bindInspectionIntent } from './primitive-adapters';
import type { ExactRecordController } from './exact-record-controller';
import { isLocalEntityGuid } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { LERCounters } from './qualification-counters';
import { readMentionSummary } from './summary';

export const semantexLERKey = 'mutable/semantex-ler@1';
export const semantexIIALERKey = 'mutable/semantex-iia-ler@1';

interface IdentificationRead {
  /** Detached declaration for the current Profile. */ declaredActor(): { name: string; id: string } | undefined;
  /** Lifetime of the currently selected participation interval. */ participationSignal(): AbortSignal;
}

function mountForSource(
  context: ApplicationContext, mount: (signal: AbortSignal) => () => void, bindSource = true,
) {
  // Release the Solid owner independently from the edition's source borrows.
  const lifetime = bindSource ? AbortSignal.any([context.signal, context.sourceSignal]) : context.signal;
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

/** Describe genuine absence of a Graph provider. Local navigation needs no
 * Knowledge ticket. This reader supplies no mutation or inspection methods. */
const absentGraphReader: KnowledgeReader = Object.freeze<KnowledgeReader>({
  async availability() { return { status: 'unavailable', message: 'Graph Gateway unavailable' }; },
  async resolve() { return new Map(); },
  async search() { return { rows: [] }; },
  observe() { return () => {}; },
});

/** Supply only the admitted edition and Graph roles to the generated view. */
/* <site id="semantex.admit-ler-application" contributes="assertion:MentionProjectionConsumerIndependence"/> */
export function semantexLERDefinition(
  environment: ReturnType<typeof createRenderingEnvironments>,
  besideLegacy: boolean,
  counters?: LERCounters,
  constructive = false,
): ApplicationDefinition {
  return {
    key: constructive ? semantexIIALERKey : semantexLERKey,
    title: constructive ? 'LER · Semantex II-A' : 'LER · Semantex', icon: 'browse', persistent: false,
    requires: [editionPorts.mentions.key],
    start(context) {
      const source = editionPorts.mentions.read(context);
      if (!source) throw Error('Reference index unavailable');
      const acquired = context.service(graphReconcile, context.sourceSignal) as KnowledgeReader | undefined;
      const reader = acquired ?? absentGraphReader;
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
        const presentationState = constructive ? createLERIIAState() : undefined;
        const controller = createLERController({
          presentationState,
          panel, source, reader, signal, counters, inspect: acquired ? inspect : undefined,
          passages: editionPorts.passages.read(context),
          historical: {
            chooseCandidate: acquired ? chooseCandidate : undefined, knowledgeLifetime: reader.lifetime,
            declaredActor: () => identification()?.declaredActor(),
          },
          authoring: () => AbortSignal.any([reader.lifetime ?? signal,
            identification()?.participationSignal() ?? AbortSignal.abort()]),
        });
        if (!presentationState) return createComponent(LER, { controller });
        const inspection = bindInspectionIntent(controller.inspectionTarget);
        const resources = bindLERIIAReads({ signal, ports: { knowledgeReader: reader }, controller: inspection });
        return createComponent(LERIIA, { controller, local: { ...presentationState, ...resources } });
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

/** Register a read-only exact Entity tool with no edition or Document borrow.
 * Its own Solid and host lifetime owns the same generated primitives as LER. */
export function exactRecordDefinition(exposeWithdrawal?: (withdraw: () => void) => void): ApplicationDefinition {
  return {
    key: 'mutable/semantex-exact-record@1', title: 'Exact Entity · Semantex', icon: 'browse', persistent: false,
    start(context) {
      // The qualification control retires the actual borrow, while its window and peers stay mounted.
      const borrow = new AbortController();
      const reader = context.service(graphRead, AbortSignal.any([context.signal, borrow.signal])) as KnowledgeReader | undefined;
      exposeWithdrawal?.(() => borrow.abort());
      const panel = context.window({ x: 24, y: 95, width: 360, height: 230, z: 0 }).body;
      panel.classList.add('instrument');
      mountForSource(context, signal => render(() => {
        const state = createExactRecordState();
        const selection = () => isLocalEntityGuid(state.recordId()) ? state.recordId() : undefined;
        const controller: ExactRecordController = {
          panelStatus: () => reader ? '' : 'Graph Gateway unavailable',
          setRecordId: state.setRecordId,
          ...bindInspectionIntent(selection),
        };
        const reads = bindExactRecordReads({ signal, ports: { knowledgeReader: reader ?? absentGraphReader }, controller });
        return createComponent(ExactRecord, { controller, local: { ...state, ...reads } });
      }, panel), false);
      return {};
    },
  };
}
