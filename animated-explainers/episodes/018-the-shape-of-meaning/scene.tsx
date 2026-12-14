/** Evaluate the current scene of Concept 018 for Studio or the encoder.
 * Voice generation owns the absolute frame and cue clock. At most two plates
 * overlap during a dissolve. The semantic map is an editorial input and has
 * no runtime dependency in the renderer.
 * Glossary: qualification relates an obligation to scoped evidence.
 * ../../../metamorphosis/ontology/glossary.md#term-qualification
 */
import React, {type ReactNode} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {SeriesPlate} from '../../shared/SeriesPlate';
import {ease} from '../../shared/motion';
import {ink, type} from '../../theme';
import {CadenceArgument, FrameOrder, IndependentMeaning, LifetimeExample, OpeningArgument, PlanningCycle} from './arguments';
import {CohesionChart, DetachedChart, ExcavationCards, FaultCards, FocusCase, GeometryChart,
  InquiryChart, PlacementCharts, ReaderTrial} from './charts';
import {Cloth, gold, Lines, pale, Panel, Strand, teal} from './drawing';
import {sceneClock, type Beat, type SceneClock} from './timing';
import metadata from './metadata.json';
import timeline from './timeline.json';

export const durationInFrames = timeline.reduce((total, scene) => total + scene.frames, 0);

type Visual = {chapter: string; title: string; draw: (clock: SceneClock) => ReactNode};
const visuals: Record<string, Visual> = {
  S01: {chapter: 'Beyond source code', title: 'Working is not enough', draw: clock => <OpeningArgument clock={clock}/>},
  S02: {chapter: 'Beyond source code', title: 'Architecture stands apart', draw: clock => <IndependentMeaning clock={clock}/>},
  S03: {chapter: 'Thinking before building', title: 'Architecture precedes the code', draw: clock => <PlanningCycle clock={clock}/>},
  S04: {chapter: 'Thinking before building', title: 'Architectural generics', draw: clock => <LifetimeExample clock={clock} caseKind="pattern"/>},
  S05: {chapter: 'Responsibility and computation', title: 'Nexus points and semantic cohesion', draw: clock => <CohesionChart clock={clock}/>},
  S06: {chapter: 'Responsibility and computation', title: 'Coherence cadences', draw: clock => <CadenceArgument clock={clock}/>},
  S07: {chapter: 'Responsibility and computation', title: 'What may enter a frame?', draw: clock => <FrameOrder clock={clock}/>},
  S08: {chapter: 'Responsibility and computation', title: 'Temporal coordination meets locality', draw: clock => <GeometryChart clock={clock}/>},
  S09: {chapter: 'Testing meaning', title: 'The cross-boundary scenario', draw: clock => <LifetimeExample clock={clock} caseKind="scenario"/>},
  S10: {chapter: 'Recorded defect · Semantic Realignment', title: 'The receiving client closes', draw: clock => <LifetimeExample clock={clock} caseKind="observed"/>},
  S10A: {chapter: 'Recorded defect · Annotation Editing', title: 'When rendering steals focus', draw: clock => <FocusCase clock={clock}/>},
  S11: {chapter: 'Testing meaning', title: 'Tests that discriminate', draw: clock => <FaultCards clock={clock}/>},
  S12: {chapter: 'Architecture in practice', title: 'Local change, local work', draw: clock => <PlacementCharts clock={clock}/>},
  S13: {chapter: 'Architecture in practice', title: 'When live demand ends', draw: clock => <DetachedChart clock={clock}/>},
  S14: {chapter: 'Architecture in practice', title: 'Extension-first and vertical coherence', draw: clock => <InquiryChart clock={clock}/>},
  S15: {chapter: 'Conservation and evidence', title: 'Meaning survives implementation', draw: clock => <ExcavationCards clock={clock}/>},
  S16: {chapter: 'Conservation and evidence', title: 'The limits of the evidence', draw: clock => <ReaderTrial clock={clock}/>},
  S17: {chapter: 'The shape of meaning', title: 'Keep the meaning in view', draw: clock => <Synthesis clock={clock}/>},
};

