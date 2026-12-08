import { CellText } from '../../experiments/lightweight-cells/cells.mjs';
import { CompactDocument } from '../../scripts/compact-canonical/model';
import { EditingOccurrence } from '../../scripts/compact-canonical/presentation';
import { fixtureBytes } from '../../scripts/compact-canonical/fixture';

const get = id => document.getElementById(id);
let model, first, second, cells;

function showOccurrences() {
  get('first').textContent = first ? first.cells.map(cell => cell.text).join('') : 'Closed';
  get('second').textContent = second.cells.map(cell => cell.text).join('');
  get('compact-status').textContent = 'Document revision ' + model.revision;
  get('close').disabled = !first;
}

function resetCompact() {
  first?.dispose();
  second?.dispose();
  model = new CompactDocument(fixtureBytes());
  first = new EditingOccurrence(model, 'b');
  second = new EditingOccurrence(model, 'b');
  showOccurrences();
}

function showCells() {
  const ranges = cells.properties();
  const scalars = Array.from(cells.text());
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
  get('cell-text').replaceChildren(passage);
  get('ranges').textContent = ranges.map(p => p.type + ' [' + p.start + ', ' + p.end + ']').join('\n') || 'No surviving ranges';
}

function resetCells() {
  cells = new CellText('abcde', [{type:'Red',start:1,end:2},{type:'Blue',start:2,end:3}]);
  get('cell-status').textContent = '';
  showCells();
}

function bindReplacement(id, size, apply, status) {
  get(id).addEventListener('submit', event => {
    event.preventDefault();
    const fields = event.currentTarget.elements;
    const start = fields.start.valueAsNumber;
    const end = fields.end.valueAsNumber;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || end > size()) {
      get(status).textContent = 'Choose an interval within the current passage.';
      return;
    }
    apply(start, end, fields.text.value);
  });
}

bindReplacement('compact', () => second.cells.length, (start, end, text) => {
  model.replace('b', start, end, text ? [{kind:'text', text}] : []);
  showOccurrences();
}, 'compact-status');
bindReplacement('cells', () => cells.cells.length, (start, end, text) => {
  const counts = cells.replace(start, end, text);
  showCells();
  get('cell-status').textContent = 'Displaced indexes written: ' + counts.suffixWrites + '. Ranges touched: ' + counts.touchedRanges + '.';
}, 'cell-status');

get('close').onclick = () => { first.dispose(); first = undefined; showOccurrences(); };
get('undo').onclick = () => { model.undo(); showOccurrences(); };
get('redo').onclick = () => { model.redo(); showOccurrences(); };
get('reset-compact').onclick = () => { get('compact').reset(); resetCompact(); };
get('reset-cells').onclick = () => { get('cells').reset(); resetCells(); };
resetCompact();
resetCells();
