/** Render reported observations from the episode's typed chart package.
 * Chart values are scoped to the named workload. Plate geometry is in pixels
 * from its upper-left. A zero is drawn on the baseline with no artificial bar.
 * Glossary: a witness records an observation and its scope.
 * ../../../metamorphosis/ontology/glossary.md#term-witness
 */
import React from 'react';
import {ink} from '../../theme';
import {ease} from '../../shared/motion';
import {Dot, gold, Ladder, Letter, lilac, Lines, pale, Panel, Source, Strand, teal} from './drawing';
import type {SceneClock} from './timing';
import chartData from './chart-data.json';

type EvidenceChart<Row> = {
  /** Stable editorial ID and evidence sources in preferred citation order. */
  id: string; source_urls: string[];
  /** One row per workload, item or comparison, with chart-specific units. */
  data: Row[];
};
type Pair = {label: string; unit: string; before: number; after: number; display: string};
type Count = {label: string; value: number};
type GeometryRow = {
  affected_bindings: number; range_reads: number; host_frame_callbacks: number;
  added_unrelated_blocks: number; added_unrelated_documents: number; added_unrelated_windows: number;
  unrelated_range_reads: number; unrelated_text_dom_writes: number;
};
type PlacementRow = {unrelated_groups: number; 'II-B': number; 'II-C': number};
type FocusPath = {label: string; status: string; steps: string[]; target: string};

/** Resolve one editorial chart with the row shape used by its visual. The
 * production reconciliation checks those shapes and the source links.
 */
function chart<Row, Fields = unknown>(prefix: string): EvidenceChart<Row> & Fields {
  const definition = chartData.charts.find(item => item.id.startsWith(prefix));
  if (!definition) throw new Error(`Chart missing from the supplied data: ${prefix}`);
  return definition as unknown as EvidenceChart<Row> & Fields;
}
const cohesion = chart<Pair, {series_labels: string[]}>('C01');
const geometry = chart<GeometryRow>('C02');
const faults = chart<{variant: string; intended_test: string},
  {suite_context: {translated_package_passed: number; route_observation_tests: number}}>('C03');
const copies = chart<PlacementRow>('C04');
const events = chart<PlacementRow, {reveal_caveat: {
  stock_seconds_range: number[]; rows: number; source_url: string
}}>('C05');
const detached = chart<Count>('C06');
const inquiry = chart<Count, {context: {stock_members: number}}>('C07');
const excavation = chart<Count>('C09');
const readers = chart<{condition: string; score: number; max_score: number; outcome: string}>('C10');
const focus = chart<FocusPath, {focused_regression: {
  selection_restore_calls: number; button_focus_retained: boolean; source_url: string
}; mounted_witness: {checks: string[]; outcome: string; source_url: string}}>('C12');

const format = new Intl.NumberFormat('en-GB');
const count = (value: number) => format.format(value);

/** Draw a single vertical bar with a final value and a width in plate pixels. */
function CountBar({x, base, length, value, color, width = 74}: {
  x: number; base: number; length: number; value: number; color: string; width?: number;
}) {
  return <g>
    {value > 0 && <rect x={x - width / 2} y={base-length} width={width} height={length} rx={2}
      fill={color} opacity=".83"/>}
    <Letter x={x} y={base - Math.max(length, 0) - 12} size={31} anchor="middle" color={color}
      face="sans">{count(value)}</Letter>
  </g>;
}

export function CohesionChart({clock}: {clock: SceneClock}) {
  const metrics = clock.reveal('one hundred and fifty-seven');
  return <>
    <Panel at={[78, 316]} width={317} height={214} color={gold}>
      <Lines at={[19, 44]} lines={['Resource Service', 'Admission authority', 'Narrow eligibility decision']}
        size={27} leading={49}/>
    </Panel>
    <Panel at={[592, 316]} width={410} height={214} color={lilac}>
      <Lines at={[22, 44]} lines={['Private observation unit', 'Registration · cancellation', 'Deferred observation']}
        size={29} leading={49}/>
    </Panel>
    <Strand path="M391 416H591" pulse={metrics}/>
    <Lines at={[78, 569]} lines={['Route ownership, Workspace and Cabinet persistence keep their own authority']}
      size={25} color={pale}/>
    <g opacity={metrics}>{cohesion.data.filter(row => row.display !== 'optional').map((row, index) =>
      <Panel key={row.label} at={[78 + 313 * index, 595]} width={299} height={169} color={index === 2 ? gold : teal}>
        <Lines at={[14, 37]} lines={[row.label]} size={22}/>
        <Lines at={[14, 100]} lines={[`${row.before} → ${row.after}`]} size={45} face="serif" color={gold}/>
        <Lines at={[16, 144]} lines={[row.unit]} size={24} color={pale}/>
      </Panel>)}</g>
    <Source url={cohesion.source_urls[0]} label={`${cohesion.series_labels.join(' → ')} · measured source spans`}
      detail="Free names are local lexical dependencies. Combined implementation grew."/>
  </>;
}

