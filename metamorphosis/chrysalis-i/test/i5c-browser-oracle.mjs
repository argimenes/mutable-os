/** Fresh browser oracle. Run inside Chrome against the actual native Text and rendered
 * SVG. This module never calls the occurrence geometry service or imports any implementation.
 * The application comparator receives CSS-pixel rectangles derived afresh for this sample.
 *
 * Glossary
 * [Text gap](../../ontology/glossary.md#term-text-gap) — offset from this Block's beginning in Unicode scalars.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted source with its own native projection.
 */
export async function inspectProofGeometry({ mountId }) {
  const lab = await (await import('/geometry-lab.js')).laboratory;
  const host = document.getElementById(mountId);
  const flow = host.querySelector('.flow');
  const groups = Array.from(host.querySelectorAll('svg g[data-renderer]')).filter(
    (group) => group.dataset.renderer === lab.proofBracket,
  );
  const coverage =
    mountId === 'excerpt' ? lab.excerpt.interval : { start: 0, end: [...flow.textContent].length };
  const projection = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT);
  const leaves = [];
  for (let node = projection.nextNode(), at = 0; node; node = projection.nextNode()) {
    if (node.parentElement.closest('svg')) continue;
    leaves.push({ node, at, end: at + node.length });
    at += node.length;
  }
  const nativeText = leaves.map(({ node }) => node.data).join('');
  const units = [0];
  for (const scalar of nativeText) units.push(units.at(-1) + scalar.length);
  // Compare absolute CSS pixels after the actual SVG transform. A subpixel allowance
  // covers browser client/SVG rounding; it is a witness tolerance, not a layout policy.
  const tolerance = 0.85;
  const failures = [];
  let compared = 0,
    caps = 0,
    points = 0,
    wrapped = 0,
    clipped = 0,
    bidi = 0;
  /** Rectangles returned by different browser Text runs can touch or overlap. The
   * observable ink coverage is their union per visual line, including disjoint bidi pieces. */
  function unionByLine(rects) {
    const lines = [];
    for (const r of rects.sort((a, b) => a.top - b.top || a.left - b.left)) {
      let line = lines.find((row) => Math.abs(row.top - r.top) < 1.25);
      if (!line) {
        line = { top: r.top, rects: [] };
        lines.push(line);
      }
      line.rects.push(r);
    }
    return lines.map((line) => {
      const spans = [];
      for (const rect of line.rects.sort((a, b) => a.left - b.left)) {
        const prior = spans.at(-1);
        if (prior && rect.left <= prior.right + tolerance)
          prior.right = Math.max(prior.right, rect.right);
        else spans.push({ ...rect });
      }
      return spans;
    });
  }
  /** Measure browser fragment coverage independently for each intersected native Text run.
   * Endpoints are absolute UTF-16 positions within the concatenated visible native text. */
  function freshRects(start, end) {
    const result = [];
    for (const leaf of leaves) {
      const left = Math.max(leaf.at, start),
        right = Math.min(leaf.end, end);
      if (left >= right) continue;
      const native = document.createRange();
      native.setStart(leaf.node, left - leaf.at);
      native.setEnd(leaf.node, right - leaf.at);
      for (const r of native.getClientRects()) {
        if (r.width || r.height)
          result.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
      }
    }
    return result;
  }
  function caretX(unit, side) {
    const available = leaves.filter((leaf) => unit >= leaf.at && unit <= leaf.end);
    const leaf = side === 'start' ? available.at(-1) : available[0];
    if (!leaf) return;
    const range = document.createRange();
    range.setStart(leaf.node, unit - leaf.at);
    range.collapse(true);
    const caret = range.getClientRects()[0];
    return caret?.left;
  }
  for (const group of groups) {
    const segment =
      mountId === 'excerpt'
        ? lab.excerpt.segments.find((hit) => hit.segment.id === group.dataset.segment).segment
        : lab.resource.semantics.segment(Number(group.dataset.segment)).segment;
    const id = group.dataset.segment,
      anchor = segment.anchor;
    const localToScreen = (x, y) => new DOMPoint(x, y).matrixTransform(group.getScreenCTM());
    const paths = Array.from(group.querySelectorAll('path'));
    const published = lab.ports.get(mountId).slice(segment.id);
    if (!published || published.status !== 'exact') {
      failures.push({ id, reason: 'No exact public slice' });
      continue;
    }
    const fragmentBoxes = published.fragments.map((f) => {
      const lt = localToScreen(f.x, f.y),
        rb = localToScreen(f.x + f.width, f.y + f.height);
      return { left: lt.x, right: rb.x, top: lt.y, bottom: rb.y };
    });
    if (anchor.kind === 'point') {
      points++;
      const d = paths[0]?.getAttribute('d') ?? '';
      const [, x, y] = d.match(/^M ([\d.e+-]+) ([\d.e+-]+)/) ?? [];
      const tip = localToScreen(Number(x), Number(y) + 3);
      const expected = caretX(units[anchor.at - coverage.start], 'start');
      if (
        paths.length !== 1 ||
        !d.endsWith('Z') ||
        !Number.isFinite(tip.x) ||
        (expected !== undefined && Math.abs(expected - tip.x) > tolerance)
      )
        failures.push({ id, point: { expected, actual: tip.x, d } });
      continue;
    }
    const start = Math.max(anchor.start, coverage.start),
      end = Math.min(anchor.end, coverage.end);
    const startUnit = units[start - coverage.start],
      endUnit = units[end - coverage.start];
    const expected = unionByLine(freshRects(startUnit, endUnit));
    if (
      published.coverage.start !== start ||
      published.coverage.end !== end ||
      published.segment.id !== segment.id
    )
      failures.push({ id, reason: 'incorrect full anchor or clipped source coverage' });
    const publishedLines = unionByLine(fragmentBoxes);
    const closeBox = (a, b) =>
      b && ['left', 'right', 'top', 'bottom'].every((k) => Math.abs(a[k] - b[k]) < tolerance);
    if (
      expected.length !== publishedLines.length ||
      expected.some(
        (line, i) =>
          line.length !== publishedLines[i]?.length ||
          line.some((box, j) => !closeBox(box, publishedLines[i]?.[j])),
      )
    )
      failures.push({ id, published: publishedLines, fresh: expected });
    const observed = [],
      hooks = [];
    for (const path of paths) {
      const d = path.getAttribute('d') ?? '';
      const coords = d.match(/^M ([\d.e+-]+) ([\d.e+-]+) H ([\d.e+-]+)/);
      if (!coords) {
        failures.push({ id, d });
        continue;
      }
      const left = localToScreen(Number(coords[1]), Number(coords[2]));
      const right = localToScreen(Number(coords[3]), Number(coords[2]));
      // A physical line can allocate different lanes to its adjacent pieces. Verify each
      // stroke against its own shared lane, then compare text coverage at the measured line top.
      const fragment = published.fragments.find((f) => f.key === path.dataset.key);
      if (!fragment) {
        failures.push({ id, reason: 'Unidentified drawing key ' + path.dataset.key });
        continue;
      }
      if (Math.abs(Number(coords[2]) - fragment.laneY) > 0.01)
        failures.push({ id, reason: 'Stroke outside its assigned lane' });
      const line = localToScreen(fragment.x, fragment.y);
      observed.push({ left: left.x, right: right.x, top: line.y, bottom: line.y });
      for (const hook of d.matchAll(/ M ([\d.e+-]+) ([\d.e+-]+) v -4/g))
        hooks.push(localToScreen(Number(hook[1]), Number(hook[2])).x);
    }
    const actual = unionByLine(observed);
    if (expected.length > 1) wrapped++;
    if (start !== anchor.start || end !== anchor.end) clipped++;
    if (nativeText.slice(startUnit, endUnit) === 'שלום') bidi++;
    const expectedHooks = [];
    // A collapsed DOM caret at a wrap or bidi boundary can legally choose the
    // preceding line/run. Probe the *covered* scalar on each side to select the
    // corresponding physical edge of this range independently of caret affinity.
    function coveredEdge(at, following, isStart) {
      const rects = freshRects(at, following);
      if (!rects.length) return caretX(isStart ? at : following, isStart ? 'start' : 'end');
      const rect = isStart ? rects[0] : rects.at(-1);
      const rtl = /[\p{Script=Hebrew}\p{Script=Arabic}]/u.test(nativeText.slice(at, following));
      return isStart !== rtl ? rect.left : rect.right;
    }
    if (start === anchor.start)
      expectedHooks.push(coveredEdge(startUnit, units[start - coverage.start + 1], true));
    if (end === anchor.end)
      expectedHooks.push(coveredEdge(units[end - coverage.start - 1], endUnit, false));
    caps += hooks.length;
    if (hooks.length !== expectedHooks.length) failures.push({ id, hooks, expectedHooks });
    // Collapsed native carets can select the preceding logical run at a bidi junction.
    // In the fully Hebrew proof the physical caps must coincide with the two visible edges.
    const hebrew = nativeText.slice(startUnit, endUnit) === 'שלום';
    if (hebrew && expected.length === 1) {
      expectedHooks.splice(0, expectedHooks.length, expected[0][0].right, expected[0][0].left);
    }
    if (expectedHooks.every((x) => x !== undefined)) {
      const sorted = expectedHooks.sort((a, b) => a - b);
      if (hooks.sort((a, b) => a - b).some((x, i) => Math.abs(x - sorted[i]) > tolerance))
        failures.push({
          id,
          capMismatch: {
            hooks,
            sorted,
            contiguousText: nativeText.slice(startUnit, endUnit),
            anchor,
            coverage,
            originalStart: caretX(startUnit, 'start'),
            originalEnd: caretX(endUnit, 'end'),
            expected,
            fragments: published.fragments,
          },
        });
    }
    const compare = (r, a) =>
      a && Math.abs(r.left - a.left) < tolerance && Math.abs(r.right - a.right) < tolerance;
    if (
      actual.length !== expected.length ||
      expected.some(
        (line, i) =>
          line.length !== actual[i]?.length ||
          line.some((rect, j) => !compare(rect, actual[i]?.[j])),
      )
    )
      failures.push({ id, expected, actual });
    compared++;
  }
  return { mountId, compared, caps, points, wrapped, clipped, bidi, failures };
}
