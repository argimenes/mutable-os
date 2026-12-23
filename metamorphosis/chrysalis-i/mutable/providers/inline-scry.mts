/** Own one eligible native occurrence's Inline Entity Linking interaction.
 * The native gateway and checked lease remain the only authorial writers.
 * The contextual participant owns qualified reads and independent creation.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — this mount.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) — Block-local scalar boundary.
 * [Entity](../../../ontology/glossary.md#concept-entity) — current qualified Cabinet record.
 */
import type { ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import type { PresentationInspection, TextSurface } from '@metamorphosis/chrysalis-i1/html';
import { isCabinetKnowledgeTarget, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { readCharacterStandoff } from '@metamorphosis/chrysalis-i1';
import { editionProperties } from '../../media/vocabulary.mjs';
import { segmentLogicalWords } from '../../html/cell-runs.ts';
import type { FreshOccurrenceInput, LocalOccurrenceReceipt, InputSettlement } from '../../html/occurrence-input-effects.ts';
import type { KnowledgeReader, KnowledgeRecord, KnowledgeTarget } from '../knowledge-contracts.mts';
import { openInlineScry, type InlineScryAccess } from './scry-context.mts';
import { canonicalScryQuery } from './scry-link-text.mts';
import { resolveAuthoringEntity } from '../semantic-authoring.mjs';
import { writeInkRange } from './flint-context-menu.mts';
import { el, report } from '../ui.mjs';
import type { ScryCreationRequest } from './scry-operations.mts';
import type { Splice } from '../../sdk.ts';

type Page = Awaited<ReturnType<KnowledgeReader['search']>>;
type Variant = 'square' | 'round';
interface Capture {
  /** Current half-open native scalar extent and actual owner revision. */
  start: number; end: number; revision: number;
}
interface PendingSymbol {
  /** Exact physically typed symbol at its original admitted input selection. */
  text: string; start: number; end: number; revision: number;
  /** A physical closer refers to this specific active effect. */
  closing: boolean;
}
interface ActiveInline {
  readonly lifetime: AbortController;
  /** Distinct native effect selected by the fresh opener pair. */
  readonly variant: Variant;
  /** Two occurrence-owned generated runs with zero native scalar length. */
  readonly open: HTMLElement;
  readonly close: HTMLElement;
  /** Compact contextual presentation, retired with this activation. */
  readonly drawer: HTMLElement;
  /** Independently anchored current native capture; never inferred from DOM text. */
  capture: Capture;
  /** Per-activation boundary unit, changed by Tab without editing or querying. */
  unit: 'word' | 'grapheme';
  /** Current immutable source/action generation, including equal-looking renewal. */
  intent: object;
  /** Current actual following wording, bounded by the admitted query limit. */
  query: string;
  /** Pinned contextual reader/creator, supplied after eligible application launch. */
  access?: InlineScryAccess;
  /** Durable Cabinet identity resolved by that reader. */
  cabinet?: string;
  /** Retired on changed query, refresh or effect retirement. */
  request?: AbortController;
  /** Current detached settled page, absent during pending/unavailable lookup. */
  page?: Page;
  /** Exact current row identity; nomination carries no effect authority. */
  nominee?: KnowledgeRecord;
  /** Current search/operation outcome; notice retains an explicit name-drift prompt. */
  status: string;
  notice?: string;
  /** Reserve one explicit action through asynchronous current admission. */
  busy: boolean;
  /** Suppress self-withdrawal only during the synchronous checked native writer. */
  committing: boolean;
  /** Captured creator operation ignores its own commit notice, not other source changes. */
  createdId?: string;
  route?: ReturnType<InlineScryAccess['input']['open']>;
  /** Latest actual eligible inverse image; only reused when the exact native
   * replay corresponds and capture intent has not since changed. */
  readonly redo: { splice: Splice; before: Capture; after: Capture }[];
  /** Existing occurrence geometry cadence, released on retirement of this pair. */
  readonly frame: ReturnType<PresentationInspection['frame']['reactions']>;
}
const validName = (value: string) => Boolean(value.trim() && value.length <= 1000 && value.isWellFormed());

/** Bind the approved optional occurrence input participant at the owning
 * mounted Text session. Pending-symbol registration lets manual Save settle
 * just the currently pending physical input of its own file. */
export function bindInlineEntityLinking(
  context: ApplicationContext,
  lease: Resource,
  surface: TextSurface,
  inspection: PresentationInspection,
  registerPending: (settle: (() => void) | undefined) => void,
) {
  const effects = surface.inputEffects;
  if (!effects) return;
  const editor = surface.editor;
  const epoch = lease.epoch;
  const document = surface.element.ownerDocument;
  let active: ActiveInline | undefined;
  let pending: PendingSymbol | undefined;
  /** No owner revision subscription while this occurrence has no live/pending effect. */
  let stopOwner: (() => void) | undefined;
  function reconcileOwnerInterest() {
    if (active || pending) {
      stopOwner ??= editor.subscribeOwner('revision', () => {
        if (!effects!.dispatching() && !active?.committing) {
          if (pending) settlePending('dispose');
          retire();
        }
      });
    } else { stopOwner?.(); stopOwner = undefined; }
  }
  // Native side at the exact next local receipt. Ordinary editor text and
  // selection still belong to the native gateway.
  let insertionInside: boolean | undefined;
  const currentSource = () => !surface.signal.aborted && !lease.closed &&
    lease.epoch === epoch && editor.target.owner === lease.owner &&
    surface.element.isConnected && surface.element.isContentEditable && !surface.element.closest('[hidden],[inert]');
  function requireSource(session: ActiveInline) {
    if (!currentSource() || active !== session || session.lifetime.signal.aborted ||
      editor.revision !== session.capture.revision || lease.revision !== session.capture.revision)
      throw Error('Inline source changed. Select the passage again.');
  }
  function setPending(symbol: PendingSymbol | undefined) {
    pending = symbol;
    reconcileOwnerInterest();
    registerPending(symbol ? () => settlePending('save') : undefined);
  }
  /** Withdraw only this pair, requests, reactions and generated DOM. Independent creation receipts remain owned by the contextual installation. */
  function retire(session = active) {
    if (!session || active !== session) return;
    active = undefined;
    reconcileOwnerInterest();
    session.request?.abort();
    session.lifetime.abort();
    session.frame.dispose();
    session.drawer.remove();
    effects!.setRuns([]);
  }
  /** Resolve a genuinely typed but incomplete symbol through the originating native gateway, exactly once, or expose recovery. */
  function settlePending(reason: InputSettlement) {
    const session = active;
    if (session && (reason === 'composition' || reason === 'clipboard')) {
      const selection = surface.selection();
      insertionInside = !!selection && ((selection.head === session.capture.start && effects!.side(session.open) === 'after') ||
        (selection.head === session.capture.end && effects!.side(session.close) === 'before'));
    }
    const symbol = pending;
    if (!symbol) return;
    setPending(undefined);
    if (!currentSource() || editor.revision !== symbol.revision || reason === 'dispose') {
      report('Uninstalled typed punctuation: ' + symbol.text + '. Copy this symbol to an eligible source.');
      return;
    }
    if (!effects!.literal(symbol.start, symbol.end, symbol.text, symbol.revision)?.changed)
      report('Uninstalled typed punctuation: ' + symbol.text + '. Copy this symbol to an eligible source.');
  }
  function invalidate(session: ActiveInline) { session.intent = {}; }

  /** Rebase the independent scalar anchors only from this occurrence's native
   * receipt. Interior/outside affinity follows the physical insertion side. */
  function rebaseGap(gap: number, splice: Splice, right: boolean) {
    const end = splice.at + splice.removedScalars;
    if (gap < splice.at) return gap;
    if (gap > end) return gap + splice.insertedScalars - splice.removedScalars;
    if (gap === splice.at) return right ? splice.at + splice.insertedScalars : splice.at;
    if (gap === end) return splice.at + splice.insertedScalars;
    return splice.at;
  }
  function localReceipt({ receipt, delta, kind }: LocalOccurrenceReceipt) {
    const session = active;
    if (!session || session.committing) return;
    if (!delta || delta.baseRevision !== session.capture.revision || delta.revision !== receipt.revision) { retire(session); return; }
    invalidate(session);
    const before = { ...session.capture };
    if (delta.splices) { retire(session); return; }
    const splice = delta.splice;
    let wordingChanged = false;
    if (splice) {
      const { start, end } = before;
      const redo = session.redo.at(-1);
      const inner = insertionInside ?? (splice.at > start && splice.at < end);
      wordingChanged = (splice.removedScalars > 0 && splice.at < end && splice.at + splice.removedScalars > start) ||
        (splice.insertedScalars > 0 && (splice.at > start && splice.at < end || inner && (splice.at === start || splice.at === end)));
      if (kind === 'redo' && redo && redo.splice.at === splice.at &&
        redo.splice.removed === splice.inserted && redo.splice.inserted === splice.removed &&
        start === redo.after.start && end === redo.after.end) {
        session.capture = { ...redo.before, revision: receipt.revision };
        wordingChanged = true;
        session.redo.pop();
      } else {
        // A replay insertion at a seam has no reliable visual-side provenance
        // unless the exact undo image above is still available.
        if ((kind === 'redo' || kind === 'undo') && splice.insertedScalars &&
          (splice.at === start || splice.at === end) && insertionInside === undefined) { retire(session); return; }
        session.capture = {
          start: rebaseGap(start, splice, !inner && splice.at === start),
          end: rebaseGap(end, splice, inner && splice.at === end || splice.at < end),
          revision: receipt.revision,
        };
        if (kind === 'undo') session.redo.push({ splice, before, after: { ...session.capture } });
        else session.redo.length = 0;
      }
    } else { session.capture = { ...before, revision: receipt.revision }; render(session); return; }
    const inner = insertionInside;
    insertionInside = undefined;
    if (session.capture.end < session.capture.start) { retire(session); return; }
    showRuns(session);
    const current = surface.selection();
    if (inner && current?.anchor === current?.head) {
      if (current?.head === session.capture.end) effects!.place(session.close, 'before');
      else if (current?.head === session.capture.start) effects!.place(session.open, 'after');
    }
    if (wordingChanged) refreshQuery(session); else render(session);
  }

  /** Start around the selected wording, the following word/suffix, or an
   * initially coincident gap. Word discovery occurs on explicit invocation. */
  function initialCapture(start: number, end: number): Capture {
    if (start === end) {
      const unit = editor.unitAt(start);
      const word = Array.from(segmentLogicalWords(editor.read())).find(item => item.isWordLike && item.index <= unit && unit < item.index + item.segment.length);
      if (word) end = editor.scalarAt(word.index + word.segment.length);
    }
    return { start, end, revision: editor.revision };
  }
  /** Reposition two generated DOM runs while retaining the eligible native caret side at an unchanged seam. */
  function showRuns(session: ActiveInline) {
    const openSide = effects!.side(session.open), closeSide = effects!.side(session.close);
    effects!.setRuns([{ element: session.open, gap: session.capture.start }, { element: session.close, gap: session.capture.end }]);
    const selection = surface.selection();
    if (selection && selection.head === selection.anchor) {
      if (openSide && selection.head === session.capture.start) effects!.place(session.open, openSide);
      else if (closeSide && selection.head === session.capture.end) effects!.place(session.close, closeSide);
    }
    schedulePlacement(session);
  }
  const placementKey = {};
  /** Measure only the generated closing seam through the existing occurrence frame, then paint the compact drawer. */
  function schedulePlacement(session: ActiveInline) {
    const frame = session.frame;
    frame.enqueue('measure', placementKey, () => {
      if (active !== session) return;
      if (!currentSource()) { retire(session); return; }
      const rect = session.close.getBoundingClientRect();
      const width = Math.min(390, Math.max(210, document.documentElement.clientWidth - 20));
      const left = Math.max(8, Math.min(rect.left, document.documentElement.clientWidth - width - 8));
      const top = Math.max(8, Math.min(rect.bottom + 5, document.documentElement.clientHeight - 230));
      frame.enqueue('paint', placementKey, () => {
        if (active !== session) return;
        Object.assign(session.drawer.style, { left: left + 'px', top: top + 'px', width: width + 'px' });
      });
    });
  }

  function startPair(symbol: PendingSymbol) {
    retire();
    const variant = symbol.text === '[' ? 'square' : 'round';
    const open = el('span', 'inline-scry-marker', variant === 'square' ? '[[' : '((');
    const close = el('span', 'inline-scry-marker', variant === 'square' ? ']]' : '))');
    for (const marker of [open, close]) { marker.setAttribute('aria-hidden', 'true'); marker.style.userSelect = 'none'; }
    const drawer = el('section', 'inline-scry-drawer');
    drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-label', 'Inline Entity Linking');
    const session: ActiveInline = {
      lifetime: new AbortController(), variant, open, close, drawer, capture: initialCapture(symbol.start, symbol.end),
      unit: 'word', intent: {}, query: '', status: 'Opening Cabinet reader…', busy: false, committing: false, redo: [], frame: inspection.frame.reactions(),
    };
    active = session;
    reconcileOwnerInterest();
    const stopGeometry = inspection.observeGeometry(() => schedulePlacement(session));
    session.lifetime.signal.addEventListener('abort', stopGeometry, { once: true });
    document.body.append(drawer);
    drawer.addEventListener('keydown', event => {
      if ((session.route?.route(event) ?? routeKey(session, event))) { event.preventDefault(); event.stopPropagation(); }
    }, { signal: session.lifetime.signal });
    document.addEventListener('focusin', event => {
      if (active !== session) return;
      const target = event.target;
      if (target instanceof HTMLElement && target !== surface.element && target.matches('.flow[contenteditable]')) retire(session);
    }, { signal: session.lifetime.signal });
    showRuns(session);
    effects!.place(open, 'after');
    render(session);
    openInlineScry(context, {
      lifetime: session.lifetime.signal,
      requireSource: () => requireSource(session),
      attach(access) {
        requireSource(session);
        session.access = access;
        session.route = access.input.open(access.signal, (_mode, event) => routeKey(session, event) ? 'consume' : 'native');
        session.route.enter('inline');
        void access.knowledge.referenceCabinet?.(access.signal).then(cabinet => {
          requireSource(session);
          session.cabinet = cabinet;
          access.recovery.observe(cabinet, () => render(session), access.signal);
          refreshQuery(session, true);
          access.knowledge.observe(event => {
            if (event.kind !== 'entities' || active !== session) return;
            if (session.createdId === event.id) { session.request?.abort(); session.page = undefined; session.nominee = undefined; render(session); return; }
            // A commit notice is a change signal, not a determination that
            // the current explicit selection or complete-zero intent changed.
            // An outstanding initial page can be reacquired; admitted pages
            // are checked by the actual owner on the next authorial gesture.
            if (!session.page && !session.busy) refreshQuery(session, true);
          }, access.signal);
        }).catch(error => { if (active === session) { session.status = String(error.message ?? error); render(session); } });
      },
      retire: () => retire(session),
      refuse(reason) { if (active === session) { session.status = reason; render(session); } },
    });
  }

  /** Claim fresh physical delimiters before their native replacement. Other
   * input remains the actual gateway's normal native operation. */
  function beforeInput(input: FreshOccurrenceInput): 'delegate' | 'consume' | 'recompute' {
    const { event, start, end, revision } = input;
    const symbol = event.isTrusted && event.inputType === 'insertText' && event.data?.length === 1 ? event.data : undefined;
    if (pending) {
      const original = pending;
      if (original.revision === revision && original.start === start && original.end === end && symbol === original.text) {
        setPending(undefined);
        if (original.closing && active) {
          const session = active;
          try {
            requireSource(session);
            session.committing = true;
            const receipt = effects!.surround(session.capture.start, session.capture.end, session.open.textContent!, session.close.textContent!, revision);
            if (receipt?.changed) retire(session);
            else {
              setPending({ text: symbol + symbol, start, end, revision, closing: true });
              session.status = 'Literal close refused. Physically typed punctuation retained: ' + symbol + symbol;
              report(session.status);
              render(session);
            }
          } finally { session.committing = false; }
        } else if (!original.closing) startPair(original);
        return 'consume';
      }
      settlePending('navigation');
      return 'recompute';
    }
    const session = active;
    if (session) {
      const atStart = start === end && start === session.capture.start;
      const atEnd = start === end && start === session.capture.end;
      insertionInside = (atStart && effects!.side(session.open) === 'after') || (atEnd && effects!.side(session.close) === 'before') ||
        (start > session.capture.start && end < session.capture.end);
      if (atEnd && effects!.side(session.close) === 'before' && symbol === (session.variant === 'square' ? ']' : ')')) {
        setPending({ text: symbol, start, end, revision, closing: true }); return 'consume';
      }
    } else if (symbol === '[' || symbol === '(') {
      setPending({ text: symbol, start, end, revision, closing: false }); return 'consume';
    }
    return 'delegate';
  }

  /** Query only a changed effective current native phrase (or explicit
   * page/refresh); no native file, independent retrieval or global scans. */
  function refreshQuery(session: ActiveInline, force = false, after?: string) {
    if (active !== session) return;
    const { start, end } = session.capture;
    const phrase = end - start <= 1000 ? editor.readRange(start, end) : '';
    if (!force && phrase === session.query) { render(session); return; }
    session.query = phrase;
    session.notice = undefined;
    session.request?.abort(); session.page = undefined; session.nominee = undefined;
    invalidate(session);
    if (!validName(phrase)) { session.status = start === end ? 'Empty capture' : 'Enter nonblank valid wording'; render(session); return; }
    const access = session.access, cabinet = session.cabinet;
    if (!access || !cabinet) { render(session); return; }
    const request = new AbortController(); session.request = request;
    const signal = AbortSignal.any([request.signal, access.signal]);
    session.status = 'Searching Cabinet…'; render(session);
    const filter = canonicalScryQuery({ term: phrase, field: 'name-or-alias', match: 'contains', sort: 'name', direction: 'asc' });
    void access.knowledge.search('entities', { ...filter, limit: 10, candidateDetails: true, canonical: { ...filter.canonical!, ...(after && { after }) } }, signal).then(page => {
      if (signal.aborted || active !== session || session.request !== request) return;
      requireSource(session);
      if (!page.consistency) throw Error('Current Cabinet observation unavailable');
      session.page = page;
      session.nominee = eligibleRows(session)[0];
      session.status = (page.total ?? page.rows.length) + ' matching Entities' + (page.unresolved !== 0 || page.total === undefined ? ' · Partial coverage' : '');
      render(session);
    }).catch(error => { if (!signal.aborted && active === session) { session.status = String(error.message ?? error); render(session); } });
  }
  function eligibleRows(session: ActiveInline) {
    return (session.page?.rows ?? []).filter(record => !record.deleted && isCabinetKnowledgeTarget(record.target, 'entities') && record.target?.cabinet === session.cabinet);
  }
  function nominate(session: ActiveInline, record: KnowledgeRecord | undefined) {
    if (!record || !eligibleRows(session).includes(record)) return;
    invalidate(session); session.nominee = record; render(session);
  }
  function zero(session: ActiveInline) {
    return session.page?.total === 0 && session.page.unresolved === 0 && !!session.page.consistency && !!session.page.zeroObservation && !session.page.rows.length;
  }
  /** Move a single ACMS edge in native scalar gaps, applying the chosen existing word or grapheme segmentation. Logical motion never writes Text. */
  function moveEdge(session: ActiveInline, edge: 'start' | 'end', direction: 'previous' | 'next') {
    requireSource(session);
    const at = session.capture[edge];
    let moved: number | undefined;
    if (session.unit === 'grapheme') {
      const chars = readCharacterStandoff(editor), gap = chars.toCharacterGap(at);
      if (gap !== undefined) { const adjacent = chars.adjacentGap(gap, direction); if (adjacent !== undefined) moved = chars.toScalarGap(adjacent); }
    } else {
      const unit = editor.unitAt(at);
      for (const word of segmentLogicalWords(editor.read())) {
        if (!word.isWordLike) continue;
        const boundary = edge === 'start' ? word.index : word.index + word.segment.length;
        if (direction === 'previous' && boundary >= unit) break;
        if (direction === 'next' && boundary <= unit) continue;
        moved = editor.scalarAt(boundary);
        if (direction === 'next') break;
      }
    }
    if (moved === undefined) return;
    const next = edge === 'start' ? Math.min(moved, session.capture.end) : Math.max(moved, session.capture.start);
    if (next === at) return;
    session.capture = { ...session.capture, [edge]: next };
    session.redo.length = 0;
    invalidate(session); showRuns(session); refreshQuery(session);
  }
  function toggleUnit(session: ActiveInline) { session.unit = session.unit === 'word' ? 'grapheme' : 'word'; render(session); }

  /** Reassess only this deliberately selected Entity in the current canonical
   * predicate. D2 retains its exact reference read plus singleton consent.
   * The owner returns today's preferred wording from the same rank snapshot. */
  async function checkObservation(session: ActiveInline, page: Page, target: KnowledgeTarget) {
    const access = session.access!;
    const filter = canonicalScryQuery({ term: session.query, field: 'name-or-alias', match: 'contains', sort: 'name', direction: 'asc' });
    const query = {
      ...filter, limit: 100, canonical: {
        ...filter.canonical!, rankOnly: true, consent: true as const, reassess: true as const, consistency: page.consistency, members: [target],
      }
    };
    const gesture = session.intent;
    let result;
    try { result = await access.knowledge.search('entities', query, access.signal); }
    catch (error) {
      if ((error as { code?: string })?.code !== 'changed' || session.intent !== gesture || session.page !== page) throw error;
      requireSource(session);
      result = await access.knowledge.search('entities', query, access.signal);
    }
    const rank = result.ranks?.[0];
    if (session.page !== page || !result.consistency || result.unresolved !== 0 || result.total !== 1 ||
        result.rows.length || result.ranks?.length !== 1 ||
        entityReferenceKey(rank?.target) !== entityReferenceKey(target) || typeof rank?.name !== 'string')
      throw Object.assign(Error('Entity matches changed. Choose the current result.'), { code: 'changed' });
    return rank.name;
  }
  /** Refresh materially changed results for a new explicit gesture; preserve
   * unrelated error reporting and never substitute another intended target. */
  function refuseObservation(session: ActiveInline, page: Page | undefined, error: unknown) {
    if (page && session.page === page && (error as { code?: string })?.code === 'changed') {
      refreshQuery(session, true);
      session.notice = 'Entity matches changed. Choose the current result.';
    } else session.status = String((error as Error).message ?? error);
    render(session);
  }
  /** Install one typed native reference using the same admitted Link or replacement-with-annotation owner. Returns the actual native receipt. */
  function installLink(session: ActiveInline, target: KnowledgeTarget, replacement?: string) {
    requireSource(session);
    const { start, end, revision } = session.capture;
    if (start >= end || !isCabinetKnowledgeTarget(target, 'entities') || target.cabinet !== session.cabinet)
      throw Error('No eligible qualified source');
    session.committing = true;
    try {
      const property = { type: editionProperties.entityReference, value: { ...target } };
      const receipt = replacement === undefined || editor.readRange(start, end) === replacement
        ? writeInkRange(lease, editor.target, { start, end }, property, revision, session.lifetime.signal)
        : lease.semantics.replaceAndAnnotate({ target: editor.target, epoch, revision, anchor: start, head: end, lifetime: session.lifetime.signal }, replacement, property);
      if (!receipt.changed) throw Error('Native link was not installed');
      return receipt;
    } finally { session.committing = false; }
  }
  /** Reacquire an exact, in-flight selected-record read once when the Graph
   * broker reports a concurrent change signal. The same intent/source must
   * still own the gesture; ordinary errors and repeated changes propagate. */
  async function readSelectedEntity(session: ActiveInline, target: KnowledgeTarget, gesture: object) {
    const access = session.access!;
    const selected = { id: target.id, cabinet: target.cabinet, target };
    try { return await resolveAuthoringEntity(access.knowledge, selected, access.signal); }
    catch (error) {
      if ((error as { code?: string })?.code !== 'changed' || session.intent !== gesture) throw error;
      requireSource(session);
      return resolveAuthoringEntity(access.knowledge, selected, access.signal);
    }
  }
  /** Reserve explicit existing-Entity consent, then perform IEL-I's specifically approved exact and canonical observation checks. */
  async function selectEntity(session: ActiveInline) {
    const access = session.access, page = session.page, record = session.nominee;
    if (session.busy || !access || !page || !record || !record.target || session.capture.start === session.capture.end) return;
    const target = record.target, gesture = session.intent;
    session.busy = true; render(session);
    try {
      requireSource(session);
      const current = await readSelectedEntity(session, target, gesture);
      requireSource(session); if (session.intent !== gesture) return;
      if (session.variant === 'square' && current.name !== record.name) {
        refreshQuery(session, true);
        session.notice = 'Preferred wording changed. Confirm the current result.'; render(session); return;
      }
      const preferredName = await checkObservation(session, page, target);
      requireSource(session); if (session.intent !== gesture) return;
      if (session.variant === 'square' && preferredName !== record.name) {
        refreshQuery(session, true);
        session.notice = 'Preferred wording changed. Confirm the current result.'; render(session); return;
      }
      installLink(session, target, session.variant === 'square' ? preferredName : undefined);
      report('Passage linked to ' + preferredName); retire(session);
    } catch (error) { if (active === session) refuseObservation(session, page, error); }
    finally { session.busy = false; if (active === session) render(session); }
  }
  /** Admit complete-zero or separately deliberate force creation through the shared existing creator and immutable recovery slot. */
  async function createAndLink(session: ActiveInline, force: boolean) {
    const access = session.access, cabinet = session.cabinet, page = session.page;
    if (!access || !cabinet || session.busy || session.capture.start === session.capture.end ||
      !validName(session.query) || access.recovery.read(cabinet) || (!force && !zero(session))) return;
    const name = session.query.trim(), gesture = session.intent;
    session.busy = true; render(session);
    try {
      requireSource(session);
      const creator = access.borrowCreator();
      if (await creator.identify() !== cabinet) throw Error('Creator belongs to another Cabinet');
      requireSource(session); if (session.intent !== gesture) return;
      const zeroObservation = !force ? page?.zeroObservation : undefined;
      if (!force && (!zeroObservation || session.page !== page || !zero(session))) return;
      const origin = creator.captureOrigin();
      if (!origin) throw Error('Creation participation unavailable');
      const request: ScryCreationRequest = Object.freeze({ cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null, origin, name,
        ...(zeroObservation && { zeroObservation: Object.freeze({ term: session.query, proof: zeroObservation }) }) });
      session.createdId = request.id;
      const state = await access.recovery.submit(request, operation => creator.create(operation, access.signal));
      if (state.phase === 'confirmed' && active === session && session.intent === gesture) {
        await resolveAuthoringEntity(access.knowledge, { id: state.target.id, cabinet, target: state.target }, access.signal);
        requireSource(session); if (session.intent !== gesture) return;
        installLink(session, state.target);
        access.recovery.dismissReceipt(state); report('Entity created and passage linked'); retire(session);
      }
    } catch (error) { if (active === session) refuseObservation(session, page, error); }
    finally { session.createdId = undefined; session.busy = false; if (active === session) render(session); }
  }
  /** Resolve the independent receipt on explicit demand. A confirmed receipt requires fresh native Link authority. */
  async function recoverCreation(session: ActiveInline, action: 'retry' | 'abandon' | 'link' | 'dismiss') {
    const access = session.access, cabinet = session.cabinet;
    if (!access || !cabinet || session.busy) return;
    const state = access.recovery.read(cabinet);
    if (!state || state.phase === 'pending') return;
    if (action === 'dismiss' && state.phase === 'confirmed') { access.recovery.dismissReceipt(state); return; }
    if (action === 'abandon' && state.phase === 'unconfirmed') { if (document.defaultView?.confirm('Abandon recovery? The operation may already have committed. Inspect current Entities before creating again.')) access.recovery.abandon(state); return; }
    session.busy = true; render(session);
    try {
      if (action === 'retry' && state.phase === 'unconfirmed') {
        const creator = access.borrowCreator();
        if (await creator.identify() !== cabinet) throw Error('Creator belongs to another Cabinet');
        await access.recovery.submit(state.request, request => creator.create(request, access.signal), state);
      } else if (action === 'link' && state.phase === 'confirmed') {
        const gesture = session.intent;
        requireSource(session);
        await resolveAuthoringEntity(access.knowledge, { id: state.target.id, cabinet, target: state.target }, access.signal);
        requireSource(session); if (gesture !== session.intent) return;
        installLink(session, state.target); access.recovery.dismissReceipt(state); retire(session);
      }
    } catch (error) { if (active === session) session.status = String((error as Error).message ?? error); }
    finally { session.busy = false; if (active === session) render(session); }
  }
  function enter(session: ActiveInline) { if (session.nominee) void selectEntity(session); else if (zero(session)) void createAndLink(session, false); }
  function pageMove(session: ActiveInline, direction: 'previous' | 'next') {
    const cursor = session.page?.[direction]; if (cursor) refreshQuery(session, true, cursor);
  }
  /** Admit only the approved active Inline mode chords, preserving ordinary native input and nonmatching focus. */
  function routeKey(session: ActiveInline, event: KeyboardEvent) {
    if (event.isComposing || event.altKey || event.getModifierState('AltGraph')) return false;
    try { requireSource(session); } catch { retire(session); return false; }
    const { key, metaKey, ctrlKey, shiftKey } = event;
    if (key === 'Enter' && !ctrlKey && !shiftKey) { if (!event.repeat) metaKey ? void createAndLink(session, true) : enter(session); return true; }
    if (key === 'Escape' && !metaKey && !ctrlKey) { settlePending('navigation'); retire(session); return true; }
    if (key === 'Tab' && !metaKey && !ctrlKey && !shiftKey) { toggleUnit(session); return true; }
    if (ctrlKey && !metaKey && !shiftKey && /^Digit[0-9]$/.test(event.code)) { const digit = Number(event.code.at(-1)); nominate(session, eligibleRows(session)[digit === 0 ? 9 : digit - 1]); return true; }
    if (ctrlKey && !metaKey && !shiftKey && (key === 'ArrowLeft' || key === 'ArrowRight')) { pageMove(session, key === 'ArrowLeft' ? 'previous' : 'next'); return true; }
    if (!ctrlKey && shiftKey && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      moveEdge(session, metaKey ? 'start' : 'end', key === 'ArrowLeft' ? 'previous' : 'next'); return true;
    }
    if (!ctrlKey && !metaKey && !shiftKey && (key === 'ArrowUp' || key === 'ArrowDown')) {
      const rows = eligibleRows(session), index = rows.indexOf(session.nominee!);
      nominate(session, rows[index + (key === 'ArrowUp' ? -1 : 1)]); return true;
    }
    if (!metaKey && !ctrlKey && !shiftKey) {
      if ((key === 'Backspace' && effects!.side(session.open) === 'after') || (key === 'Delete' && effects!.side(session.close) === 'before')) { retire(session); return true; }
      if (key === 'ArrowLeft' || key === 'ArrowRight') for (const marker of key === 'ArrowLeft' ? [session.close, session.open] : [session.open, session.close]) {
        const side = effects!.side(marker);
        if (side === (key === 'ArrowLeft' ? 'after' : 'before')) { effects!.place(marker, key === 'ArrowLeft' ? 'before' : 'after'); return true; }
      }
    }
    return false;
  }
  function keydown(event: KeyboardEvent) {
    if (pending && event.key === 'Backspace') { setPending(undefined); return true; }
    if (pending && event.key === 'Escape') { settlePending('navigation'); retire(); return true; }
    if (pending && (/^(Arrow|Home|End|Tab)/.test(event.key) || event.metaKey || event.ctrlKey)) settlePending('navigation');
    return active ? active.route?.route(event) ?? routeKey(active, event) : false;
  }

  /** Project just this local page and its independent receipt state. Pointer
   * actions use the same current operations while preserving native focus. */
  function render(session: ActiveInline) {
    if (active !== session) return;
    const action = (label: string, run: () => void, disabled = false) => {
      const button = el('button', '', label); button.type = 'button'; button.disabled = disabled;
      button.addEventListener('pointerdown', event => event.preventDefault());
      button.addEventListener('click', run); return button;
    };
    const label = session.variant === 'square' ? 'Complete and Link' : 'Link';
    const heading = el('div', 'inline-scry-header');
    heading.append(el('strong', '', label), action(session.unit === 'word' ? 'Word' : 'Character', () => toggleUnit(session)), action('Aa · folded', () => { }, true));
    const status = el('p', '', session.status); status.setAttribute('role', 'status');
    const notice = el('p', '', session.notice ?? ''); if (session.notice) notice.setAttribute('role', 'status');
    const list = el('div', 'inline-scry-results');
    eligibleRows(session).forEach((record, index) => {
      const row = action('', () => nominate(session, record));
      row.setAttribute('aria-pressed', String(record === session.nominee));
      row.append(el('strong', '', (index === 9 ? '0' : String(index + 1)) + ' · ' + record.name));
      if (record.description) row.append(el('small', '', record.description));
      const form = record.matchingForms?.find(form => form.wording !== record.name);
      if (form) row.append(el('small', '', form.wording));
      list.append(row);
    });
    const receipt = session.cabinet && session.access?.recovery.read(session.cabinet);
    const buttons = el('div', 'inline-scry-actions');
    buttons.append(action('Previous', () => pageMove(session, 'previous'), !session.page?.previous),
      action('Next', () => pageMove(session, 'next'), !session.page?.next),
      action('Start ←', () => moveEdge(session, 'start', 'previous')), action('Start →', () => moveEdge(session, 'start', 'next')),
      action('End ←', () => moveEdge(session, 'end', 'previous')), action('End →', () => moveEdge(session, 'end', 'next')),
      action(label + ' · Enter', () => enter(session), session.busy || !session.nominee),
      ...(zero(session) ? [action('Create and Link · Enter', () => enter(session), session.busy)] : []),
      action('Create and Link · ⌘Enter', () => void createAndLink(session, true), session.busy || !session.cabinet || !!receipt || !validName(session.query)),
      action('Retry search', () => refreshQuery(session, true)), action('Cancel', () => { settlePending('navigation'); retire(session); }));
    if (receipt) {
      buttons.append(el('small', '', receipt.phase + ' · ' + receipt.request.name));
      if (receipt.phase === 'unconfirmed') buttons.append(action('Retry submitted creation', () => void recoverCreation(session, 'retry'), session.busy),
        action('Abandon recovery', () => void recoverCreation(session, 'abandon'), session.busy));
      if (receipt.phase === 'confirmed') buttons.append(action('Link recovered Entity', () => void recoverCreation(session, 'link'), session.busy || session.capture.start === session.capture.end), action('Dismiss creation receipt', () => void recoverCreation(session, 'dismiss'), session.busy));
    }
    session.drawer.replaceChildren(heading, status, notice, list, buttons);
  }
  const release = effects.register({ beforeInput, keydown, settle: settlePending, observesReceipts: () => !!(active || pending), localReceipt, withdrawn() { if (!active?.committing) { settlePending('dispose'); retire(); } } });
  surface.signal.addEventListener('abort', () => { settlePending('dispose'); retire(); release(); stopOwner?.(); }, { once: true });
}