export function GeometryChart({clock}: {clock: SceneClock}) {
  const milestones = ['eighteen native geometry reads', 'unrelated blocks', 'bindings to eight'];
  const first = geometry.data[0];
  const maximum = Math.max(...geometry.data.map(row => row.range_reads));
  return <>
    <Lines at={[79, 322]} lines={['Native Range geometry reads · one edit per population']} size={30}/>
    <path d="M124 613H957" stroke={ink.rule} strokeWidth={2}/>
    {geometry.data.map((row, index) => {
      const x = 237 + index * 303;
      const population = [row.added_unrelated_blocks, row.added_unrelated_documents, row.added_unrelated_windows];
      return <g key={index}>
        <g opacity={clock.reveal(milestones[index])}>
          <CountBar x={x} base={612} length={205 * row.range_reads / maximum} value={row.range_reads} color={teal}/>
        </g>
        <Lines at={[x, 656]} lines={[`${row.affected_bindings} affected bindings`, population.join(' / ')]}
          size={25} leading={35} align="middle"/>
      </g>;
    })}
    <Lines at={[540, 731]} lines={['Added unrelated Blocks / Documents / Windows']} size={23}
      align="middle" color={pale}/>
    <Lines at={[78, 771]} lines={[
      `${first.host_frame_callbacks} observed host callback each · unrelated Range reads / text DOM writes: ${first.unrelated_range_reads} / ${first.unrelated_text_dom_writes}`,
    ]} size={24} color={pale}/>
    <Source url={geometry.source_urls[0]} label="Stock Semantic Realignment I · PR #16 · executable 67bbd048"
      detail="One candidate, three workloads · browser counters exclude drain frames"/>
  </>;
}

export function FaultCards({clock}: {clock: SceneClock}) {
  return <>
    <Lines at={[79, 325]} lines={[
      `Translated candidate · ${faults.suite_context.translated_package_passed} tests passed · ${faults.suite_context.route_observation_tests} route/observation`,
    ]} size={29} color={teal}/>
    {faults.data.map((row, index) => <Panel key={row.variant}
      at={[78 + (index % 2) * 472, 363 + Math.floor(index / 2) * 167]} width={450} height={148}
      color={clock.progress > .10 + index * .055 ? ink.invalid : ink.rule}>
      <Lines at={[17, 43]} lines={faultTitleLines[index]} size={28} leading={35}/>
      <Lines at={[17, 125]} lines={[`Intended test ${row.intended_test}`]} size={25} color={ink.invalid}/>
    </Panel>)}
    <Lines at={[79, 751]} lines={['Assertion → scenario → candidate and adverse variant → witness']} size={28} color={gold}/>
    <Source url={faults.source_urls[0]} label="Resource Service · Translation III"
      detail="Four selected disposable variants, introduced separately · no mutation-coverage score"/>
  </>;
}

const faultTitleLines = [
  ['Ineffective cancellation'], ['Synchronous callback', 'delivery'],
  ['Ignoring continuous', 'interval identity'], ['Ignoring originating', 'prepared Cabinet'],
];

/** Show counts per experimental population. Keep the metrics on two separate
 * axes because array references and DOM events are different work units.
 */
