/**
 * Provide desktop modal prompts and pointer-driven Window movement/resizing. Gestures
 * preview CSS-pixel bounds locally. Only primary pointer release commits Workspace
 * placement; capture loss, Escape or blur restores the original rectangle.
 *
 * Glossary
 * [Preview bounds](../../ontology/glossary.md#term-preview-bounds) — temporary rectangle in desktop CSS pixels.
 * [Commit](../../ontology/glossary.md#term-commit) — transfer the accepted rectangle to Workspace state.
 * [Pointer capture](../../ontology/glossary.md#term-pointer-capture) — browser routing of subsequent events back to the drag handle.
 * [Modal choice](../../ontology/glossary.md#term-modal-choice) — value of the button that closed the native dialog.
 */
/** Mount a native modal form. Resolve with the chosen button value and trimmed text on
 * close, then remove the dialog.
 * @param {string} label
 * @param {string[]} choices
 * @param {string} [initial]
 * @returns {Promise<{choice:string,value:string}>} The selected action and trimmed field.
 */
export function dialog(label, choices, initial) {
  const dialogElement = document.createElement('dialog');
  const form = document.createElement('form');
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
    const button = document.createElement('button');
    button.textContent = value;
    button.value = value;
    form.append(button);
  }
  dialogElement.append(form);
  document.body.append(dialogElement);
  dialogElement.showModal();
  if (initial !== undefined) {
    input.select();
  }
  return new Promise((resolve) =>
    dialogElement.addEventListener(
      'close',
      () => {
        const result = { choice: dialogElement.returnValue, value: input.value.trim() };
        dialogElement.remove();
        resolve(result);
      },
      { once: true },
    ),
  );
}
/** Return the submitted field only after Continue. Cancellation yields a falsey result. */
export async function filename(label, initial) {
  const answer = await dialog(label, ['Continue', 'Cancel'], initial);
  return answer.choice === 'Continue' && answer.value;
}
/** Apply Workspace bounds to the pane in desktop CSS pixels and set its stacking order. This updates presentation only. */
export function styleBounds(pane, bounds) {
  Object.assign(pane.style, {
    left: bounds.x + 'px',
    top: bounds.y + 'px',
    width: bounds.width + 'px',
    height: bounds.height + 'px',
    zIndex: bounds.z,
  });
}
/** Bind a primary pointer gesture. Hold capture and temporary listeners for one attempt.
 * The optional host policy can supply Escape handling and admit both preview and final
 * placement. A rejected pointer position leaves the most recent eligible bounds visible. */
export function gesture(handle, pane, readBounds, commit, resize, policy = {}) {
  const { captureEscape, admitBounds } = policy;
  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) {
      return;
    }
    event.preventDefault();
    const initialBounds = readBounds();
    const startX = event.clientX;
    const startY = event.clientY;
    const pointerId = event.pointerId;
    let preview = initialBounds;
    const events = new AbortController();
    const options = { signal: events.signal };
    handle.setPointerCapture(pointerId);
    /** Preview the current drag or resize in the pane, using the original rectangle and viewport-pixel pointer delta. The desktop limits the minimum
     * preview size to 260 × 180 CSS pixels and keeps the origin on the desk. */
    function previewWindowBoundsAtPointer(event) {
      if (event.pointerId !== pointerId) {
        return;
      }
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      const proposed = resize
        ? {
            ...initialBounds,
            width: Math.max(260, initialBounds.width + dx),
            height: Math.max(180, initialBounds.height + dy),
          }
        : {
            ...initialBounds,
            x: Math.max(0, initialBounds.x + dx),
            y: Math.max(0, initialBounds.y + dy),
          };
      if (admitBounds && !admitBounds(proposed)) return;
      preview = proposed;
      styleBounds(pane, proposed);
    }
    /** Abort gesture listeners before releasing pointer capture, which can itself fire a
     * cancellation event. Commit the preview only on acceptance. */
    function finishGesture(accept) {
      events.abort();
      if (handle.hasPointerCapture(pointerId)) {
        handle.releasePointerCapture(pointerId);
      }
      if (accept && (!admitBounds || admitBounds(preview))) {
        commit(preview);
      } else {
        styleBounds(pane, readBounds());
      }
    }
    handle.addEventListener('pointermove', previewWindowBoundsAtPointer, options);
    handle.addEventListener(
      'pointerup',
      (event) => {
        if (event.pointerId === pointerId) {
          previewWindowBoundsAtPointer(event);
          finishGesture(true);
        }
      },
      options,
    );
    handle.addEventListener('lostpointercapture', () => finishGesture(false), options);
    if (captureEscape) {
      const release = captureEscape(() => finishGesture(false));
      events.signal.addEventListener('abort', release, { once: true });
    } else {
      window.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Escape') {
            finishGesture(false);
          }
        },
        options,
      );
    }
    window.addEventListener('blur', () => finishGesture(false), options);
  });
}
