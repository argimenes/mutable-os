export const edges = ['north', 'west', 'east', 'south'] as const;
export type LiminalEdge = typeof edges[number];
export const edgeTitles: Record<LiminalEdge, string> = {
  north: 'Headnotes', west: 'Left notes', east: 'Right notes', south: 'Footnotes',
};
export const anchorType = 'liminal/note-anchor';
export const spaceSlot = (edge: LiminalEdge) => 'liminal:' + edge;
export function slotEdge(name: string) {
  return edges.find(edge => name === spaceSlot(edge));
}

export function noteLabel(ordinal: number, alphabetic: boolean) {
  if (!alphabetic) return String(ordinal);
  let label = '';
  for (let n = ordinal; n > 0; n = Math.floor((n - 1) / 26)) label = String.fromCharCode(97 + (n - 1) % 26) + label;
  return label;
}

export function isSpaceOwner(type: string | undefined) {
  return type === 'page-block' || type === 'fixed-size-page-block' || type === 'document-block';
}
