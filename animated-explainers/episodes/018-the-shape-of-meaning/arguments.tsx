/** Conceptual diagrams for the film's planning, lifetime and frame arguments.
 * The scene clock selects illustrative events. All geometry is plate-local.
 * Glossary: a witness is a scoped observation. A frame here means a browser
 * cadence when used in the diagram and a film image when sampled by Studio.
 * ../../../metamorphosis/ontology/glossary.md#term-witness
 * ../../../metamorphosis/ontology/glossary.md#term-animation-frame
 */
import React from 'react';
import {ink} from '../../theme';
import {namedRange, TextRun} from '../../shared/TextRun';
import {RangeUnderline} from '../../shared/AnnotationLayer';
import {Cloth, Dot, gold, Ladder, lilac, Lines, pale, Panel, Source, Strand, teal} from './drawing';
import type {SceneClock} from './timing';

const passage = 'The river carries the evening light.';
const passageRanges = [namedRange('image', passage, 'river carries the evening light'),
  namedRange('setting', passage, 'the evening light.')];

const regions = ['Editor', 'Renderer', 'Service', 'Storage'];
const links = {
  cadence: 'https://github.com/argimenes/mutable-os/blob/main/metamorphosis/constitution/coherence-cadences.md',
  generic: 'https://github.com/argimenes/mutable-os/blob/main/metamorphosis/semantica/proposals/semantica-v-architectural-generics.experimental.xml',
  frame: 'https://github.com/argimenes/mutable-os/blob/main/metamorphosis/semantica/assertions.xml',
  lease: 'https://github.com/argimenes/mutable-os/blob/62a4f2a572d65464a4e0c5a1da1c6acb9d1a001f/metamorphosis/verification/semantic-realignment-i/final-qualification/README.md#reproduced-defects',
};

/** Carry the same independent strand through four visibly bounded file sites. */
function FileBoundaries({strength, pulse, spill = 0}: {strength: number; pulse?: number; spill?: number}) {
  return <g opacity={strength}>{regions.map((region, index) => <Panel key={region}
    at={[78 + 235 * index, 426]} width={218} height={195}
    color={index === 0 ? gold : ink.rule}>
    <Lines at={[17, 43]} lines={[region]} size={30} face="serif"/>
    {[0, 1, 2].map(line => <path key={line} d={`M20 ${89+29*line}h${133 - 17 * ((line + index)%3)}`}
      stroke={index > 0 && spill > 0 ? ink.invalid : pale}
      opacity={index > 0 ? .28 + .65*spill : .6} strokeWidth={4}/>)}
  </Panel>)}
  <Strand path="M76 569 C212 520 250 611 336 568 S516 531 568 561 S754 617 807 563 S923 522 1004 561"
    pulse={pulse}/>
  </g>;
}

export function OpeningArgument({clock}: {clock: SceneClock}) {
  const regionsIn = clock.reveal('explicit part');
  const spill = clock.reveal('causes unnecessary work');
  return <>
    <Cloth y={527} opacity={1 - regionsIn * .94} pulse={Math.min(clock.progress * 2, .95)}/>
    <FileBoundaries strength={regionsIn} spill={spill} pulse={clock.progress}/>
    {regionsIn > .5 && <Lines at={[78, 685]} lines={['Local edit', 'Unrelated work spreads through other responsibilities']}
      size={31} leading={54} color={spill > .5 ? ink.invalid : pale}/>}
    <Source label="Illustrative source regions"/>
  </>;
}

export function IndependentMeaning({clock}: {clock: SceneClock}) {
  const files = clock.reveal('Software presents');
  const records = clock.reveal('their own identities');
  return <>
    {files < 1 && <g opacity={1 - files} transform="translate(0 476)">
      <TextRun text={passage} ranges={passageRanges} size={47}>
        {bounds => <>
          <RangeUnderline span={bounds.image} y={36} draw={clock.reveal('reference or an interpretation')} color={gold}/>
          <RangeUnderline span={bounds.setting} y={97} draw={clock.reveal('Stand-off annotation')} color={teal}/>
          <g opacity={clock.reveal('reference or an interpretation')}>
            <Lines at={[bounds.image.left, 73]} lines={['Image']} color={gold}/>
          </g>
          <g opacity={clock.reveal('Stand-off annotation')}>
            <Lines at={[bounds.setting.left, 138]} lines={['Setting']} color={teal}/>
          </g>
        </>}
      </TextRun>
    </g>}
    <FileBoundaries strength={files} pulse={clock.progress}/>
    <g opacity={records}>
      <Strand path="M185 565v130H963" faded/>
      <Strand path="M341 571v124" color={lilac}/>
      <Strand path="M565 566v129" color={teal}/>
      {['Concept', 'Assertion', 'Source site', 'Scenario', 'Evidence'].map((name, index) =>
        <g key={name}><Dot at={[149 + 194 * index, 695]} color={index === 4 ? pale : gold}/>
          <Lines at={[149 + 194 * index, 749]} lines={[name]} align="middle" size={28}/></g>)}
    </g>
    <Source label={files > .5 ? 'Independent meaning records link to source anchors' : 'One text with overlapping meanings'}/>
  </>;
}

