/** Studio and the encoder both request a frame of episode 017 here. The voice
 * producer owns the absolute cue clock. The textile remains mounted while the
 * current reading area dissolves into its neighbour. Seeking has no history.
 * Glossary: qualification checks a claim against evidence with a known scope.
 * ../../../metamorphosis/ontology/glossary.md#term-qualification
 */
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SeriesPlate} from '../../shared/SeriesPlate';
import {ease} from '../../shared/motion';
import {ink, type} from '../../theme';
import {ConceptExtract, ExportTimeline, InspectAndTest, MovingAnchor, SourceIndex} from './details';
import {Letter} from './plate';
import {Weave} from './weave';
import metadata from './metadata.json';
import timeline from './timeline.json';

export const durationInFrames = timeline.reduce((frames, beat) => frames + beat.frames, 0);
const cues = timeline.flatMap(beat => beat.cues);
const headings = [
  ['', ''],
  ['COOPERATIVE CANCELLATION', 'One concept. Many implementation sites.'],
  ['OVERLAPPING EXPORTS', 'The dropped stitch'],
  ['REPOSITORY SEARCH', 'Finding code ≠ understanding the system'],
  ['SEMANTICA', 'Name and weave the meaning'],
  ['SOURCE AND EVIDENCE', 'Resolve → inspect → change → qualify'],
  ['PORTABILITY ILLUSTRATION', 'An evolving architectural knowledge base'],
];

/** Keep subtitles entirely below the illustration. The same measured phrase
 * records generate the SRT. No caption is shown during the quiet title hold. */
function SpokenCaption({time}: {time:number}) {
  const cue=cues.find(item=>item.start<=time && time<item.end);
  return <g>
    <path d="M76 906H1004" stroke={ink.rule} strokeWidth={1.5}/>
    {cue && <foreignObject x={78} y={915} width={924} height={139}>
      <div style={{display:'flex',justifyContent:'center',alignItems:'center',height:'100%',
        color:ink.cream,textAlign:'center',fontFamily:type.sans,fontSize:36,lineHeight:1.18,
        textWrap:'balance'}}>{cue.text}</div>
    </foreignObject>}
  </g>;
}

/** Keep the exact end-card typography on its own side of the fabric. The
 * original plate's mark stays visible beside the requested episode imprint. */
function TitleCard() {
  return <g>
    <clipPath id="end-imprint"><rect x="141" y="56" width="845" height="59"/></clipPath>
    <rect width="1080" height="1080" fill="url(#field)" clipPath="url(#end-imprint)"/>
    <Letter x={150} y={94} size={27}>MUTABLE OS / CONCEPTS · 017</Letter>
    <Letter x={540} y={650} size={79} face="serif" anchor="middle">{metadata.title}</Letter>
    <Letter x={540} y={718} size={38} face="serif" italic color={ink.grammar} anchor="middle">{metadata.subtitle}</Letter>
    <Letter x={80} y={862} size={22} color={ink.grey}>Volume IV</Letter>
    <Letter x={1000} y={862} size={25} color={ink.cream} anchor="end">mutable.ink</Letter>
  </g>;
}

/** Compose one reading area for a storyboard beat. Adjacent areas overlap only
 * during a short dissolve. The textile itself is outside this transition. */
function ReadingArea({beat,time}: {beat:number; time:number}) {
  if(beat===7) return <TitleCard/>;
  if(beat===0) return <g>
    <Letter x={76} y={232} size={62} face="serif">Software is written in parts,</Letter>
    <Letter x={76} y={301} size={56} face="serif" italic>but must be understood as a whole.</Letter>
  </g>;
  const [overline,title]=headings[beat];
  return <g>
    <Letter x={76} y={198} size={23} color={ink.grammar}>{overline}</Letter>
    <Letter x={76} y={263} size={title.length>35?46:55} face="serif">{title}</Letter>
    {beat===1 && <SourceIndex time={time}/>}
    {beat===2 && <ExportTimeline time={time}/>}
    {beat===3 && <SourceIndex time={time} search/>}
    {beat===4 && <ConceptExtract time={time}/>}
    {beat===5 && <InspectAndTest time={time}/>}
    {beat===6 && <MovingAnchor time={time}/>}
  </g>;
}

/** Evaluate one frame for preview or export. No SDK, editor state, repository
 * traversal or asynchronous layout is involved in the episode's drawings. */
export function Semantica() {
  const time=useCurrentFrame()/useVideoConfig().fps;
  return <AbsoluteFill><SeriesPlate number={metadata.number} productBranding={false} seriesAttribution>
    <Weave time={time}/>
    {timeline.map((beat,index)=>{
      const next=timeline[index+1];
      const entered=index===0?1:ease(time,beat.start-.25,beat.start+.25);
      const left=next?ease(time,next.start-.25,next.start+.25):0;
      const opacity=entered*(1-left);
      return opacity>0 && <g key={index} opacity={opacity}><ReadingArea beat={index} time={time}/></g>;
    })}
    <SpokenCaption time={time}/>
  </SeriesPlate><Audio src={staticFile(metadata.id+'.m4a')}/></AbsoluteFill>;
}
