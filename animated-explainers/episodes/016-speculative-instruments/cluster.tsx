import React from 'react';
import {ease} from '../../shared/motion';
import {c, Hand, Label, Line, MarkedLine, mix, Pin, Sheet, Thread} from './materials';

type Reading={id:string;title:string;tint:string;lines:string[];term?:string;source:string};
const readings:Reading[]=[
  {id:'P–01',title:'Practical Criticism',tint:c.sage,lines:['Poetry can serve as an','instrument of inquiry.'],term:'instrument',source:'Criticism.ink'},
  {id:'R–02',title:'The Philosophy of Rhetoric',tint:c.amber,lines:['Meaning depends upon','the interaction of contexts.'],term:'contexts',source:'Rhetoric.ink'},
  {id:'N–07',title:'Research Notes',tint:c.violet,lines:['Juxtaposition can disclose','relationships that are','otherwise difficult to perceive.'],term:'Juxtaposition',source:'Notes.ink'},
  {id:'B–04',title:'Bibliography',tint:c.blue,lines:['Reading ledger     1932'],source:'Essay.ink'},
  {id:'A–05',title:'Seven Types of Ambiguity',tint:c.pearl,lines:['One phrase can sustain','two readings.'],source:'Ambiguity.ink'},
];
const w=309,h=174;
const entrance=[[0,0],[606,699],[606,699],[574,361],[0,0]];
const initial=[[99,327],[658,365],[88,667],[683,661],[420,732]];
const aligned=[[76,323],[690,323],[76,677],[690,677],[419,729]];
const comparison=[[63,334],[385,334],[707,334],[682,748],[82,748]];
const arrival=[134.6,137.1,133,132,139.3];
const observation=['Composition itself can become','an instrument of inquiry.'];

function ReadingCard({item,mark,small,pin}:{item:Reading;mark:number;small:boolean;pin:boolean}) {
  const titleSize=item.title.length>23?21:25;
  return <Sheet w={w} h={h} tint={item.tint}>
    <Label x={17} y={26} size={14}>{item.id}   /   {small?'SOURCE REGION':'READING NOTE'}</Label>
    <Line x={17} y={57} size={titleSize} italic>{item.title}</Line><path d="M17 68H292" stroke="#6b7267" opacity=".65"/>
    {item.lines.map((words,i)=>{
      const y=97+i*27;
      return item.term && words.toLowerCase().includes(item.term.toLowerCase())
        ? <MarkedLine key={words} x={17} y={y} words={words} term={item.term} size={20.5} p={mark} pin={pin?[w-17,h-10]:undefined}/>
        : <Line key={words} x={17} y={y} size={20.5}>{words}</Line>;
    })}
    <Pin x={w-17} y={h-10} r={4}/>
  </Sheet>;
}

