/** Open the Scry workstation through the eligible Document publication. The
 * Instrument owns the UI and read interests. Canonical and native edits stay
 * with the Cabinet and Document. Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence)
 * lends eligible source state. [Viewport](../../../ontology/glossary.md#term-viewport)
 * and Desktop placement use CSS pixels. */
import type { ApplicationContext, ApplicationDefinition, HostedWindow } from '@metamorphosis/chrysalis-i1/desktop';
import { editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import type { KnowledgeReader } from '../knowledge-contracts.mts';
import { report } from '../ui.mjs';
import type { ScrySource } from './scry-source.mts';
import { installScryInputProvider } from './scry-input.mts';
import { mountScryPassagePanel } from './scry-workstation.mts';
import { createScryRecovery, type ScryEntityCreator } from './scry-operations.mts';

import { contextualScryKey, scryAvailability } from './scry-publication.mts';
import { startSpatialScry } from './folio-scry.mjs';
export { contextualScryKey };
const contextualOffer = Symbol('Flint selected-passage Scry offer');
const inlineOffer = Symbol('Document Inline Entity Linking offer');

export interface InlineScryAccess {
  readonly signal: AbortSignal;
  readonly knowledge: KnowledgeReader;
  readonly recovery: ReturnType<typeof createScryRecovery>;
  readonly borrowCreator: () => ScryEntityCreator;
  readonly input: ReturnType<typeof installScryInputProvider>;
}
/** One exact originating occurrence supplies a disposable offer. It owns
 * generated runs and attachment; the contextual participant owns Graph and
 * any accepted creation receiver. */
export interface InlineScryOffer {
  readonly lifetime: AbortSignal;
  requireSource(): void;
  attach(access: InlineScryAccess): void;
  retire(): void;
  refuse(reason: string): void;
}
export function openInlineScry(context: ApplicationContext, offer: InlineScryOffer) {
  let offered = true;
  void context.launch(contextualScryKey, { sourceId: context.id, argument: {
    [inlineOffer]: () => {
      if (!offered) throw Error('Inline offer already used');
      offer.requireSource();
      offered = false;
      return offer;
    },
  }}).catch(error => offer.refuse(String(error?.message ?? error)));
}


/** Offer one checked invocation from Flint's pinned publication. Only the
 * contextual definition may consume the offer while its original menu is live. */
export function openSelectedPassageScry(context: ApplicationContext, source: ScrySource) {
  let offered = true;
  const takeSource = () => {
    if (!offered) throw Error('Scry source offer was already used.');
    source.host.signal.throwIfAborted();
    source.requireSource();
    offered = false;
    return source;
  };
  void context.launch(contextualScryKey, { sourceId: context.id, argument: { [contextualOffer]: takeSource } })
    .catch(error => source.host.refuse(String(error?.message ?? error)));
}

/** Install the shared input provider and detached receipt owner. Each launch
 * gets one pinned session whose presentation can retire while a Graph receipt settles. */
/* <site id="scry.install-contextual-workstation" contributes="assertion:ContextMenuScopedLifetime assertion:ScryProviderAndActivationIndependence assertion:UncertainMutationContinuity"/> */
export function createContextualScryDefinition(
  reader: (context: ApplicationContext, signal: AbortSignal) => KnowledgeReader,
  creator: (context: ApplicationContext, signal: AbortSignal) => ScryEntityCreator,
  installation: AbortSignal,
  input = installScryInputProvider(installation),
): ApplicationDefinition {
  const recovery = createScryRecovery();

  return {
    key: contextualScryKey, title: 'Entity Linking Window', launcher: false, persistent: false,
    presentation: 'optional', requires: [scryAvailability],
    start(context, intent) {
      // Desktop pins this generation. The description selects the proof to
      // check and cannot itself redeem either source or acquire a writer.
      const kind = context.capability(scryAvailability);
      if (kind === 'folio') return startSpatialScry(context,intent,{reader,installation,input,recovery,
        borrow:(signal: AbortSignal, settling: (active:boolean)=>void) =>
          borrowContextualCreator(context,signal,creator,settling)});
      if (kind !== 'edition' || !editionPorts.passages.read(context))
        throw Error('Scry needs an eligible Edition publication.');
      const takeInline = (intent.argument as {[inlineOffer]?:()=>InlineScryOffer})?.[inlineOffer];
      if (takeInline && intent.sourceId) {
        const source = takeInline();
        const signal = AbortSignal.any([source.lifetime,context.sourceSignal,context.signal,installation]);
        signal.throwIfAborted();
        const knowledge = reader(context,signal);
        let settling = false;
        const retireSettled = () => {
          if (signal.aborted && !settling && !context.signal.aborted) void context.close().catch(report);
        };
        signal.addEventListener('abort', () => { source.retire(); retireSettled(); }, {once:true});
        source.attach({signal,knowledge,recovery,input,borrowCreator:() =>
          borrowContextualCreator(context,signal,creator,value=>{settling=value;if(!value)retireSettled();})});
        return {canClose:() => {source.retire();return !settling;}};
      }
      const take = (intent.argument as { [contextualOffer]?: () => ScrySource })?.[contextualOffer];
      if (!take || !intent.sourceId) throw Error('Scry needs an eligible Flint selection.');
      const source = take();
      const local = new AbortController();
      const signal = AbortSignal.any([local.signal, source.lifetime, context.sourceSignal, context.signal, installation]);
      signal.throwIfAborted();
      const knowledge = reader(context, signal);
      let window: HostedWindow | undefined;
      let settlingCreation = false;
      let dismissing = false;

      /** Drop presentation and focus authority while allowing an accepted
       * creation's authenticated receiver to record its independent outcome. */
      function dismiss(restore: boolean, requestClose = true) {
        if (local.signal.aborted || dismissing) return;
        dismissing = true;
        const frame = window && (window.body.closest('.pane') ?? window.body);
        const held = frame?.contains(source.host.document.activeElement);
        if (window) {
          window.close();
          if (restore && held) source.restore();
        } else source.host.close(restore);
        local.abort();
        if (requestClose) retireSettledApplication();
      }
      function retireSettledApplication() {
        if (signal.aborted && !settlingCreation && !context.signal.aborted) void context.close().catch(report);
      }
      source.host.signal.addEventListener('abort', () => {
        if (!window && !local.signal.aborted && !dismissing) {
          local.abort();
          retireSettledApplication();
        }
      }, { once: true });
      signal.addEventListener('abort', () => {
        window?.close();
        if (!local.signal.aborted) dismiss(false);
      }, { once: true });
      const stopSource = source.observeWithdrawal(() => dismiss(false));
      signal.addEventListener('abort', stopSource, { once: true });

      function borrowCreator(): ScryEntityCreator {
        return borrowContextualCreator(context,signal,creator,value=>{
          settlingCreation=value;
          if (!value) retireSettledApplication();
        });
      }
      mountScryPassagePanel(source, {
        signal, knowledge, recovery, borrowCreator, input, dismiss,
        showWindow(node, bounds, admit, route, focusTarget) {
          source.host.signal.throwIfAborted();
          source.requireSource();
          window = context.window(bounds, admit);
          node.dataset.hosted = 'true';
          window.body.append(node);
          window.preferFocus?.(focusTarget);
          node.addEventListener('keydown', event => {
            if (route(event)) { event.preventDefault(); event.stopPropagation(); }
          }, { signal });
          // Mount first, then consume the contextual presentation. The
          // independent source borrow remains pinned after the menu retires.
          source.holdContextSpace?.(signal);
          source.host.close(false);
          window.activate();
          return window;
        },
      });
      return { canClose: () => { dismiss(true, false); return !settlingCreation; } };
    },
  };
}


/** Borrow the existing narrow creator for either Scry presentation. Keep the
 * authenticated receiver while its independent operation settles. */
function borrowContextualCreator(context: ApplicationContext, signal: AbortSignal,
  creator: (context: ApplicationContext, signal: AbortSignal) => ScryEntityCreator,
  settling: (active: boolean) => void): ScryEntityCreator {
  signal.throwIfAborted();
  const port = creator(context,context.signal);
  return {
    identify: port.identify,
    captureOrigin: port.captureOrigin,
    async create(request, admission) {
      signal.throwIfAborted();
      settling(true);
      try {
        const record = await port.create(request, admission ? AbortSignal.any([signal,admission]) : signal);
        return {id:record.id,name:record.name,...(record.target && {target:{...record.target}})};
      } catch(error) {
        if ((error as {name?:unknown})?.name === 'AbortError')
          throw Object.assign(Error('Creation acknowledgement unavailable.'),{code:'uncertain'});
        throw error;
      } finally { settling(false); }
    },
  };
}
