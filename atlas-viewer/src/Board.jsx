/**
 * Project saved document pins onto the six-column reading board.
 * Grid items use document IDs for identity and integer grid units for geometry.
 * The shell retains the layout while document text stays in the catalogue.
 *
 * Glossary
 * [Board card](../../metamorphosis/ontology/glossary.md#term-board-card) — A pinned document identified by its repository path, positioned in integer grid cells.
 * [Pane](../../metamorphosis/ontology/glossary.md#term-atlas-pane) — One independently selected and scrolled set of tabs in the Atlas browser.
 */
import React, { useState } from 'react';
import ReactGridLayout, { WidthProvider } from 'react-grid-layout';
import { ArrowUpRight, Columns2, GripHorizontal, Pin, Plus, X } from 'lucide-react';
import { groupFor as getCollectionPresentation } from './model';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
const Grid = WidthProvider(ReactGridLayout);
const cardsOverlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/**
 * Return the existing array for an already pinned document.
 * Otherwise place a 3-by-2 card in the first free half-row, keeping existing card positions.
 */
export function pinDocument(items, id) {
  if (items.some((item) => item.i === id)) {
    return items;
  }
  const item = {
    /** Stable document path used as the board card identity. */
    i: id,
    /** Left edge measured in zero-based grid columns. */
    x: 0,
    /** Top edge measured in zero-based grid rows. */
    y: 0,
    /** Card width in grid columns. */
    w: 3,
    /** Card height in grid rows. */
    h: 2,
    /** Minimum width accepted by the resize handle, in columns. */
    minW: 2,
    /** Minimum height accepted by the resize handle, in rows. */
    minH: 2,
  };
  while (items.some((other) => cardsOverlap(item, other))) {
    if (item.x === 0) {
      item.x = 3;
    } else {
      item.x = 0;
      item.y++;
    }
  }
  return [...items, item];
}
/**
 * Render the saved grid with mouse and keyboard movement.
 * Report successful layout changes through setItems so the shell can persist them.
 */
export default function Board({ docs, byId, items, setItems, onOpen }) {
  const [documentChoice, setChoice] = useState('');
  const pinned = new Set(items.map((item) => item.i));
  /**
   * Keep the grid library’s updated positions and dimensions together with the board’s two-unit minimum size.
   */
  function publishCardLayoutToShell(layout) {
    setItems(
      layout.map(({ i, x, y, w, h }) => ({
        i,
        x,
        y,
        w,
        h,
        minW: 2,
        minH: 2,
      })),
    );
  }
  /**
   * Move one grid cell per arrow press.
   * Preserve other cards and reject placements outside the six-column width or intersecting another card.
   */
  function moveCardByKeyboard(e, item) {
    const gridStep = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!gridStep) {
      return;
    }
    e.preventDefault();
    const proposedCard = {
      ...item,
      x: item.x + gridStep[0],
      y: item.y + gridStep[1],
    };
    if (
      proposedCard.x < 0 ||
      proposedCard.y < 0 ||
      proposedCard.x + proposedCard.w > 6 ||
      items.some((t) => t.i !== item.i && cardsOverlap(proposedCard, t))
    ) {
      return;
    }
    setItems(items.map((t) => (t.i === item.i ? proposedCard : t)));
  }
  return (
    <div className="view-scroll">
      <header className="page-heading">
        <div className="kicker">
          <span />
          Reading workspace
        </div>
        <h1>Reading board</h1>
        <p>
          Arrange documents for comparison. Drag a card by its handle and resize it from the corner.
        </p>
      </header>
      <form
        className="board-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (documentChoice) {
            setItems(pinDocument(items, documentChoice));
          }
          setChoice('');
        }}
      >
        <select
          aria-label="Document to pin"
          value={documentChoice}
          onChange={(e) => setChoice(e.target.value)}
        >
          <option value="">Choose a document…</option>
          {docs
            .filter((d) => !pinned.has(d.id))
            .map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
        </select>
        <button className="solid-action" disabled={!documentChoice}>
          <Plus size={15} /> Add to board
        </button>
      </form>
      <div className="board-stage">
        {!items.length ? (
          <div className="board-empty">
            <Pin size={23} />
            <h2>No pinned documents</h2>
            <p>Choose a document above or pin one from its reading pane.</p>
          </div>
        ) : (
          <div className="board-space">
            <Grid
              cols={6}
              rowHeight={68}
              margin={[10, 10]}
              containerPadding={[10, 10]}
              layout={items}
              compactType={null}
              preventCollision
              draggableHandle=".card-handle"
              onDragStop={publishCardLayoutToShell}
              onResizeStop={publishCardLayoutToShell}
            >
              {items.map((item) => {
                const doc = byId.get(item.i);
                const [label, Icon, color] = getCollectionPresentation(
                  doc?.collection || 'workspace',
                );
                return (
                  <section
                    key={item.i}
                    className="board-card"
                    style={{
                      '--accent': color,
                    }}
                  >
                    <div className="board-card-head">
                      <Icon size={14} />
                      <small>{label}</small>
                      <button
                        className="card-handle"
                        title="Drag or use arrow keys to move"
                        aria-label={'Move ' + (doc?.title || item.i)}
                        onKeyDown={(e) => moveCardByKeyboard(e, item)}
                      >
                        <GripHorizontal size={16} />
                      </button>
                      <button
                        aria-label={'Unpin ' + (doc?.title || item.i)}
                        title="Unpin document"
                        onClick={() => setItems(items.filter((t) => t.i !== item.i))}
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <button
                      className="board-title"
                      onClick={() =>
                        onOpen({
                          id: item.i,
                        })
                      }
                    >
                      {doc?.title || item.i}
                    </button>
                    <p>{doc?.summary || 'Document unavailable in this checkout.'}</p>
                    <div className="board-card-actions">
                      <button
                        onClick={() =>
                          onOpen({
                            id: item.i,
                          })
                        }
                      >
                        Read <ArrowUpRight size={12} />
                      </button>
                      <button
                        onClick={() =>
                          onOpen(
                            {
                              id: item.i,
                            },
                            true,
                          )
                        }
                      >
                        Open beside <Columns2 size={12} />
                      </button>
                    </div>
                  </section>
                );
              })}
            </Grid>
          </div>
        )}
      </div>
    </div>
  );
}
