/** Independently installable scholarly applications. A composition supplies its knowledge
 * provider to readers and editors separately. Each instance obtains only the source role
 * declared by its definition. Cardex can also run against a separately supplied transient provider.
 *
 * Glossary
 * [Application](../../../ontology/glossary.md#term-definition) — independently installed provider with its own lifetime.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — source presentation pinned while an instrument is open.
 */
import type {
  ApplicationDefinition,
  ApplicationContext,
} from '@metamorphosis/chrysalis-i1/desktop';
import type { createRenderingEnvironments } from '@metamorphosis/chrysalis-i1/html';
import { editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import { mountLER, mountScry, mountMinimap } from '../instruments.mjs';
import { lerStylesheet } from '../ler.mjs';
import { requestSource, type SourceOffer } from './source-navigation.mts';
import { mountCardex } from '../cardex.mjs';
import { mountRelationshipCitation } from '../relationship-citation.mjs';
import { createKnowledgeService } from '../knowledge.mjs';
export { createKnowledgeService };
import type { KnowledgeReader, KnowledgeService, ClaimAuthoringCapabilities } from '../knowledge-contracts.mts';
export type * from '../knowledge-contracts.mts';

/** Mount a right-aligned panel in CSS pixels. Restored placement belongs to the host. */
export function instrumentPanel(context: ApplicationContext, width = 375, top = 44) {
  const fitted = Math.min(width, innerWidth - 20);
  const { body } = context.window({
    x: Math.max(12, innerWidth - fitted - 18),
    y: top,
    width: fitted,
    height: Math.min(550, innerHeight - 130),
    z: 0,
  });
  body.classList.add('instrument');
  return body;
}
/** LER needs reference membership, local navigation and a query-only knowledge reader. */
type Supplied<T> = T | ((context: ApplicationContext) => T);
function acquireInstrumentRole<T>(provider: Supplied<T>, context: ApplicationContext): T {
  return typeof provider === 'function' ? (provider as (context: ApplicationContext) => T)(context) : provider;
}
interface LERContext {
  /** Borrow the host's existing style leases for the instrument panel. */
  environment?: ReturnType<typeof createRenderingEnvironments>;
  /** Ends the current Cabinet's Knowledge access while local mentions remain. */
  knowledgeLifetime?: () => AbortSignal | undefined;
  /** Capture the current participation and Cabinet interval for each admission. */
  authoringLifetime?: (context: ApplicationContext) => AbortSignal;
  /** Name and durable identity of the currently selected local declaration. */
  declaredActor?: (context: ApplicationContext) => { id: string; name: string } | undefined;
}
const entityInspectionKind = 'mutable/knowledge-entity@1';
const entityCandidateKind = 'mutable/entity-candidate@1';
interface EntityCandidateRequest {
  /** The originating proposal can retire before Scry returns a candidate. */
  signal: AbortSignal;
  /** Label shown when asking Scry to search on behalf of a proposal. */
  label: string;
  /** Deliver a detached eligible Entity. The receiver owns any interpretation. */
  choose(record: import('../knowledge-contracts.mts').KnowledgeRecord): void;
}

export function createLERDefinition(reader: Supplied<KnowledgeReader>, integration: LERContext = {}): ApplicationDefinition {
  return {
    key: 'mutable/ler@1',
    title: 'LER',
    icon: 'browse',
    singleton: true,
    requires: [editionPorts.mentions.key],
    start(context) {
      const source = editionPorts.mentions.read(context);
      if (!source) throw Error('Reference index unavailable');
      const panel = instrumentPanel(context);
      const release = integration.environment?.acquireStylesheet(panel, lerStylesheet);
      if (release) context.own(release);
      const knowledge = acquireInstrumentRole(reader, context);
      mountLER(panel, source, knowledge, context.sourceSignal, {
        passages: editionPorts.passages.read(context),
        knowledgeLifetime: knowledge.lifetime ?? integration.knowledgeLifetime?.(),
        authoringLifetime: integration.authoringLifetime
          ? () => AbortSignal.any([knowledge.lifetime ?? context.sourceSignal, integration.authoringLifetime!(context)])
          : undefined,
        declaredActor: () => integration.declaredActor?.(context),
        chooseCandidate: context.discover().some(definition => definition.handles?.includes(entityCandidateKind))
          ? (request: EntityCandidateRequest) => context.open({ kind: entityCandidateKind, value: request })
          : undefined,
        inspect: context.discover().some(definition => definition.handles?.includes(entityInspectionKind))
          ? (target: import('../knowledge-contracts.mts').KnowledgeTarget) => {
              context.sourceSignal.throwIfAborted();
              return context.open({ kind: entityInspectionKind, value: target });
            }
          : undefined,
      });
      return {};
    },
  };
}
/** Scry pins the current passage before focusing its query. Read-only sources support search and previews. */
export function createScryDefinition(reader: Supplied<KnowledgeReader>): ApplicationDefinition {
  return {
    key: 'mutable/scry@1',
    title: 'Scry',
    icon: 'search',
    launchGesture: 'Mod+k',
    singleton: true,
    persistent: false,
    requires: [editionPorts.passages.key],
    handles: [entityCandidateKind],
    start(context) {
      const source = editionPorts.passages.read(context);
      if (!source) throw Error('Passage selection unavailable');
      const { query, chooseCandidate } = mountScry(
        instrumentPanel(context, 375, 98),
        source,
        acquireInstrumentRole(reader, context),
        context.sourceSignal,
        () => context.close(),
      );
      context.window().preferFocus?.(query);
      return {
        open(request) {
          const candidate = request.value as EntityCandidateRequest;
          if (!(candidate?.signal instanceof AbortSignal) || typeof candidate.choose !== 'function' ||
              typeof candidate.label !== 'string') throw Error('Scry requires a live candidate request');
          chooseCandidate(candidate);
        },
      };
    },
  };
}
/** Minimap consumes published occurrence geometry and viewport navigation. */
export function createMinimapDefinition(): ApplicationDefinition {
  return {
    key: 'mutable/minimap@1',
    title: 'Minimap',
    icon: 'browse',
    singleton: true,
    requires: [editionPorts.overview.key],
    start(context) {
      const source = editionPorts.overview.read(context);
      if (!source) throw Error('Occurrence overview unavailable');
      mountMinimap(instrumentPanel(context, 125), source, context.sourceSignal);
      return {};
    },
  };
}
/** Borrow a source occurrence and a query-only Graph reader for explicit citation. */
export function createRelationshipCitationDefinition(reader: Supplied<KnowledgeReader>): ApplicationDefinition {
  return {
    key: 'mutable/relationship-citation@1',
    title: 'Relationship Citation',
    icon: 'search',
    singleton: true,
    persistent: false,
    requires: [editionPorts.passages.key],
    start(context) {
      const source = editionPorts.passages.read(context);
      if (!source) throw Error('Passage selection unavailable');
      mountRelationshipCitation(instrumentPanel(context, 415), source,
        acquireInstrumentRole(reader, context), context.sourceSignal);
      return {};
    },
  };
}
/** Cardex's own reader and writer support record administration without a Document.
 * Only an explicit inspection resolves the current optional source. */
export function createCardexDefinition(knowledge: Supplied<ClaimAuthoringCapabilities>,
  presentStandoff?: Parameters<typeof mountCardex>[1]['presentStandoff'],
  presentation?: { cabinetLabel?: () => string | undefined }): ApplicationDefinition {
  // Application definition owns unconfirmed operations across forced remounts
  // during this Desktop session. Each key is the writer's durable Cabinet ID.
  const recovery = new Map();
  const claimRecovery = new Map();
  const standoffRecovery = new Map();
  const relationshipRecovery = new Map();
  return {
    key: 'mutable/cardex@1',
    title: 'Cardex',
    icon: 'cardex',
    singleton: true,
    handles: [entityInspectionKind],
    start(context) {
      const port = acquireInstrumentRole(knowledge, context);
      const catalogue = mountCardex(instrumentPanel(context, port.reader.cardexRead ? 985 : 375), {
        ...port, followSource: (offer: SourceOffer) => requestSource(context, offer), presentStandoff, standoffRecovery, relationshipRecovery,
        cabinetLabel: presentation?.cabinetLabel?.(),
        editionStandoff: () => editionPorts.standoff.read(context),
        captureClaimPassage: port.claimWriter ? (lifetime: AbortSignal) => {
          const source = editionPorts.passages.read(context);
          const passage = source?.capture(lifetime);
          if (!passage?.citeClaim) throw Error('Select an editable passage in the source edition.');
          return passage;
        } : undefined,
      }, context.signal, async (signal: AbortSignal) => {
        const source = editionPorts.summary.read(context);
        if (!source) return;
        // Resolve the graph scope only on Document inspection. When Knowledge
        // is unavailable, the edition can still summarise its authored content.
        const cabinet = await port.reader.referenceCabinet?.(signal).catch(() => undefined);
        signal.throwIfAborted();
        return source.inspect(cabinet);
      }, recovery, claimRecovery);
      /* <site id="cardex.receive-entity-inspection" contributes="assertion:IndependentKnowledgeNavigation"/> */
      return { ...catalogue, open: request => catalogue.inspectEntity(request.value) };
    },
  };
}
/** Select the four ordinary providers for the default composition. A host can install each independently. */
export function createInstrumentDefinitions(knowledge: KnowledgeService): ApplicationDefinition[] {
  return [
    createLERDefinition(knowledge.reader),
    createScryDefinition(knowledge.reader),
    createMinimapDefinition(),
    createCardexDefinition(knowledge),
  ];
}