export function Cluster({t}:{t:number}) {
  const align=ease(t,141.2,147.1),inspect=ease(t,158.6,163.3);
  const fold=ease(t,188.9,191.7)-ease(t,194.1,196.8);
  const resolve=ease(t,198.15,202.3);
  const gather=ease(t,132,135.2);
  const essayX=mix(mix(mix(247,365,gather),265,inspect),426,resolve),essayY=mix(mix(mix(336,515,gather),562,inspect),371,resolve);
  const ew=mix(mix(mix(301,350,gather),550,inspect),228,resolve),eh=mix(mix(mix(139,154,gather),168,inspect),154,resolve);
  const union=ease(t,166.3,169.2),written=ease(t,172.7,177.4);
  const count=Math.floor(written*(observation[0].length+observation[1].length));
  const positions=readings.map((item,i)=>{
    const emerge=ease(t,arrival[i],arrival[i]+1.5);
    const [ix,iy]=initial[i];
    const [sx,sy]=i===2||i===3?entrance[i]:[ix+(i===0?-20:25),iy+28];
    const x=mix(mix(mix(sx,ix,emerge),aligned[i][0],align),comparison[i][0],inspect);
    const y=mix(mix(mix(sy,iy,emerge),aligned[i][1],align),comparison[i][1],inspect);
    const scale=mix(i===4?.79:1,i>2?.74:1,inspect);
    const sourceScale=i===2?1.25:i===3?.87:scale;
    const k=mix(mix(sourceScale,scale,emerge),.35,fold);
    const destX=essayX+ew-124+i*4,destY=essayY+eh+28+i*4;
    const sockets=[[470,292],[472,526],[334,396],[655,396],[464,397]];
    return {x:mix(mix(x,destX,fold),sockets[i][0],resolve),
      y:mix(mix(y,destY,fold),sockets[i][1],resolve),k:mix(k,i===4?.31:.49,resolve),emerge,item};
  });
  const composition=<g transform={`translate(${essayX} ${essayY})`}>
    <Sheet w={ew} h={eh}>
      <g opacity={1-resolve}><Label x={23} y={34} size={18}>ESSAY.INK   /   ESSAY</Label>
      <path d={`M23 47H${ew-23}`} stroke="#ad9b77"/>
      {t<171.9?<><Line x={23} y={91} size={29}>Compare the readings.</Line><Line x={23} y={127} size={23} italic>What do they share?</Line></>:<>
        <Label x={23} y={73} size={16}>OBSERVATION</Label>
        <Line x={23} y={111} size={29}>{observation[0].slice(0,count)}</Line>
        <Line x={23} y={148} size={29}>{observation[1].slice(0,Math.max(0,count-observation[0].length))}</Line>
        {t<177.8 && <rect x={23} y={count>observation[0].length?150:114} width="14" height="2" fill={c.ink}/>}
      </>}</g>
    </Sheet></g>;
  // Read each note in turn, then return to the comparison at its saved scale.
  const glance=ease(t,159.8,161.5)*(1-ease(t,168.3,170.1));
  const focusX=mix(mix(215,540,ease(t,162,163.4)),855,ease(t,165.1,166.7));
  const zoom=1+.76*glance;
  return <g clipPath="url(#bench)"><g transform={`translate(${mix(540,540+(540-focusX)*zoom,glance)} ${mix(585,585+(585-425)*zoom,glance)}) scale(${zoom}) translate(-540 -585)`}>
    {positions.map(({x,y,k,emerge,item},i)=>{
      const blink=(1-ease(t,arrival[i]+1,arrival[i]+3))*emerge;
      return <g key={item.id} opacity={blink} transform={`translate(${x-16} ${y-27}) scale(${k})`}>
        <Sheet w={w} h={h}><Label x={14} y={20} size={14}>{item.source}</Label></Sheet>
      </g>;
    })}
    {positions.slice(0,3).map(({x,y,k,item},i)=><Thread key={item.id} a={[x+(w-17)*k,y+(h-10)*k*(1-.55*Math.sin(Math.PI*fold))]} b={[essayX+ew*(.2+i*.3),essayY]} color={c.sage} bow={16+i*10} opacity={union*(1-fold)*(1-resolve)}/>)}
    {t>=148 && t<165 && <Thread a={[positions[0].x+w-17,positions[0].y+h-10]} b={[positions[1].x+w-17,positions[1].y+h-10]} color={c.sage} bow={60} opacity={ease(t,148,151)*(1-ease(t,157,161))}/>}
    {positions.map(({x,y,k,item},i)=>{
      const dock=[essayX+ew*(.15+.16*i),essayY+eh];
      const tip=[x+10*k,y+10*k*(1-.55*Math.sin(Math.PI*fold))];
      const elbow=[mix(dock[0],tip[0],.56),mix(dock[1],tip[1],.56)+29*Math.sin(Math.PI*fold)];
      return <g key={item.id} opacity={.8*Math.sin(Math.PI*fold)}><path d={`M${dock} L${elbow} L${tip}`} fill="none" stroke={c.brass} strokeWidth="4"/><Pin x={elbow[0]} y={elbow[1]} r={4}/></g>;
    })}
    {composition}
    {positions.map(({x,y,k,emerge,item},i)=>{
      const mark=ease(t,148.4+i*.45,150.5+i*.45)*(1-ease(t,156.6,158))+ease(t,160.5+i*2.45,161.45+i*2.45);
      return <g key={item.id} opacity={i===2||i===3?1:emerge} transform={`translate(${x} ${y}) scale(${k} ${k*(1-.55*Math.sin(Math.PI*fold))})`}>
        <ReadingCard item={item} mark={mark} small={i>2} pin={i<3}/>
      </g>;
    })}
    <g opacity={ease(t,166.8,169.1)*(1-ease(t,181,182.1))}>
      <rect x="412" y="523" width="256" height="32" rx="16" fill="#2e4038" stroke="#97b49f"/>
      <Label x={540} y={545} size={16} color="#dfeddb" anchor="middle">METHOD OF INQUIRY</Label>
    </g>
    <g opacity={ease(t,181.4,183.1)*(1-resolve)}>
      <rect x="318" y="517" width="445" height="39" rx="3" fill="#283438" stroke={c.brass}/>
      <Line x={335} y={545} size={24} color="#f0d89f">Instrumental Poetics</Line>
      <Label x={747} y={543} anchor="end" size={14} color={c.sage}>{t<187.5?'SAVE ↵':'SAVED · ESSAY.INK'}</Label>
    </g>
    {t>=158.6 && t<164 && <Hand x={positions[2].x+230} y={positions[2].y+56} p={ease(t,158.6,159)*(1-ease(t,163,164))}/>}
    {t>=170 && t<173.2 && <Hand x={mix(846,essayX+32,ease(t,170.2,172.3))} y={mix(477,essayY+99,ease(t,170.2,172.3))} p={ease(t,170,170.5)*(1-ease(t,172.6,173.2))}/>}
    {t>=185.7 && t<188.6 && <Hand x={718} y={544} p={ease(t,185.7,186.5)*(1-ease(t,187.7,188.6))}/>}
  </g></g>;
}
