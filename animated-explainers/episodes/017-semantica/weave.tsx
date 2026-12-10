/** Episode 017's loom. The master supplies absolute film time. Named yarns
 * persist for the whole composition. File labels, anchors, loose slack and the
 * camera are projections of that time. No layout reads or playback history.
 * Glossary: an anchor links a named idea to a realisation in the source.
 * ../../../metamorphosis/ontology/glossary.md#term-source-anchor
 */
import React from 'react';
import {ease} from '../../shared/motion';
import {ink} from '../../theme';
import {Letter} from './plate';
import beats from './timeline.json';

export const sites = ['UI', 'Controller', 'Worker', 'Results', 'Cleanup'];
// Coordinates use full-resolution plate pixels. These five columns stay fixed
// through the replay so the same handler is recognisable in both interleavings.
const columns = [160, 350, 540, 730, 920];
const blue = '#BFD5DA';
const gold = '#EDBD6A';
const edge = '#18262a';

/** Return a warp end's displacement from the straight grain. Both horizontal
 * picks and the ends follow this envelope, giving the cloth two shaped edges. */
function hemOffset(x: number) {
  return 16*Math.sin((x-80)/140) - 9*Math.sin(x/78);
}

// Neutral warp ends and weft picks never change during the film. Precompute
// their paths once. Short dashed upper strokes expose alternate warp ends.
const ends = Array.from({length:119}, (_,i) => {
  const x = 68+i*8;
  const mid = hemOffset(x);
  const fringe = 5 + (i*7%13);
  return <path key={i} d={`M${x-1} ${mid-67-fringe} q2 9 1 ${fringe} v134 l2 ${fringe+3}`}
    stroke={i%8 < 3 ? '#758780' : '#566c69'} strokeWidth={i%3===0?2.3:1.65}/>;
});
const picks = Array.from({length:28}, (_,i) => {
  const y = -66+i*4.9;
  const path = Array.from({length:120}, (_,k) => {
    const x=60+k*8;
    return `${k===0?'M':'L'}${x} ${(hemOffset(x)+y).toFixed(1)}`;
  }).join(' ');
  const border = i<2 || i>25;
  return <g key={i} fill="none">
    <path d={path} stroke={border?'#947657':'#2f4747'} strokeWidth={3.4}/>
    <path d={path} stroke={border?'#bb9871':i%4===0?'#84948b':'#627b77'}
      strokeWidth={2.6} strokeDasharray="9 7" strokeDashoffset={i*4}/>
  </g>;
});

/** Form one yarn from the left selvedge to the right. Slack grows around the
 * result site only. At zero slack the loop becomes a seated crossing again. */
function cancellationPath(slack: number, moved: number) {
  const at=730+moved;
  return `M45 9 C98 10 104 29 160 20 S270 -31 350 -8 S467 50 540 12
    C614 -26 640 -37 ${at-36} -8
    C${at-16+110*slack} ${-7-108*slack} ${at-5-91*slack} ${-2-99*slack} ${at} -2
    C${at+54} 13 841 33 920 18 S980 -4 1035 -10`;
}

const strandDefinitions = [
  {name:'Authority', color:ink.entity, path:'M52 -31 C143 -56 217 36 350 -8 S532 -38 592 2 S690 4 730 -2 S915 -48 1026 -31'},
  {name:'Lifecycle', color:ink.narrative, path:'M51 39 C149 59 253 -37 350 -8 S442 57 540 12 S678 38 763 27 S900 -4 1028 43'},
  {name:'Resource ownership', color:blue, path:'M53 58 C189 36 256 62 351 39 S478 -16 540 12 S770 67 920 18 S980 38 1028 52'},
];

/** Draw the yarn and expose the fine alternating warp at its intersections.
 * The length unit is normalised to one for both the moving glint and the yarn
 * twist. The short highlight travels along the same path, including its slack. */
function Yarn({path, color, phase, main=false}: {
  path:string; color:string; phase:number; main?:boolean;
}) {
  return <g fill="none" strokeLinecap="round" mask="url(#warp-crossings)">
    <path d={path} stroke={edge} strokeWidth={main?17:10}/>
    <path d={path} stroke={color} strokeWidth={main?10:5}/>
    <path d={path} stroke={main?'#83663c':edge} strokeWidth={main?6:2}
      strokeDasharray="1 6" opacity=".50"/>
    {main && <path d={path} pathLength={1} stroke="#FFF0B9" strokeWidth={5}
      strokeDasharray=".045 .955" strokeDashoffset={-phase}/>}
  </g>;
}

/** Place the cloth, five file regions and their named yarns for a requested
 * frame. The final refactor moves the result anchor within its own source
 * region. Dynamic work stays bounded by the four yarns and five sites. */
