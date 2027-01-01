/** Stock Ink's owned Page, tab and Grid composition. Settings describe durable source
 * metadata. Editable values are native Block Properties so Undo and Save use the
 * same writer as existing text and structural commands.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — identifiable authored content.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — independently mounted presentation.
 * [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — authored mark addressed by extent.
 */
import type { AnnotationType, JsonValue, Registry, Role } from '../sdk.ts';
import { membership, owned, sequence } from './topology.ts';

export const inkBlocks = Object.freeze({
  page: 'ink/page@1',
  tabRow: 'ink/tab-row@1',
  tab: 'ink/tab@1',
  grid: 'ink/grid@1',
  row: 'ink/grid-row@1',
  cell: 'ink/grid-cell@1',
  image: 'ink/image@1',
  surface: 'ink/reversible-surface@1',
  face: 'ink/surface-face@1',
  video: 'ink/video@1',
  resource: 'ink/resource-information@1',
  table: 'ink/table@1',
  tableRow: 'ink/table-row@1',
  tableCell: 'ink/table-cell@1',
  list: 'ink/list@1',
  listItem: 'ink/list-item@1',
  notes: 'ink/note-edge@1',
  retainedFragments: 'ink/retained-fragments@1',
  retainedText: 'ink/retained-text@1',
});
export const inkProperties = Object.freeze({
  tabRow: 'ink/tab-labels-and-default@1',
  cellWidth: 'ink/grid-cell-width@1',
  image: 'ink/image-source@1',
  legacyAlign: 'ink/legacy-left-alignment@1',
  indent: 'ink/paragraph-indent@1',
  headingSize: 'ink/heading-size@1',
  task: 'ink/task-state@1',
  video: 'ink/video-locator@1',
  playerReference: 'ink/player-reference@1',
});
export const inkMarks = Object.freeze({
  colour: 'ink/range-foreground@1',
  highlight: 'ink/legacy-source-highlight@1',
  initialis: 'ink/legacy-initialis@1',
  background: 'ink/range-background@1',
  url: 'ink/url-reference@1',
  note: 'ink/note-anchor@1',
  retainedPoint: 'ink/retained-point@1',
  /** Historical derivation persists when the original is retired. */
  restoredFrom: 'ink/restored-from@1',
});

/** Distinct Page-owned roles. The keys are also the historical wire spellings. */
export const inkNoteRoles = Object.freeze({
  'liminal:north': 'Headnotes', 'liminal:south': 'Footnotes',
  'liminal:west': 'Left notes', 'liminal:east': 'Right notes',
});
export const inkNoteRole = (role: string) => 'ink/' + role.slice('liminal:'.length) + '-notes@1';
export const inkNoteEdges = Object.keys(inkNoteRoles).map(inkNoteRole);
/** Roles visited by an explicit authoring inventory or subtree retirement. */
export function inkOwnedRoles(type: string): readonly string[] {
  return type === inkBlocks.page ? ['content', ...inkNoteEdges] : ['content'];
}

const namedColours = new Set(['black', 'white', 'red', 'green', 'blue', 'yellow',
  'orange', 'purple', 'brown', 'gray', 'grey', 'navy', 'maroon', 'teal', 'pink']);
/** Keep the authored spelling on the Property and translate RGB only at paint time. */
export function inkPaintColour(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  if (/^#[\da-fA-F]{6}$/.test(value) || namedColours.has(value.toLowerCase())) return value;
  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(value);
  if (rgb && rgb.slice(1).every(part => Number(part) <= 255))
    return '#' + rgb.slice(1).map(part => Number(part).toString(16).padStart(2, '0')).join('');
}
export const isInkColour = (value: unknown): value is string => inkPaintColour(value) !== undefined;
const isWidth = (value: unknown) =>
  typeof value === 'string' && /^(?:\d+(?:\.\d+)?)(?:%|px)$/.test(value) && Number.parseFloat(value) > 0;
export function isInkImageLocator(value: unknown): value is string {
  if (typeof value !== 'string' || !value || /[\p{Cc}]/u.test(value)) return false;
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      return !!url.hostname && !url.username && !url.password;
    } catch { return false; }
  }
  return !/^[/\\]|^[\w+.-]+:/.test(value);
}

export function isInkWebLocator(value: unknown): value is string {
  return isInkImageLocator(value) && /^https?:\/\//i.test(value);
}

/** Identify supported YouTube player content without making a request or altering
 * the stored locator. The browser view alone chooses the embedding address. */
export function inkVideoId(locator: unknown): string | undefined {
  if (!isInkWebLocator(locator)) return;
  const url = new URL(locator);
  if (url.port) return;
  const id = url.hostname === 'youtu.be' ? url.pathname.slice(1)
    : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)
      ? (url.pathname === '/watch' ? url.searchParams.get('v') : /^\/(?:embed|shorts)\/([\w-]+)$/.exec(url.pathname)?.[1])
      : undefined;
  if (id && /^[\w-]{11}$/.test(id)) return id;
}

/** Tab labels and the initial choice are authored for the row by its own child IDs.
 * A Window's current choice is always held by that Window's occurrence. */
export interface InkTabValues {
  /** Owner-local IDs identify the tab children even when siblings are reordered. */
  readonly names: Readonly<Record<string, string>>;
  /** Owner-local ID selected at initial mount. Null leaves selection to reading order. */
  readonly initial: string | null;
}
export function readInkTabValues(value: unknown): InkTabValues | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const { names, initial } = value as InkTabValues;
  if (Object.keys(value).length !== 2 || !names || typeof names !== 'object' || Array.isArray(names) ||
      !Object.values(names).every(name => typeof name === 'string') ||
      (initial !== null && (typeof initial !== 'string' || !Object.hasOwn(names, initial)))) return;
  return { names, initial };
}

