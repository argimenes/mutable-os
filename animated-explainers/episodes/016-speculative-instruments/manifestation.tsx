import React from 'react';
import {ease} from '../../shared/motion';
import {c, Hand, Label, Line, mix, Pin, Sheet, Thread} from './materials';

function Entries({year,scroll=0}:{year:string;scroll?:number}) {
  return <g transform={`translate(0 ${-scroll})`}>
    {['Cadence notebook','Reading ledger','Comparison table'].map((name,i)=><g key={name} transform={`translate(0 ${i*50})`}>
      <Line x={14} y={35} size={26}>{name}</Line>
      {i===1 && <rect x="260" y="8" width="79" height="34" rx="2" fill={year==='1932'?'#a1c6aa':'#e1c596'}/>}
      <Label x={328} y={33} anchor="end" size={23}>{['1930',year,'1933'][i]}</Label>
      <path d="M12 48H333" stroke="#8b8773" opacity=".52"/>
    </g>)}
  </g>;
}
export function Manifestation({t}:{t:number}) {
  const sel=ease(t,102,104), lift=ease(t,105,109), tab=ease(t,109.3,112.7);
  const resize=ease(t,114,116.4), scroll=42*ease(t,116.8,119.2);
  const correct=t>=121.75, cross=ease(t,125,127), carry=ease(t,127.1,130.6);
  const pull=1-.34*cross;
  const year=correct?'1932':'1931';
  const sx=96,sy=mix(355,600,tab);
  const px=mix(127,624,lift)-32*resize,py=mix(458,355,lift)+38*tab;
  const pw=mix(363,403,resize), ph=mix(191,223,resize);
  const noteX=mix(157,606,carry), noteY=mix(725,699,carry)-47*Math.sin(Math.PI*carry);
  return <g>
    <defs>
      <clipPath id="source-window"><rect width="352" height="151"/></clipPath>
      <clipPath id="portal-window"><rect width={pw-28} height={ph-95}/></clipPath>
    </defs>
    <g transform={`translate(540 300) scale(${pull}) translate(-540 -300)`}>
    <g opacity={tab} transform="translate(96 355)">
      <Sheet w={456} h={211}><rect x="22" y="13" width="88" height="38" fill="#d0b777"/><Label x={33} y={40}>Essay</Label><Label x={127} y={40} size={19}>Bibliography</Label><Line x={23} y={95} size={33}>Compare the readings.</Line>
        <Line x={23} y={140} size={27}>What changes between</Line><Line x={23} y={176} size={27}>one entry and the next?</Line>
      </Sheet>
    </g>
    <g transform={`translate(${sx} ${sy})`}>
      <Sheet w={456} h={265}>
        <Label x={27} y={38} size={18}>{tab>.5?'ESSAY.INK   /   SOURCE VIEW':'ESSAY.INK'}</Label>
        <g transform="translate(26 54)"><rect width="79" height="35" fill="#ddceb1"/><Label x={9} y={25} size={18}>Essay</Label>
          <rect x="83" width="175" height="35" fill="#c0a56e"/><Label x={93} y={25} size={18}>Bibliography</Label></g>
        <g transform="translate(30 98)"><rect width="352" height="152" fill={c.blue} fillOpacity={sel*.52} stroke="#578497" strokeWidth={sel*2.5}/>
          <g clipPath="url(#source-window)"><Entries year={year}/></g></g>
        <Pin x={396} y={163} r={6}/>
      </Sheet>
    </g>
    <Thread a={[sx+396,sy+163]} b={[px+7,py+79]} bow={65} opacity={lift}/>
    <g opacity={ease(t,104.8,105.6)} transform={`translate(${px} ${py})`}>
      <Sheet w={pw} h={ph} tint={c.blue}>
        <Label x={20} y={31} size={18}>Essay.ink / Bibliography</Label><path d={`M18 44H${pw-18}`} stroke="#798e8a"/>
        <g transform="translate(14 49)"><g clipPath="url(#portal-window)"><Entries year={year} scroll={scroll}/></g></g>
        <path d={`M${pw-18} 54v${ph-105}`} stroke="#829998" strokeWidth="4"/><path d={`M${pw-18} ${55+scroll}v32`} stroke="#526f74" strokeWidth="5"/>
        <Label x={19} y={ph-18} size={16}>LIVE REGION   /   B–04</Label><path d={`M${pw-32} ${ph-13}l18 -18m-9 18 9 -9`} stroke="#536e75" strokeWidth="2"/>
      </Sheet>
      <Hand x={mix(pw-16,306,ease(t,118,120.4))} y={mix(ph-18,87,ease(t,118,120.4))} p={ease(t,113.5,114)*(1-ease(t,122.3,123.6))}/>
    </g>
    </g>
    <g opacity={ease(t,126.3,127.3)}>
      <g transform="translate(96 685)"><Sheet w={455} h={183} tint={c.pearl}>
        <Label x={23} y={37}>NOTES.INK   /   FIELD NOTES</Label>
        <rect x="27" y="54" width="385" height="109" fill={c.violet} fillOpacity=".49" stroke="#897c99"/>
        <Line x={45} y={82} size={23}>Juxtaposition can disclose</Line><Line x={45} y={112} size={23}>relationships that are otherwise</Line><Line x={45} y={142} size={23}>difficult to perceive.</Line>
        <Pin x={417} y={112}/>
      </Sheet></g>
      <Thread a={[513,797]} b={[noteX+7,noteY+61]} bow={32} opacity={carry}/>
      <g opacity={ease(t,127,127.6)} transform={`translate(${noteX} ${noteY})`}>
        <Sheet w={389} h={156} tint={c.violet}><Label x={22} y={34} size={17}>Notes.ink / Field notes</Label>
          <Line x={22} y={69} size={23}>Juxtaposition can disclose</Line><Line x={22} y={97} size={23}>relationships that are otherwise</Line><Line x={22} y={125} size={23}>difficult to perceive.</Line>
          <Label x={22} y={143} size={14}>LIVE REGION   /   N–07</Label>
        </Sheet>
      </g>
    </g>
  </g>;
}