export function PlanningCycle({clock}: {clock: SceneClock}) {
  const implementation = clock.reveal('Scenarios can be devised');
  const refine = clock.reveal('revised in the light');
  return <>
    <Ladder at={[112, 350]} labels={['Understand the feature', 'Confirm requirements', 'Describe the obligations',
      'Approve qualification scope', 'Implement and exercise', 'Observe and refine']} gap={75}
      step={Math.min(5, Math.floor(clock.progress * 6.4))}/>
    <Strand path="M470 500H543Q590 500 590 552V738Q590 779 550 779H466" faded/>
    <Panel at={[602, 386]} width={388} height={330} color={teal}>
      <Lines at={[25, 58]} lines={['Authority', 'Lifetime', 'Ownership', 'Immediate obligations']}
        size={31} leading={54} color={teal}/>
      <path d="M23 247H365" stroke={ink.rule}/>
      <g opacity={implementation}><Lines at={[25, 294]} lines={['Source · tests · review']} size={30}/></g>
    </Panel>
    <g opacity={refine}><Strand path="M590 760Q1018 806 1016 648V488Q1016 323 823 323H583"
      color={lilac}/><Lines at={[623, 763]} lines={['Observations can revise meaning']} size={26} color={lilac}/></g>
    <Source label="Human judgement governs both gates"/>
  </>;
}

/** Reuse the provider and peer topology for the conceptual and recorded cases.
 * Status colours are paired with words, and scope appears at the diagram edge.
 */
export function LifetimeExample({clock, caseKind}: {clock: SceneClock; caseKind: 'pattern' | 'scenario' | 'observed'}) {
  const observed = caseKind === 'observed';
  const scenario = caseKind === 'scenario';
  const close = clock.reveal(observed ? 'closed, even while' : scenario ? 'distinguishes' : 'One closes');
  const corrected = observed ? clock.reveal('The correction tied') : close;
  const pulse = Math.min(1, clock.progress * 1.5);
  const retained = observed && corrected < .55;
  return <>
    <Panel at={[76, 370]} width={244} height={190} color={gold}>
      <Lines at={[19, 55]} lines={observed ? ['Gateway', 'Borrowed reader'] : ['Provider', 'Pending result']}
        size={32} leading={53}/>
    </Panel>
    <Strand path="M319 449H437Q474 449 474 413H598" color={close > .55 && !retained ? ink.grey : gold}
      faded={close > .55 && !retained} pulse={close < .6 ? pulse : undefined}/>
    <Strand path="M319 497H437Q474 497 474 570H598" color={teal} pulse={pulse}/>
    <Panel at={[598, 348]} width={406} height={127} color={close > .55 ? (retained ? ink.invalid : ink.rule) : gold}>
      <Lines at={[20, 44]} lines={['A · receiving acquisition', close < .55 ? 'Eligible' :
        retained ? 'Receiver closed · reader stayed live' : 'Receiver closed · access retired']}
        size={25} leading={43} color={close > .55 && retained ? ink.invalid : ink.cream}/>
    </Panel>
    <Panel at={[598, 510]} width={406} height={127} color={teal}>
      <Lines at={[20, 44]} lines={['B · independent peer', 'Still eligible']} size={29} leading={43} color={teal}/>
    </Panel>
    {observed ? <>
      <Lines at={[79, 664]} lines={['Canonical writer stays live', corrected < .55 ? 'Earlier code + final test overlay · FAIL' :
        'Receiving lease owns pending and delivered access · PASS']} color={corrected < .55 ? ink.invalid : teal}
        size={29} leading={48}/>
      <Source url={links.lease} label="Semantic Realignment I · PR #16 · recorded scenario"
        detail="Earlier slice 03ec144f · correction 828aa8e7 · final executable 67bbd048"/>
    </> : scenario ? <>
      <Lines at={[78, 695]} lines={['Retire A → attempt delivery and retained use',
        'Require retired access refused and the eligible peer preserved']} size={30} leading={44}/>
      <Source label="RetireOneOfTwo · scenario template"/>
    </> : <>
      <Lines at={[79, 682]} lines={['Graph-scoped read      Document-scoped read      Agent review',
        'Each specialisation has its own code, tests and evidence']} size={29} leading={54}/>
      <Source url={links.generic} label="IndependentConsumerLifetime · experimental Semantica V"
        detail="RetireOneOfTwo is a template. Provider retirement has its own policy."/>
    </>}
  </>;
}

