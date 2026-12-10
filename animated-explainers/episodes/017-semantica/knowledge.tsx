/** Later plates use the same two surfaces to follow the ownership of an
 * observation, its revision-bound evidence and a language-independent value.
 * Only absolute soundtrack time drives these drawings. No entry owns state.
 * Glossary: semantic cohesion groups work that shares an invariant or authority.
 * ../../../metamorphosis/ontology/glossary.md#concept-semantic-cohesion
 */
import React from 'react';
import {ease} from '../../shared/motion';
import {ink} from '../../theme';
import {Entry, Letter, Pin, SourceSheet, Witness} from './plate';
import timeline from './timeline.json';

const cohesion = timeline[4], history = timeline[5], languages = timeline[6];

/** Move the three users of one registration set together. The admission
 * decision stays at its original coordinates throughout the extraction. */
export function ObservationOwnership({time}: {time: number}) {
  const gather = ease(time, cohesion.cues[1].start-.5, cohesion.cues[1].start+.35);
  const move = ease(time, cohesion.cues[2].start-.25, cohesion.cues[2].start+1.05);
  const boxX = 399 + 185*move;
  return <g>
    <g transform="translate(92 307)"><Entry role="RESPONSIBILITY" name="Acquisition"/></g>
    <g opacity={move} transform="translate(555 307)"><Entry role="PRIVATE RESPONSIBILITY" name="Admission observation"/></g>
    <path d="M173 393V483" fill="none" stroke={ink.entity}/>
    <g opacity={move}><path d="M792 393V483" fill="none" stroke={ink.entity}/></g>
    <SourceSheet top={483} height={318}>
      <rect x={16} y={17} width={866-551*move} height={280} rx={5} stroke="#829794" fill="none"/>
      <Letter x={36} y={59} size={21} color={ink.grey}>RESOURCE SERVICE</Letter>
      <Letter x={36} y={146} size={30} face="serif">Admit stored route</Letter>
      <circle cx={60} cy={186} r={10} fill={ink.entity}/>
      <path d="M77 186H272" stroke={ink.entity} strokeWidth={2}/>
      <Letter x={36} y={244} size={21} color={ink.entity}>Admission stays here</Letter>
      <g opacity={1-move}>
        <Letter x={boxX} y={266} size={20} color={ink.grey}>native observer switch</Letter>
        <path d="M693 259H735" stroke={ink.grey} strokeWidth={8} strokeLinecap="round"/>
        <circle cx={729} cy={259} r={9} fill={ink.grammar}/>
      </g>
      <g transform={`translate(${boxX} 35)`}>
        <rect x={-16} width={307} height={192+23*move} rx={5} fill="#223332" fillOpacity={gather*.85}
          stroke={ink.entity} strokeOpacity={gather} strokeWidth={1.8}/>
        <Letter x={5} y={35} size={19} color={ink.entity}>{move>.5?'PRIVATE COMPONENT':'ONE REGISTRATION SET'}</Letter>
        {['Register listener','Cancel registration','Deliver route ID'].map((name,i)=>
          <g key={name}>
            <circle cx={12} cy={75+i*49} r={4} fill={ink.entity}/>
            <Letter x={30} y={83+i*49} face="sans" size={26}>{name}</Letter>
          </g>)}
        <path d="M12 75V173" stroke={ink.entity} fill="none"/>
      </g>
      <g opacity={move}>
        <path d="M331 186H564l-10 -6m10 6l-10 6" fill="none" stroke={ink.entity} strokeWidth={2}/>
        <Letter x={446} y={149} anchor="middle" size={21} color={ink.entity}>eligibility</Letter>
        <Letter x={446} y={175} anchor="middle" size={21} color={ink.entity}>+ route ID</Letter>
      </g>
    </SourceSheet>
    <g opacity={move}><Letter x={98} y={855} face="serif" size={28}>Justified Variability · Only a test disabled the native observer.</Letter></g>
  </g>;
}

const revisions = ['ba2c5bd','3895140','72c87b9'];

/** Replay three real translation revisions as a compact catalogue. The old
 * witness keeps its revision as the observation site moves into its new file.
 * The neutral cursor illustrates a possible lookup after the third revision. */
