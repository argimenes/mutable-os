/** A single, on-demand Flint panel borrows one native occurrence. A draft
 * never enters the writer before explicit commitment. Body editors are real
 * independent occurrences of the same child in the same Open.
 *
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is one mounted view.
 * [Gap](../../../ontology/glossary.md#term-text-gap) counts scalars from this Block's start.
 * [Property](../../../ontology/glossary.md#term-property) identifies a complete association. */
import type { Ref, Editor } from '../../sdk.ts';
import { segmentLogicalWords } from '../../html/cell-runs.ts';
import {
  gloss,
  validType,
  interpretDraft,
  inspectGloss,
  previewRemoval,
  confirmRemoval,
  type GlossDraft,
} from '../../extensions/gloss.mts';
import type { FlintTabs } from './flint-tabs.mts';
import { prepareCharacterPlacement } from './flint-ink-authoring.mts';

const instruction = 'Select editable text or place the caret in a word.';
/** Resolve just the invoking Block, translating the word breaker's UTF-16
 * offsets back to scalar gaps. Prefer a word on the right at a shared gap. */
function captureWord(editor: Editor, at: number) {
  const words = segmentLogicalWords(editor.read());
  const unit = editor.unitAt(at);
  const right = words.containing(unit);
  const word = right?.isWordLike ? right : unit > 0 ? words.containing(unit - 1) : undefined;
  if (!word?.isWordLike) throw Error(instruction);
  return { start: editor.scalarAt(word.index), end: editor.scalarAt(word.index + word.segment.length) };
}

/** Install explicit commands once per Window. No source enumeration or
 * revision listener survives the demand that requested it. */
