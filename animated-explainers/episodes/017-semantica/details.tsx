/** Episode 017's lower reading area. The loom above supplies stable source
 * coordinates. Each vignette occupies plate y=541..865, above the reserved
 * narration band. Absolute phrase cues own every gesture and observation.
 * Glossary: a witness qualifies an obligation for a particular scenario.
 * ../../../metamorphosis/ontology/glossary.md#term-witness
 */
import React from 'react';
import {ease} from '../../shared/motion';
import {ink} from '../../theme';
import {replayOverlappingExports} from './export-example';
import {Letter} from './plate';
import {sites} from './weave';
import beats from './timeline.json';

const code = ['cancel(taskId)', 'onCancel → requestStop(id)', 'checkStopSignal()', 'acceptResult(id, result)', 'release(task.resources)'];
const outcomes = replayOverlappingExports();
const gold = ink.grammar;

/** Set the absolute seconds of an editorial gesture from its spoken cue. */
function cueStart(beat:number, cue:number) { return beats[beat].cues[cue].start; }

/** Place the agent or user's pointer by its tip in full plate pixels. */
function Pointer({x,y}: {x:number; y:number}) {
  return <path transform={`translate(${x} ${y})`} d="M0 0 l7 27 6 -9 11 -3 Z"
    fill={ink.cream} stroke={ink.paper} strokeWidth={2.5}/>;
}

/** Reveal the participating sites in reading order. In search mode only the
 * two case-insensitive lexical matches receive a gold underline. */
export function SourceIndex({time,search=false}: {time:number; search?:boolean}) {
  const reveal=[cueStart(1,2)+1.6,cueStart(1,3),cueStart(1,3)+.55,cueStart(1,3)+1.05,cueStart(1,3)+1.65];
  const indexOpacity = search ? 1 : ease(time,reveal[0]-.55,reveal[0]);
  const activate = search ? ease(time,cueStart(3,1),cueStart(3,1)+.6) : 0;
  const follow=ease(time,cueStart(3,2),cueStart(3,2)+1.7);
  const pause=ease(time,cueStart(3,2)+1.7,cueStart(3,2)+3.6);
  const click=ease(time,cueStart(1,0)+.7,cueStart(1,1)+.3);
  return <g>
    {!search && <g opacity={1-indexOpacity}>
      <path d="M76 613H1004 M76 735H1004" stroke={ink.rule} strokeWidth={2}/>
      <Letter x={86} y={688} face="serif" size={46}>Exporting…</Letter>
      <rect x={730} y={640} width={254} height={69} rx={5} fill={click>.8?'#3b352a':'#223235'} stroke={gold} strokeWidth={2}/>
      <Letter x={857} y={685} anchor="middle" size={30} color={gold}>{click>.8?'Requested':'Cancel'}</Letter>
      <Pointer x={941-64*click} y={740-47*click}/>
    </g>}
    <g opacity={indexOpacity}>
      <Letter x={80} y={558} size={23} color={gold}>{search?'Find in files   “cancel”':'Task cancellation'}</Letter>
      {search && <g opacity={activate}><Letter x={996} y={558} size={22} color={ink.grey} anchor="end">2 matching sites</Letter></g>}
      {sites.map((site,i)=>{
        const y=607+i*54;
        return <g key={site} opacity={search?1:ease(time,reveal[i]-.2,reveal[i]+.25)}>
          <path d={`M76 ${y+16} H1004`} stroke={ink.rule} opacity=".68"/>
          <Letter x={84} y={y} size={30} face="sans">{site}</Letter>
          <Letter x={366} y={y} size={28} color={i<2 && search?gold:ink.cream}>{code[i]}</Letter>
          {search && i<2 && <path opacity={activate} d={`M${i===0?366:400} ${y+6} h100`} stroke={gold} strokeWidth={3}/>}
        </g>;
      })}
      {search && <g opacity={activate}><Pointer x={499+90*follow+140*pause} y={614+56*follow+104*pause}/></g>}
    </g>
  </g>;
}

/** Trace the two task lifetimes on a shared left-to-right time axis. The
 * request changes A's state before B begins. Its late delivery has no depicted
 * publication. A's resource branch remains distinct from the result lane. */
