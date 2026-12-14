# Masque semantic inspection

Verbatim source from tested executable `72fded1b6378e0ab266c55941be0038344398910`. The qualification report records the separately observed results.

## Native conversion keeps ordered placement identity

The portable-resource converter preserves each admitted placement ID and the original child order. Local targets and duplicate placement identities are checked before the native relations are handed to Adoption. The specimen journeys establish file publication and original-byte preservation separately. [Source lines 248–259](https://github.com/argimenes/mutable-os/blob/72fded1b6378e0ab266c55941be0038344398910/metamorphosis/chrysalis-i/media/convert.mjs#L248-L259)

```js
    } else if (block.type === 'standoff-editor-block') {
      convertTextBlock(block, native, report);
    } else {
      native.blocks.push(mapInkCompositionBlock(block, sources, composite));
    }
    requireMedia(block.children === undefined || Array.isArray(block.children), 'Invalid owned child list');
    (block.children ?? []).forEach((edge, order) => {
      const target = requireOwnedLocalTargetId(edge);
      requireMedia(!placements.has(edge.placementId), 'Duplicate placement identity');
      placements.add(edge.placementId);
      native.relations.push(relation(edge.placementId, 'owned', 'content', block.id, owner, target, order));
    });
```

## Ink authoring reaches the existing writer

The command builds one native assembly against the scoped target. Placement admissibility is checked before building it. Document validation, history and publication remain the writer's responsibility. [Source lines 84–92](https://github.com/argimenes/mutable-os/blob/72fded1b6378e0ab266c55941be0038344398910/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L84-L92)

```ts
    applicable: context => context.movable(context.target, 'content') || 'irrelevant',
    prepare({ type, url }, context) {
      const parent = context.target;
      if (!inkChildrenAllowed(context.type(parent), type)) throw Error('This Block cannot own the selected type');
      if (type === inkBlocks.image && !isInkImageLocator(url)) throw Error('Enter an image URL');
      const candidate: Candidate = { create: [], place: [] };
      seedBlock(candidate, type, parent.id, context.targets(parent, 'content').length, url);
      return { kind: 'assemble', ...candidate, standoff: [] };
    },
```

## Tab entry belongs to the occurrence

The mount reconciles its selection when its owned structure or tab settings change. Navigation enters the chosen child. The stored default influences first entry and has no effect on a subsequent local choice. None of these view operations writes authored state. [Source lines 44–73](https://github.com/argimenes/mutable-os/blob/72fded1b6378e0ab266c55941be0038344398910/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L44-L73)

```ts
  function reconcile(preferDefault = false) {
    const children = port.targets('content');
    bar.replaceChildren();
    for (const [index, child] of children.entries()) {
      const name = settings && Object.hasOwn(settings.names, child.id) ? settings.names[child.id] : undefined;
      const button = appendActionButton(bar, name ?? 'Tab ' + (index + 1), () => {
        hasChosenTab = true;
        show(child, true);
      });
      button.dataset.tab = child.id;
      button.setAttribute('role', 'tab');
    }
    const configured = children.find(child => child.id === settings?.initial);
    const existing = children.find(child => child.id === active?.id);
    show((preferDefault ? configured ?? existing : existing ?? configured) ?? children[0], false);
  }
  setPolicy(value => {
    settings = readInkTabValues(value);
    const preferDefault = !!settings && !appliedAuthoredDefault && !hasChosenTab;
    if (settings) appliedAuthoredDefault = true;
    reconcile(preferDefault);
  });
  reconcile();
  port.onStructure(() => reconcile());
  port.navigation?.gate((child, signal) => {
    if (!signal.aborted) {
      hasChosenTab = true;
      show(child, false);
    }
  });
```

## Stock Internet images use the image destination

The current occurrence owns its image attempt. A new locator or disposal releases the old image. A stale load callback cannot publish into the current occurrence. The controlled browser journeys exercise HTTPS rendering and HTTP failure disclosure. [Source lines 122–160](https://github.com/argimenes/mutable-os/blob/72fded1b6378e0ab266c55941be0038344398910/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L122-L160)

```ts
    function releaseImage() {
      if (!loadingImage) return;
      loadingImage.onload = loadingImage.onerror = null;
      loadingImage.removeAttribute('src');
      loadingImage.remove();
      loadingImage = undefined;
    }
    /** The mounted view loads its authored HTTP(S) image through the ordinary
     * browser image element. Changing the locator or retiring the view releases
     * that attempt. A failed request leaves the authored value visible. */
    /* <site id="ink.load-http-image-on-mount" contributes="assertion:MasqueNativeAdoption assertion:MasqueStockLifecycle"/> */
    function presentRemoteImage(url: string) {
      const image = figure.ownerDocument.createElement('img');
      image.alt = alt;
      image.style.maxWidth = '100%';
      image.referrerPolicy = 'no-referrer';
      image.hidden = true;
      figure.prepend(image);
      loadingImage = image;
      describe('Loading image');
      image.onload = () => {
        if (loadingImage !== image) return;
        image.hidden = false;
        describe('');
      };
      image.onerror = () => {
        if (loadingImage === image) describe('Image unavailable');
      };
      image.src = url;
    }
    function update(value: unknown) {
      releaseImage();
      locator = isInkImageLocator(value) ? value : undefined;
      if (locator && /^https?:\/\//i.test(locator)) presentRemoteImage(locator);
      else describe(locator ? 'Image unavailable in this view' : 'No image source');
    }
    imageLocators.set(port.host, update);
    update(undefined);
    port.onClose(releaseImage);
```

## The Desktop separates image sources from local access

Stock admits HTTP and HTTPS as image sources. The policy still confines script and connection sources to the Desktop origin. The request guard requires the local host and checks the origin when one is supplied. The stock browser journey checks the image and script directives in the response header. [Source lines 50–63](https://github.com/argimenes/mutable-os/blob/72fded1b6378e0ab266c55941be0038344398910/metamorphosis/chrysalis-i/mutable/server.mjs#L50-L63)

```js
    const host = '127.0.0.1:' + server.address().port;
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== 'http://' + host)
    )
      return json(403, 'Local Desktop only');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // Documents may show authored remote images. The local Desktop still admits
    // scripts and connections only from its own origin and grants no file access to a URL.
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' http: https:; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    );
```

## Glossary

- [Adoption](../../ontology/glossary.md#concept-adoption) — Verified publication of an admitted native Cabinet file.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — A mounted presentation with its own selection and lifetime.
- [Placement](../../ontology/glossary.md#term-placement) — An identified position of a Block in its containing structure.
