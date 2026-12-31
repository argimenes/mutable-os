/** Present just the basic repertoire commands for the active Flint Document.
 * Explicit panel actions read current memberships and Properties. Ordinary typing
 * has no dependency on this panel, so it never traverses a Document on an edit event.
 *
 * Glossary
 * [Document](../../../ontology/glossary.md#concept-document) — owner of authored content and history.
 * [Standoff Property](../../../ontology/glossary.md#concept-standoff-property) — meaning anchored to a text extent.
 * [Logical character](../../../ontology/domain-foundations.md#cell-and-character-positions) — The unit of ordinary annotation placement.
 */
import { readQualification } from '../../media/entity-qualification.mjs';
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import { readCharacterStandoff, type JsonValue, type Ref, type StandoffAnchor } from '@metamorphosis/chrysalis-i1';
import { types } from '@metamorphosis/chrysalis-i1/foundation';
import { editionProperties } from '@metamorphosis/chrysalis-i1/media';
import { inkBlocks, inkMarks, inkNoteEdges, inkNoteRoles, inkOwnedRoles, inkProperties, isInkWebLocator, readInkTabValues } from '@metamorphosis/chrysalis-i1/ink-repertoire';
import { inkAddNote, inkChildrenAllowed, inkCreateTypes, inkDelete, inkInsert } from '@metamorphosis/chrysalis-i1/ink-repertoire/commands';
import { appendElement, appendActionButton } from '@metamorphosis/chrysalis-i1/container/html';
import type { FlintTabs } from './flint-tabs.mts';
import { mayAssociateInkNote } from '../annotation-drawer/providers.mts';

const blockLabels = new Map(Object.entries(inkCreateTypes).map(([label, type]) => [type as string, label]));
const markLabels = new Map<string, string>([
  [editionProperties.italics, 'Italic'], [types.italic, 'Italic'], [inkMarks.colour, 'Foreground colour'],
  [inkMarks.highlight, 'Source highlight'], [editionProperties.entityReference, 'Entity reference'],
  [inkMarks.initialis, 'Initialis settings'],
  [inkMarks.background, 'Background colour'], [inkMarks.url, 'URL reference'],
]);

/** Validate an active Block's captured source range or caret for ordinary placement.
 * Keep the derived character positions local to this explicit action and pass the
 * same owner revision to the lease's writer. Never move the native selection. */
/* <site id="flint.prepare-character-standoff" contributes="assertion:CharacterBoundaryCoherence assertion:CharacterAnchorEditAdmission" checks="assertion:CharacterAnchorEditAdmission"/> */
export function prepareCharacterPlacement(lease: Resource, block: string, anchor: StandoffAnchor) {
  const characters = readCharacterStandoff(lease.editor({ owner: lease.owner, id: block }), lease.revision);
  return {
    anchor: characters.toScalarAnchor(characters.requireCharacterAnchor(anchor)),
    revision: characters.revision,
  };
}

function labelField(host: HTMLElement, text: string, control: HTMLInputElement | HTMLSelectElement) {
  control.setAttribute('aria-label', text);
  const label = appendElement('label', host, text + ' ');
  label.append(control);
}

/** Mount the panel on the Flint toolbar. Rebuild its explicit control list only
 * on open, refresh or one of its own commands. Active selection is not persisted. */
