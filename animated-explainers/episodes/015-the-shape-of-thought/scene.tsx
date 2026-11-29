import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {TextRun, namedRange} from '../../shared/TextRun';
import metadata from './metadata.json';
import {Caption, SeriesPlate} from '../../shared/SeriesPlate';
import {ease, hold} from '../../shared/motion';
import {ink, type} from '../../theme';
import mark from '../../assets/branding/layers.svg';
import {Glyph, hues, InlineReadings, Label, Line, MarginNote, mix, names, PageBoundary, ReversibleSurface, SequenceGuide, Study} from './primitives';

const sourceQuote = '“Draw by hand each day.”';
const sourceRanges = [namedRange('hand', sourceQuote, 'hand')];

const scenes = [
  [0,'THE SHAPE OF THOUGHT'],[15,'Sequence'],[33,'Adjacency'],[54,'Reversibility'],
  [75,'Multiplicity'],[96,'Partition'],[113,'Juxtaposition'],[142,'A grammar of composition'],[163,'The shape of thought'],
] as const;
const captions: ReadonlyArray<[number,string|readonly string[]]> = [
  [0,['A passage can grow','and keep its annotations.']],[8,'Beyond the linear document'],
  [15,'Reading one block after another.'],[24,['The claim is here.','Its evidence is further down.']],
  [33,'What belongs beside the claim?'],[40,['A question in the margin','keeps the passage in view.']],
  [54,'Give the proposition another face.'],[64,['Turn it over to examine the evidence.','Turn it back to read the claim.']],
  [75,'Three ways to read one passage.'],[83,['Change the reading','without moving the passage.']],
  [96,['Draw a boundary around the lesson.','Keep the arrangement inside.']],[105,'Two pages in one notebook.'],
  [113,['Read the source and its interpretation','side by side.']],[124,['A possible entity link','could light up both occurrences.']],
  [135,['Fold away one leaf.','Open it to compare again.']],[142,['Words and drawings supply the content.','Composition relates the parts.']],
  [154,'Six ways to organise a relationship.'],[163,['The same notebook can take','the form its reader needs.']],[174,''],
];

function Notebook({u,t,spread,fold,compare}: {u:number;t:number;spread:number;fold:number;compare:number}) {
  const zoom=ease(u,6.2,12.3);
  const originX=mix(122,140,zoom), originY=mix(312,276,zoom);
  const x=mix(originX,529-344*fold,spread), y=mix(originY,314,spread);
  const sx=mix(mix(1.55,1,zoom),.607+.32*fold,spread);
  const sy=mix(mix(1.55,1,zoom),.85,spread);
  const margin=ease(u,34.5,40.7), merge=ease(u,55.4,62.5), stack=ease(u,75,78), gathered=ease(u,80,83);
  const page=ease(u,97,102);
  const height=173+83*ease(u,16,18.2)+79*ease(u,19,20.5)+97*ease(u,21,23)+69*ease(u,23.4,25)-72*margin-77*merge+100*stack-45*gathered+53*page;
  return <g transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
    <g opacity={ease(u,7,11)}>
      <rect x={5} y={7} width={800} height={height} fill="#10191c" opacity=".7" rx={9}/>
      <rect width={800} height={height} rx={9} fill="#253034" stroke="#71817e" strokeWidth={1.6}/>
      <path d="M0 52H800" stroke={ink.rule}/>
      <path d="M24 0h13v26l-6.5 -5 -6.5 5z" fill={ink.grammar}/>
      <Line x={53} y={35} size={28}>The drawing notebook</Line>
      <Label x={775} y={33} anchor="end" size={19} color={ink.grammar}>{spread>.65?'RECTO  /  LESSON':'FIELD NOTES   /   01'}</Label>
    </g>
    <PageBoundary t={u}/>
    <g opacity={ease(u,16.3,18)} transform="translate(27 175)">
      <rect width={486} height={82} rx={5} fill="#d8cfb8" stroke="#c8b996"/>
      <path d="M81 3v77" stroke="#a3997e"/>
      <Study x={42} y={41} scale={.99} color="#504a3b"/>
      <Label x={98} y={30} size={17} color="#5e5c4c">From the sketchbook</Label>
      <Line x={97} y={61} size={29} color="#302e25" italic>Study of an ink bottle</Line>
      <path d="M425 55q18 -29 38 -42m-27 38 24 -27m-16 25 21 -20" stroke="#776c56" opacity=".5" fill="none"/>
    </g>
    <SequenceGuide t={u}/><ReversibleSurface t={u} compare={compare}/>
    <MarginNote t={u}/><InlineReadings t={u}/>
    <g opacity={hold(t,59,74.8,1.3)}><Label x={771} y={377} anchor="end" color={ink.entity} size={21}>{u>=65 && u<72?'Surface · evidence':'Surface · proposition'}</Label></g>
  </g>;
}