export function ExportTimeline({time}: {time:number}) {
  const request=ease(time,cueStart(2,0)+.7,cueStart(2,0)+1.7);
  const next=ease(time,cueStart(2,1),cueStart(2,1)+1.4);
  const late=ease(time,cueStart(2,2)-.65,cueStart(2,2)+.25);
  const cleanup=ease(time,cueStart(2,3)-.28,cueStart(2,3)+.35);
  return <g>
    <Letter x={80} y={568} size={23} color={ink.grey}>TASK LIFETIMES</Letter>
    <Letter x={82} y={643} size={30} face="sans">Export A</Letter>
    <Letter x={82} y={741} size={30} face="sans">Export B</Letter>
    <path d="M235 630H412" stroke={gold} strokeWidth={5}/>
    <circle cx="236" cy="630" r="7" fill={gold}/>
    <g opacity={request}>
      <circle cx="412" cy="630" r="8" stroke={gold} fill={ink.paper} strokeWidth="3"/>
      <path d="M422 630H817" stroke={gold} strokeDasharray="8 6" strokeWidth={4}/>
      <Letter x={324} y={609} size={22} color={gold}>Cancel A</Letter>
      <Letter x={495} y={609} size={22} color={gold}>Winding down</Letter>
    </g>
    <g opacity={next}>
      <path d="M529 728H973" stroke={ink.entity} strokeWidth={5}/>
      <circle cx="529" cy="728" r="7" fill={ink.entity}/>
      <Letter x={533} y={708} size={23} color={ink.entity}>B starts · current</Letter>
    </g>
    <g opacity={late}>
      <path d="M815 630L842 602H962" fill="none" stroke={ink.invalid} strokeWidth={2.5}/>
      <Letter x={861} y={589} size={22} color={ink.invalid}>Result A</Letter>
      <circle cx="974" cy="602" r="14" fill={ink.paper} stroke={ink.invalid} strokeWidth="2"/>
      <Letter x={974} y={610} size={21} anchor="middle" color={ink.invalid}>?</Letter>
    </g>
    <g opacity={cleanup}>
      <path d="M815 630L843 655H964" fill="none" stroke={gold} strokeWidth={2.5}/>
      <Letter x={852} y={684} size={21} color={gold}>Cleanup A</Letter>
      <g opacity={ease(time,cueStart(2,3)+1.4,cueStart(2,3)+2.1)}>
        <path d="M815 630H967 M967 622v16" stroke={gold} strokeWidth={2.5}/>
        <Letter x={802} y={775} size={21} color={ink.grey}>A has stopped</Letter>
      </g>
    </g>
    <Letter x={80} y={840} size={51} face="serif" italic color={gold}>{cleanup>.5?'Whose resources?':late>.2?'Whose result?':''}</Letter>
  </g>;
}

/** Tie an independently named obligation to the source comment. Display the
 * short catalogue and site fragments successively within one reading area. */
export function ConceptExtract({time}: {time:number}) {
  const link=ease(time,cueStart(4,2)-.3,cueStart(4,2)+.35);
  return <g>
    <Letter x={80} y={579} size={24} color={gold}>{link>.5?'SOURCE ANCHOR · RESULTS':'FICTIONAL CATALOGUE · EXTRACT'}</Letter>
    <g opacity={1-link}>
      <Letter x={80} y={642} size={28}>&lt;operation id="<tspan fill={gold}>TaskCancellation</tspan>"</Letter>
      <Letter x={116} y={684} size={27}>definition="Request safe task retirement."/&gt;</Letter>
      <Letter x={80} y={750} size={26}>&lt;relation subject="concept:TaskController"</Letter>
      <Letter x={116} y={793} size={26}>predicate="<tspan fill={ink.entity}>owns</tspan>"</Letter>
      <Letter x={116} y={836} size={26}>object="concept:TaskCancellation"/&gt;</Letter>
    </g>
    <g opacity={link}>
      <Letter x={80} y={653} size={31}>/* &lt;site id="<tspan fill={gold}>results.accept</tspan>"</Letter>
      <Letter x={116} y={706} size={30}>contributes="assertion:<tspan fill={ink.entity}>NoStaleResult</tspan>"/&gt; */</Letter>
      <path d="M80 737H998" stroke={ink.rule}/>
      <Letter x={80} y={806} size={37}>acceptResult(taskId, result)</Letter>
      <Letter x={80} y={866} size={24} color={ink.grey}>Concepts · Relationships · Obligations · Code anchors</Letter>
    </g>
  </g>;
}

/** Replay the controller edit and attach two scoped evidence marks only after
 * the illustrated late delivery and per-task cleanup have been observed. */
