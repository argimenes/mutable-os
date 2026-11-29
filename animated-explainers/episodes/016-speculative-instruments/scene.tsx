import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SeriesPlate} from '../../shared/SeriesPlate';
import {ease} from '../../shared/motion';
import {ink} from '../../theme';
import {c, Emblem, Label, Line, Materials, mix} from './materials';
import {Sequence, Pivot, Margins} from './instruments';
import {Manifestation} from './manifestation';
import {Cluster} from './cluster';
import meta from './metadata.json';

const sections=[
  {start:8,title:'Beyond the Sequence',verb:'Sequence',line:'Sequence is one arrangement of knowledge.'},
  {start:28,title:'Concertina',verb:'Compress',line:'Compress distance.'},
  {start:48,title:'The Pivot',verb:'Unfold',line:'Unfold meaning.'},
  {start:75,title:'Liminal Spaces',verb:'Extend',line:'Extend the composition.'},
  {start:100,title:'PortalBlocks',verb:'Manifest',line:'Transport the manifestation, not the source.'},
  {start:132,title:'Portal Clusters',verb:'Compose',line:'Compose an inquiry.'},
  {start:158,title:'The Moment of Discovery',verb:'Compare',line:'Composition as a method of inquiry.'},
  {start:181,title:'Preserve the Inquiry',verb:'Restore',line:'Preserve the experiment.'},
];
const notes:ReadonlyArray<[number,string]>=[
  [8,'Two propositions in the same essay'],[13,'Six intervening passages'],[23,'A relation across the page'],
  [28,'Follow the green marks'],[32,'The intervening text stays inside the fold'],[42,'Open the same folds to read it again'],
  [48,'A linked name in a sentence'],[55,'Four views of one entity'],[59,'A relation leads to Plato'],[63,'A claim leads back to its evidence'],[68,'Attach a new relation to Aristotle'],
  [75,'One document with four edges'],[79,'A marker leads to its footnote'],[85,'Each margin belongs to this essay'],[92,'The note carries its link across the page'],
  [100,'Select a region of the bibliography'],[105,'Lift the region; its source stays in place'],[110,'Carry the view to the Essay tab'],[114,'Resize the frame and scroll inside it'],[120,'Correct one year in both views'],[125,'Bring in a region from another document'],
  [132,'Gather five sources around the essay'],[141,'Align the two readings'],[149,'Trace a shared concept'],
  [158,'Three illustrative reading notes'],[165,'Follow the terms across the readings'],[172,'The reader writes an observation'],
  [181,'Name the arrangement'],[187,'Save the live references and their positions'],[191,'The essay can be read on its own'],[194,'Reopen the saved arrangement'],
];
function Furniture({t}:{t:number}) {
  const section=sections.filter(a=>t>=a.start).at(-1);
  if(!section) return null;
  const idx=sections.indexOf(section);
  const note=notes.filter(([at])=>t>=at).at(-1)?.[1];
  return <g>
    <Line x={76} y={226} size={54} color={ink.cream}>{section.title}</Line>
    <Label x={1004} y={222} size={23} anchor="end" color={c.brass}>{section.verb.toUpperCase()}</Label>
    <path d="M76 270H1004M76 894H1004" stroke="#536064"/>
    <Line x={76} y={959} size={38} color="#ead6b0">{section.line}</Line>
    <Label x={76} y={1009} size={20} color="#bbcac7">{note}</Label>
    <g transform="translate(873 1002)">{sections.map((s,i)=><rect key={s.start} x={i*17} width={10} height={3} fill={i===idx?c.brass:'#536064'}/>)}</g>
  </g>;
}
function Imprint() {
  return <g><path d="M76 919H1004" stroke={ink.rule}/><Label x={76} y={977} color={ink.grey}>VOLUME IV</Label><Label x={1004} y={977} anchor="end" color={ink.grey}>mutable.ink</Label></g>;
}
export function SpeculativeInstruments() {
  const t=useCurrentFrame()/useVideoConfig().fps;
  const zoom=ease(t,6.65,8),z=mix(1,5.4,zoom);
  const closing=ease(t,201.4,202.6);
  return <AbsoluteFill><SeriesPlate number="016" productBranding={false} seriesAttribution>
    <Materials/><defs><clipPath id="bench"><rect x="61" y="285" width="958" height="597"/></clipPath></defs>
    {t<8 && <>
      <g transform={`translate(540 448) scale(${z}) translate(-540 -448)`}><Emblem p={ease(t,.65,3.25)}/></g>
      <g opacity={ease(t,1.15,2.45)*(1-zoom)}>
        <Label x={540} y={663} size={20} anchor="middle" color={c.brass}>MUTABLE OS</Label>
        <Line x={540} y={746} size={63} color="#ead1a0" anchor="middle">SPECULATIVE INSTRUMENTS</Line>
        <Line x={540} y={808} size={38} color={ink.cream} anchor="middle" italic>Composition as a method of inquiry</Line><Imprint/>
      </g></>}
    {t>=8 && t<198 && <Furniture t={t}/>}
    {t>=8 && t<48 && <Sequence t={t}/>}
    {t>=48 && t<75 && <Pivot t={t}/>}
    {t>=75 && t<100 && <Margins t={t}/>}
    {t>=100 && t<132 && <Manifestation t={t}/>}
    {t>=132 && t<202.6 && <g opacity={1-closing}><Cluster t={t}/></g>}
    {t>=198 && <>
      <g opacity={closing}><Emblem p={1}/></g>
      <g opacity={ease(t,198.2,199)*(1-ease(t,204.7,205.3))}>
        <Line x={540} y={864} size={31} color={ink.cream} anchor="middle">{t<201.5?'The document is the composition of the work.':'The cluster is the composition of the inquiry.'}</Line>
      </g>
      <g opacity={ease(t,204.2,205.1)}>
        <Line x={540} y={733} size={77} color="#ead1a0" anchor="middle">MUTABLE OS</Line>
        <Line x={540} y={799} size={39} color={ink.cream} italic anchor="middle">A workshop of speculative instruments.</Line><Imprint/>
      </g>
    </>}
    <rect width="1080" height="1080" fill="#080b0c" opacity={Math.max(1-ease(t,0,1),ease(t,209,209.96))}/>
  </SeriesPlate><Audio src={staticFile(meta.id+'.m4a')}/></AbsoluteFill>;
}