function FacingSource({u,spread,fold,compare}: {u:number;spread:number;fold:number;compare:number}) {
  const show=ease(u,104,108);
  const x=mix(140,64,spread), y=mix(765,314,spread);
  const w=mix(800,442,spread)*(1-.86*fold), h=mix(54,403,spread);
  return <g opacity={show} transform={`translate(${x} ${y})`}>
    <defs><clipPath id="source-trim"><rect width={w} height={h} rx={8}/></clipPath></defs>
    <rect x={4} y={6} width={w} height={h} rx={8} fill="#11191b"/>
    <rect width={w} height={h} rx={8} fill="#ded4bc" stroke="#b2a58b" strokeWidth={2}/>
    <g clipPath="url(#source-trim)">
      <path d="M15 0v420" stroke="#ae9d80"/>
      <g opacity={(1-fold)*spread}>
        <Label x={32} y={43} color="#625a4d" size={18}>VERSO  /  SOURCE</Label>
        <Line x={31} y={91} size={39} color="#352f28">The original exercises</Line>
        <path d="M31 112H413" stroke="#b4a88d"/>
        <style>{'.source-quote text {fill:#39352d;font-style:italic}'}</style>
        <g className="source-quote" transform="translate(-347 157)">
          <TextRun text={sourceQuote} ranges={sourceRanges} size={29}>{({hand})=><g opacity={compare}>
            <rect x={hand.left-4} y={-29} width={hand.right-hand.left+8} height={37} rx={4} stroke="#674977" strokeWidth={2.5} fill="#a58bb1" fillOpacity=".20"/>
            <path d={`M${hand.right+4} -7L584 -11`} fill="none" stroke="#70517e" strokeWidth={2}/><circle cx={584} cy={-11} r={4} fill="#70517e"/>
          </g>}</TextRun>
        </g>
        <Study x={115} y={257} scale={1.92} rough color="#534d42"/><Study x={320} y={257} scale={1.92} color="#534d42"/>
        <path d="M52 327H383" stroke="#ac9e82"/>
        <Label x={115} y={360} anchor="middle" color="#5c5447" size={22}>Day 1</Label>
        <Label x={320} y={360} anchor="middle" color="#5c5447" size={22}>Day 7</Label>
      </g>
      <g opacity={1-spread}><Line x={27} y={36} color="#383429" size={27}>Page II · Source notes</Line></g>
      <g opacity={fold}><text transform="translate(37 281) rotate(-90)" fontFamily={type.sans} fontSize={21} fill="#5c5447">Source notes</text></g>
    </g>
  </g>;
}

function Grammar({t}: {t:number}) {
  const targets=[[610,508],[898,408],[657,428],[684,611],[951,655],[510,515]];
  return <g>{names.map((name,i)=>{
    const show=ease(t,143+i*.9,144+i*.9);
    const join=ease(t,155.5+i*.75,158.1+i*.75);
    const x=mix(140+i*160,targets[i][0],join),y=mix(807,targets[i][1],join);
    return <g key={name} opacity={show*(1-ease(t,160.6+i*.23,162.5+i*.10))}>
      <g transform={`translate(${x} ${y}) scale(${mix(1.31,.75,join)})`}>
        <rect x={-39} y={-29} width={78} height={58} rx={6} fill="#203032" stroke={hues[i]} opacity={.8}/>
        <Glyph index={i} phase={(t-143)/4}/>
      </g>
      <g opacity={1-join}><Label x={x} y={y+62} color={hues[i]} size={22} anchor="middle">{name}</Label></g>
    </g>;
  })}</g>;
}

export function ShapeOfThought() {
  const t=useCurrentFrame()/useVideoConfig().fps;
  // Replay the layout track itself for the closing recollection. Every block keeps its identity.
  const u=t<163?t:142-111*ease(t,164,168.5)+111*ease(t,169.6,174);
  const spread=ease(u,113.8,120), fold=hold(u,135.4,140.7,1.45);
  const compare=hold(u,125.2,135,1.2)*spread;
  const close=ease(t,174.1,175.9);
  const scene=[...scenes].reverse().find(([at])=>t>=at)!;
  const caption=[...captions].reverse().find(([at])=>t>=at)!;
  const nextCaption=captions.find(([at])=>at>t)?.[0]??180;
  const capOpacity=ease(t,caption[0],caption[0]+.36)*(1-ease(t,nextCaption-.30,nextCaption));
  return <AbsoluteFill>
    <Audio src={staticFile(metadata.id+'.m4a')}/>
    <SeriesPlate number={metadata.number} productBranding={false} seriesAttribution>
      <g opacity={1-close}>
        <g opacity={t<15 ? ease(t,7.3,9):ease(t,scene[0],scene[0]+.55)}>
          <Line x={76} y={230} size={t<15?49:57}>{scene[1]}</Line>
        </g>
        <FacingSource u={u} spread={spread} fold={fold} compare={compare}/>
        <Notebook u={u} t={t} spread={spread} fold={fold} compare={compare}/>
        <g opacity={compare}>
          <path d="M301 460C399 458 471 529 546 485S681 411 796 438" stroke={ink.narrative} strokeWidth={2.4} strokeDasharray="5 7" fill="none"/>
          <circle cx={796} cy={438} r={5} fill={ink.narrative}/>
          <rect x={353} y={765} width={374} height={48} rx={24} fill="#292733" stroke={ink.narrative}/>
          <Label x={540} y={797} size={25} anchor="middle" color={ink.narrative}>Proposed entity link</Label>
        </g>
        <Grammar t={t}/>
        <path d="M76 907H1004" stroke={ink.rule}/>
        <Caption text={caption[1]} opacity={capOpacity}/>
      </g>
      <g opacity={close}>
        <image href={mark} x={457} y={322} width={166} height={166}/>
        <text x={540} y={630} fontFamily={type.serif} fontSize={100} fill={ink.cream} textAnchor="middle">Mutable</text>
        <text x={540} y={718} fontFamily={type.serif} fontSize={48} fontStyle="italic" fill={ink.entity} textAnchor="middle">Same Thing. Many Forms.</text>
      </g>
    </SeriesPlate>
  </AbsoluteFill>;
}
