/**
 * Run two historical editor experiments in one page.
 * Two occurrences subscribe independently to one CompactDocument.
 * The neighbouring CellText experiment owns its own text and inclusive style ranges.
 * Resetting one experiment leaves the other alive.
 *
 * Glossary
 * [Occurrence](../../metamorphosis/ontology/glossary.md#term-occurrence) — One mounted presentation of content that can also appear in another place.
 * [Cell](../../metamorphosis/ontology/glossary.md#concept-character) — The historical model’s individually addressable representation of a scalar in an editing occurrence or passage.
 * [Scalar gap](../../metamorphosis/ontology/glossary.md#term-text-gap) — A text position between Unicode scalar values. A supplementary character advances it by one.
 * [Half-open range](../../metamorphosis/ontology/glossary.md#term-half-open-range) — Two gap positions bounding content, including the start and excluding the end.
 */
import { CellText } from '../../experiments/lightweight-cells/cells.mjs';
import { CompactDocument } from '../../scripts/compact-canonical/model';
import { EditingOccurrence } from '../../scripts/compact-canonical/presentation';
import { fixtureBytes } from '../../scripts/compact-canonical/fixture';
const getPrototypeElement = (id) => document.getElementById(id);
let compactDocument;
let firstOccurrence;
let secondOccurrence;
let cellTextModel;
/**
 * Read both available occurrences after a compact edit or history command.
 * Closing the first removes only its subscription; the second continues to show the writer’s current revision.
 */
function renderOccurrenceComparison() {
  getPrototypeElement('first').textContent = firstOccurrence
    ? firstOccurrence.cells.map((cell) => cell.text).join('')
    : 'Closed';
  getPrototypeElement('second').textContent = secondOccurrence.cells
    .map((cell) => cell.text)
    .join('');
  getPrototypeElement('compact-status').textContent =
    'Document revision ' + compactDocument.revision;
  getPrototypeElement('close').disabled = !firstOccurrence;
}
/**
 * Dispose both prior occurrence subscriptions before binding two new readers to block b in a fresh fixture.
 */
function recreateCompactDocumentAndOccurrences() {
  firstOccurrence?.dispose();
  secondOccurrence?.dispose();
  compactDocument = new CompactDocument(fixtureBytes());
  firstOccurrence = new EditingOccurrence(compactDocument, 'b');
  secondOccurrence = new EditingOccurrence(compactDocument, 'b');
  renderOccurrenceComparison();
}
/**
 * Render the current CellText and its possibly overlapping inclusive ranges as disjoint text spans.
 * Rebuild the disposable display fragment after each edit.
 */
function renderCellPropertySpans() {
  const ranges = cellTextModel.properties();
  const scalars = Array.from(cellTextModel.text());
  // This historical Cell model stores inclusive last-scalar indices. Add one
  // when partitioning display spans, which use half-open slice boundaries.
  const cuts = new Set([0, scalars.length]);
  for (const range of ranges) {
    cuts.add(range.start);
    cuts.add(range.end + 1);
  }
  const boundaries = [...cuts].sort((a, b) => a - b);
  const passage = document.createDocumentFragment();
  for (let i = 1; i < boundaries.length; i++) {
    const start = boundaries[i - 1];
    const run = document.createElement('span');
    run.textContent = scalars.slice(start, boundaries[i]).join('');
    for (const range of ranges) {
      if (range.start <= start && start <= range.end) {
        run.classList.add('range-' + range.type.toLowerCase());
      }
    }
    passage.append(run);
  }
  getPrototypeElement('cell-text').replaceChildren(passage);
  getPrototypeElement('ranges').textContent =
    ranges.map((p) => p.type + ' [' + p.start + ', ' + p.end + ']').join('\n') ||
    'No surviving ranges';
}
/**
 * Replace the CellText instance with the overlapping Red and Blue fixture and clear the prior mutation counters.
 */
function recreateCellPropertyFixture() {
  cellTextModel = new CellText('abcde', [
    {
      type: 'Red',
      start: 1,
      end: 2,
    },
    {
      type: 'Blue',
      start: 2,
      end: 3,
    },
  ]);
  getPrototypeElement('cell-status').textContent = '';
  renderCellPropertySpans();
}
/**
 * Wire a form to one model.
 * Validate its half-open scalar gap interval against the model’s current size before invoking its edit callback.
 */
function bindReplacementDemo(id, size, apply, status) {
  getPrototypeElement(id).addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = event.currentTarget.elements;
    const start = fields.start.valueAsNumber;
    const end = fields.end.valueAsNumber;
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      start > end ||
      end > size()
    ) {
      getPrototypeElement(status).textContent = 'Choose an interval within the current passage.';
      return;
    }
    apply(start, end, fields.text.value);
  });
}
bindReplacementDemo(
  'compact',
  () => secondOccurrence.cells.length,
  (start, end, text) => {
    compactDocument.replace(
      'b',
      start,
      end,
      text
        ? [
            {
              kind: 'text',
              text,
            },
          ]
        : [],
    );
    renderOccurrenceComparison();
  },
  'compact-status',
);
bindReplacementDemo(
  'cells',
  () => cellTextModel.cells.length,
  (start, end, text) => {
    const counts = cellTextModel.replace(start, end, text);
    renderCellPropertySpans();
    getPrototypeElement('cell-status').textContent =
      'Displaced indexes written: ' +
      counts.suffixWrites +
      '. Ranges touched: ' +
      counts.touchedRanges +
      '.';
  },
  'cell-status',
);
getPrototypeElement('close').onclick = () => {
  firstOccurrence.dispose();
  firstOccurrence = undefined;
  renderOccurrenceComparison();
};
getPrototypeElement('undo').onclick = () => {
  compactDocument.undo();
  renderOccurrenceComparison();
};
getPrototypeElement('redo').onclick = () => {
  compactDocument.redo();
  renderOccurrenceComparison();
};
getPrototypeElement('reset-compact').onclick = () => {
  getPrototypeElement('compact').reset();
  recreateCompactDocumentAndOccurrences();
};
getPrototypeElement('reset-cells').onclick = () => {
  getPrototypeElement('cells').reset();
  recreateCellPropertyFixture();
};
recreateCompactDocumentAndOccurrences();
recreateCellPropertyFixture();
