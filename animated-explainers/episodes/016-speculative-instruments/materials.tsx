import React, {useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {type} from '../../theme';
import {measureSpan} from '../../shared/TextRun';
import {ease} from '../../shared/motion';

export const c = {paper:'#f0e3c6', ink:'#302e27', muted:'#665f4c', brass:'#dfbb79', rule:'#786d55',
  sage:'#b7d4b4', blue:'#b8d6df', violet:'#d1c4dc', amber:'#ebc991', pearl:'#d9d7c1', night:'#202c30'};
export const mix = (a:number,b:number,p:number) => a+(b-a)*p;
export function Materials() {
  return <defs>
    <linearGradient id="ivory" x2=".7" y2="1" gradientUnits="objectBoundingBox">
      <stop stopColor="#f8efd9"/><stop offset=".55" stopColor="#ede0bf"/><stop offset="1" stopColor="#d7c8a8"/>
    </linearGradient>
    <linearGradient id="metal"><stop stopColor="#796246"/><stop offset=".28" stopColor="#e5c788"/><stop offset=".54" stopColor="#a28655"/><stop offset=".82" stopColor="#f2d99d"/><stop offset="1" stopColor="#8c7350"/></linearGradient>
    <linearGradient id="glass" x2="1" y2="1"><stop stopColor="white" stopOpacity=".38"/><stop offset=".38" stopColor="white" stopOpacity="0"/><stop offset="1" stopColor="#3b514f" stopOpacity=".18"/></linearGradient>
    <pattern id="laid" width="9" height="11" patternUnits="userSpaceOnUse"><path d="M0 1H9" stroke="#836e45" strokeOpacity=".10" strokeWidth=".7"/><path d="M2 0v11" stroke="#fff" strokeOpacity=".08"/></pattern>
    <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-2 2l4 -4M0 7l7 -7M5 9l4 -4" stroke="#494937" strokeOpacity=".34" strokeWidth="1"/></pattern>
  </defs>;
}

export function Label({x,y,children,size=20,color=c.muted,anchor='start'}:{x:number;y:number;children:ReactNode;size?:number;color?:string;anchor?:'start'|'middle'|'end'}) {
  return <text x={x} y={y} fill={color} textAnchor={anchor} fontFamily={type.mono} fontSize={size} letterSpacing=".7">{children}</text>;
}
export function Line({x,y,children,size=34,color=c.ink,italic=false,anchor='start'}:{x:number;y:number;children:ReactNode;size?:number;color?:string;italic?:boolean;anchor?:'start'|'middle'|'end'}) {
  return <text x={x} y={y} fill={color} textAnchor={anchor} fontFamily={type.serif} fontSize={size} fontStyle={italic?'italic':undefined}>{children}</text>;
}
export function Sheet({w,h,tint,children}:{w:number;h:number;tint?:string;children?:ReactNode}) {
  return <g>
    <rect x={4} y={7} width={w} height={h} rx="3" fill="#0d1517" fillOpacity=".55"/>
    <rect width={w} height={h} rx="3" fill={tint??'url(#ivory)'} fillOpacity={tint?.length ? .96 : 1} stroke={tint??'#d2bc91'} strokeWidth="2"/>
    <rect width={w} height={h} rx="3" fill={tint?'url(#glass)':'url(#laid)'}/>
    <path d={`M8 ${h-8}V8H${w-8} M${w-8} 20V${h-8}H20`} fill="none" stroke="#776c53" opacity=".49"/>
    {children}
  </g>;
}
export function Pin({x,y,r=5}:{x:number;y:number;r?:number}) {
  return <g transform={`translate(${x} ${y})`}><circle cy="1" r={r+1} fill="#594b38"/><circle r={r} fill="url(#metal)" stroke="#76654b"/><path d={`M${-r*.53} ${r*.36}l${r*1.06} ${-r*.72}`} stroke="#67563a" strokeWidth="1.5"/></g>;
}
export function Thread({a,b,bow=25,color=c.brass,opacity=1}:{a:number[];b:number[];bow?:number;color?:string;opacity?:number}) {
  return <g opacity={opacity}><path d={`M${a} Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2+bow} ${b}`} fill="none" stroke={color} strokeWidth="2.6"/>{[a,b].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4.2" fill={color}/>)}</g>;
}
export function Hinge({x,y,vertical=false}:{x:number;y:number;vertical?:boolean}) {
  return <g transform={`translate(${x} ${y}) rotate(${vertical?90:0})`}>
    <rect x="-24" y="-5" width="48" height="10" rx="4" fill="url(#metal)" stroke="#78603c"/>
    <path d="M-12 -4v8M10 -4v8" stroke="#6f5936"/><path d="M-21 -2h40" stroke="#f2ddaa" opacity=".8"/>
  </g>;
}
type Edge='north'|'south'|'east'|'west';
export function Leaf({x,y,w,h,edge,p,tint,children}:{x:number;y:number;w:number;h:number;edge:Edge;p:number;tint:string;children?:ReactNode}) {
  const side=edge==='east'||edge==='west';
  const span=Math.sin(p*Math.PI/2);
  const ox=edge==='west'?-w:side?0:-w/2, oy=edge==='north'?-h:side?-h/2:0;
  return <g transform={`translate(${x} ${y})`}>
    {p>0 && <g transform={`matrix(${side?span:1} ${side?.055*Math.sin(Math.PI*p):0} ${side?0:.09*Math.sin(Math.PI*p)} ${side?1:span} 0 0) translate(${ox} ${oy})`}>
      <Sheet w={w} h={h} tint={tint}>{children}</Sheet><rect width={w} height={h} fill="#283332" opacity={.34*(1-p)}/>
    </g>}
    <Hinge x={0} y={0} vertical={side}/>
  </g>;
}

// Measure the typeset word once in its own coordinate system. A moving leaf carries
// both the annotation and its leader to the fixed local eyelet.
export function MarkedLine({x,y,words,term,size=28,p=1,pin}:{x:number;y:number;words:string;term:string;size?:number;p?:number;pin?:number[]}) {
  const ref=useRef<SVGTextElement>(null);
  const [span,setSpan]=useState<{left:number;right:number}|null>(null);
  useLayoutEffect(()=>{
    const start=words.toLowerCase().indexOf(term.toLowerCase());
    if(start>=0 && ref.current) setSpan(measureSpan(ref.current,start,start+term.length));
  },[x,words,term,size]);
  return <g>{span && <g opacity={p}>
    <rect x={span.left-2} y={y-size*.79} width={span.right-span.left+4} height={size*.98} rx="2" fill="#c6ad64" fillOpacity=".65"/>
    <path d={`M${span.left} ${y+5}H${span.right}`} stroke="#6c733f" strokeWidth="2"/>
    {pin && <path d={`M${span.left} ${y+6}H11V${pin[1]}H${pin[0]}`} fill="none" stroke="#61755b" strokeWidth="1.8"/>}
  </g>}<text ref={ref} x={x} y={y} fontFamily={type.serif} fontSize={size} fill={c.ink}>{words}</text></g>;
}
export function Engraving({x,y,r=42,variant=0}:{x:number;y:number;r?:number;variant?:number}) {
  return <g transform={`translate(${x} ${y}) scale(${r/50})`} stroke="#5e6555" fill="none">
    <circle r="47" strokeWidth="1"/><circle r="41" strokeDasharray="1 5"/>
    {Array.from({length:24},(_,i)=><path key={i} d={i%3===0?'M0 -41v9':'M0 -41v4'} transform={`rotate(${i*15})`}/>)}
    <g transform={`rotate(${variant*34-23})`}><ellipse rx="16" ry="35" transform="rotate(44)"/><ellipse rx="16" ry="35" transform="rotate(-44)"/><path d="M-36 0h72M0 -37v74"/><circle r="13" fill="url(#hatch)"/><circle r="3" fill="#5e6555"/></g>
  </g>;
}
export function Hand({x,y,p=1}:{x:number;y:number;p?:number}) {
  return <path transform={`translate(${x} ${y})`} d="M0 0l5 25 6 -8 10 -2z" stroke="#222c2a" strokeWidth="2" fill="#fff0c8" opacity={p}/>;
}
export function Emblem({p}:{p:number}) {
  const s=ease(p,0,1);
  return <g transform="translate(540 448) rotate(-12) skewX(12) scale(1 .86)">
    <Leaf x={-114} y={0} edge="west" w={104} h={116} p={s} tint={c.violet}><Engraving x={52} y={58} r={32}/></Leaf>
    <Leaf x={114} y={0} edge="east" w={104} h={116} p={s} tint={c.blue}><Engraving x={52} y={58} r={32} variant={1}/></Leaf>
    <Leaf x={0} y={-77} edge="north" w={144} h={84} p={s} tint={c.sage}><Engraving x={72} y={42} r={28} variant={2}/></Leaf>
    <Leaf x={0} y={77} edge="south" w={144} h={84} p={s} tint={c.amber}><Engraving x={72} y={42} r={28} variant={3}/></Leaf>
    <g transform="translate(-114 -77)"><Sheet w={228} h={154}><Engraving x={114} y={76} r={55}/>{[16,212].map(x=>[15,139].map(y=><Pin key={x+'-'+y} x={x} y={y} r={3}/>))}</Sheet></g>
    <Hinge x={-114} y={0} vertical/><Hinge x={114} y={0} vertical/><Hinge x={0} y={-77}/><Hinge x={0} y={77}/>
  </g>;
}
