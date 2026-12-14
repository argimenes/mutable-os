/** Draw Concepts diagrams in pixels from the top-left of the 1080-square plate.
 * All state comes from the requested frame, so Studio can shunt between scenes.
 * Glossary: a source anchor identifies a realisation of an independent meaning.
 * ../../../metamorphosis/ontology/glossary.md#term-source-anchor
 */
import React, {type ReactNode} from 'react';
import {ink, type} from '../../theme';
import {Letter} from '../017-semantica/plate';

export {Letter};
export const gold = ink.grammar;
export const teal = ink.entity;
export const lilac = ink.narrative;
export const pale = '#BED7E2';
export const field = '#1C272C';

export type Point = readonly [x: number, y: number];

/** Draw aligned lines around a baseline in the caller's plate coordinate space. */
export function Lines({at, lines, size = 31, leading, color = ink.cream, align = 'start', face = 'sans'}: {
  at: Point; lines: readonly string[]; size?: number; leading?: number; color?: string;
  align?: 'start' | 'middle' | 'end'; face?: keyof typeof type;
}) {
  return <g>{lines.map((line, index) =>
    <Letter key={index} x={at[0]} y={at[1] + index * (leading ?? size * 1.2)}
      size={size} color={color} anchor={align} face={face}>{line}</Letter>)}</g>;
}

/** Give a bounded implementation region or semantic record room for its labels. */
export function Panel({at, width, height, color = ink.rule, children, dashed = false}: {
  at: Point; width: number; height: number; color?: string; children?: ReactNode; dashed?: boolean;
}) {
  return <g transform={`translate(${at[0]} ${at[1]})`}>
    <rect width={width} height={height} rx={7} fill={field} stroke={color} strokeWidth={2}
      strokeDasharray={dashed ? '7 7' : undefined}/>
    <path d="M0 25V7Q0 0 7 0H29" stroke={color} strokeWidth={4} fill="none"/>
    {children}
  </g>;
}

/** Label the report alongside its workload and attach the verified URL in Studio. */
export function Source({url, label, detail}: {url?: string; label: string; detail?: string}) {
  const captions = detail ? [label, detail] : [label];
  const labels = <g>{captions.map((caption, index) => <Letter key={index} x={78}
    y={(detail ? 804 : 844) + 37 * index} face="sans"
    size={Math.min(26, 925 / (.52 * caption.length))} color={pale}>{caption}</Letter>)}</g>;
  return url ? <a href={url}>{labels}</a> : labels;
}

/** Draw a strand and, when requested, a highlight at a normalised path position. */
export function Strand({path, color = gold, pulse, faded = false, weight = 5}: {
  path: string; color?: string; pulse?: number; faded?: boolean; weight?: number;
}) {
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} stroke={color} strokeWidth={weight} opacity={faded ? .36 : 1}/>
    {pulse !== undefined && <path d={path} stroke="#FFF0C4" strokeWidth={weight + 2}
      pathLength={1} strokeDasharray=".055 .945" strokeDashoffset={-.93 * pulse}/>}
  </g>;
}

export function Dot({at, color = gold, open = false}: {at: Point; color?: string; open?: boolean}) {
  return <circle cx={at[0]} cy={at[1]} r={8} fill={open ? field : color} stroke={color} strokeWidth={2}/>;
}

const warp = Array.from({length: 105}, (_, index) => {
  const x = 79 + index * 8.8;
  return <path key={index} d={`M${x} -72q-5 71 0 145`} stroke={index % 3 ? '#4A635E' : '#778A7F'}
    strokeWidth={index % 3 ? 1.4 : 2.3}/>;
});
const weft = Array.from({length: 26}, (_, index) => {
  const y = -61 + index * 4.9;
  return <path key={index} d={`M75 ${y} Q250 ${y - 27} 460 ${y} T1005 ${y}`}
    stroke={index % 4 ? '#536D66' : '#7F9286'} strokeWidth={2}
    strokeDasharray="7 5" strokeDashoffset={index * 4} fill="none"/>;
});

/** Place the symbolic cloth at a supplied plate baseline. Prebuilt warp and
 * weft preserve the 017 motif and keep frame work independent of runtime data.
 */
export function Cloth({y, pulse, opacity = 1}: {y: number; pulse?: number; opacity?: number}) {
  return <g transform={`translate(0 ${y})`} opacity={opacity}>
    {warp}{weft}
    <Strand path="M76 -37 Q235 38 397 -10 T659 0 Q832 46 1004 -33" color={lilac} faded weight={4}/>
    <Strand path="M76 31 Q214 -39 397 9 T659 -5 Q815 -43 1004 24" color={teal} faded weight={4}/>
    <Strand path="M76 4 C202 -53 260 51 397 -4 S553 -46 659 3 S855 42 1004 -7" pulse={pulse} weight={7}/>
  </g>;
}

/** Highlight the active step while preserving all labels as stable reading anchors. */
export function Ladder({labels, at, step, gap = 78, color = gold}: {
  labels: readonly string[]; at: Point; step: number; gap?: number; color?: string;
}) {
  return <g transform={`translate(${at.join(' ')})`}>
    <path d={`M0 0V${(labels.length - 1) * gap}`} stroke={ink.rule} strokeWidth={2}/>
    {labels.map((label, index) => <g key={label}>
      <Dot at={[0, index * gap]} color={index <= step ? color : ink.rule} open={index > step}/>
      <Letter x={29} y={index * gap + 10} size={30} face="sans"
        color={index === step ? color : ink.cream}>{label}</Letter>
    </g>)}
  </g>;
}
