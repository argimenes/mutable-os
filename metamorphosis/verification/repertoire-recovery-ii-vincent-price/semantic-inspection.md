# Vincent Price semantic inspection

Verbatim decision sites at tested executable `5fc60ed56288e02c6ceb1d3e9a8bd7704878f9e7`.

## Preserved native retention

The retained registry keeps its original placement ID and an explicit record of the historical role. The native converter verifies that a point targets a member of the appropriate compartment. The browser separately establishes visibility of the preservation-only notice and the cold file contents. [Source lines 325–349](https://github.com/argimenes/mutable-os/blob/5fc60ed56288e02c6ceb1d3e9a8bd7704878f9e7/metamorphosis/chrysalis-i/media/convert.mjs#L325-L349)

```js
  if (retention) {
    requireMedia(!placements.has(retention.placementId), 'Duplicate retained fragment placement identity');
    // The native Document owns the preserved registry by ordinary membership.
    // Its dedicated provider preserves the separate compartment and its v1 role.
    native.relations.push(relation(retention.placementId, 'owned', 'content', root, owner, retentionId,
      sources.get(root).children.length));
    report.interpretationNotes.push('Ghost Text settings, anchor and fragment retained. Authoring and restoration are deferred.');
  }
  checkAuthoredPointTargets(native, noteAreas, retained);
  return native;
}

/** Reject an ambiguous note or ghost reference while the whole source remains
 * protected. Work is paid only by cold conversion of these typed relationships. */
function checkAuthoredPointTargets(native, noteAreas, retained) {
  const noteTargets = new Set(native.relations.filter(edge => noteAreas.has(edge.subject))
    .map(edge => edge.object.id));
  for (const mark of native.standoff) {
    if (mark.type !== inkMarks.note && mark.type !== inkMarks.retainedPoint) continue;
    const targets = mark.type === inkMarks.note ? noteTargets : retained;
    requireMedia(mark.segments[0].anchor.kind === 'point' && targets.has(mark.value),
      'Missing or incompatible authored point target ' + mark.id);
  }
}
const inkCompositeTypes = new Map([
```

## Occurrence-local face selection

The presentation reads the authored face identities, mounts the selected one and releases the previous child. Focus entry uses the existing bridge. The view stores no authored active face. [Source lines 17–43](https://github.com/argimenes/mutable-os/blob/5fc60ed56288e02c6ceb1d3e9a8bd7704878f9e7/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L17-L43)

```ts
function mountReversibleSurface(port: ViewPort, lease: Resource) {
  const body = appendElement('section', port.host);
  const back = appendActionButton(port.host, 'Reverse face', () => show(face('back'), true));
  const front = appendActionButton(port.host, 'Front face', () => show(face('front'), true));
  port.host.append(body);
  let active: Ref | undefined;
  let release: (() => void) | undefined;
  function face(side: 'front' | 'back') {
    return port.targets('content').find(child => lease.settings(child).face === side);
  }
  function show(child: Ref | undefined, focus = false) {
    if (child?.id !== active?.id) {
      release?.();
      active = child;
      release = child && port.mountChild('content', child, body);
    }
    front.disabled = !face('front') || active?.id === face('front')?.id;
    back.disabled = !face('back') || active?.id === face('back')?.id;
    if (focus && child) port.navigation?.enter(child);
  }
  show(face('front'));
  port.navigation?.gate((child, signal) => {
    if (!signal.aborted) show(child);
  });
  port.onStructure(() => show(port.targets('content').find(child => child.id === active?.id) ?? face('front')));
  port.onClose(() => release?.());
}
```

## Player status and release

The mount validates the sender window and origin before interpreting provider status. Release removes the frame, timer and listener together. The controlled browser fixture establishes this route and the unavailable disclosure. [Source lines 66–98](https://github.com/argimenes/mutable-os/blob/5fc60ed56288e02c6ceb1d3e9a8bd7704878f9e7/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L66-L98)

```ts
  const player = new URL('https://www.youtube-nocookie.com/embed/' + id);
  player.searchParams.set('enablejsapi', '1');
  player.searchParams.set('origin', live.location.origin);
  const scope = new AbortController();
  status.textContent = 'Waiting for video player';
  const timeout = live.setTimeout(() => {
    status.textContent = 'Video unavailable or player response unconfirmed';
  }, 5000);
  frame.addEventListener('load', () => {
    frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), player.origin);
  }, { signal: scope.signal });
  live.addEventListener('message', event => {
    if (event.origin !== player.origin || event.source !== frame.contentWindow || typeof event.data !== 'string') return;
    let name: string;
    try { name = JSON.parse(event.data)?.event; }
    catch { return; }
    if (name === 'onReady' || name === 'initialDelivery') {
      live.clearTimeout(timeout);
      status.textContent = '';
      frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'] }), player.origin);
    } else if (name === 'onError') {
      live.clearTimeout(timeout);
      status.textContent = 'Video unavailable';
    }
  }, { signal: scope.signal });
  frame.src = player.href;
  return () => {
    scope.abort();
    live.clearTimeout(timeout);
    frame.remove();
    status.remove();
    link.remove();
  };
```

## Exact point authorship

Explicit association resolves both the chosen note and the captured scalar caret under the live lease. Unlinking dispatches a single existing Standoff removal. The panel reads its explicit inventory only during its own refresh and commands; native typing has no subscription to that inventory. [Source lines 221–246](https://github.com/argimenes/mutable-os/blob/5fc60ed56288e02c6ceb1d3e9a8bd7704878f9e7/metamorphosis/chrysalis-i/mutable/providers/flint-ink-authoring.mts#L221-L246)

```ts
  function renderNoteFields(lease: Resource, target: Ref) {
    function pageFor(ref: Ref): string | undefined {
      let current: Ref | undefined = ref;
      while (current) {
        if (lease.type(current) === inkBlocks.page) return current.id;
        current = lease.parent(current)?.parent;
      }
    }
    const associate = appendActionButton(body, 'Associate note at caret', () => run(() => {
      const capture = tabs.currentEdition()?.captureSelection(lifetime);
      const caret = capture?.caret;
      if (!caret || !capture.current?.()) throw Error('Place the caret in source text first');
      const source = { owner: lease.owner, id: caret.block };
      if (lease.type(lease.parent(source)?.parent ?? lease.root) === inkBlocks.notes ||
          pageFor(source) !== pageFor(target)) throw Error('Choose source text on the note’s Page');
      lease.semantics.dispatch({ kind: 'createProperty', type: inkMarks.note,
        owner: { kind: 'block', block: caret.block }, value: target.id,
        segments: [{ block: caret.block, anchor: { kind: 'point', at: caret.at, affinity: 'after' } }],
      }, lease.revision, lifetime);
    }));
    associate.onpointerdown = event => event.preventDefault();
    for (const header of lease.semantics.headers(inkMarks.note)) {
      if (header.value !== target.id) continue;
      const point = lease.semantics.property(header.id)?.segments[0];
      if (!point || point.anchor.kind !== 'point') continue;
      appendActionButton(body, 'Unlink ' + point.block + ' at ' + point.anchor.at, () => run(() => {
```

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) — One presentation, with its own selected face and lifetime.
- [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — An identified authored mark addressed by its source extent.
- [Scalar gap](../../ontology/glossary.md#term-text-gap) — A zero-based boundary between scalars from the start of a Text Block.
