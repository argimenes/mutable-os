import React from 'react';
import {ease} from '../../shared/motion';
import {c, Engraving, Hand, Label, Leaf, Line, MarkedLine, mix, Pin, Sheet, Thread} from './materials';

const interleaves=[
  ['A reader approaches a line','with an expectation already forming.'],
  ['A word calls up another use','remembered from an earlier page.'],
  ['The ear supplies a rhythm','before the argument is complete.'],
  ['A second reading changes','the weight of the first.'],
  ['Set these impressions down','in the order in which they came.'],
  ['Return to the first passage','with the last still in mind.'],
];
export function Sequence({t}:{t:number}) {
  const fold=ease(t,30.4,37.3)-.82*ease(t,41.8,44.4)+.82*ease(t,44.9,47.3);
  const travel=ease(t,12.6,21.5)*(1-ease(t,24,29.7));
  const scale=mix(1,.69,ease(t,24,29.7))+.28*ease(t,33,37.6);
  const row=83*(1-.91*fold);
  const b=178+row*6;
  const middle=310-(b+165)*scale/2;
  const origin=mix(64,-350,travel)*(1-ease(t,24,29.7))+middle*ease(t,24,29.7);
  return <g clipPath="url(#bench)">
    <g transform={`translate(540 ${276+origin}) scale(${scale}) translate(-346 0)`}>
      <Sheet w={692} h={b+166}>
        <Label x={38} y={46}>ESSAY    /    ON READING</Label><Label x={652} y={46} anchor="end">I</Label>
        <path d="M36 63H656" stroke="#b29e76"/>
        <g transform="translate(0 87)"><rect x="29" y="0" width="8" height="75" fill="#7c997d"/>
          <Label x={51} y={20} size={17}>PASSAGE A</Label><Line x={51} y={61} size={30}>Poetry may become an instrument of inquiry.</Line>
          <Pin x={653} y={42}/></g>
        {interleaves.map(([one,two],i)=><g key={one} transform={`translate(0 ${178+i*row}) scale(1 ${row/83})`}>
          <rect x="1" width="690" height="83" fill={i%2?'#f2e6ca':'#e7d9b9'}/>
          <Line x={65} y={33} size={24} color="#625b49">{one}</Line><Line x={65} y={63} size={24} color="#625b49">{two}</Line>
          <rect x="1" width="690" height="83" fill={i%2?'#fff2d4':'#685740'} opacity={fold*(i%2?.22:.66)}/>
          <path d="M2 0H690" stroke="#8a7958" strokeDasharray={fold>.1?'':'5 6'} opacity={.32+.65*ease(t,28.4,30.2)}/>
        </g>)}
        <g transform={`translate(0 ${b+15})`}><rect x="29" y="0" width="8" height="115" fill="#7c997d"/>
          <Label x={51} y={23} size={17}>PASSAGE B</Label>
          <Line x={51} y={65} size={30}>The arrangement of materials can disclose</Line>
          <Line x={51} y={103} size={30}>previously unnoticed relationships.</Line>
          <Pin x={653} y={53}/></g>
        <path d={`M653 129C680 134 680 ${b+28} 653 ${b+68}`} fill="none" stroke="#607a61" strokeWidth={3} opacity={ease(t,16,19)}/>
      </Sheet>
    </g>
  </g>;
}

