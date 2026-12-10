/** Drawing vocabulary shared by the Semantica plates. All geometry uses SVG
 * pixels from the top left of the 1080-square series plate and lasts one frame.
 * The caller owns placement, motion and meaning. No drawing measures the DOM.
 * Glossary: a witness is an observation with a stated scope.
 * ../../../metamorphosis/ontology/glossary.md#term-witness
 */
import React, {type ReactNode} from 'react';
import {ink, type} from '../../theme';

type Lettering = {
  /** Baseline origin in plate pixels, before the enclosing group's transform. */
  x: number; y: number;
  children: ReactNode;
  size?: number; color?: string;
  face?: keyof typeof type;
  anchor?: 'start' | 'middle' | 'end';
  italic?: boolean;
};

export function Letter({x, y, children, size = 30, color = ink.cream, face = 'mono', anchor = 'start', italic}: Lettering) {
  return <text x={x} y={y} textAnchor={anchor} fontFamily={type[face]} fontSize={size}
    fontStyle={italic ? 'italic' : undefined} fill={color}>{children}</text>;
}

/** Draw one catalogue entry. A double left rule distinguishes an obligation
 * even in monochrome. The two text lines distinguish its role from its name. */
export function Entry({role, name, width = 426}: {role: string; name: string; width?: number}) {
  const obligation = role === 'GUARANTEE';
  return <g>
    <rect width={width} height={86} rx={obligation ? 0 : 10} fill="#223235" stroke={ink.entity} strokeWidth={1.5}/>
    {obligation && <path d="M8 7V79" stroke={ink.entity} strokeWidth={2}/>}
    <Letter x={22} y={27} size={18} color={ink.entity}>{role}</Letter>
    <Letter x={22} y={65} size={34} face="serif">{name}</Letter>
  </g>;
}

/** Draw the folded-corner record used only after the witnessed outcome. */
export function Witness({revision, children}: {revision: string; children: string}) {
  return <g>
    <path d="M0 0H377L399 22V86H0Z M377 0V22H399" fill="#303029" stroke={ink.grammar} strokeWidth={1.6}/>
    <Letter x={20} y={28} size={18} color={ink.grammar}>TEST RECORD · {revision}</Letter>
    <Letter x={20} y={65} size={28} face="sans">{children}</Letter>
  </g>;
}

/** The hinged lower sheet moves as one surface. Its contents are supplied in
 * sheet-local coordinates, measured from the upper-left inside corner. */
export function SourceSheet({top, height, children}: {top: number; height: number; children: ReactNode}) {
  return <g transform={`translate(76 ${top})`}>
    <path d={`M0 0H928V${height}l-9 8H-9V8Z`} fill="#172225" stroke="#526668" strokeWidth={1.5}/>
    <rect width={928} height={height} fill="#1b272a" stroke="#64787a" strokeWidth={1.5}/>
    <path d="M0 0H88" stroke={ink.entity} strokeWidth={3}/>
    {children}
  </g>;
}

export function Pin({x, y}: {x: number; y: number}) {
  return <circle cx={x} cy={y} r={5} fill={ink.paper} stroke={ink.entity} strokeWidth={2}/>;
}
