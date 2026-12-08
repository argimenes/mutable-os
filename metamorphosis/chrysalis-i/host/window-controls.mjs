export function dialog(label, choices, initial) {
  const el = document.createElement('dialog'),
    form = document.createElement('form');
  form.method = 'dialog';
  const title = document.createElement('label');
  title.textContent = label;
  const input = document.createElement('input');
  if (initial !== undefined) {
    input.value = initial;
    title.append(input);
  }
  form.append(title);
  for (const value of choices) {
    const b = document.createElement('button');
    b.textContent = value;
    b.value = value;
    form.append(b);
  }
  el.append(form);
  document.body.append(el);
  el.showModal();
  if (initial !== undefined) input.select();
  return new Promise((resolve) =>
    el.addEventListener(
      'close',
      () => {
        const result = { choice: el.returnValue, value: input.value.trim() };
        el.remove();
        resolve(result);
      },
      { once: true },
    ),
  );
}
export async function filename(label, initial) {
  const answer = await dialog(label, ['Continue', 'Cancel'], initial);
  return answer.choice === 'Continue' && answer.value;
}
export function styleBounds(pane, b) {
  Object.assign(pane.style, {
    left: b.x + 'px',
    top: b.y + 'px',
    width: b.width + 'px',
    height: b.height + 'px',
    zIndex: b.z,
  });
}
export function gesture(handle, pane, readBounds, commit, resize, captureEscape) {
  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    const start = readBounds(),
      x = e.clientX,
      y = e.clientY,
      id = e.pointerId;
    let preview = start;
    const events = new AbortController(),
      options = { signal: events.signal };
    handle.setPointerCapture(id);
    function move(e) {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x,
        dy = e.clientY - y;
      preview = resize
        ? {
            ...start,
            width: Math.max(260, start.width + dx),
            height: Math.max(180, start.height + dy),
          }
        : { ...start, x: Math.max(0, start.x + dx), y: Math.max(0, start.y + dy) };
      styleBounds(pane, preview);
    }
    function end(accept) {
      events.abort();
      if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
      if (accept) commit(preview);
      else styleBounds(pane, start);
    }
    handle.addEventListener('pointermove', move, options);
    handle.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerId === id) {
          move(e);
          end(true);
        }
      },
      options,
    );
    handle.addEventListener('lostpointercapture', () => end(false), options);
    if (captureEscape) {
      const release = captureEscape(() => end(false));
      events.signal.addEventListener('abort', release, { once: true });
    } else
      window.addEventListener(
        'keydown',
        (e) => {
          if (e.key === 'Escape') end(false);
        },
        options,
      );
    window.addEventListener('blur', () => end(false), options);
  });
}