export function PlacementCharts({clock}: {clock: SceneClock}) {
  const barsIn = clock.reveal('one thousand and twenty-four');
  const range = events.reveal_caveat;
  return <>
    <g opacity={1-barsIn}>
      <Lines at={[79, 370]} lines={['Entities mentioned in a document']} face="serif" size={48}/>
      {['Aubrey', 'Florence', 'Marco', 'Ravenna'].map((label, index) =>
        <Panel key={label} at={[94 + (index % 2) * 449, 418 + Math.floor(index/2)*120]} width={428} height={99}
          color={index === 1 ? gold : ink.rule}>
          <Lines at={[23, 55]} lines={[label]} size={33}/>
        </Panel>)}
      <Strand path="M98 457Q490 728 550 591" color={gold} pulse={clock.progress}/>
      <Lines at={[80, 737]} lines={['Illustrative rename moves one row. The other groups stay eligible to remain untouched.']}
        size={24} color={pale}/>
    </g>
    <g opacity={barsIn}>
      {[{rows: copies.data, label: 'Array reference copies', max: Math.max(...copies.data.map(row => row['II-B']))},
        {rows: events.data, label: 'Unrelated DOM events', max: Math.max(...events.data.map(row => row['II-B']))}
      ].map(({rows, label, max}, index) => {
        const left = 78 + index * 473;
        return <Panel key={label} at={[left, 325]} width={451} height={379} color={ink.rule}>
          <Lines at={[16, 42]} lines={[label]} size={29}/>
          <path d="M17 300H434" stroke={ink.rule} strokeWidth={2}/>
          {rows.map((row, group) => <g key={row.unrelated_groups}>
            <CountBar x={54 + 142 * group} base={300} length={188 * row['II-B'] / max}
              value={row['II-B']} color={lilac} width={50}/>
            <CountBar x={109 + 142 * group} base={300} length={188 * row['II-C'] / max}
              value={row['II-C']} color={teal} width={30}/>
            <Letter x={81 + 142 * group} y={337} size={24} anchor="middle">{count(row.unrelated_groups)}</Letter>
          </g>)}
          <Lines at={[225, 366]} lines={['Unrelated groups']} align="middle" size={23} color={pale}/>
        </Panel>;
      })}
      <Lines at={[78, 745]} lines={['II-B reference']} size={26} color={lilac}/>
      <Lines at={[336, 745]} lines={['II-C directed placement']} size={26} color={teal}/>
      <Lines at={[78, 780]} lines={['Legacy stock also recorded zero unrelated DOM events.']} size={26}/>
      <Source url={range.source_url} label="Semantex II-B → II-C · PR #10/#12 · 12 local edits per run"
        detail={`Explicit reveal of ${count(range.rows)} rows · about ${range.stock_seconds_range[0]} s each in stock and II-C · layout dominated`}/>
    </g>
    {barsIn < .55 && <Source url={copies.source_urls[0]} label="Directed placement experiments · Semantex II-B / II-C"/>}
  </>;
}

export function DetachedChart({clock}: {clock: SceneClock}) {
  const release = clock.reveal('releasing unnecessary');
  return <>
    <Panel at={[78, 340]} width={546} height={365} color={ink.rule}>
      <Lines at={[19, 46]} lines={['Detached Link button attribute updates']} size={28}/>
      <path d="M38 287H505" stroke={ink.rule} strokeWidth={2}/>
      {detached.data.map((row, index) => <g key={row.label}>
        <CountBar x={163 + 239 * index} base={286} length={177 * row.value / detached.data[0].value}
          value={row.value} color={index === 0 ? lilac : teal}/>
        <Lines at={[163 + 239 * index, 334]} align="middle" lines={[row.label]} size={27}/>
      </g>)}
    </Panel>
    <Panel at={[650, 340]} width={352} height={365} color={teal}>
      <Lines at={[17, 47]} lines={['Row identity retained', 'Hidden roots retained']} size={28} leading={42}/>
      <Strand path="M30 152V263H322" color={lilac} faded={release > .5}/>
      <Dot at={[30,152]} color={lilac} open={release > .5}/>
      <Lines at={[55, 172]} lines={['Live selection demand', release > .5 ? 'Released while hidden' : 'Subscribed while hidden']}
        size={25} leading={40} color={release > .5 ? pale : lilac}/>
      <Lines at={[17, 329]} lines={['Visible command enabled']} size={26} color={teal}/>
    </Panel>
    <Lines at={[78, 757]} lines={['Placement counters were already zero. Warm roots and reveal cost remain.']}
      size={26} color={pale}/>
    <Source url={detached.source_urls[0]} label="PR #12 Gate A · repeated Flint selection · 1,078 witnessed roots"/>
  </>;
}

