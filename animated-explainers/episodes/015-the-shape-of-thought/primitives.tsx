import React, {useMemo} from 'react';
import {ink, type} from '../../theme';
import {ease, hold} from '../../shared/motion';
import {TextRun, namedRange} from '../../shared/TextRun';

export const mix = (a: number, b: number, fraction: number) => a + (b-a)*fraction;
export const names = ['Sequence','Adjacency','Reversibility','Multiplicity','Partition','Juxtaposition'] as const;
export const hues = [ink.grey, ink.grammar, ink.entity, ink.narrative, ink.grammar, ink.entity];

export function Label({x,y,children,size=18,color=ink.grey,anchor='start'}: {
  x:number; y:number; children:React.ReactNode; size?:number; color?:string; anchor?:'start'|'middle'|'end';
}) {
  return <text x={x} y={y} fill={color} fontFamily={type.sans} fontSize={size} textAnchor={anchor}>{children}</text>;
}
export function Line({x,y,children,size=30,color=ink.cream,italic=false}: {
  x:number; y:number; children:React.ReactNode; size?:number; color?:string; italic?:boolean;
}) {
  return <text x={x} y={y} fill={color} fontFamily={type.serif} fontSize={size} fontStyle={italic?'italic':'normal'}>{children}</text>;
}

export function Study({x,y,scale=1,rough=false,color=ink.cream}: {
  x:number; y:number; scale?:number; rough?:boolean; color?:string;
}) {
  // Pencil contours drawn for the film. Both passes observe the same small ink bottle.
  const wall = rough
    ? 'M-16 -27L-18 -20L-14 -14L-22 -9L-29 -2L-28 8L-31 17L-27 25L-24 31L-9 33L3 32L17 34L26 30L29 17L27 7L29 0L23 -10L14 -15L17 -23L15 -27'
    : 'M-15 -27Q-16 -22 -15 -16C-15 -12 -28 -10 -29 1Q-31 18 -25 29C-21 34 18 34 24 30Q30 24 29 2C29 -9 15 -12 15 -16V-27';
  return <g transform={`translate(${x} ${y}) scale(${scale})`} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={wall}/><ellipse cy={-27} rx={16} ry={4.5}/><path d="M-14 -22Q0 -17 14 -22M-23 23Q-11 29 16 27" opacity=".62"/>
    <path d="M-20 4l-1 11m5 -15l-2 16m5 -14l-1 10" opacity=".38"/>
    {rough && <path d="M-18 -25l2 11 -12 10 -4 18 4 15 15 5M13 -15l16 16 -1 22" opacity=".38"/>}
  </g>;
}

export function SequenceGuide({t}: {t:number}) {
  const strength=hold(t,25,34,1.2);
  const travel=ease(t,26,28.5)-ease(t,29.5,32);
  return <g opacity={strength}>
    <path d="M522 108 C685 108 648 378 525 378" stroke={ink.grammar} strokeWidth={2.4} fill="none" strokeDasharray="5 7"/>
    <circle cx={525+104*Math.sin(Math.PI*travel)} cy={108+270*travel} r={7} fill={ink.grammar}/>
    <Label x={641} y={247} size={21} color={ink.grammar}>Evidence?</Label>
  </g>;
}

export function MarginNote({t}: {t:number}) {
  const p=ease(t,34,40), extra=ease(t,44,47);
  const x=mix(27,535,p), y=mix(271,78,p)-32*Math.sin(p*Math.PI);
  return <g opacity={ease(t,19.4,20.7)}>
    <g opacity={p}><path d="M497 122C515 122 521 111 535 111" stroke={ink.grammar} strokeWidth={2} fill="none"/><circle cx={497} cy={122} r={3.8} fill={ink.grammar}/></g>
    <g transform={`translate(${x} ${y})`}>
      <rect width={mix(486,237,p)} height={mix(57,91,p)} rx={5} fill="#3c3930" stroke={ink.grammar} strokeWidth={1.4}/>
      <Label x={14} y={23} color={ink.grammar} size={17}>Teacher’s note</Label>
      <Line x={14} y={48} size={24}>Which part improved?</Line>
      <g opacity={p}><path d="M15 68H81" stroke={ink.grammar} strokeWidth={1.3}/></g>
    </g>
    <g opacity={extra} transform={`translate(535 ${mix(225,195,extra)})`}>
      <path d="M-38 37Q-18 37 0 23" stroke={ink.grammar} fill="none"/>
      <rect width={237} height={77} rx={5} fill="#383830" stroke={ink.grammar}/>
      <Label x={14} y={24} color={ink.grammar} size={17}>Observation</Label>
      <Line x={14} y={53} size={23}>Look at the rim.</Line>
    </g>
  </g>;
}

export function StudiesPair({width=486}: {width?:number}) {
  return <g>
    <rect width={width} height={83} rx={5} fill="#2d3d3f" stroke={ink.entity}/>
    <Label x={14} y={23} size={17} color={ink.entity}>Evidence · contour studies</Label>
    <Study x={53} y={52} scale={.62} rough/><Line x={82} y={62} size={24}>Day 1</Line>
    <path d="M209 55h42m-7 -5l7 5 -7 5" fill="none" stroke={ink.entity}/>
    <Study x={320} y={50} scale={.70}/><Line x={353} y={62} size={24}>Day 7</Line>
  </g>;
}

