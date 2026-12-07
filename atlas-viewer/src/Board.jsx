import React, { useState } from 'react';
import ReactGridLayout, { WidthProvider } from 'react-grid-layout';
import {
  ArrowUpRight,
  Columns2,
  GripHorizontal,
  Pin,
  Plus,
  X,
} from 'lucide-react';
import { groupFor } from './model';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

const Grid = WidthProvider(ReactGridLayout);
const overlaps = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export function pinDocument(items, id) {
  if (items.some((item) => item.i === id)) return items;
  const item = { i: id, x: 0, y: 0, w: 3, h: 2, minW: 2, minH: 2 };
  while (items.some((other) => overlaps(item, other))) {
    if (item.x === 0) item.x = 3;
    else {
      item.x = 0;
      item.y++;
    }
  }
  return [...items, item];
}
export default function Board({ docs, byId, items, setItems, onOpen }) {
  const [choice, setChoice] = useState('');
  const pinned = new Set(items.map((item) => item.i));
  function storeLayout(layout) {
    setItems(
      layout.map(({ i, x, y, w, h }) => ({ i, x, y, w, h, minW: 2, minH: 2 }))
    );
  }
  function move(e, item) {
    const step = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = { ...item, x: item.x + step[0], y: item.y + step[1] };
    if (
      next.x < 0 ||
      next.y < 0 ||
      next.x + next.w > 6 ||
      items.some((t) => t.i !== item.i && overlaps(next, t))
    )
      return;
    setItems(items.map((t) => (t.i === item.i ? next : t)));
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
          Arrange documents for comparison. Drag a card by its handle and resize
          it from the corner.
        </p>
      </header>
      <form
        className="board-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (choice) setItems(pinDocument(items, choice));
          setChoice('');
        }}
      >
        <select
          aria-label="Document to pin"
          value={choice}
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
        <button className="solid-action" disabled={!choice}>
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
              onDragStop={storeLayout}
              onResizeStop={storeLayout}
            >
              {items.map((item) => {
                const doc = byId.get(item.i),
                  [label, Icon, color] = groupFor(
                    doc?.collection || 'workspace'
                  );
                return (
                  <section
                    key={item.i}
                    className="board-card"
                    style={{ '--accent': color }}
                  >
                    <div className="board-card-head">
                      <Icon size={14} />
                      <small>{label}</small>
                      <button
                        className="card-handle"
                        title="Drag or use arrow keys to move"
                        aria-label={'Move ' + (doc?.title || item.i)}
                        onKeyDown={(e) => move(e, item)}
                      >
                        <GripHorizontal size={16} />
                      </button>
                      <button
                        aria-label={'Unpin ' + (doc?.title || item.i)}
                        title="Unpin document"
                        onClick={() =>
                          setItems(items.filter((t) => t.i !== item.i))
                        }
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <button
                      className="board-title"
                      onClick={() => onOpen({ id: item.i })}
                    >
                      {doc?.title || item.i}
                    </button>
                    <p>
                      {doc?.summary || 'Document unavailable in this checkout.'}
                    </p>
                    <div className="board-card-actions">
                      <button onClick={() => onOpen({ id: item.i })}>
                        Read <ArrowUpRight size={12} />
                      </button>
                      <button onClick={() => onOpen({ id: item.i }, true)}>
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