export function InquiryChart({clock}: {clock: SceneClock}) {
  const records = clock.reveal('An explicit search');
  const counters = clock.reveal('unrelated typing produced');
  return <>
    <Lines at={[79, 333]} lines={['Extension-first · independent authority · earned generality']} size={30} color={gold}/>
    <Panel at={[78, 382]} width={925} height={192} color={teal}>
      <Lines at={[18, 46]} lines={['Explicit search → reusable Query → Execution → Membership']} size={28}/>
      <g opacity={records}><Strand path="M20 78H898" pulse={records}/><Lines at={[18, 134]}
        lines={[`SQLite · complete exact membership · ${inquiry.context.stock_members} recorded members`]} size={30} color={teal}/></g>
    </Panel>
    <g opacity={counters}>
      <Lines at={[79, 625]} lines={['Separate path · ordinary unrelated typing']} size={29}/>
      {inquiry.data.map((row, index) =>
        <g key={row.label}><Lines at={[80, 674 + 42 * index]} lines={[row.label]} size={27}/>
          <Lines at={[981, 674 + 42 * index]} lines={[count(row.value)]} align="end" color={teal} size={32}/></g>)}
    </g>
    <Source url={inquiry.source_urls[0]} label="Persistent Inquiry I · PR #19 · stock journey in a synthetic disposable Cabinet"/>
  </>;
}

export function ExcavationCards({clock}: {clock: SceneClock}) {
  const countsIn = clock.reveal('twenty-three');
  return <>
    <Lines at={[80, 324]} lines={['Historical artefact → shared vocabulary → current implementation']} size={30}/>
    <g transform="translate(0 398)">
      <Strand path="M82 0Q184 -44 298 0T514 0T729 0T994 0" pulse={clock.progress}/>
      {['Codex', 'SPEEdy', 'Mutable', 'Chrysalis'].map((name, index) => <g key={name}>
        <Dot at={[128 + 264 * index, index % 2 ? 12 : -13]} color={index === 1 ? teal : gold}/>
        <Lines at={[128 + 264 * index, 61]} lines={[name]} align="middle" size={30}/>
      </g>)}
    </g>
    <g opacity={countsIn}>{excavation.data.map((row, index) =>
      <Panel key={row.label} at={[78 + 469 * index, 497]} width={452} height={166} color={pale}>
        <Lines at={[23, 86]} lines={[count(row.value)]} size={65} color={pale} face="serif"/>
        <Lines at={[24, 136]} lines={[row.label]} size={29}/>
      </Panel>)}</g>
    <Lines at={[78, 715]} lines={['Original bytes preserved · Ghost Text preservation only',
      'Initialis editing and rendering deferred']} size={27} leading={38}/>
    <Source url={excavation.source_urls[0]} label="Semantic Excavation I · PR #20 · historical and current feature index"
      detail="Repertoire Recovery · PR #21 / #22 · fidelity and editing limits remain explicit"/>
  </>;
}

export function ReaderTrial({clock}: {clock: SceneClock}) {
  const trial = clock.reveal('controlled reader trial');
  return <>
    <Lines at={[80, 327]} lines={['Comparative benefit remains unestablished']} size={36} face="serif"/>
    <g opacity={trial}>{readers.data.map((row, index) =>
      <Panel key={row.condition} at={[78, 370 + 93 * index]} width={925} height={76}>
        <Lines at={[18, 46]} lines={[row.condition]} size={30}/>
        <Lines at={[446, 46]} lines={[row.outcome]} size={24} color={pale}/>
        <Lines at={[895, 48]} lines={[`${row.score} / ${row.max_score}`]} align="end" size={32} color={pale}/>
      </Panel>)}</g>
    <Lines at={[80, 680]} lines={['Neither enriched reader retrieved distinctive semantic material.',
      'Human judgement confirms requirements and approves qualification scope.']} size={28} leading={53}/>
    <Source url={readers.source_urls[0]} label="Controlled reader trial · one reader per condition · v0.1 output truncated"
      detail="Locality, reveal cost and each candidate witness remain scoped to the recorded workload."/>
  </>;
}

/** Reconstruct the two focus paths from their editorial step sequence. The
 * caret is fixed, and its Italic range survives both paths. Focus and exact
 * editing identity have separate marks and are never inferred from that caret.
 */