export function ReversibleSurface({t,compare}: {t:number; compare:number}) {
  const merge=ease(t,55.4,62.5), margin=ease(t,34.5,40.7);
  const turn=ease(t,64,66)-ease(t,70.6,72.8);
  const face=Math.cos(turn*Math.PI);
  const chars=Math.round(14*ease(t,2.2,5.9));
  const sentence='Practice'+' with a pencil'.slice(0,chars)+' steadies the hand.';
  const ranges=useMemo(()=>[namedRange('claim',sentence,sentence.slice(0,-1)),namedRange('hand',sentence,'the hand')],[sentence]);
  return <>
    <g opacity={ease(t,21.2,23)*(1-merge)} transform={`translate(27 ${mix(341-71*margin,78,merge)})`}><StudiesPair/></g>
    <g transform={`translate(270 78) scale(${Math.max(.017,Math.abs(face))} 1) translate(-243 0)`}>
      {face<0 ? <StudiesPair/> : <g>
        <rect width={486} height={83} rx={5} fill="#263a3d" fillOpacity={ease(t,7,10)} stroke={ink.entity} strokeOpacity={ease(t,6,9)}/>
        <g opacity={ease(t,7,10)}><Label x={14} y={24} color={ink.entity} size={17}>Proposition</Label></g>
        <g transform="translate(-297 54)">
          <TextRun text={sentence} ranges={ranges} size={25.5}>{bounds=><g>
            <path d={`M${bounds.claim.left} 8H${bounds.claim.right}`} stroke={ink.grammar} strokeWidth={2}/>
            <path d={`M${bounds.hand.left} 14H${bounds.hand.right}`} stroke={compare ? ink.narrative : ink.entity} strokeWidth={2.8+2*compare}/>
            <path opacity={compare} d={`M${bounds.hand.left} 14H710`} fill="none" stroke={ink.narrative} strokeWidth={2}/>
            {Object.entries(bounds).map(([key,b])=>[b.left,b.right].map(x=><circle key={key+x} cx={x} cy={key==='hand'?14:8} r={2.8} fill={key==='hand'?ink.entity:ink.grammar}/>))}
          </g>}</TextRun>
        </g>
      </g>}
    </g>
  </>;
}

const readings = ['Ars longa, vita brevis.','Art is long, life is short.','A lifetime is short; mastery takes time.'];
const tabs=['Original','Literal','Interpretive'];
export function InlineReadings({t}: {t:number}) {
  const margin=ease(t,34.5,40.7), merge=ease(t,55.4,62.5);
  const stack=ease(t,75,78), tab=ease(t,80,83);
  const y=438-72*margin-77*merge;
  const selected=t<85?0:t<89.5?1:t<95.5?2:0;
  return <g opacity={ease(t,23.5,25)} transform={`translate(27 ${y})`}>
    <rect width={mix(486,747,stack)} height={49+100*stack-45*tab} rx={5} fill="#32333e" stroke={ink.narrative}/>
    {tabs.map((name,i)=>{
      const visible=i===0?1:stack;
      const lineY=mix(33+i*46,83,tab);
      return <g key={name} opacity={visible}>
        <g transform={`translate(${mix(14,14+i*148,tab)} ${mix(32+i*46,31,tab)})`}>
          <rect x={-7} y={-22} width={132} height={33} opacity={tab*(selected===i?.85:.14)} fill={selected===i?'#635270':ink.grey} rx={4}/>
          <Label x={2} y={0} size={19} color={ink.narrative}>{name}</Label>
        </g>
        <g opacity={1-tab*(selected===i?0:1)}><Line x={mix(142,17,tab)} y={lineY} size={27} italic>{readings[i]}</Line></g>
      </g>;
    })}
  </g>;
}

export function PageBoundary({t}: {t:number}) {
  const p=ease(t,97,102);
  return <g opacity={p}>
    <rect x={13} y={59} width={774} height={371} rx={9} fill="none" stroke={ink.grammar} strokeWidth={2} pathLength={1} strokeDasharray={1} strokeDashoffset={1-p}/>
    <Label x={30} y={457} size={19} color={ink.grammar}>Page I · The lesson</Label>
  </g>;
}

export function Glyph({index,phase}: {index:number; phase:number}) {
  const color=hues[index], f=(x:number,y:number,w:number,h:number)=><rect x={x} y={y} width={w} height={h} rx={1.8}/>;
  return <g stroke={color} strokeWidth={2} fill="#263339" strokeLinejoin="round">
    {index===0 && <>{f(-21,-15,42,7)}{f(-21,-3,42,7)}{f(-21,9,42,7)}</>}
    {index===1 && <>{f(-24,-12,27,25)}{f(9,-11,16,11)}<path d="M3 -5h6"/></>}
    {index===2 && <g transform={`scale(${.22+.78*Math.abs(Math.cos(phase*Math.PI))} 1)`}>{f(-22,-14,44,28)}<path d="M-12 0h24m-5 -5 5 5 -5 5"/></g>}
    {index===3 && <>{f(-23,-9,46,24)}{f(-23,-15,15,7)}{f(-7,-15,14,7)}{f(8,-15,15,7)}</>}
    {index===4 && <>{f(-23,-18,46,36)}{f(-15,-10,29,6)}{f(-15,1,17,9)}</>}
    {index===5 && <>{f(-24,-16,21,32)}{f(3,-16,21,32)}</>}
  </g>;
}