/** Declare only the owned relationships required by the recovered compositions.
 * Grid and tab wrappers retain their authored identities and are movable through
 * the existing assembly writer. Their surrounding parent can still refuse an edit. */
export function installInkRepertoire(registry: Registry) {
  function endpoints(parent: string, child?: string): Role[] {
    const receiver = parent === 'generic' ? membership() : [owned('content', parent, 'object')];
    return child ? [...receiver, owned('content', child, 'subject')] : receiver;
  }
  const layout = [
    [inkBlocks.page, 'generic', 'document.content'],
    [inkBlocks.tabRow, 'generic', inkBlocks.tab],
    [inkBlocks.tab, inkBlocks.tabRow, inkBlocks.page],
    [inkBlocks.grid, 'generic', inkBlocks.row],
    [inkBlocks.row, inkBlocks.grid, inkBlocks.cell],
    [inkBlocks.cell, inkBlocks.row, 'document.content'],
    [inkBlocks.image, 'generic', undefined],
    [inkBlocks.surface, 'generic', inkBlocks.face],
    [inkBlocks.face, inkBlocks.surface, 'document.content'],
    [inkBlocks.video, 'generic', undefined],
    [inkBlocks.resource, 'generic', undefined],
    [inkBlocks.table, 'generic', inkBlocks.tableRow],
    [inkBlocks.tableRow, inkBlocks.table, inkBlocks.tableCell],
    [inkBlocks.tableCell, inkBlocks.tableRow, 'document.content'],
    [inkBlocks.list, 'generic', inkBlocks.listItem],
    [inkBlocks.listItem, 'generic', inkBlocks.list],
  ] as const;
  function descriptor(
    key: string,
    capability: string,
    validateValue: (value: JsonValue) => boolean,
  ) {
    return {
      key, group: key, appliesTo: [capability], scopes: ['entity'] as const, inherit: false,
      validateValue, invalidates: ['style', 'geometry'] as const,
    };
  }
  registry.install({
    blocks: [...layout.map(([key, parent, child]) => ({
      key,
      capabilities: [
        key, 'visual.surface',
        ...(parent === 'generic' ? ['document.content'] : []),
        ...(child ? ['composition.host', 'text.composite'] : []),
        ...(key === inkBlocks.listItem ? ['standoff.text', 'text.layout'] : []),
      ],
      roles: [
        ...endpoints(parent, child).map(role =>
          key === inkBlocks.surface && role.end === 'subject' ? { ...role, min: 2, max: 2 } : role),
        ...(key === inkBlocks.page ? inkNoteEdges.map(role => owned(role, inkBlocks.notes, 'subject')) : []),
      ],
      movableRoles: child ? inkOwnedRoles(key) : [],
      navigation: child ? { ...sequence('content'), verticalTraversal: 'sequential' as const } : undefined,
    })), {
      key: inkBlocks.notes,
      capabilities: [inkBlocks.notes, 'composition.host', 'text.composite', 'visual.surface'],
      roles: [...inkNoteEdges.map(role => owned(role, inkBlocks.page, 'object')),
        owned('content', 'document.content', 'subject')],
      movableRoles: ['content'],
      navigation: sequence('content'),
    }, {
      key: inkBlocks.retainedFragments,
      capabilities: ['document.content', 'composition.host', 'visual.surface'],
      roles: [...membership(), owned('content', inkBlocks.retainedText, 'subject')],
    }, {
      key: inkBlocks.retainedText,
      capabilities: [inkBlocks.retainedText, 'standoff.text', 'text.layout', 'visual.surface'],
      roles: [owned('content', 'composition.host', 'object')],
    }],
    blockProperties: [
      descriptor(inkProperties.tabRow, inkBlocks.tabRow, value => !!readInkTabValues(value)),
      descriptor(inkProperties.cellWidth, inkBlocks.cell, isWidth),
      descriptor(inkProperties.image, inkBlocks.image, isInkImageLocator),
      descriptor(inkProperties.legacyAlign, 'standoff.text', value => value === 'left'),
      descriptor(inkProperties.indent, 'standoff.text', value => typeof value === 'number' && Number.isSafeInteger(value)),
      descriptor(inkProperties.headingSize, 'standoff.text',
        value => typeof value === 'string' && /^h[1-4]$/.test(value)),
      descriptor(inkProperties.task, inkBlocks.listItem, value => typeof value === 'boolean'),
      descriptor(inkProperties.video, inkBlocks.video, value => !!inkVideoId(value)),
      descriptor(inkProperties.playerReference, inkBlocks.resource, value => typeof value === 'string' && !!value),
    ],
    annotations: ([
      [inkMarks.colour, 'Foreground colour', isInkColour],
      [inkMarks.highlight, 'Legacy source highlight', (value: unknown) => value === '' || value === true],
      [inkMarks.initialis, 'Initialis (retained settings)', (value: unknown) => value === null],
      [inkMarks.background, 'Background colour', isInkColour],
      [inkMarks.url, 'URL reference', isInkWebLocator],
      [inkMarks.note, 'Note anchor', (value: unknown) => typeof value === 'string' && !!value],
      [inkMarks.restoredFrom, 'Restored from Ghost Text', (value: unknown) => typeof value === 'string' && !!value],
      [inkMarks.retainedPoint, 'Retained fragment point', (value: unknown) => typeof value === 'string' && !!value],
    ] as const).map(([key, label, validateValue]): AnnotationType => ({
      key, label, validateValue, anchorKinds: [key === inkMarks.note || key === inkMarks.retainedPoint ? 'point' : 'range'],
      includeStart: false, includeEnd: false,
    })),
  });
}