/* <site id="flint.mount-repertoire-authoring" contributes="assertion:MasqueStockLifecycle"/> */
export function mountFlintInkAuthoring(toolbar: HTMLElement, tabs: FlintTabs, lifetime: AbortSignal) {
  const panel = appendElement('details', toolbar);
  appendElement('summary', panel, 'Ink authoring');
  tabs.notes.mountReview(panel);
  const status = appendElement('output', panel);
  status.setAttribute('role', 'status');
  const body = appendElement('div', panel);
  const doc = toolbar.ownerDocument;
  let targetId: string | undefined;
  let selectedMarkId: string | undefined;
  let presentedLease: Resource | undefined;

  function chooseActiveLease() {
    lifetime.throwIfAborted();
    if (!tabs.hasSelection()) throw Error('Open a Document first');
    return tabs.currentFile().client.lease;
  }
  function run(operation: () => void) {
    try {
      lifetime.throwIfAborted();
      if (chooseActiveLease() !== presentedLease) throw Error('The active Document changed. Refresh Blocks.');
      operation();
      renderPanel();
      status.textContent = 'Ink edit applied';
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : String(error);
    }
  }
  function editBlock(lease: Resource, ref: Ref, type: string, value: JsonValue) {
    lease.changeBlockProperty(ref, { kind: 'set', type, value }, lease.revision);
  }
  function textField(host: HTMLElement, label: string, initial = '') {
    const input = doc.createElement('input');
    input.value = initial;
    labelField(host, label, input);
    return input;
  }
  function renderStructure(lease: Resource, target: Ref, blockType: string, players: readonly Ref[]) {
    const group = appendElement('fieldset', body);
    appendElement('legend', group, 'Structure');
    const insert = doc.createElement('select');
    for (const [label, type] of Object.entries(inkCreateTypes))
      if (inkChildrenAllowed(blockType, type)) insert.add(new Option(label, type));
    if (insert.options.length) {
      labelField(group, 'New Block type', insert);
      const imageUrl = textField(group, 'New image URL');
      const videoUrl = textField(group, 'New video URL');
      const player = playerField(group, players, 'New referenced player');
      function switchInput() {
        imageUrl.parentElement!.hidden = insert.value !== inkBlocks.image;
        videoUrl.parentElement!.hidden = insert.value !== inkBlocks.video;
        player.parentElement!.hidden = insert.value !== inkBlocks.resource;
      }
      insert.onchange = switchInput;
      switchInput();
      appendActionButton(group, 'Insert Block', () => run(() => {
        const type = insert.value;
        const args = type === inkBlocks.image ? { type, url: imageUrl.value.trim() }
          : type === inkBlocks.video ? { type, url: videoUrl.value.trim() }
            : type === inkBlocks.resource ? { type, player: player.value } : { type };
        lease.dispatch(target, inkInsert, args, { epoch: lease.epoch, revision: lease.revision });
      }));
    }
    const position = lease.parent(target);
    if (!position) return;
    appendActionButton(group, 'Delete Block and owned content', () => run(() => {
      lease.dispatch(target, inkDelete, {}, { epoch: lease.epoch, revision: lease.revision });
      targetId = position.parent.id;
    }));
    const siblings = lease.targets(position.parent, position.role);
    const index = siblings.findIndex(child => child.id === target.id);
    for (const [label, offset] of [['Move up', -1], ['Move down', 1]] as const) {
      if (!siblings[index + offset]) continue;
      appendActionButton(group, label, () => run(() => lease.moveChild(position.parent, position.role, target, index + offset)));
    }
  }
  function playerField(host: HTMLElement, players: readonly Ref[], text: string) {
    const select = doc.createElement('select');
    for (const ref of players) select.add(new Option(ref.id, ref.id));
    labelField(host, text, select);
    return select;
  }
  function renderTabFields(lease: Resource, target: Ref) {
    const parent = lease.parent(target)?.parent;
    if (!parent) return;
    const old = readInkTabValues(lease.blockProperties(parent).find(p => p.type === inkProperties.tabRow)?.value);
    const label = textField(body, 'Tab label', old?.names[target.id] ?? '');
    const defaultTab = doc.createElement('input');
    defaultTab.type = 'checkbox';
    defaultTab.checked = old?.initial === target.id;
    labelField(body, 'Open this tab by default', defaultTab);
    appendActionButton(body, 'Apply tab settings', () => run(() => {
      const names = { ...old?.names, [target.id]: label.value.trim() };
      const initial = defaultTab.checked ? target.id : old?.initial === target.id ? null : old?.initial ?? null;
      editBlock(lease, parent, inkProperties.tabRow, { names, initial });
    }));
  }
  function renderPropertyField(lease: Resource, target: Ref, label: string, type: string, convert = (value: string): JsonValue => value) {
    const previous = lease.blockProperties(target).find(p => p.type === type);
    const input = textField(body, label, previous ? String(previous.value) : '');
    appendActionButton(body, 'Apply ' + label.toLowerCase(), () => run(() => {
      editBlock(lease, target, type, convert(input.value.trim()));
    }));
    if (previous) appendActionButton(body, 'Remove ' + label.toLowerCase(), () => run(() => {
      lease.changeBlockProperty(target, { kind: 'remove', id: previous.id }, lease.revision);
    }));
  }
  function renderTextFields(lease: Resource, target: Ref) {
    renderPropertyField(lease, target, 'Heading size', inkProperties.headingSize);
    renderPropertyField(lease, target, 'Indent', inkProperties.indent, value => Number(value));
    renderPropertyField(lease, target, 'Alignment', 'mutable/block-alignment@1');
    const markKind = doc.createElement('select');
    for (const type of [editionProperties.italics, inkMarks.colour, inkMarks.highlight, inkMarks.background, inkMarks.url])
      markKind.add(new Option(markLabels.get(type), type));
    labelField(body, 'New range mark', markKind);
    const colour = textField(body, 'Foreground', 'red');
    const background = textField(body, 'Background', 'yellow');
    const locator = textField(body, 'Reference URL');
    function markValue(type: string) {
      if (type === inkMarks.colour) return colour.value.trim();
      if (type === inkMarks.background) return background.value.trim();
      if (type === inkMarks.url) return locator.value.trim();
      return true;
    }
    const add = appendActionButton(body, 'Mark selected text', () => run(() => {
      const capture = tabs.currentEdition()?.captureSelection(lifetime);
      const selection = capture?.selection;
      if (!selection || !capture.current?.()) throw Error('Select text in the active Document first');
      const type = markKind.value;
      const placement = prepareCharacterPlacement(lease, selection.block, {
        kind: 'range', start: selection.start, end: selection.end,
      });
      lease.semantics.dispatch({
        kind: 'createProperty', type,
        owner: { kind: 'block', block: selection.block },
        value: markValue(type),
        segments: [{ block: selection.block, anchor: placement.anchor }],
      }, placement.revision, lifetime);
      targetId = selection.block;
    }));
    add.onpointerdown = event => event.preventDefault();
    const headers = new Map(lease.semantics.query(target.id, { kind: 'block' })
      .filter(({header}) => markLabels.has(header.type) && header.type !== inkMarks.initialis)
      .map(({header}) => [String(header.id), header]));
    const marks = doc.createElement('select');
    if (!headers.size) return;
    for (const [id, header] of headers) {
      const state = header.type===editionProperties.entityReference ? readQualification(header) : undefined;
      const label = state ? ' · '+state.nomination+' · '+(state.certainty ?? 'unassessed') : '';
      marks.add(new Option(markLabels.get(header.type) + ' ' + id + label, id));
    }
    if (selectedMarkId && headers.has(selectedMarkId)) marks.value = selectedMarkId;
    labelField(body, 'Existing range mark', marks);
    appendActionButton(body, 'Remove range mark', () => run(() => {
      lease.semantics.dispatch({ kind: 'removeProperty', property: Number(marks.value) }, lease.revision, lifetime);
    }));
    appendActionButton(body, 'Apply foreground to mark', () => run(() => {
      if (headers.get(marks.value)?.type !== inkMarks.colour) throw Error('Choose a foreground mark');
      lease.semantics.dispatch({ kind: 'updateProperty', property: Number(marks.value), value: colour.value.trim() },
        lease.revision, lifetime);
    }));
    appendActionButton(body, 'Apply background or URL to mark', () => run(() => {
      const type = headers.get(marks.value)?.type;
      if (type !== inkMarks.url && type !== inkMarks.background) throw Error('Choose a background or URL mark');
      lease.semantics.dispatch({ kind: 'updateProperty', property: Number(marks.value), value: markValue(type) }, lease.revision, lifetime);
    }));
    const link = appendElement('a', body, 'Follow selected URL');
    const anchorStatus = appendElement('p', body);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    /** Disclose an interior endpoint for the selected mark on explicit panel
     * refresh. Exact inspection, value editing and removal remain available. */
    function refreshSelectedMark() {
      const active = headers.get(marks.value);
      const address = active?.type === inkMarks.url && isInkWebLocator(active.value) ? active.value : undefined;
      link.hidden = !address;
      if (address) link.href = address;
      else link.removeAttribute('href');
      const property = active && lease.semantics.property(active.id);
      const selectedSegment = property?.segments.find(segment => segment.block === target.id);
      const interior = selectedSegment &&
        readCharacterStandoff(lease.editor(target)).readAnchor(selectedSegment.anchor).kind === 'interior';
      anchorStatus.hidden = !interior;
      anchorStatus.textContent = interior ? 'An endpoint is inside a character. Select a whole-character destination to move this mark.' : '';
    }
    marks.onchange = () => { selectedMarkId = marks.value; refreshSelectedMark(); };
    refreshSelectedMark();
    const move = appendActionButton(body, 'Move mark to selection', () => run(() => {
      const selection = tabs.currentEdition()?.captureSelection(lifetime);
      const property = lease.semantics.property(Number(marks.value));
      if (!selection?.selection || selection.selection.block !== target.id || !selection.current?.())
        throw Error('Select text in the chosen Block first');
      if (!property || property.segments.length !== 1) throw Error('Choose a single-range mark');
      const placement = prepareCharacterPlacement(lease, target.id, {
        kind: 'range', start: selection.selection.start, end: selection.selection.end,
      });
      lease.semantics.dispatch({
        kind: 'setAnchor', property: property.id, segment: property.segments[0].id,
        block: target.id, anchor: placement.anchor,
      }, placement.revision, lifetime);
    }));
    move.onpointerdown = event => event.preventDefault();
  }
  /** Show exact source points for the chosen note. Creation, retargeting and unlinking change
   * only the selected Standoff Property and leave the authored note independent. */
  /* <site id="ink.edit-note-association" contributes="assertion:VincentLiminalOwnership"/> */
  function renderNoteFields(lease: Resource, target: Ref) {
    /** Admit the active source caret on the note's Page. A new or moved note
     * point requires an exact character gap and keeps the requested affinity. */
    function captureNoteDestination(affinity: 'before' | 'after') {
      const capture = tabs.currentEdition()?.captureSelection(lifetime);
      const caret = capture?.caret;
      if (!caret || !capture.current?.()) throw Error('Place the caret in source text first');
      const source = { owner: lease.owner, id: caret.block };
      if (!mayAssociateInkNote(lease, source, target)) throw Error('Choose source text on the note’s Page');
      const placement = prepareCharacterPlacement(lease, caret.block, { kind: 'point', at: caret.at, affinity });
      return { ...placement, block: caret.block };
    }
    const associate = appendActionButton(body, 'Associate note at caret', () => run(() => {
      const placement = captureNoteDestination('after');
      lease.semantics.dispatch({ kind: 'createProperty', type: inkMarks.note,
        owner: { kind: 'block', block: placement.block }, value: target.id,
        segments: [{ block: placement.block, anchor: placement.anchor }],
      }, placement.revision, lifetime);
    }));
    associate.onpointerdown = event => event.preventDefault();
    for (const header of lease.semantics.headers(inkMarks.note)) {
      if (header.value !== target.id) continue;
      const point = lease.semantics.property(header.id)?.segments[0];
      if (!point || point.anchor.kind !== 'point') continue;
      const address = readCharacterStandoff(lease.editor({ owner: lease.owner, id: point.block })).readAnchor(point.anchor);
      const position = address.kind === 'exact' && address.anchor.kind === 'point'
        ? ' at character gap ' + address.anchor.at
        : ' inside a character';
      appendActionButton(body, 'Unlink ' + point.block + position, () => run(() => {
        lease.semantics.dispatch({ kind: 'removeProperty', property: header.id }, lease.revision, lifetime);
      }));
      const move = appendActionButton(body, 'Move link from ' + point.block + position + ' to caret', () => run(() => {
        const current = lease.semantics.segment(point.id);
        if (current?.header.id !== header.id || current.header.value !== target.id ||
            current.segment.anchor.kind !== 'point') throw Error('Choose an active note link.');
        const placement = captureNoteDestination(current.segment.anchor.affinity);
        if (placement.block !== current.segment.block) throw Error('Place the caret in the link’s source Block.');
        lease.semantics.dispatch({
          kind: 'setAnchor', property: current.header.id, segment: current.segment.id,
          block: placement.block, anchor: placement.anchor,
        }, placement.revision, lifetime);
      }));
      move.onpointerdown = event => event.preventDefault();
    }
  }
  function renderPanel() {
    body.replaceChildren();
    let lease: Resource;
    try { lease = chooseActiveLease(); }
    catch { status.textContent = 'Open a Document first'; return; }
    if (lease !== presentedLease) {
      targetId = undefined;
      selectedMarkId = undefined;
    }
    presentedLease = lease;
    const select = doc.createElement('select');
    const refs = new Map<string, Ref>();
    const players: Ref[] = [];
    function appendBlock(ref: Ref, depth: number) {
      refs.set(ref.id, ref);
      const type = lease.type(ref);
      const label = blockLabels.get(type) ?? (type === inkBlocks.notes ? 'Note edge' : depth ? 'Block' : 'Document');
      select.add(new Option('  '.repeat(depth) + label, ref.id));
      if (type === inkBlocks.video) players.push(ref);
      for (const role of inkOwnedRoles(type))
        for (const child of lease.targets(ref, role)) appendBlock(child, depth + 1);
    }
    appendBlock(lease.root, 0);
    const selected = refs.get(targetId ?? tabs.currentTarget()?.id ?? '') ?? lease.root;
    select.value = selected.id;
    labelField(body, 'Ink Block', select);
    select.onchange = () => { targetId = select.value; renderPanel(); };
    appendActionButton(body, 'Refresh Blocks', () => { targetId = undefined; renderPanel(); });
    const type = lease.type(selected);
    renderStructure(lease, selected, type, players);
    if (type === inkBlocks.page) {
      const edge = doc.createElement('select');
      inkNoteEdges.forEach((role, index) => edge.add(new Option(Object.values(inkNoteRoles)[index], role)));
      labelField(body, 'Note edge', edge);
      appendActionButton(body, 'Create edge note', () => run(() => {
        lease.dispatch(selected, inkAddNote, { role: edge.value }, { epoch: lease.epoch, revision: lease.revision });
      }));
    }
    if (type === inkBlocks.tab) renderTabFields(lease, selected);
    if (type === inkBlocks.cell) renderPropertyField(lease, selected, 'Cell width', inkProperties.cellWidth);
    if (type === inkBlocks.image) renderPropertyField(lease, selected, 'Image source', inkProperties.image);
    if (type === inkBlocks.video) renderPropertyField(lease, selected, 'Video source', inkProperties.video);
    if (type === inkBlocks.resource) {
      const player = playerField(body, players, 'Referenced player');
      player.value = String(lease.blockProperties(selected).find(p => p.type === inkProperties.playerReference)?.value ?? '');
      appendActionButton(body, 'Apply referenced player', () => run(() =>
        editBlock(lease, selected, inkProperties.playerReference, player.value)));
    }
    if (type === inkBlocks.listItem) renderPropertyField(lease, selected, 'Task state', inkProperties.task, value => {
      if (value !== 'true' && value !== 'false') throw Error('Enter true or false');
      return value === 'true';
    });
    if (type === types.text || type === inkBlocks.listItem) {
      renderTextFields(lease, selected);
      const parent = lease.parent(selected)?.parent;
      if (parent && lease.type(parent) === inkBlocks.notes) renderNoteFields(lease, selected);
    }
  }
  panel.ontoggle = () => { if (panel.open) renderPanel(); };
}