export function Pivot({t}:{t:number}) {
  const close=1-ease(t,72,74.8);
  const p=(s:number)=>ease(t,s,s+1.6)*close;
  const rel=ease(t,58.7,60.6)*close, claim=ease(t,62.3,64.1)*close;
  const rw=210+65*rel,cw=210+65*claim;
  const harness=ease(t,51,54)*(1-ease(t,73.8,75));
  return <g>
    <g transform="translate(111 451)"><Sheet w={858} h={194}>
      <Label x={31} y={40}>ESSAY    /    THE ACADEMY</Label>
      <g opacity={1-.76*harness}><Line x={429} y={93} anchor="middle" size={31}>Among the readers at the Academy,</Line>
      <g transform="translate(0 4)"><MarkedLine x={160} y={142} words="Aristotle learned from Plato." term="Aristotle" size={37} p={1}/></g></g>
    </Sheet></g>
    <g transform={`translate(${158*harness} 0)`} opacity={harness}>
      <rect x="211" y="506" width="360" height="114" rx="6" fill="url(#ivory)" stroke="#a4864e" strokeWidth="4"/>
      <Label x={241} y={536} size={17}>LINKED ENTITY</Label><Line x={241} y={592} size={48}>Aristotle</Line><Engraving x={513} y={570} r={34}/>
      <Leaf x={391} y={506} w={270} h={153} edge="north" p={p(55.1)} tint={c.blue}>
        <Label x={23} y={37}>MENTIONS</Label><Line x={23} y={83} size={40}>128 mentions</Line><Line x={23} y={121} size={24} italic>Across the corpus</Line>
      </Leaf>
      <Leaf x={571} y={563} w={rw} h={172+44*rel} edge="east" p={p(55.7)} tint={c.sage}>
        <Label x={20} y={38}>RELATIONS</Label><Line x={20} y={83} size={33}>36 links</Line>
        <g opacity={rel}><path d="M20 100h228" stroke="#7a8b6f"/><Label x={20} y={130} size={17}>STUDENT OF  →</Label><Line x={20} y={171} size={34}>Plato</Line></g>
        <g opacity={p(68.1)}><Label x={20} y={196} size={15}>+ MEMBER OF · ACADEMY</Label></g>
      </Leaf>
      <Leaf x={211} y={563} w={cw} h={172+44*claim} edge="west" p={p(56.1)} tint={c.violet}>
        <Label x={20} y={38}>CLAIMS</Label><Line x={20} y={83} size={33}>24 claims</Line>
        <g opacity={claim}><path d="M20 100h228" stroke="#95839b"/><Line x={20} y={143} size={27}>Aristotle studied</Line><Line x={20} y={177} size={27}>at the Academy.</Line><Pin x={248} y={193}/></g>
      </Leaf>
      <Leaf x={391} y={620} w={300} h={156} edge="south" p={p(56.6)} tint={c.amber}>
        <Label x={21} y={37}>PROVENANCE</Label><Line x={21} y={80} size={34}>17 sources</Line><Line x={21} y={121} size={23}>Biographical note · 04</Line><Pin x={18} y={139}/>
      </Leaf>
      <Thread a={[211-cw+248,563+(172+44*claim)/2-23]} b={[259,759]} bow={34} opacity={p(65.7)}/>
    </g>
  </g>;
}

export function Margins({t}:{t:number}) {
  const extend=(start:number)=>ease(t,start,start+2);
  const move=ease(t,92.3,97.6);
  const nx=mix(753,442,move),ny=mix(592,777,move)-82*Math.sin(Math.PI*move);
  return <g>
    <g transform="translate(333 459)"><Sheet w={414} h={224}>
      <Label x={26} y={42}>ESSAY    /    ON READING</Label><Line x={26} y={98} size={31}>A second reading¹</Line>
      <Line x={26} y={140} size={31}>alters the weight</Line><Line x={26} y={182} size={31}>of the first.</Line>
    </Sheet></g>
    <Leaf x={540} y={683} edge="south" w={414} h={168} p={extend(77.3)} tint={c.amber}>
      <Label x={24} y={35}>EVIDENCE</Label><Line x={24} y={76} size={25}>¹ Compare the two readings.</Line>
    </Leaf>
    <Leaf x={540} y={459} edge="north" w={361} h={126} p={extend(84.1)} tint={c.sage}>
      <Label x={22} y={42}>PREMISES</Label><Line x={22} y={89} size={27}>Each reading has a context.</Line>
    </Leaf>
    <Leaf x={333} y={571} edge="west" w={255} h={169} p={extend(85.2)} tint={c.violet}>
      <Label x={22} y={41}>COMMENTARY</Label><Line x={22} y={89} size={25}>Listen again for</Line><Line x={22} y={123} size={25}>the first cadence.</Line>
    </Leaf>
    <Leaf x={747} y={571} edge="east" w={255} h={169} p={extend(86.7)} tint={c.pearl}>
      <Label x={20} y={41}>OBJECTIONS</Label><Line x={20} y={89} size={25}>Or has the reader</Line><Line x={20} y={120} size={25}>changed?</Line>
    </Leaf>
    <Thread a={[604,538]} b={[361,750]} bow={75} color="#826739" opacity={ease(t,79,81)*(1-ease(t,84,85))}/>
    <g opacity={extend(89)}><Thread a={[635,580]} b={[nx+15,ny+23]} bow={-15} color="#8a763f"/>
      <g transform={`translate(${nx} ${ny})`}><rect width="226" height="51" rx="3" fill="#f6e7c5" stroke="#998056"/><Pin x={15} y={23}/><Line x={31} y={33} size={22}>Test on rereading.</Line></g>
      <Hand x={nx+192} y={ny+31} p={ease(t,90,91)*(1-ease(t,97.6,98.6))}/>
    </g>
  </g>;
}