export function mountFlintGloss(toolbar: HTMLElement, tabs: FlintTabs, lifetime: AbortSignal) {
  const doc = toolbar.ownerDocument;
  let active: HTMLElement | undefined;
  for (const mode of ['Create Gloss', 'Inspect Gloss', 'Unattached Glosses']) {
    const trigger = doc.createElement('button');
    trigger.textContent = mode;
    toolbar.append(trigger);
    trigger.onpointerdown = (e) => e.preventDefault();
    trigger.onclick = () => {
      if (active) {
        active.focus();
        return;
      }
      openPanel(mode, trigger);
    };
  }
  /** Capture before moving focus, then retain a bounded session. A stale
   * draft stays selectable until the author closes the panel. */
  function openPanel(mode: string, trigger: HTMLButtonElement) {
    const session = new AbortController();
    const signal = AbortSignal.any([session.signal, lifetime]);
    const panel = doc.createElement('section');
    panel.className = 'satellite-editor';
    panel.tabIndex = -1;
    panel.popover = 'manual';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', mode);
    active = panel;
    function element<K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement, text = '') {
      const el = doc.createElement(tag);
      el.textContent = text;
      parent.append(el);
      return el;
    }
    const bar = element('header', panel);
    element('strong', bar, mode);
    const message = element('div', panel);
    message.setAttribute('role', 'status');
    const content = element('div', panel);
    const cleanup: (() => void)[] = [];
    let restore = () => trigger.focus();
    let composing = false;
    function close() {
      if (session.signal.aborted) return;
      session.abort();
      active = undefined;
      for (const release of cleanup.reverse()) release();
      panel.remove();
    }
    function finish() {
      close();
      if (!lifetime.aborted) restore();
    }
    function attempt(run: () => void) {
      try {
        signal.throwIfAborted();
        run();
      } catch (error) {
        message.textContent = error instanceof Error ? error.message : String(error);
      }
    }
    function button(parent: HTMLElement, name: string, run: () => void) {
      const b = element('button', parent, name);
      b.type = 'button';
      b.onclick = () => {
        if (!composing) attempt(run);
      };
      return b;
    }
    function field(parent: HTMLElement, label: string, initial = '') {
      const control = element('textarea', element('label', parent, label));
      control.setAttribute('aria-label', label);
      control.value = initial;
      control.rows = 2;
      return control;
    }
    button(bar, 'Cancel', finish);
    lifetime.addEventListener('abort', close, { once: true, signal: session.signal });
    panel.addEventListener('compositionstart', () => (composing = true));
    panel.addEventListener('compositionend', () => (composing = false));
    panel.onkeydown = (e) => {
      if (composing || e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        finish();
      }
    };
    doc.body.append(panel);
    panel.showPopover();
    attempt(() => {
      const lease = tabs.currentFile().client.lease,
        view = tabs.currentEdition(),
        revision = lease.revision;
      if (!view) throw Error(instruction);
      const unattached = mode === 'Unattached Glosses';
      const passage = unattached ? undefined : view.captureSelection(signal);
      const block = passage?.selection?.block ?? passage?.caret?.block;
      const surface = block ? view.surfaceFor(block) : undefined;
      const directed = surface?.selection();
      if (!unattached && (!surface || !directed || !passage?.current?.())) throw Error(instruction);
      const scope = surface ? AbortSignal.any([signal, surface.signal]) : signal;
      // Only the snapshot validity changes on an unrelated revision.
      // Never reread the population or redraw it from a typing callback.
      let editingBody = false;
      cleanup.push(
        lease.subscribeOwner(
          'revision',
          () => {
            if (!editingBody && !message.textContent)
              message.textContent = 'Source changed. Reopen for current details.';
          },
          close,
        ),
      );
      const withdrawal = new AbortController();
      function withdraw() {
        if (withdrawal.signal.aborted) return;
        withdrawal.abort();
        if (!content.querySelector('textarea')) {
          close();
          return;
        }
        message.textContent = 'Source withdrawn. Copy the draft before closing.';
        for (const button of content.querySelectorAll('button')) button.disabled = true;
      }
      cleanup.push(tabs.onGlossWithdrawal(withdraw));
      scope.addEventListener(
        'abort',
        () => {
          if (!session.signal.aborted) withdraw();
        },
        { once: true },
      );
      restore = () => {
        if (
          surface &&
          directed &&
          !surface.signal.aborted &&
          tabs.currentEdition() === view &&
          !surface.composing()
        )
          surface.restore(directed.anchor, directed.head, true);
        else trigger.focus();
      };
      /** Every action is tied to the exact inventory or source shown. No
       * revision change initiates an inventory rebuild during typing. */
      function check() {
        if (
          withdrawal.signal.aborted ||
          scope.aborted ||
          lease.closed ||
          tabs.currentEdition() !== view ||
          lease.revision !== revision ||
          tabs.currentFile().client.lease !== lease ||
          surface?.composing()
        )
          throw Error('Source changed. Copy your draft and reopen the Gloss panel.');
      }
      const local = (id: string) => ({ owner: lease.owner, id });
      const reach = new Map<string, number>();
      for (const h of lease.semantics.headers(gloss.use)) {
        const id = String(h.value);
        reach.set(id, (reach.get(id) ?? 0) + 1);
      }
      /** Display the actual root and each authored child independently.
       * Load wording for reuse only after that demand opens. */
      function showMeaning(host: HTMLElement, g: Ref) {
        const thought = inspectGloss(lease, tabs.registry, g);
        const n = reach.get(g.id) ?? 0;
        element('strong', host, thought.type === undefined ? 'Untyped' : 'Type · ' + thought.type);
        element('small', host, n + ' shared use' + (n === 1 ? '' : 's') + ' · ' + g.id);
        for (const row of thought.records)
          if (row.ref.id !== g.id) {
            element('div', host, row.text ?? row.kind);
            element('small', host, row.ref.id);
          }
        return thought;
      }
      function showActions(g: Ref, use?: number) {
        const row = element('section', content);
        const thought = showMeaning(row, g);
        if (use !== undefined) {
          element('small', row, 'Use · ' + lease.semantics.authoredId(use));
          button(row, 'Detach this use', () => {
            check();
            lease.semantics.dispatch({ kind: 'removeProperty', property: use }, revision, scope);
            finish();
          });
        }
        button(row, 'Edit wording', () => {
          check();
          content.replaceChildren();
          element(
            'p',
            content,
            'Editing the same Gloss for ' +
              (reach.get(g.id) ?? 0) +
              ' uses. Each native edit enters history immediately.',
          );
          editingBody = true;
          for (const child of lease.targets(g, 'content')) {
            const host = element('article', content);
            host.className = 'folio';
            const occurrence = tabs.mountGlossChild(host, child);
            cleanup.push(() => occurrence.close());
          }
          bar.querySelector('button')!.textContent = 'Close editor';
          button(content, 'Done', finish);
        });
        button(row, 'Edit type', () => {
          check();
          content.replaceChildren();
          showMeaning(content, g);
          const type = field(content, 'Gloss type', thought.type);
          type.focus();
          button(content, 'Set type', () => {
            check();
            if (!validType(type.value)) throw Error('Enter a type or choose Remove type.');
            lease.changeBlockProperty(g, { kind: 'set', type: gloss.type, value: type.value }, revision);
            finish();
          });
          if (thought.descriptor)
            button(content, 'Remove type', () => {
              check();
              lease.changeBlockProperty(g, { kind: 'remove', id: thought.descriptor!.id }, revision);
              finish();
            });
        });
        button(row, 'Delete Gloss', () => {
          check();
          const preview = previewRemoval(lease, tabs.registry, g);
          content.replaceChildren();
          showMeaning(content, g);
          element(
            'p',
            content,
            'Delete this Gloss, its children, the following uses and links. Source wording and other Glosses remain.',
          );
          for (const use of preview.uses) {
            element('small', content, 'Use ' + lease.semantics.authoredId(use.id));
            for (const part of use.segments)
              element(
                'small',
                content,
                part.block + ' · part ' + part.id + ' · ' + JSON.stringify(part.anchor),
              );
          }
          for (const { header, segment } of preview.sources)
            element(
              'small',
              content,
              'Also removing source part ' +
                segment.id +
                ' of ' +
                header.type +
                ' · ' +
                lease.semantics.authoredId(header.id),
            );
          const peers = new Set<string>();
          for (const edge of preview.edges) {
            element(
              'div',
              content,
              edge.source + ' → ' + edge.predicate + ' → ' + edge.target + ' · ' + edge.id,
            );
            for (const id of [edge.source, edge.target]) if (id !== g.id) peers.add(id);
          }
          for (const id of peers) {
            element('p', content, 'Retained peer');
            showMeaning(content, local(id));
          }
          button(content, 'Confirm deletion', () => {
            check();
            confirmRemoval(lease, preview, scope);
            finish();
          }).focus();
        });
      }
      if (unattached) {
        for (const root of lease.targets(lease.root, gloss.role)) if (!reach.has(root.id)) showActions(root);
        if (!content.childElementCount) element('p', content, 'Every Gloss has a use.');
        return;
      }
      if (!passage || !surface || !block) throw Error(instruction);
      if (mode === 'Inspect Gloss') {
        const found = new Set<number>();
        const hits = lease.semantics.query(
          block,
          passage.selection
            ? { kind: 'intersect', start: passage.selection.start, end: passage.selection.end }
            : { kind: 'at', at: passage.caret!.at },
        );
        for (const { header } of hits)
          if (header.type === gloss.use && !found.has(header.id)) {
            found.add(header.id);
            showActions(local(String(header.value)), header.id);
          }
        if (!found.size) element('p', content, 'No Gloss at this passage.');
        return;
      }
      const { start, end } = passage.selection ?? captureWord(surface.editor, passage.caret!.at);
      const anchor = prepareCharacterPlacement(lease, block, { kind: 'range', start, end }).anchor;
      const wording = surface.editor.readRange(start, end);
      const releasePreview = passage.preview([{ block, start, end }]);
      withdrawal.signal.addEventListener('abort', releasePreview, { once: true });
      cleanup.push(releasePreview);
      element('blockquote', content, wording);
      const raw = field(content, 'Gloss wording');
      const options = element('div', content);
      const reading = element('p', content);
      const choices = element('div', content);
      const roots = lease.targets(lease.root, gloss.role);
      const labels = new Set(['question', 'translation', 'comment']);
      for (const root of roots)
        for (const property of lease.blockProperties(root))
          if (property.type === gloss.type) labels.add(String(property.value));
      let choice: GlossDraft['choice'] = 'plain',
        named: string | undefined;
      let candidates: string[] = [],
        cursor = -1;
      let needsChoice = false;
      const plain = button(options, 'Plain text', () => choose('plain'));
      const prefix = button(options, 'Type and wording', () => choose('prefix'));
      const draft = () => ({ raw: raw.value, choice, ...(named === undefined ? {} : { named }) });
      function choose(next: GlossDraft['choice'], label?: string) {
        choice = next;
        named = label;
        cursor = -1;
        needsChoice = false;
        refresh();
        raw.focus();
      }
      /** No automatic acceptance. Only render the local spelling list and
       * a reversible reading. Invalidated prefixes stay unresolved. */
      function refresh() {
        const i = raw.value.indexOf(':');
        prefix.hidden = i < 1 || !validType(raw.value.slice(0, i));
        if (choice === 'prefix' && prefix.hidden) needsChoice = true;
        plain.setAttribute('aria-pressed', String(choice === 'plain'));
        prefix.setAttribute('aria-pressed', String(choice === 'prefix' && !needsChoice));
        try {
          if (needsChoice) throw Error('Choose again');
          const { text, type } = interpretDraft(draft());
          reading.textContent =
            type === undefined ? 'Plain text · no type' : 'Type · ' + type + '\nWording · ' + text;
        } catch {
          reading.textContent = 'Choose a reading again. A type needs a non-blank prefix.';
        }
        const query = (i < 0 ? raw.value : raw.value.slice(0, i)).toLowerCase();
        candidates = [...labels].filter((label) => label.toLowerCase().startsWith(query));
        choices.replaceChildren();
        for (const [index, label] of candidates.entries()) {
          const option = button(choices, label, () => choose('named', label));
          option.setAttribute('aria-pressed', String(index === cursor || label === named));
        }
      }
      function commit() {
        check();
        if (needsChoice) throw Error('Choose a reading again before committing.');
        interpretDraft(draft());
        lease.dispatch(
          local(block!),
          'gloss/create@1',
          { block, start, end, wording, epoch: lease.epoch, revision, ...draft() },
          { epoch: lease.epoch, revision },
          undefined,
          undefined,
          scope,
        );
        finish();
      }
      raw.oninput = () => {
        cursor = -1;
        refresh();
      };
      raw.onkeydown = (e) => {
        if (
          composing ||
          e.isComposing ||
          e.keyCode === 229 ||
          e.shiftKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey
        )
          return;
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && candidates.length) {
          e.preventDefault();
          cursor =
            e.key === 'ArrowDown' ? Math.min(cursor + 1, candidates.length - 1) : Math.max(-1, cursor - 1);
          refresh();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          if (cursor >= 0) choose('named', candidates[cursor]);
          else attempt(commit);
        }
      };
      element('small', content, 'Enter commits · Shift-Enter adds a line · Save excludes this draft.');
      button(content, 'Commit', commit);
      if (roots.length) {
        const reuse = element('details', content);
        element('summary', reuse, 'Reuse existing Gloss');
        reuse.ontoggle = () => {
          if (reuse.open && reuse.childElementCount === 1)
            attempt(() => {
              check();
              for (const root of roots) {
                const row = element('section', reuse);
                showMeaning(row, root);
                button(row, 'Reuse this Gloss', () => {
                  check();
                  if (raw.value || choice !== 'plain')
                    throw Error('Preserve or clear the draft and choose Plain text before reusing.');
                  lease.semantics.dispatch(
                    {
                      kind: 'createProperty',
                      owner: { kind: 'document' },
                      type: gloss.use,
                      value: root.id,
                      segments: [{ block, anchor }],
                    },
                    revision,
                    scope,
                  );
                  finish();
                });
              }
            });
        };
      }
      refresh();
      raw.focus();
    });
    if (!panel.contains(doc.activeElement)) panel.focus();
  }
}
