/** Studio and frame export both enter here. The measured speech timeline is
 * authoritative for scene boundaries, captions and the duration in frames.
 * On a seek only the current plate and its short dissolve neighbour render.
 * Glossary: qualification attaches scoped evidence to an obligation.
 * ../../../metamorphosis/ontology/glossary.md#term-qualification
 */
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Bookend, SeriesPlate} from '../../shared/SeriesPlate';
import {ease} from '../../shared/motion';
import {ink, type} from '../../theme';
import {LanguageRealisations, ObservationOwnership, RevisionHistory} from './knowledge';
import {Letter} from './plate';
import {RetirementTranslation} from './retirement';
import metadata from './metadata.json';
import timeline from './timeline.json';

export const durationInFrames = timeline.reduce((frames, beat) => frames + beat.frames, 0);
const cues = timeline.flatMap(beat => beat.cues);
const volume = 'Volume IV';
const headings = [
  'The failed acquisition', 'Give the guarantee a name', 'Introduce. Amend. Preserve.',
  'Translate → qualify', 'Semantic Cohesion', 'Code + architectural knowledge', 'SEMANTICA',
];
const overlines = [
  'PRIVATE SOURCE', 'ARCHITECTURAL KNOWLEDGE', 'REVISION PROGRAM',
  'TRANSLATION I', 'TRANSLATION III', 'THREE REVISIONS', 'EXPERIMENTAL v0.2',
];

/** Give each speech cue a separate caption band. CSS balances at most two
 * lines in a fixed box beneath both plates and the bookend's volume line. */
function SpokenCaption({time}: {time: number}) {
  const cue = cues.find(item => item.start <= time && time < item.end);
  return <g>
    <path d="M76 906H1004" stroke={ink.rule} strokeWidth={1.5}/>
    {cue && <foreignObject x={78} y={916} width={924} height={137}>
      <div style={{display:'flex', justifyContent:'center', alignItems:'center', height:'100%',
        color:ink.cream, textAlign:'center', fontFamily:type.sans, fontSize:36, lineHeight:1.2,
        textWrap:'balance'}}>{cue.text}</div>
    </foreignObject>}
  </g>;
}

/** Evaluate visual state solely from the requested absolute frame. A common
 * heading and source sheet locate the reader as the catalogue grows above it. */
export function Semantica() {
  const time = useCurrentFrame()/useVideoConfig().fps;
  const opening = 1-ease(time,2.8,3.55);
  const closing = ease(time,timeline[7].start-.5,timeline[7].start+.3);
  const exit = (beat: number) => ease(time,timeline[beat].start-.28,timeline[beat].start+.28);
  const opacity = [exit(4),exit(5),exit(6)];
  const heading = Math.min(6,timeline.filter(beat => time>=beat.start).length-1);
  const headingInk = heading===0 ? 1-opening :
    (1-ease(time,(timeline[heading+1]?.start??90)-.30,timeline[heading+1]?.start??90)) *
    ease(time,timeline[heading].start,timeline[heading].start+.28);
  return <AbsoluteFill><SeriesPlate number={metadata.number} productBranding={false} seriesAttribution>
    {opening>0 && <g transform="translate(86 -8) scale(.84)">
      <g opacity={opening}><Letter x={540} y={570} size={26} color={ink.grammar} anchor="middle">SEMANTICA</Letter></g>
      <Bookend lead="What if code could" emphasis="remember why?" leadSize={88} emphasisSize={98}
        spread={.56+.25*ease(time,0,3)} opacity={opening} volumeLabel={volume}/>
    </g>}
    <g opacity={(1-opening)*(1-closing)}>
      <g opacity={headingInk}>
        <Letter x={76} y={190} size={20} color={ink.grammar}>{overlines[heading]}</Letter>
        <Letter x={76} y={257} size={heading===6?68:57} face="serif">{headings[heading]}</Letter>
      </g>
      {opacity[0]<1 && <g opacity={1-opacity[0]}><RetirementTranslation time={time}/></g>}
      {opacity[0]>0 && opacity[1]<1 && <g opacity={opacity[0]*(1-opacity[1])}><ObservationOwnership time={time}/></g>}
      {opacity[1]>0 && opacity[2]<1 && <g opacity={opacity[1]*(1-opacity[2])}><RevisionHistory time={time}/></g>}
      {opacity[2]>0 && <g opacity={opacity[2]} transform={`translate(540 560) scale(${1-.12*closing}) translate(-540 -560)`}>
        <LanguageRealisations time={time}/></g>}
    </g>
    {closing>0 && <g opacity={closing} transform="translate(86 -8) scale(.84)">
      <Bookend lead="Semantica" emphasis="What code remembers" leadSize={105} emphasisSize={61}
        spread={1-.7*closing} opacity={1} volumeLabel={volume}/>
    </g>}
    <SpokenCaption time={time}/>
  </SeriesPlate><Audio src={staticFile(metadata.id+'.m4a')}/></AbsoluteFill>;
}
