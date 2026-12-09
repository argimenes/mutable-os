# Independent presentation laboratory

From `metamorphosis/chrysalis-i`, run `npm run build:i2` and `node host/server.mjs`. Open the semantic presentation laboratory from the desktop at `http://127.0.0.1:4318/`. The laboratory uses an in-memory edition. Edit either live occurrence and compare the two widths. Change the first occurrence's type size, remove a proof mark and undo it. The saved excerpt retains its edition until **Save and refresh excerpt**. **Refresh counters** shows measurements, renderer updates and the IDs of Segments drawing in overflow lanes. [Laboratory host](../../chrysalis-i/host/geometry-lab.mjs)

The external bracket registers a Standoff type and a renderer. Each render receives visible fragments and full source anchorage. The bracket draws one keyed stroke per fragment, adds a hook at each visible true endpoint and draws a diamond for a point. Both live views and the independently retrieved excerpt use this registration. The provider has no DOM or layout dependency. [Provider](../../chrysalis-i/qualification/i5c/proof-bracket.mjs) · [Independent contract test](../../chrysalis-i/test/proof-bracket.test.mjs)

## Fresh browser comparison

After building, run `node test/i5c-browser.mjs`. Set `I5C_SCREENSHOT` to a PNG path to capture the laboratory. On Chrome 158.0.8127.108 the comparator checked eight nonempty bracket Segments in each primary occurrence, seven in the saved excerpt and one in the related Block. It also checked visible points, including a point in empty text. Expected positions came from fresh native Text ranges, transformed into the same screen coordinates as the rendered SVG. The comparison allows 0.85 CSS pixels for browser rounding. An explicitly clipped Hebrew letter tests which physical edge carries its true start. Empty text supplies no glyph rectangle, so that witness checks a finite, closed point drawing. The transform sample covers translation and axis-aligned scale. [Browser driver](../../chrysalis-i/test/i5c-browser.mjs) · [Independent geometry comparison](../../chrysalis-i/test/i5c-browser-oracle.mjs)

| Operation | Work observed |
| --- | --- |
| Commit the five-scalar insertion `Ink. ` at gap zero, with 0 or 256 unrelated annotated Blocks | Both populations produced one first-occurrence measurement pass, 64 charged layout reads, 30 fragments and 13 renderer updates. |
| Change one header's ink three times before paint | One renderer update changed five existing paths with zero layout reads. |
| Scroll and transform the mounted container | Zero measurements and zero drawing updates. |
| Request the same span through two registrations | One cache miss, one hit, one measurement pass and two renderer updates. |

## Independent cadence consumers

The minimap observes changed Segment IDs, accumulates them until its own paint and reads their published geometry. The adjacent readout observes both semantic revisions and geometry generations. Each owns a child frame scope with independent cancellation. A three-edit burst delivered three synchronous semantic observations. Both consumers painted once in the shared browser frame. Removing a Segment cleared its minimap entry, and releasing one consumer left the other active. [Minimap](../../chrysalis-i/qualification/i5c/minimap.mjs) · [Revision and generation readout](../../chrysalis-i/qualification/i5c/source-readout.mjs)

Thirty repeated offers for one reaction key and a second occurrence's independent work requested one native animation frame. Layout, measure and paint ran in order. Layout requested from paint ran on the following frame. Font-size changes issued during measure and paint published their semantic winners immediately, exposed pending geometry and applied the new CSS at the following layout. The bracket and minimap received zero superseded exact slices. [Cadence witness](../../chrysalis-i/test/i5c-browser-cadence.mjs) · [Failure and disposal witnesses](../../chrysalis-i/test/i5c-browser-lifetimes.mjs)

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) — One mounted presentation with its own width, native text and geometry.
- [Segment](../../ontology/glossary.md#term-segment) — An identifiable anchored part of a Standoff Property, shared across presentations.
- [Fragment](../../ontology/glossary.md#term-fragment) — One measured piece of visible text in the mounted occurrence's local CSS pixels.