export function FocusCase({clock}: {clock: SceneClock}) {
  const compare = clock.at('The architecture already');
  const evidence = clock.at('A focused regression');
  const corrected = clock.seconds >= compare;
  const path = focus.data[corrected ? 1 : 0];
  const stepTimes = corrected ? [compare, compare + 3, compare + 8,
    clock.at('restore a displaced'), clock.at('focus is unclaimed')] : [
    clock.at('author selects Bold'), clock.at('moves its boundaries'),
    clock.at('rebuilt the rendered'), clock.at('restore the old text selection'),
    clock.at('next command then targeted')];
  const step = Math.max(0, stepTimes.filter(time => clock.seconds >= time).length - 1);
  const drawerFocus = corrected || step < 3;
  const moved = 354 * ease(clock.seconds, stepTimes[1], stepTimes[1] + .9);
  const focused = focus.focused_regression;
  const mounted = focus.mounted_witness;
  if (clock.seconds >= evidence) return <>
    <Lines at={[78, 323]} lines={['AnnotationDrawerOccurrence · AnnotationDrawerExactEdit',
      'AnnotationDrawerScopedInput · Scenario AnnotationDrawer.Overlap']} size={27} color={gold} leading={37}/>
    {[['Drawer controller', 'Keeps exact mark'], ['Document writer', 'Changes extent'],
      ['Text projection', 'Checks focus'], ['Native interaction', 'Owns focus / caret']].map((lines, index) =>
      <Panel key={lines[0]} at={[78 + 233*index, 408]} width={221} height={110} color={index === 2 ? teal : ink.rule}>
        <Lines at={[10, 42]} lines={lines} size={24} leading={38}/>
      </Panel>)}
    <Strand path="M79 541H1001" pulse={clock.progress}/>
    <a href={focused.source_url}><Panel at={[78, 570]} width={453} height={190} color={teal}>
      <Lines at={[16, 34]} lines={['E53 · Focused regression', `${focused.selection_restore_calls} calls to setBaseAndExtent`,
        focused.button_focus_retained ? 'Button retains focus' : 'Button loses focus']} size={28} leading={45}/>
    </Panel></a>
    <a href={mounted.source_url}><Panel at={[548, 570]} width={455} height={190} color={pale}>
      <Lines at={[16, 32]} lines={[`E54 · Mounted journey · ${mounted.outcome}`, ...mounted.checks]
        } size={23} leading={28}/>
    </Panel></a>
    <Source url={focus.source_urls[0]} label="Annotation Editing I · candidate 13a4ef3c · review 56fefa6a"
      detail="One Chrome installation and disposable Cabinet · acceptance pending at capture"/>
  </>;
  return <>
    <Panel at={[78, 316]} width={924} height={260} color={drawerFocus ? gold : ink.invalid}>
      <Lines at={[22, 42]} lines={[path.label]} size={31} color={drawerFocus ? gold : ink.invalid}/>
      <Lines at={[24, 110]} lines={['Hold the same caret while the mark moves.']} face="serif" size={37}/>
      <Strand path={`M${96+moved} 140v17h213v-17`} color={gold}/>
      <Lines at={[105+moved, 191]} lines={['Bold']} size={27} color={gold}/>
      <Strand path="M213 196v16h212v-16" color={lilac}/>
      <Lines at={[432, 222]} lines={['Italic']} size={26} color={lilac}/>
      <path d="M272 77v160" stroke={pale} strokeDasharray="6 5" strokeWidth={2}/>
      <Lines at={[284, 247]} lines={['Stationary caret']} size={24} color={pale}/>
      <Dot at={[917, 68]} color={drawerFocus ? teal : ink.invalid}/>
      <Lines at={[898, 76]} align="end" lines={[`Focus · ${drawerFocus ? 'Drawer control' : 'Text'}`,
        `Exact target · ${step === 4 ? path.target : 'Bold'}`]} size={25} leading={41} color={pale}/>
    </Panel>
    <Ladder at={[95, 590]} labels={path.steps} step={step} gap={42}
      color={corrected ? teal : gold}/>
    <Source url={focus.source_urls[0]}
      label={corrected ? 'Corrected candidate · focus guard belongs to Text projection' :
        'E52 · Illustration of recorded construction defect'}
      detail={corrected ? 'Only repair displaced Text endpoints when Text has focus or focus is unclaimed.' :
        'Earlier construction failure has no separately pinned executable.'}/>
  </>;
}
