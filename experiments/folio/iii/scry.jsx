/**
 * Search the current publication and vault entity catalogue from a fixed captured selection.
 * Query edits update disposable results.
 * Binding validates current scalar ranges before creating canonical entity-reference Properties.
 *
 * Glossary
 * [Scry](../../../metamorphosis/ontology/glossary.md#term-scry) — The panel that searches entities and publication text from a captured selection and binds selected mentions.
 * [Mention](../../../metamorphosis/ontology/glossary.md#concept-entity) — An occurrence of an entity reference in canonical text, potentially spanning multiple ranges.
 * [Half-open range](../../../metamorphosis/ontology/glossary.md#term-half-open-range) — Two gap positions bounding content, including the start and excluding the end.
 * [Standoff Property](../../../metamorphosis/ontology/glossary.md#term-property) — A typed annotation stored apart from inline text. The native imported range includes its final scalar.
 */
import { createEffect, createSignal, For, Show, onCleanup } from 'solid-js';
import { LerSession } from '../../../src/features/entity-references/ler-session';
import { searchEntities } from '../../../src/features/entity-references/read-only-search';
import { chooseEntity } from '../../../src/features/entity-references/entity-search';
import { TextSearch } from '../../../src/runtime/text-search';
/**
 * Post a knowledge request to the current Folio host, forwarding cancellation and surfacing a server error message on failure.
 */
async function requestScopedEntityOperation(operationRequest, signal) {
  const r = await fetch('/api/folio/entity', {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(operationRequest),
  });
  const v = await r.json();
  if (!r.ok) {
    throw Error(v.error);
  }
  return v;
}
// Both searches are debounced together. Closing the panel or changing the
// query expires the prior results. Entity creation uses a separate operation
// ID so retrying the same name can be recognised by the knowledge service.
const QUERY_DELAY_MS = 120;
/**
 * Keep the original passage, mutable query and chosen candidates distinct.
 * A new query cancels outstanding searches; explicit create and bind actions mutate the corresponding service.
 */