export function RevisionHistory({time}: {time: number}) {
  const first = ease(time, history.start+.35,history.start+1.25);
  const second = ease(time, history.cues[1].start-.4,history.cues[1].start+.6);
  const third = ease(time, history.cues[1].start+2.6,history.cues[1].start+3.55);
  const follow = ease(time, history.cues[1].end-.25,history.cues[1].end+1.05);
  const targetX = 656+190*third;
  const targetY = 746;
  return <g>
    <SourceSheet top={648} height={192}>
      <Letter x={28} y={39} size={19} color={ink.grey}>{second>.5?'SOURCE SITE  /  resources.observe-admission':'SOURCE SITE  /  route.release'}</Letter>
      <g opacity={second*(1-third)}><Letter x={28} y={102} size={30}>resources.mts</Letter></g>
      <g opacity={third}><Letter x={28} y={102} size={30}>admission-observation.mts</Letter></g>
      <g opacity={1-second}><Letter x={28} y={102} size={30}>route-ownership.mts</Letter></g>
      <path d="M30 146H895" stroke={ink.rule}/>
      {[first,second,third].map((progress,i)=>
        <g key={revisions[i]} opacity={progress}>
          <rect x={30+302*i} y={139} width={13} height={13} transform={`rotate(45 ${36.5+302*i} 145.5)`} fill={ink.grammar}/>
          <rect x={57+302*i} y={129} width={127} height={34} fill="#1b272a"/>
          <Letter x={63+302*i} y={154} size={22} color={ink.grammar}>{revisions[i]}</Letter>
          <circle cx={36.5+302*i} cy={145.5} r={8+24*progress} fill="none" stroke={ink.grammar} opacity={1-progress}/>
        </g>)}
    </SourceSheet>
    <g opacity={first}>
      <g transform="translate(92 307)"><Entry name="RetirementDisposition" role="VALUE"/></g>
      <path d="M121 393V434" stroke={ink.entity}/>
      <g transform="translate(92 435)"><Entry name="Stale release isolation" role="GUARANTEE"/></g>
      <path d="M121 521V541" stroke={ink.grammar} strokeDasharray="4 4"/>
      <g transform="translate(92 542)"><Witness revision="ba2c5bd">0 stale removal calls</Witness></g>
    </g>
    <g opacity={second}>
      <g transform="translate(555 307)"><Entry name="Admission observation" role="CONCEPT"/></g>
      <path d={`M962 393V625Q962 641 946 651L${targetX} ${targetY}`} stroke={ink.entity} fill="none" strokeWidth={1.7}/>
      <Pin x={targetX} y={targetY}/>
      <g opacity={third}>
        <g transform="translate(555 435)"><Entry width={374} name="Observer registrations" role="OWNED STATE"/></g>
        <path d="M582 393V435M582 521V541" stroke={ink.entity}/>
        <g transform="translate(555 542) scale(.94 1)"><Witness revision="72c87b9">Retired listeners stay silent</Witness></g>
      </g>
      <g opacity={ease(time, history.cues[1].end-.65,history.cues[1].end-.28)}
        transform={`translate(${915 + (targetX-915)*follow} ${380+(targetY-380)*follow})`}>
        <path d="M0 0L22 11L13 14L19 24L14 27L8 17L1 24Z" fill={ink.cream} stroke={ink.paper} strokeWidth={2}/>
      </g>
    </g>
  </g>;
}

const examples = [
  {label:'TYPESCRIPT   /   PILOT', lines:['type RetirementDisposition =', "  | 'RetainMembership'", "  | 'RemoveMembership';"]},
  {label:'RUST   /   PORTABILITY ILLUSTRATION', lines:['enum RetirementDisposition {','    RetainMembership, RemoveMembership,','}']},
  {label:'C#   /   PORTABILITY ILLUSTRATION', lines:['enum RetirementDisposition {','    RetainMembership, RemoveMembership','}']},
];

/** Keep the value and its domain fixed while crossfading three source
 * representations. The two hypothetical ports are labelled on their sheets. */
export function LanguageRealisations({time}: {time: number}) {
  const rust = ease(time,languages.cues[1].start-.75,languages.cues[1].start-.2);
  const csharp = ease(time,languages.cues[1].end-.65,languages.cues[1].end-.12);
  return <g>
    <g transform="translate(92 307)"><Entry name="RetirementDisposition" role="VALUE"/></g>
    <path d="M518 350H550m0 -14v44m0 -44h26m-26 44h26" fill="none" stroke={ink.entity} strokeWidth={1.7}/>
    <Letter x={590} y={344} size={26} color={ink.entity}>RetainMembership</Letter>
    <Letter x={590} y={389} size={26} color={ink.entity}>RemoveMembership</Letter>
    <SourceSheet top={485} height={276}>
      {examples.map(({label, lines},i)=><g key={label} opacity={[1-rust,rust*(1-csharp),csharp][i]}>
        <Letter x={32} y={47} size={21} color={i===0?ink.entity:ink.grammar}>{label}</Letter>
        {lines.map((line,j)=><text key={j} x={32} y={111+j*53} fontSize={33} xmlSpace="preserve"
          fontFamily="IBM Plex Mono" fill={ink.cream}>{line}</text>)}
      </g>)}
    </SourceSheet>
    <path d="M125 393V485" stroke={ink.entity} strokeWidth={2}/>
    <Pin x={125} y={485}/>
    <Letter x={98} y={838} size={34} face="serif" italic>One architectural intent. Many possible realisations.</Letter>
  </g>;
}