export function CadenceArgument({clock}: {clock: SceneClock}) {
  const time = clock.reveal('A coherence cadence');
  const demand = clock.reveal('Only eligible derived');
  return <>
    <g opacity={1-time}>
      <Strand path="M80 367L540 470 1000 369M80 623L540 470 1000 630"/>
      <Dot at={[540,470]}/>
      <Lines at={[540, 688]} lines={['Nexus Point · a location of leverage']} size={40} align="middle"/>
    </g>
    <g opacity={time}>
      <Lines at={[98, 365]} lines={['Committed edit', 'Text + history installed']} size={30} leading={42} color={gold}/>
      <Lines at={[641, 365]} lines={['Coherence Cadence', 'An occasion of leverage']} size={30} leading={42} color={teal}/>
      <Strand path="M98 490H268Q350 490 440 575T665 575H981" color={teal} pulse={clock.progress}/>
      <Strand path="M98 576H981" color={gold}/>
      <Strand path="M98 662H268Q350 662 440 575T665 575H981" color={lilac}/>
      <Dot at={[548,575]}/>
      <Lines at={[97, 474]} lines={['Text layout']} size={26} color={teal}/>
      <Lines at={[97, 556]} lines={['Annotation geometry']} size={26} color={gold}/>
      <Lines at={[97, 645]} lines={['Overlay paint']} size={26} color={lilac}/>
      <Lines at={[646, 505]} lines={['Coherence Pass', 'Share necessary measures']} size={29} leading={40}/>
      <Lines at={[646, 634]} lines={['Coherence Guarantee', 'Geometry valid for this view']} size={29} leading={40}/>
      <g opacity={demand}><Lines at={[78, 757]} lines={['Live overlay can demand repair · a passive read can report pending']}
        size={26} color={pale}/></g>
    </g>
    <Source url={links.cadence} label="From SPEEdy cells to mounted text · share one geometry observation"/>
  </>;
}

export function FrameOrder({clock}: {clock: SceneClock}) {
  const paint = clock.reveal('schedules paint');
  const later = clock.reveal('schedules layout');
  const retired = clock.reveal('Superseded or retired');
  const idle = clock.reveal('idle layout reconciliation');
  return <>
    {['Scheduled frame', 'Later frame'].map((name, index) => <g key={name}>
      <Panel at={[78, 335 + index * 154]} width={924} height={120} color={index === 0 ? teal : ink.rule}>
        <Lines at={[20, 32]} lines={[name]} size={23} color={pale}/>
        {['Layout', 'Measure', 'Paint'].map((phase, phaseIndex) =>
          <Lines key={phase} at={[174 + 286*phaseIndex, 83]} lines={[phase]} align="middle" size={39} face="serif"/>)}
      </Panel>
    </g>)}
    <g opacity={paint}>
      <Strand path="M542 437 Q689 483 826 437" color={teal} pulse={paint}/>
      <Lines at={[726, 479]} lines={['Eligible paint · same frame']} size={25} color={teal}/>
    </g>
    <g opacity={later}>
      <Strand path="M537 437 Q490 503 253 589" color={gold} pulse={later}/>
      <Lines at={[83, 479]} lines={['New layout · later pass']} size={25} color={gold}/>
    </g>
    <g opacity={retired}>
      <Lines at={[82, 657]} lines={['Superseded work replaced · retired scope excluded']} size={29} color={lilac}/>
    </g>
    <g opacity={idle}>
      <Lines at={[82, 714]} lines={['Separate idle path · reconcile the exact pending layout']} size={29} color={teal}/>
    </g>
    <Source url={links.frame} label="FramePhaseOrder · FrameReentryEligibility · FrameCoalescing"
      detail="IdleLayoutException · reconcile effective presentation before relying on geometry"/>
  </>;
}