function EpisodeTitle({close, pulse}: {close: boolean; pulse: number}) {
  return <>
    <Cloth y={407} pulse={pulse}/>
    <Lines at={[540, 641]} lines={[metadata.title]} align="middle" face="serif" size={84}/>
    <Lines at={[540, 711]} lines={[metadata.subtitle]} align="middle" face="serif" size={44} color={gold}/>
    {close && <Lines at={[540, 779]} lines={['Better code begins with a better representation of its meaning.']}
      align="middle" size={32} color={teal}/>}
    <Lines at={[78, 856]} lines={['Volume IV · From Text to Intelligence']} size={26} color={pale}/>
    <Lines at={[1002, 856]} lines={['mutable.ink']} size={26} align="end" face="mono" color={pale}/>
  </>;
}

/** Rejoin the conceptual relationships without making new implementation links. */
function Synthesis({clock}: {clock: SceneClock}) {
  const titleIn = clock.reveal('Better code begins');
  return <>
    <g opacity={1-titleIn}>
      <Cloth y={428} pulse={clock.progress}/>
      {['Source sites', 'Cadence', 'Scenario', 'Witness'].map((label, index) =>
        <Panel key={label} at={[78 + 235*index, 566]} width={220} height={98} color={index === 3 ? pale : ink.rule}>
          <Lines at={[16, 58]} lines={[label]} size={33}/>
        </Panel>)}
      <Strand path="M110 505V550H957V505" color={gold}/>
      <Lines at={[78, 729]} lines={['Companion sources', 'Coherence Cadences · Translation III · Semantic Realignment',
        'Annotation Editing I · Persistent Inquiry · Semantic Excavation']} size={28} leading={43} color={pale}/>
    </g>
    <g opacity={titleIn}><EpisodeTitle close pulse={Math.min(.94, clock.progress)}/></g>
  </>;
}

/** Keep captions on an opaque plate, below diagrams and source labels. */
function NarrationCaption({time, cue}: {time: number; cue: Beat['cues'][number] | undefined}) {
  return <g>
    <path d="M76 892H1004" stroke={ink.rule} strokeWidth={1.5}/>
    {cue && cue.start <= time && time < cue.end && <foreignObject x={79} y={902} width={922} height={149}>
      <div style={{display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center',
        textAlign: 'center', textWrap: 'balance', font: `36px/1.21 ${type.sans}`, color: ink.cream}}>
        {cue.text}
      </div>
    </foreignObject>}
  </g>;
}

/** Draw the active beat, dissolving briefly against the adjacent reading area. */
function ScenePlate({beat, frame, opacity}: {beat: Beat; frame: number; opacity: number}) {
  const clock = sceneClock(beat, frame);
  const visual = visuals[beat.id];
  const titleIn = beat.id === 'S01' ? clock.reveal('How do we tell') : 0;
  const headingOpacity = beat.id === 'S17' ? 1-clock.reveal('Better code begins') : 1-titleIn;
  return <g opacity={opacity}>
    <g opacity={headingOpacity}>
      <Lines at={[77, 197]} lines={[visual.chapter.toUpperCase()]} size={24} color={gold} face="mono"/>
      <Lines at={[76, 265]} lines={[visual.title]} size={visual.title.length > 34 ? 51 : 57} face="serif"/>
    </g>
    <g opacity={1-titleIn}>{visual.draw(clock)}</g>
    {titleIn > 0 && <g opacity={titleIn}><EpisodeTitle close={false} pulse={clock.progress}/></g>}
  </g>;
}

/** Compose the deterministic episode at its absolute Studio frame. No
 * publication, product process, file enumeration or DOM measurement occurs.
 */
export function ShapeOfMeaning() {
  const frame = useCurrentFrame();
  const time = frame / metadata.fps;
  const spoken = timeline.find(scene => frame < scene.firstFrame + scene.frames);
  const cue = spoken?.cues.find(item => item.start <= time && time < item.end);
  return <AbsoluteFill>
    <SeriesPlate number={metadata.number} productBranding={false} seriesAttribution>
      {timeline.map((beat, index) => {
        const end = beat.firstFrame + beat.frames;
        const enter = index === 0 ? 1 : ease(frame, beat.firstFrame-9, beat.firstFrame+9);
        const leave = index === timeline.length-1 ? 1 : 1-ease(frame, end-9, end+9);
        const opacity = enter*leave;
        return opacity > 0 && <ScenePlate key={beat.id} beat={beat} frame={frame} opacity={opacity}/>;
      })}
      <NarrationCaption cue={cue} time={time}/>
    </SeriesPlate>
    <Audio src={staticFile(metadata.id + '.m4a')}/>
  </AbsoluteFill>;
}