export function Scry(panel) {
  const original = panel.selection;
  const api = panel.api;
  const editor = panel.editor;
  const invocationData = {
    entityQuery: original.text.trim(),
    entityRanges: original.ranges,
    entityRevision: editor.repository.state.revision,
  };
  const session = new LerSession(invocationData, original.ranges[0].nodeKey);
  session.input(invocationData.entityQuery);
  const search = new TextSearch(editor);
  onCleanup(() => search.dispose());
  const [entities, setEntities] = createSignal([]);
  const [results, setResults] = createSignal([]);
  const [chosen, setChosen] = createSignal([]);
  const [entity, setEntity] = createSignal();
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [creating, setCreating] = createSignal(false);
  const [createdName, setCreatedName] = createSignal('');
  const getTrimmedEntityQuery = () => session.query().trim();
  const canCreate = () =>
    getTrimmedEntityQuery() && getTrimmedEntityQuery() !== createdName() && !busy() && !creating();
  let searchContext;
  let createAttempt;
  const reader = {
    /** Collect remote matches by entity ID, preserving each item of evidence, then augment the requested mention streams with current publication matches. The caller’s signal guards asynchronous lookup and the result’s final freshness check. */
    async search(query, signal) {
      const output = await requestScopedEntityOperation(
        {
          op: 'search',
          query: query.query,
          stream: query.stream,
          match: query.match,
        },
        signal,
      );
      const rows = new Map();
      for (const m of output.matches) {
        if (!rows.has(m.id)) {
          rows.set(m.id, {
            id: m.id,
            name: m.name,
            evidence: [],
          });
        }
        rows.get(m.id).evidence.push({
          kind: m.kind,
          text: m.text,
        });
      }
      if (query.stream === 'mention' || query.stream === 'all') {
        for (const row of panel.inventory.state.rows) {
          const hit = row.ranges.find((r) => {
            const text = panel.text(r.contentKey);
            const prop = panel.property(r);
            if (!prop) {
              return false;
            }
            const value = Array.from(text)
              .slice(prop.start, prop.end + 1)
              .join('')
              .toLocaleLowerCase();
            const q = query.query.toLocaleLowerCase();
            return query.match === 'exact' ? value === q : value.includes(q);
          });
          if (hit && !rows.has(row.id)) {
            rows.set(row.id, {
              id: row.id,
              name: row.name,
              evidence: [
                {
                  kind: 'mention',
                  text: 'Current publication',
                },
              ],
            });
          }
        }
      }
      return {
        candidates: [...rows.values()],
        diagnostics: output.diagnostics,
        complete: output.complete,
        current() {
          signal.throwIfAborted();
        },
      };
    },
  };
  createEffect(() => {
    const q = session.query();
    const stream = session.state.field;
    const match = session.state.match;
    const abort = new AbortController();
    setChosen([]);
    setResults([]);
    setEntities([]);
    setEntity();
    setBusy(true);
    setError('');
    searchContext = abort.signal;
    const timer = setTimeout(async () => {
      try {
        const [resolved, found] = await Promise.all([
          searchEntities(
            reader,
            {
              query: q,
              stream,
              match,
              scope: 'vault',
            },
            abort.signal,
          ),
          search.searchText({
            query: q,
            scope: api.scope(original.ranges[0].nodeKey, 'document'),
            options: {
              wholeWords: match === 'exact',
            },
            signal: abort.signal,
          }),
        ]);
        abort.signal.throwIfAborted();
        setEntities(resolved.candidates);
        setEntity(resolved.candidates[0]);
        setResults(found.matches.filter((m) => m.capabilities.annotate));
        setBusy(false);
      } catch (e) {
        if (!abort.signal.aborted) {
          setError(e.message);
          setBusy(false);
        }
      }
    }, QUERY_DELAY_MS);
    onCleanup(() => {
      clearTimeout(timer);
      abort.abort();
    });
  });
  const cycleSearchField = () => {
    const fields = ['all', 'name', 'alias', 'mention'];
    session.field(fields[(fields.indexOf(session.state.field) + 1) % 4]);
  };
  let queryInput;
  let dialog;
  /**
   * Create the trimmed query name, reusing an operation ID for retries of the same name.
   * A completed operation may update the host after its query has expired; publish the selection only to a current query.
   */
  async function createEntity() {
    if (!canCreate()) {
      return;
    }
    const name = getTrimmedEntityQuery();
    const context = searchContext;
    if (createAttempt?.name !== name) {
      createAttempt = {
        op: 'create',
        id: crypto.randomUUID(),
        name,
      };
    }
    setCreating(true);
    setError('');
    try {
      const { entity: created } = await requestScopedEntityOperation(createAttempt);
      setCreatedName(name);
      if (context.aborted) {
        return;
      }
      setEntities((rows) => [created, ...rows.filter((row) => row.id !== created.id)]);
      setEntity(created);
    } catch (e) {
      if (!context.aborted) {
        setError(e.message);
      }
    } finally {
      setCreating(false);
    }
  }
  /**
   * Validate the original selection and candidate groups, remove duplicate or already-bound mentions, then submit the remaining bindings to the canonical annotation commands.
   */
  function bindSelectedMentions() {
    try {
      if (!entity()) {
        throw Error('Choose an entity.');
      }
      editor.textRanges.validate(original.ranges, 'cell');
      const groups = [original.ranges, ...chosen().map((m) => m.ranges)];
      const linked = panel.inventory.state.rows.find((r) => r.id === entity().id)?.ranges ?? [];
      // Search can return the invoking selection. Collapse repeated range
      // tuples before checking existing links, preserving group order for undo.
      const groupsByRange = new Map();
      for (const group of groups) {
        const key = group
          .map((range) => range.contentKey + '/' + range.start + '/' + range.end)
          .join(',');
        groupsByRange.set(key, group);
      }
      const isRangeAlreadyLinked = (range) =>
        linked.some((existing) => {
          const property = panel.property(existing);
          // Native Properties include their last scalar. Snapshots exclude it.
          return (
            existing.contentKey === range.contentKey &&
            property?.start === range.start &&
            property.end + 1 === range.end
          );
        });
      const distinct = [...groupsByRange.values()].filter(
        (group) => !group.every(isRangeAlreadyLinked),
      );
      for (const group of distinct) {
        editor.textRanges.validate(group, 'cell');
      }
      const revision = editor.repository.state.revision;
      if (distinct.length === 1) {
        chooseEntity(
          api,
          {
            ...invocationData,
            entityRanges: distinct[0],
            entityRevision: revision,
          },
          entity(),
        );
      } else if (distinct.length) {
        editor.linkedAnnotations.createBatch(
          distinct,
          'codex/entity-reference',
          entity().id,
          {
            entityId: entity().id,
            entityName: entity().name,
          },
          revision,
          'Bind selected mentions',
        );
      }
      panel.focus(entity().id);
      panel.close();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <section
      ref={dialog}
      tabindex="-1"
      class="folio-scry"
      role="dialog"
      aria-label="Scry"
      onKeyDown={(e) => {
        if (e.isComposing) {
          return;
        }
        if (e.key === 'Escape') {
          panel.close();
          return;
        }
        if ((e.metaKey || e.ctrlKey) && e.key === '.') {
          e.preventDefault();
          (document.activeElement === queryInput ? dialog : queryInput).focus();
          return;
        }
        if (e.key === 'F2') {
          e.preventDefault();
          queryInput.focus();
          return;
        }
        if (e.target === queryInput) {
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
          e.preventDefault();
          setChosen(results());
          return;
        }
        if (e.target === dialog && e.key === 'Enter') {
          e.preventDefault();
          bindSelectedMentions();
          return;
        }
        if (['ArrowDown', 'ArrowUp'].includes(e.key) && entities().length) {
          e.preventDefault();
          const rows = entities();
          setEntity(
            rows[
              (rows.indexOf(entity()) + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) %
                rows.length
            ],
          );
          return;
        }
        if (e.key === '@' || e.key === '*') {
          e.preventDefault();
          if (e.key === '@') {
            cycleSearchField();
          } else {
            session.match(session.state.match === 'exact' ? 'partial' : 'exact');
          }
        }
      }}
    >
      <header>
        <h2>Scry</h2>
        <button onClick={panel.close} aria-label="Close Scry">
          ×
        </button>
      </header>
      <blockquote>{original.text}</blockquote>
      <input
        ref={queryInput}
        autofocus
        aria-label="Scry query"
        value={session.query()}
        onInput={(e) => session.input(e.currentTarget.value)}
      />
      <div>
        <button onClick={cycleSearchField}>@ {session.state.field}</button>
        <button
          onClick={() => session.match(session.state.match === 'exact' ? 'partial' : 'exact')}
        >
          * {session.state.match}
        </button>
      </div>
      <div class="folio-entity-heading">
        <h3>Entities</h3>
        <button
          type="button"
          aria-label="Create entity from search term"
          title={'Create entity “' + getTrimmedEntityQuery() + '”'}
          disabled={!canCreate()}
          onClick={createEntity}
        >
          + New
        </button>
      </div>
      <Show when={!busy()} fallback={<p>Searching…</p>}>
        <For each={entities()} fallback={<p>No matching entities.</p>}>
          {(e) => (
            <button aria-pressed={entity()?.id === e.id} onClick={() => setEntity(e)}>
              {e.name}
            </button>
          )}
        </For>
      </Show>
      <h3>Passages ({results().length})</h3>
      <button
        disabled={!results().length}
        onClick={() => setChosen(chosen().length === results().length ? [] : results())}
      >
        {chosen().length === results().length ? 'Clear matches' : 'Select all matches'}
      </button>
      <ol>
        <For each={results().slice(0, 100)}>
          {(m) => (
            <li>
              <input
                type="checkbox"
                aria-label={'Include ' + m.context}
                checked={chosen().includes(m)}
                onChange={(e) =>
                  setChosen(
                    e.currentTarget.checked ? [...chosen(), m] : chosen().filter((x) => x !== m),
                  )
                }
              />
              <button onClick={() => panel.navigate(m.ranges[0])}>{m.context}</button>
            </li>
          )}
        </For>
      </ol>
      <button disabled={!entity() || busy()} onClick={bindSelectedMentions}>
        Bind {chosen().length ? 'selected mentions' : 'original selection'}
      </button>
      <button
        disabled={!entity()}
        onClick={() => {
          panel.focus(entity().id);
          panel.close();
        }}
      >
        Focus entity
      </button>
      <Show when={error()}>
        <output>{error()}</output>
      </Show>
    </section>
  );
}

// Retain the established module names used by external consumers.
export { requestScopedEntityOperation as lookup };