export function Weave({time}: {time:number}) {
  const reveal = ease(time,beats[0].cues[0].end,beats[1].start+.5);
  const endCard = ease(time,beats[7].start-.5,beats[7].start+.4);
  const loose = ease(time,beats[2].cues[1].start,beats[2].cues[2].start) *
    (1-ease(time,beats[4].cues[1].start,beats[4].cues[2].start+1));
  const search = ease(time,beats[3].start,beats[3].start+.6)*(1-ease(time,beats[4].start,beats[4].start+.6));
  const recovered=ease(time,beats[4].cues[1].start,beats[4].cues[2].start);
  const moved=40*ease(time,beats[6].cues[0].start,beats[6].cues[1].start);
  const scale=(1.02+.09*ease(time,0,4))*(1-reveal)+reveal;
  const regions=reveal*(1-endCard);
  // The quiet file boundaries resolve at the end of the opening sentence.
  // Names arrive on their own spoken beats; they never rise behind the quote.
  const namedAt = [beats[1].cues[2].start+1.6, ...[0,.55,1.05,1.65].map(delay=>beats[1].cues[3].start+delay)];
  const codePreview=ease(time,beats[2].start-.4,beats[2].start+.4) *
    (1-ease(time,beats[4].start-.4,beats[4].start+.4));
  const siteCalls = ['cancel(id)', 'requestStop', 'checkStop', 'acceptResult', 'release'];
  const newLink=ease(time,beats[6].cues[2].start,beats[6].cues[3].start);
  const heading=515-98*reveal-17*endCard;
  const phase=time>=beats[7].start ? Math.min(.955,(time-beats[7].start)/6) : (time*.095)%1;
  const tagOpacity = recovered*(1-ease(time,beats[5].start-.45,beats[5].start));
  return <g transform={`translate(540 ${heading}) scale(${scale} ${1+.42*(1-reveal)+.23*endCard}) translate(-540 0)`}>
    <defs>
      <pattern id="warp-gap" width="16" height="8" patternUnits="userSpaceOnUse">
        <rect width="16" height="8" fill="white"/><rect x="3" width="2.6" height="8" fill="#303030"/>
      </pattern>
      <mask id="warp-crossings" maskUnits="userSpaceOnUse" x="0" y="-160" width="1080" height="320">
        <rect x="0" y="-160" width="1080" height="320" fill="url(#warp-gap)"/>
      </mask>
    </defs>
    <g opacity={.87-.35*search}>{ends}{picks}</g>
    {sites.map((name,i)=><g key={name} opacity={regions}>
      <rect x={columns[i]-84} y={-77} width={168} height={149} rx="2"
        fill="#162024" fillOpacity=".43" stroke="#84948c" strokeOpacity=".64"/>
      <path d={`M${columns[i]-84} -63 v-14 h23`} fill="none" stroke={ink.grey} strokeWidth={2}/>
      <g opacity={ease(time,namedAt[i]-.3,namedAt[i]+.25)}><Letter x={columns[i]} y={-92} anchor="middle" size={23} color={ink.cream}>{name}</Letter></g>
    </g>)}
    {newLink>0 && <g opacity={newLink*.8}><Yarn path="M52 -7 C211 -17 260 -61 350 -45 S500 36 540 12 S664 -34 770 -2 S935 16 1028 -45" color="#9DBEAA" phase={0}/></g>}
    {strandDefinitions.map((strand,i)=><g key={strand.name} opacity={.16+.83*recovered+.22*(1-reveal)}>
      <Yarn path={strand.path} color={strand.color} phase={0}/>
      {tagOpacity>0 && <g opacity={tagOpacity} transform={`translate(${[340,545,885][i]} 77)`}>
        <path d={`M0 -5 V${[-85,-65,-58][i]}`} stroke={strand.color} fill="none" strokeWidth={1.5}/>
        <rect x={i===2?-114:-72} y={-2} width={i===2?228:144} height="32" fill={ink.paper}/>
        <Letter x={0} y={22} size={21} color={strand.color} anchor="middle">{strand.name}</Letter>
      </g>}
    </g>)}
    <g opacity={1-.42*search}>
      <Yarn path={cancellationPath(loose,moved)} color={gold} phase={phase} main/>
      {columns.map((x,i)=><g key={i} opacity={regions*ease(time,namedAt[i]-.3,namedAt[i]+.25)*(i===3?1-loose:1)}>
        <circle cx={x+(i===3?moved:0)} cy={[20,-8,12,-2,18][i]} r={7}
          fill={edge} stroke={gold} strokeWidth={3}/>
      </g>)}
    </g>
    {codePreview>0 && <g opacity={codePreview}>
      {siteCalls.map((call,i)=><g key={call}>
        <rect x={columns[i]-83} y={44} width={166} height={27} fill="#192426"/>
        <Letter x={columns[i]} y={65} size={20} color={ink.cream} anchor="middle">{call}</Letter>
      </g>)}
    </g>}
    {tagOpacity>0 && <g opacity={tagOpacity}>
      <path d="M160 28v49" stroke={gold} strokeWidth={1.5}/>
      <rect x="52" y="75" width="216" height="32" fill={ink.paper}/>
      <Letter x={160} y={99} size={21} color={gold} anchor="middle">Task cancellation</Letter>
    </g>}
  </g>;
}
