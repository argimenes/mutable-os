/** First translation of the film. The open claim, catalogue entries and source
 * sheet all use the soundtrack clock. Source text identified as a sketch
 * condenses the real guard and finally block at the accepted revision.
 * Glossary: retirement disposition is the private claim's membership choice.
 * ../../../metamorphosis/ontology/glossary.md#concept-retirement-disposition
 */
import React from 'react';
import {ease} from '../../shared/motion';
import {ink} from '../../theme';
import {Entry, Letter, Pin, SourceSheet, Witness} from './plate';
import timeline from './timeline.json';

const reveal = timeline[1], revision = timeline[2], test = timeline[3];
const proofAt = test.cues[1].start;
const guardAt = test.cues[2].start;

/** Follow one private call from failed acquisition to its explicit disposition.
 * Return the ordinary code, XML extract, or public adapter at the same lower
 * sheet, with stable catalogue entries overhead as the source bindings move. */
export function RetirementTranslation({time}: {time: number}) {
  const lift = ease(time, reveal.start, reveal.start + 1.45);
  const extract = ease(time, revision.start, revision.start + 0.6) *
    (1 - ease(time, test.start - 0.3, test.start + 0.35));
  const changed = ease(time, test.start + 0.35, test.start + 1.12);
  const fixture = ease(time, proofAt - 0.30, proofAt + 0.2);
  const guard = ease(time, guardAt + 0.28, guardAt + 1.65);
  const observed = ease(time, guardAt + 1.75, guardAt + 2.2);
  const receipt = ease(time, guardAt + 2.65, guardAt + 3.16);
  // The inherited monospaced face advances by 0.6 em. Keep the closing
  // parenthesis attached to the expanding argument during translation.
  const releaseSize = 44-8*lift;
  const argumentX = 14*releaseSize*.6;
  const argumentWidth = (5+13*changed)*releaseSize*.6;
  const currentOccupant = ease(time,proofAt+.72,proofAt+1.4);
  const requestArrives = ease(time,guardAt-.1,guardAt+.35);
  const top = 370 + 222 * lift - 37 * extract - 84 * fixture;
  const preserve = ease(time, revision.cues[2].start - 0.65, revision.cues[2].start + 0.05);
  const responsibilities = (1 - extract) * (1 - fixture);
  const labels = ['Acquisition retirement', 'Route ownership', 'Stale release isolation', 'Current release cleanup'];
  const roleReveal = reveal.cues[1].start;
  const entries = [reveal.start, roleReveal + 0.42, roleReveal + 1.18, roleReveal + 2.12];

  return <g>
    <SourceSheet top={top} height={Math.min(858 - top, 277 + 28 * extract)}>
      <g opacity={(1 - extract) * (1 - fixture)}>
        <Letter x={32} y={43} size={21} color={ink.entity}>{changed > 0.5 ? 'FAILED ACQUISITION  /  PRIVATE CALL' : 'FAILED ACQUISITION  /  CATCH BLOCK'}</Letter>
        <g opacity={1-lift}>
          <Letter x={32} y={99} size={29} color={ink.grey}>{'} catch (error) {'}</Letter>
          <Letter x={67} y={219} size={29} color={ink.grey}>{'session?.close({ discard: true });'}</Letter>
        </g>
        <g transform={`translate(${68-36*lift} ${164-56*lift}) scale(${1+.035*ease(time,3.5,7.8)-.035*lift})`}>
          <Letter x={0} y={0} size={releaseSize}>claim.release(</Letter>
          <g opacity={1-changed}><Letter x={argumentX} y={0} size={releaseSize} color={ink.grammar}>false</Letter></g>
          <clipPath id="retirement-choice"><rect x={argumentX} y={-52} width={argumentWidth} height={64}/></clipPath>
          <g opacity={changed} clipPath="url(#retirement-choice)"><Letter x={argumentX} y={0} size={releaseSize} color={ink.grammar}>'RetainMembership'</Letter></g>
          <Letter x={argumentX+argumentWidth} y={0} size={releaseSize}>)</Letter>
          <g opacity={ease(time, 4.3, 5.5)*(1-lift)}><Letter x={560} y={0} size={52} italic face="serif" color={ink.grammar}>?</Letter></g>
        </g>
        <g opacity={lift*(1-changed)}>
          <path d="M28 136H900" stroke={ink.rule}/>
          <Letter x={32} y={166} size={18} color={ink.grey}>PRIVATE RELEASE  /  GUARD AND CLEANUP · SKETCH</Letter>
          <Letter x={32} y={202} size={26}>if (currentToken !== token) return;</Letter>
          <Letter x={32} y={242} size={26}>{'finally { occupiedInRoot.delete(routeId); }'}</Letter>
        </g>
        <g opacity={changed}>
          <path d="M28 135H900" stroke={ink.rule}/>
          <Letter x={32} y={167} size={19} color={ink.grey}>PUBLIC ADAPTER  /  keepRoute</Letter>
          <Letter x={32} y={207} size={26}>true → RetainMembership</Letter>
          <Letter x={32} y={244} size={26}>false or omitted → RemoveMembership</Letter>
        </g>
      </g>
      <g opacity={extract}>
        <Letter x={28} y={34} size={20} color={ink.grey}>TRANSLATION I  /  ABRIDGED REVISION EXTRACT</Letter>
        {['<concept id="RetirementDisposition" kind="value">', '  <alternative id="RetainMembership"/>',
          '  <alternative id="RemoveMembership"/>', '</concept>', '<preserve refs="assertion:StaleReleaseIsolation',
          '                assertion:CurrentReleaseCleanup"/>'].map((line, i) =>
          <text key={line} x={28} y={82+i*35} xmlSpace="preserve" fontFamily="IBM Plex Mono" fontSize={27}
            fill={i>=4 ? (preserve>0.45?ink.entity:ink.grey) : i<3?ink.grammar:ink.grey}>{line}</text>)}
      </g>
      <g opacity={fixture}>
        <Letter x={29} y={42} size={20} color={ink.grey}>ROUTE RESERVATION  /  ONE OCCUPANT AT A TIME</Letter>
        <g opacity={1-requestArrives}><Letter x={36} y={102} size={25} color={ink.entity}>
          {currentOccupant>.5 ? 'B reserves the retained route' : 'A retires and retains membership'}
        </Letter></g>
        <path d="M78 149H794" stroke={ink.rule} strokeWidth={3}/>
        <g opacity={1-ease(time,proofAt+0.55,proofAt+1.25)}>
          <circle cx={763} cy={149} r={38} fill={ink.paper} stroke={ink.grammar} strokeWidth={3}/>
          <Letter x={763} y={161} size={35} anchor="middle">A</Letter>
        </g>
        <g opacity={ease(time,proofAt+0.72,proofAt+1.4)}>
          <circle cx={763} cy={149} r={39} fill="#233c39" stroke={ink.entity} strokeWidth={3}/>
          <circle cx={763} cy={149} r={31} fill="none" stroke={ink.entity}/>
          <Letter x={763} y={162} size={36} anchor="middle">B</Letter>
          <Letter x={763} y={221} size={24} anchor="middle" color={ink.entity}>B holds route</Letter>
        </g>
        <g opacity={ease(time, guardAt-.1, guardAt+.35)}>
          <Letter x={36} y={102} size={24} color={ink.invalid}>A requests removal</Letter>
          <path d={`M70 149H${75+353*guard}`} stroke={ink.invalid} strokeWidth={4}/>
          <path d="M0 -7L10 0L0 7" transform={`translate(${75+353*guard} 149)`} fill="none" stroke={ink.invalid} strokeWidth={3}/>
          <path d="M448 119V179M457 119V179" stroke={ink.cream} strokeWidth={3}/>
          <Letter x={452} y={221} anchor="middle" size={23}>Token guard</Letter>
        </g>
      </g>
    </SourceSheet>
    <g opacity={lift} transform={`translate(0 ${(1-lift)*180})`}>
      <g opacity={(1-fixture)*.70}>
        <path d="M80 295H990L1001 284H91Z" fill="#354644" stroke="#576d6b"/>
        <path d="M80 295H990V529H80Z" fill="#263635" fillOpacity=".72" stroke="#576d6b"/>
      </g>
      {labels.map((name,i) => {
        const x = i%2 === 0 ? 92 : 555;
        const y = (i<2 ? 307 : 430) - (i===2 ? 103*fixture : 0);
        const active = ease(time,entries[i],entries[i]+.7) *
          (i<2 ? responsibilities : i===3 ? 1-fixture : 1);
        // Route around the outside edges of the cards. In the XML view the
        // two guarantee pins rebind to their individual preservation references.
        const pinX = i===0 ? 96+changed*(argumentX+argumentWidth/2) :
          i===1 ? 687 : i===2 ? 95 : 802+extract*64;
        const pinY = top + [96+23*changed,195,191,235][i] + (i===2 ? 20*extract : i===3 ? 15*extract : 0);
        const railX = i===0 ? 70 : i===1 ? 1010 : i===2 ? 82 : 997;
        const edgeX = i%2===0 ? x : x+426;
        return <g key={name} opacity={active}>
          <g opacity={(1-fixture)*(i===0?1:1-changed)}>
            <path d={`M${edgeX} ${y+42}H${railX}V${pinY}H${pinX}`} stroke={ink.entity} strokeOpacity=".62" fill="none"/>
            <Pin x={pinX} y={pinY}/>
          </g>
          <g transform={`translate(${x} ${y})`}>
            <Entry name={name} role={['RESPONSIBILITY','AUTHORITY','GUARANTEE','GUARANTEE'][i]}/>
          </g>
        </g>;
      })}
      <g opacity={extract} transform="translate(92 307)">
        <Entry name="RetirementDisposition" role="PROPOSED VALUE"/>
        <path d="M430 43H458" stroke={ink.grammar}/>
        <Letter x={473} y={39} size={25} color={ink.grammar}>RetainMembership</Letter>
        <Letter x={473} y={76} size={25} color={ink.grammar}>RemoveMembership</Letter>
      </g>
      <g opacity={receipt}>
        <path d="M518 369H555" stroke={ink.grammar} strokeDasharray="4 4"/>
        <g transform="translate(555 327)"><Witness revision="ba2c5bd">0 calls to the removal writer</Witness></g>
      </g>
      <g opacity={observed}><Letter x={98} y={833} size={29} face="serif" color={ink.entity}>B keeps its reservation. A third claim is refused.</Letter></g>
    </g>
  </g>;
}
