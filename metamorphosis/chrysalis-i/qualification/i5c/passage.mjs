/** Create one saved scholarly passage with reproducible annotations. Source ranges
 * use scalar gaps, while JavaScript substring searches return UTF-16 offsets.
 *
 * Glossary
 * [Text gap](../../../ontology/glossary.md#term-text-gap) — scalar boundary measured from the beginning of one source Block.
 * [Segment](../../../ontology/glossary.md#term-segment) — identified range or intentional point of an authored Property.
 */
import { makeBlock, newDocument, relation } from '@metamorphosis/chrysalis-i1/application';
import { types } from '@metamorphosis/chrysalis-i1/foundation';
import { proofBracket } from './proof-bracket.mjs';

export const passage =
  'At first light the scribe marked a 🌿 beside the word viriditas. In the margin she added cafe\u0301 and שלום, then carried the thought across the next line. The second witness preserves the same phrase in darker ink.';
const continuation =
  'A later hand compared the passage with the second witness and retained the original reading.';
/** Identify exact source boundaries independently of the annotation or presentation engines. */
function phrase(text, selection) {
  const at = text.indexOf(selection);
  if (at < 0) throw Error('Missing lab phrase: ' + selection);
  const start = [...text.slice(0, at)].length;
  return { kind: 'range', start, end: start + [...selection].length };
}
const root = 'proof-edition';
export const passageRef = Object.freeze({ owner: root, id: 'text' });
export const peerRef = Object.freeze({ owner: root, id: 'other' });
export const clip = Object.freeze({ start: 30, end: 105 });
/** Construct the seed through the published wire helpers. Numeric-looking wire names
 * make the saved/live identity correspondence explicit in the independent browser oracle.
 * Extra annotated siblings stay unmounted in the locality control. */
export function makeProofEdition(unrelated = 0) {
  const file = newDocument(root, passage);
  file.schema = 2;
  function addTextBlock(id, text, order) {
    file.blocks.push(makeBlock(id, types.text, { text }));
    file.relations.push(relation('edge-' + id, 'owned', 'content', file.root, root, id, order));
  }
  addTextBlock('other', continuation, 1);
  addTextBlock('empty', '', 2);
  let segmentId = 0;
  function property(type, value, anchors) {
    const number = file.standoff.length + 1;
    file.standoff.push({
      id: 'p' + number,
      order: number,
      owner: { kind: 'document' },
      type,
      value,
      meta: {},
      segments: anchors.map(([block, anchor], order) => ({
        id: 's' + ++segmentId,
        block,
        order,
        anchor,
      })),
    });
  }
  const textRange = (start, end) => ['text', { kind: 'range', start, end }];
  const textPoint = (at) => ['text', { kind: 'point', at, affinity: 'after' }];
  property(types.bold, true, [textRange(3, 53)]);
  property(types.italic, true, [textRange(19, 76)]);
  property(types.underlineRed, true, [textRange(8, 86)]);
  property(types.underlineBlue, true, [textRange(39, 115)]);
  property(proofBracket, '#28564b', [textRange(19, 86)]);
  property(proofBracket, '#965329', [textRange(39, 115)]);
  property(proofBracket, '#41598d', [textRange(19, 86)]);
  property(proofBracket, '#855a84', [
    ['text', phrase(passage, 'viriditas')],
    ['text', phrase(passage, 'second witness')],
    ['other', phrase(continuation, 'second witness')],
  ]);
  property(proofBracket, '#404d53', [
    textPoint(0),
    textPoint(55),
    textPoint([...passage].length),
    ['empty', { kind: 'point', at: 0, affinity: 'after' }],
  ]);
  property(proofBracket, '#6c3c60', [
    ['text', phrase(passage, '🌿')],
    ['text', phrase(passage, 'cafe\u0301')],
    ['text', phrase(passage, 'שלום')],
  ]);
  for (let index = 0; index < unrelated; index++) {
    const id = 'unrelated-' + index;
    addTextBlock(id, 'Unrelated witness', index + 3);
    property(proofBracket, '#28564b', [[id, { kind: 'range', start: 0, end: 9 }]]);
  }
  return file;
}
