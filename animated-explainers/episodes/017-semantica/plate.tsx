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
  x: number;
  /** Baseline height in pixels below the top edge. */
  y: number;
  children: ReactNode;
  /** Font size in SVG user units, equal to pixels at delivery resolution. */
  size?: number;
  /** Optional series ink overriding the default cream. */
  color?: string;
  face?: keyof typeof type;
  anchor?: 'start' | 'middle' | 'end';
  italic?: boolean;
};

/** Typeset a single SVG line using the series fonts and a plate-local baseline. */
export function Letter({x, y, children, size = 30, color = ink.cream, face = 'mono', anchor = 'start', italic}: Lettering) {
  return <text x={x} y={y} textAnchor={anchor} fontFamily={type[face]} fontSize={size}
    fontStyle={italic ? 'italic' : undefined} fill={color}>{children}</text>;
}
