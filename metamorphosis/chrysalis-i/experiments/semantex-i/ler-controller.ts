/** Own one experimental LER's signals and stable row handles. The edition owns
 * membership and actual Property operations. Graph owns Knowledge acquisition.
 *
 * Glossary. [Segment](../../../ontology/glossary.md#term-segment) is an extent
 * addressed through one live occurrence. [Bounded work](../../../ontology/glossary.md#term-bounded-work)
 * compares actual work as unrelated groups grow.
 */
import { batch, createSignal, type Accessor } from 'solid-js';
import { entityReferenceFromKey, entityReferenceKey, isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { armSemanticBrush, linkCapturedSelection } from '../../mutable/semantic-authoring.mjs';
import { mountReferenceInterpretations } from '../../mutable/reference-interpretation-ui.mjs';
import { observeKnowledgeCommits, report } from '../../mutable/ui.mjs';
import type { MentionSource, PassageSource } from '../../extensions/edition-ports.mts';
import type { KnowledgeInspection, KnowledgeReader, KnowledgeRecord, KnowledgeTarget } from '../../mutable/knowledge-contracts.mts';
import { countLiveRegistration, type LERCounters } from './qualification-counters';
import type { Choice, Excerpt, MountSlot, RowCommand } from './components';

type Properties = ReadonlyMap<number, readonly number[]>;
type ReferenceStatus = KnowledgeInspection['status'] | 'pending';
type SemanticTarget = string | KnowledgeTarget;
type HistoricalOptions = Parameters<typeof mountReferenceInterpretations>[4];

/** One application supplies exactly the authority its controller can consume. */
interface LERAdmission {
  /** Detached optional qualification sink. */ counters?: LERCounters;
  /** Owns the labels, signal lifetime and mounted row DOM. */ panel: HTMLElement;
  /** One edition borrow owning live Segment addresses and Document navigation. */ source: MentionSource;
  /** Independent selection and optional authoring for that same source. */ passages?: PassageSource;
  /** Role selected by the Application composition, independent of mention demand. */ reader: KnowledgeReader;
  /** From the application and mounted source; ends all controller-owned work. */ signal: AbortSignal;
  /** Captures current declared participation and existing Graph eligibility for an explicit command. */ authoring: () => AbortSignal;
  /** Separate qualified CARDex navigation. */ inspect?: (target: KnowledgeTarget) => void;
  /** Supplies the existing historical panel's Scry and identification routes. */ historical: Omit<HistoricalOptions, 'changed'>;
}

/** Stable JSX inputs. The controller owns their values for exactly one occurrence. */
export interface LERController {
  /** Feedback for an explicit command. */ panelStatus: Accessor<string>;
  /** User-entered search fragment local to this occurrence. */ filter: Accessor<string>;
  /** Replace the filter and recalculate the visible order. */ setFilter: (value: string) => void;
  /** Current explicit sorting rule. */ sort: Accessor<string>;
  /** Stable list of explicit sort choices. */ sortOptions: readonly Choice[];
  /** Replace the sort and retain mounted row handles. */ setSort: (value: string) => void;
  /** Current selected resonance setting. */ resonance: Accessor<boolean>;
  /** Update the edition-owned resonance only on an explicit gesture. */ setResonance: (value: boolean) => void;
  /** Current optional Knowledge availability for this pinned borrow. */ knowledgeStatus: Accessor<string>;
  /** Status of this occurrence's temporary selection input mode. */ brushStatus: Accessor<string>;
  /** Release this occurrence's brush, when armed. */ cancelBrush: () => void;
  /** Ordered handles whose identity survives updates and reordering. */ visibleRows: Accessor<readonly EntityRow[]>;
}

/** One qualified or unresolved reference group, scoped to the current occurrence. */
interface EntityRow {
  /** Edition reference key, qualified by Cabinet where applicable. */ identity: string;
  /** Lookup address derived from that key, independent of record revisions. */ target: SemanticTarget;
  /** Current edition-owned mapping from Property to Segment handles. */ properties: Properties;
  /** Increment on request submission; matching settlement alone may publish. */ request: number;
  /** Latest eligible title or original lexical fallback. */ name: Accessor<string>;
  /** Number of Segments in this group, computed from affected membership. */ count: Accessor<number>;
  /** Replace this group's presentation count only. */ setCount: (value: number) => void;
  /** Publish the matching Knowledge reply. */ setResolved: (result: KnowledgeInspection) => void;
  /** True while this occurrence selects this group's excerpt scope. */ expanded: Accessor<boolean>;
  /** Toggle expanded detail in this occurrence. */ toggleExpanded: () => void;
  /** Temporarily emphasise this group's current Property IDs. */ highlight: () => void;
  /** Clear only this controller's emphasis. */ clearHighlight: () => void;
  /** Local-versus-foreign and resolution status for this row. */ diagnostic: Accessor<string>;
  /** Eligible explicit actions. */ commands: Accessor<readonly RowCommand[]>;
  /** Qualified selectable record description and address. */ detail: Accessor<string>;
  /** Stable Segment handles within the live expansion. */ excerpts: Accessor<readonly Excerpt[]>;
  /** Navigate an existing Segment handle at its current position. */ navigate: (identity: number) => void;
  /** Narrow historical evidence widget label, if supplied separately. */ interpretations: Accessor<string>;
  /** Attach the row's historical widget to its conditional presentation. */ interpretationCommands: MountSlot;
  /** Reconcile this visible expansion's excerpt membership and evidence. */ refreshExpanded: () => void;
  /** Replace this row's evidence links while its slot is mounted. */ refreshHistoricalEvidence: () => void;
  /** Drop associated reads and widget when closing this row. */ retire: () => void;
}

const sortOptions: readonly Choice[] = [{ value: 'Frequency', label: 'Frequency' }, { value: 'Name', label: 'Name' }];
const diagnostics: Record<ReferenceStatus, string> = {
  pending: 'Resolving reference', resolved: 'Resolved', missing: 'Unresolved reference',
  retired: 'Retired Entity', unqualified: 'Unrecognised Entity reference', ambiguous: 'Ambiguous reference',
  unavailable: 'Target unavailable',
};

/** Reconcile excerpt handles for one expanded row. The edition owns valid
 * Segment positions. A scope owns each Block subscription and text signal. */
function createExcerptPresentation(source: MentionSource, lifetime: AbortSignal, counters?: LERCounters) {
  const [excerpts, setExcerpts] = createSignal<readonly Excerpt[]>([]);
  const rows = new Map<number, { excerpt: Excerpt; setText: (value: string) => void }>();
  const blocks = new Map<string, { ids: Set<number>; scope: AbortController }>();

  function reconcileExpandedProperties(properties: Properties) {
    const next: Excerpt[] = [];
    const alive = new Set<number>();
    for (const entry of blocks.values()) entry.ids.clear();
    for (const mention of source.rows([...properties.values()].flat())) {
      alive.add(mention.id);
      let row = rows.get(mention.id);
      if (!row) {
        const [text, setText] = createSignal(mention.text);
        row = { excerpt: { identity: mention.id, text }, setText };
        rows.set(mention.id, row);
      } else row.setText(mention.text);
      next.push(row.excerpt);
      let block = blocks.get(mention.block);
      if (!block) {
        const ids = new Set<number>();
        const scope = new AbortController();
        block = { ids, scope };
        blocks.set(mention.block, block);
        const owner = AbortSignal.any([scope.signal, lifetime]);
        source.excerpts(mention.block, ids, (id, text) => {
          if (!owner.aborted && ids.has(id)) rows.get(id)?.setText(text);
        }, owner);
        countLiveRegistration(counters, 'excerpts', owner);
      }
      block.ids.add(mention.id);
    }
    for (const id of rows.keys()) if (!alive.has(id)) rows.delete(id);
    for (const [id, block] of blocks) if (!block.ids.size) {
      block.scope.abort();
      blocks.delete(id);
    }
    setExcerpts(next);
  }

  function releaseExcerptSubscriptions() {
    for (const block of blocks.values()) block.scope.abort();
    blocks.clear();
    rows.clear();
    setExcerpts([]);
  }

  return { excerpts, reconcileExpandedProperties, releaseExcerptSubscriptions };
}

/** Mount the state behind the generated LER view and subscribe to actual source
 * deltas. Ordinary typing with unchanged membership never enters this owner. */
export function createLERController(admission: LERAdmission): LERController {
  const { source, panel, reader, passages, signal, counters } = admission;
  const [filter, updateFilter] = createSignal('');
  const [sort, updateSort] = createSignal('Frequency');
  const [resonance, updateResonance] = createSignal(source.resonance);
  const [panelStatus, setPanelStatus] = createSignal('');
  const [knowledgeStatus, setKnowledgeStatus] = createSignal('Checking Cabinet Knowledge');
  const [visibleRows, setVisibleRows] = createSignal<readonly EntityRow[]>([]);
  const [expanded, setExpanded] = createSignal<EntityRow>();
  const [canLink, setCanLink] = createSignal(false);
  const [brushRow, setBrushRow] = createSignal<EntityRow>();
  const emphasis = Symbol('Semantex LER emphasis');
  const rows = new Map<string, EntityRow>();
  const pending = new Map<EntityRow, number>();
  let groups: ReturnType<MentionSource['observe']>;
  let cabinet: string | undefined;
  let resolutionScheduled = false;
  let cancelBrush: (() => void) | undefined;
  let highlighted: EntityRow | undefined;
  // One recovery widget belongs to the actual instrument and its source. Row
  // slots can disappear while the original attempt is still in flight.
  const recoveryPanel = document.createElement('div');
  recoveryPanel.className = 'ler-interpretation-recovery';
  panel.append(recoveryPanel);
  signal.addEventListener('abort', () => recoveryPanel.remove(), { once: true });
  const historical = mountReferenceInterpretations(recoveryPanel, source, reader, signal, {
    ...admission.historical, retainUncertainAttempt: true,
    changed: () => expanded()?.refreshHistoricalEvidence(),
  });

  function reportCommandError(error: unknown) {
    if (!signal.aborted) {
      setPanelStatus(error instanceof Error ? error.message : String(error));
      report(error);
    }
  }

  /** Preserve browser focus if Solid moves the same keyed DOM node. */
  function publishRowOrder(order: readonly EntityRow[]) {
    const previous = visibleRows();
    if (previous.length === order.length && order.every((row, index) => row === previous[index])) return;
    const focussed = panel.contains(document.activeElement) ? document.activeElement as HTMLElement : undefined;
    setVisibleRows(order);
    if (focussed) queueMicrotask(() => {
      if (!signal.aborted && focussed.isConnected && document.activeElement === document.body)
        focussed.focus({ preventScroll: true });
    });
  }
  const compare = (a: EntityRow, b: EntityRow) =>
    (sort() === 'Frequency' ? b.count() - a.count() : 0) || a.name().localeCompare(b.name()) || a.identity.localeCompare(b.identity);
  const matches = (row: EntityRow) => (row.name() + ' ' + row.identity).toLowerCase().includes(filter().toLowerCase());
  function publishExplicitOrder() {
    if (counters) counters.rowVisits += rows.size;
    publishRowOrder([...rows.values()].filter(matches).sort(compare));
  }

  /** Reposition just the changed handles. Array movement changes order while
   * downstream Solid retains existing handles and their mounted DOM. */
  function repositionRows(affected: ReadonlySet<EntityRow>) {
    const previous = visibleRows();
    if (counters) counters.rowVisits += previous.length;
    const remaining = previous.filter(row => !affected.has(row));
    for (const row of affected) {
      if (rows.get(row.identity) !== row || !matches(row)) continue;
      let low = 0;
      let high = remaining.length;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (compare(remaining[middle], row) < 0) low = middle + 1;
        else high = middle;
      }
      remaining.splice(low, 0, row);
    }
    publishRowOrder(remaining);
  }

  /** Batch only changed keys for provider resolution. Scope and matching row
   * version are checked again after transport, even if the provider ignored abort. */
  async function resolvePendingRows() {
    resolutionScheduled = false;
    const work = [...pending];
    pending.clear();
    if (signal.aborted || !work.length) return;
    let outcomes: readonly KnowledgeInspection[];
    try {
      if (!cabinet || !reader.resolveReferences || reader.lifetime?.aborted) throw Error('Knowledge unavailable');
      outcomes = await reader.resolveReferences(work.map(([row]) => row.target), signal);
    } catch { outcomes = []; }
    if (signal.aborted) return;
    const affected = new Set<EntityRow>();
    batch(() => {
      for (const [index, [row, number]] of work.entries()) {
        if (row.request !== number || rows.get(row.identity) !== row) continue;
        row.setResolved(reader.lifetime?.aborted ? { status: 'unavailable' } : outcomes[index] ?? { status: 'unavailable' });
        row.refreshExpanded();
        affected.add(row);
      }
      if (affected.size) repositionRows(affected);
    });
  }

  function queueRowResolution(row: EntityRow) {
    pending.set(row, ++row.request);
    if (resolutionScheduled) return;
    resolutionScheduled = true;
    queueMicrotask(() => void resolvePendingRows());
  }

  /** Dispatch one explicit link or brush command through current borrowed authority. */
  function runAuthoringCommand(row: EntityRow, target: KnowledgeRecord, brush: boolean) {
    if (!passages || signal.aborted) return;
    if (brush && brushRow() === row) { cancelBrush?.(); return; }
    try {
      const lifetime = AbortSignal.any([signal, admission.authoring()]);
      const captured = passages.capture(lifetime);
      if (!captured.link) return;
      if (!brush) {
        void linkCapturedSelection(reader, captured, target, lifetime, false).catch(reportCommandError);
        return;
      }
      cancelBrush?.();
      setBrushRow(row);
      cancelBrush = armSemanticBrush(passages, reader, target, lifetime, () => {
        if (brushRow() === row) { setBrushRow(undefined); cancelBrush = undefined; }
      }, reportCommandError);
      captured.restore();
    } catch (error) {
      if (brushRow() === row) { cancelBrush?.(); setBrushRow(undefined); }
      reportCommandError(error);
    }
  }

  /** Construct the unique handle representing a new membership group. */
  function createEntityRow(identity: string): EntityRow {
    const target: SemanticTarget = entityReferenceFromKey(identity);
    const label = typeof target === 'string' ? target : target.id + ' · ' + target.cabinet;
    const [count, setCount] = createSignal(0);
    const [resolved, setResolved] = createSignal<KnowledgeInspection>();
    const detail = createExcerptPresentation(source, signal, counters);
    const name = () => resolved()?.record?.name ?? (typeof target === 'string' ? target : target.id);
    const record = () => resolved()?.record;
    const status = () => resolved()?.status ?? 'pending';
    const linkable = () => status() === 'resolved' && !record()?.deleted && entityReferenceKey(record()?.target) === identity;
    const destination = () => record()?.target ?? target;
    let refreshInterpretation: (() => void) | undefined;
    function clearHighlight() {
      if (!signal.aborted && highlighted === row) { highlighted = undefined; source.emphasise(emphasis); }
    }
    const commands: RowCommand[] = [];
    if (passages?.observeSelection) commands.push({
      label: () => 'Link selection to ' + name(), glyph: '🔗︎', enabled: () => canLink() && linkable(),
      run: () => { const selected = record(); if (selected && linkable()) runAuthoringCommand(row, selected, false); },
    });
    if (passages?.borrowInput) commands.push({
      label: () => 'Semantic Brush for ' + name(), glyph: '🖌︎', enabled: () => linkable() || brushRow() === row, pressed: () => brushRow() === row,
      run: () => {
        if (brushRow() === row) { cancelBrush?.(); return; }
        const selected = record();
        if (selected && linkable()) runAuthoringCommand(row, selected, true);
      },
    });
    commands.push({
      label: () => 'Inspect ' + name() + ' in CARDex', glyph: '⌕', enabled: () => !!admission.inspect && isCabinetKnowledgeTarget(destination(), 'entities'),
      run: () => {
        const target = destination();
        if (!signal.aborted && isCabinetKnowledgeTarget(target, 'entities')) admission.inspect?.(target as KnowledgeTarget);
      },
    });
    const row: EntityRow = {
      identity, target, properties: new Map(), request: 0, count, setCount, setResolved, name,
      expanded: () => expanded() === row,
      toggleExpanded() {
        const previous = expanded();
        previous?.retire();
        setExpanded(previous === row ? undefined : row);
        row.refreshExpanded();
      },
      highlight() {
        if (signal.aborted || rows.get(identity) !== row) return;
        highlighted = row;
        source.emphasise(emphasis, [...row.properties.keys()]);
      },
      clearHighlight,
      diagnostic: () => cabinet && typeof target !== 'string' && target.cabinet !== cabinet
        ? 'Reference belongs to another Cabinet' : diagnostics[status()],
      commands: () => commands,
      detail: () => [record()?.type, record()?.description, label].filter(Boolean).join(' · '),
      excerpts: detail.excerpts,
      navigate: id => { if (!signal.aborted && expanded() === row) source.navigate(id); },
      interpretations: () => status() === 'unavailable' ? 'Recorded interpretations unavailable.' : '',
      interpretationCommands(element) {
        const refresh = () => historical.addPropertyEvidence(element, row.properties, status());
        refreshInterpretation = refresh;
        refresh();
        return () => { if (refreshInterpretation === refresh) refreshInterpretation = undefined; };
      },
      refreshHistoricalEvidence: () => refreshInterpretation?.(),
      refreshExpanded() {
        if (expanded() !== row || !matches(row)) return;
        detail.reconcileExpandedProperties(row.properties);
        refreshInterpretation?.();
      },
      retire() { detail.releaseExcerptSubscriptions(); clearHighlight(); },
    };
    return row;
  }

  /** Apply only the semantic membership keys reported by the edition publisher. */
  function applyMembershipChanges(keys: Iterable<string>) {
    const affected = new Set<EntityRow>();
    batch(() => {
      for (const key of keys) {
        const properties = groups.get(key);
        const previous = rows.get(key);
        if (!properties) {
          if (!previous) continue;
          previous.retire();
          if (expanded() === previous) setExpanded(undefined);
          if (brushRow() === previous) cancelBrush?.();
          rows.delete(key);
          pending.delete(previous);
          affected.add(previous);
          continue;
        }
        const row = previous ?? createEntityRow(key);
        rows.set(key, row);
        row.properties = properties;
        row.setCount([...properties.values()].reduce((total, segments) => total + segments.length, 0));
        row.refreshExpanded();
        affected.add(row);
        if (!previous) queueRowResolution(row);
      }
      if (affected.size) repositionRows(affected);
    });
  }

  /** Install independent mention demand even when Graph is unavailable. */
  /* <site id="semantex.consume-ler-membership" contributes="assertion:MentionProjectionConsumerIndependence"/> */
  function connectMentionDemand(qualifiedCabinet?: string) {
    if (signal.aborted) return;
    try {
      groups = source.observe(applyMembershipChanges, signal, qualifiedCabinet);
      cabinet = qualifiedCabinet;
    } catch (error) {
      if (!qualifiedCabinet || signal.aborted) throw error;
      groups = source.observe(applyMembershipChanges, signal);
    }
    countLiveRegistration(counters, 'membership', signal);
    if (cabinet) observeKnowledgeCommits(reader, (event: { kind: string; id: string; target?: KnowledgeTarget }) => {
      if (event.kind !== 'entities') return;
      const key = entityReferenceKey(event.target ?? event.id, cabinet);
      const row = key && rows.get(key);
      if (row) queueRowResolution(row);
    }, signal);
    if (cabinet) countLiveRegistration(counters, 'knowledge',
      reader.lifetime ? AbortSignal.any([signal, reader.lifetime]) : signal);
    applyMembershipChanges(groups.keys());
  }

  signal.addEventListener('abort', () => {
    expanded()?.retire();
    cancelBrush?.();
    pending.clear();
  }, { once: true });
  reader.lifetime?.addEventListener('abort', () => {
    setKnowledgeStatus('Cabinet Knowledge unavailable');
    for (const row of rows.values()) queueRowResolution(row);
  }, { signal, once: true });
  source.observeResonance?.(updateResonance, signal);
  passages?.observeSelection?.(setCanLink, signal);
  void (reader.referenceCabinet?.(signal) ?? Promise.resolve(undefined))
    .then(connectMentionDemand, () => connectMentionDemand()).catch(reportCommandError);
  void reader.availability?.(signal).then(result => {
    if (!signal.aborted && !reader.lifetime?.aborted) setKnowledgeStatus(result.status === 'populated' ? 'Cabinet Knowledge is available' :
      result.message ?? (result.status === 'empty' ? 'Cabinet Knowledge is empty' : 'Cabinet Knowledge unavailable'));
  }, () => { if (!signal.aborted) setKnowledgeStatus('Cabinet Knowledge unavailable'); });

  return {
    panelStatus, filter, sort, sortOptions, resonance, knowledgeStatus, visibleRows,
    setFilter: value => {
      updateFilter(value);
      if (highlighted && !matches(highlighted)) highlighted.clearHighlight();
      const selected = expanded();
      if (selected && !matches(selected)) selected.retire();
      publishExplicitOrder();
      selected?.refreshExpanded();
    },
    setSort: value => { updateSort(value); publishExplicitOrder(); },
    setResonance: value => { if (!signal.aborted) { source.resonance = value; updateResonance(value); } },
    brushStatus: () => {
      const row = brushRow();
      return row ? 'Painting references to ' + row.name() + ' · Enter to apply · Esc to finish' : '';
    },
    cancelBrush: () => cancelBrush?.(),
  };
}