export function InspectAndTest({time}: {time:number}) {
  const inspect=ease(time,cueStart(5,1)-.2,cueStart(5,1)+.45);
  const changed=ease(time,cueStart(5,2)-.35,cueStart(5,2)+.35);
  const replay=ease(time,cueStart(5,3)-.1,cueStart(5,3)+.5);
  const rejected=ease(time,cueStart(5,3)+1,cueStart(5,3)+1.55);
  const cleaned=ease(time,cueStart(5,3)+2.75,cueStart(5,3)+3.35);
  const toCleanup = ease(time,cueStart(5,1)+1.2,cueStart(5,2)-.15);
  const toResult = ease(time,cueStart(5,2)-.15,cueStart(5,2)+.35);
  const pointerY = 580 + 211*toCleanup - 120*toResult;
  return <g>
    <g opacity={1-inspect}>
      <Letter x={80} y={590} size={23} color={gold}>CHANGE REQUEST</Letter>
      <Letter x={80} y={676} size={54} face="serif">Allow a new export</Letter>
      <Letter x={80} y={744} size={54} face="serif" italic>during cancellation.</Letter>
    </g>
    <g opacity={inspect*(1-replay)}>
      <Letter x={80} y={573} size={23} color={ink.entity}>NoStaleResult</Letter>
      <Letter x={996} y={573} size={22} anchor="end" color={ink.grey}>Serialised controller decision</Letter>
      <Letter x={80} y={623} size={30}>acceptResult(id, result):</Letter>
      <g opacity={changed}>
        <Letter x={116} y={666} size={29} color={gold}>if id is current and task is running:</Letter>
        <Letter x={152} y={708} size={29} color={gold}>publish(result)</Letter>
      </g>
      <path d="M76 746H1004" stroke={ink.rule}/>
      <Letter x={80} y={789} size={23} color={ink.entity}>OwnTaskCleanup</Letter>
      <Letter x={80} y={838} size={30}>release(task.resources)</Letter>
      <Pointer x={310+400*toResult} y={pointerY}/>
    </g>
    <g opacity={replay}>
      <Letter x={80} y={576} size={23} color={gold}>TEST REPLAY · A WINDING DOWN / B CURRENT</Letter>
      <Letter x={80} y={641} size={24} color={ink.grey}>NoStaleResult</Letter>
      <Letter x={80} y={692} size={39} face="serif">{rejected>.5?'Late A result rejected':'A delivers its queued result'}</Letter>
      <path d="M76 723H1004" stroke={ink.rule}/>
      <Letter x={80} y={775} size={24} color={ink.grey}>OwnTaskCleanup</Letter>
      <Letter x={80} y={826} size={39} face="serif">{cleaned>.5?'B remains unaffected':'A releases its own resources'}</Letter>
      {[[rejected,outcomes.rejectedLateResult,675],[cleaned,outcomes.preservedCurrentExport,808]].map(([fade,passed,y],i)=>
        passed && <g key={i} opacity={Number(fade)} transform={`translate(953 ${y})`}>
          <circle r={18} fill="none" stroke={ink.entity} strokeWidth={2}/>
          <path d="M-9 0l6 6 12 -13" fill="none" stroke={ink.entity} strokeWidth={3}/>
        </g>)}
    </g>
  </g>;
}

/** Relocate the source under one enduring assertion. The alternative language
 * is labelled as an illustration and its code still names the task identity. */
export function MovingAnchor({time}: {time:number}) {
  const moved=ease(time,cueStart(6,0),cueStart(6,1));
  const rust=ease(time,cueStart(6,1),cueStart(6,1)+1.1);
  return <g>
    <Letter x={80} y={577} size={23} color={ink.entity}>ASSERTION</Letter>
    <Letter x={80} y={647} size={49} face="serif">NoStaleResult</Letter>
    <path d={`M105 669v39h${40+136*moved}v30`} fill="none" stroke={gold} strokeWidth={2}/>
    <g transform={`translate(${40+136*moved} 0)`}>
      <path d="M80 745h670v105H80Z" fill="#223033" stroke={ink.rule}/>
      <Letter x={104} y={779} size={21} color={gold}>{rust>.5?'Rust · portability illustration':'TypeScript · results.accept'}</Letter>
      <Letter x={104} y={826} size={29}>{rust>.5?'accept_result(task_id, result)':'acceptResult(taskId, result)'}</Letter>
    </g>
  </g>;
}
