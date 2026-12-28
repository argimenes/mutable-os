# Anchor labels · reuse and boundary

**Reuse the existing Standoff renderer for a painted label.** Ink already draws a dagger. A generated mark that occupies line width, wraps and acts like an accessible inline button needs more than paint. The missing contract belongs to the editor's presentation and input mapping. The range-first Gloss experience can proceed independently of that work.

## Five Whats

| What it is | What it does | What determines it | What it depends on | What it excludes |
|---|---|---|---|---|
| Anchor label · optional designation | Identifies a use to a reader | Absent, fixed authored specification or admitted reactive rule | Eligible subject, current evidence and permissions | Note ID, Gloss Type, orientation, predicate or authored source scalar |
| Presentation contribution · displayed material | Makes one manifestation available to a viewer | Source placement, visible scope, style and activation policy | Occurrence, authority, exact mapping and valid geometry | New source Cell, independent content or compulsory durable record |

## AS-IS → TO-BE · pinned correspondence

Legacy and installed paths below are at accepted `f2700039`, product-identical to `38724bf4`. [CI-F30 allocation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/specifications/chrysalis-i/allocation.md#L41) and [contract status](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/specifications/chrysalis-i/text-layers.md#L6-L12) explicitly defer implementation.

| Requirement | Legacy precedent | Installed Chrysalis | Deferred contract | Uncovered delta |
|---|---|---|---|---|
| Mark a gap without consuming text | [Speedy out-of-stream SPAN](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/verification/cell-semantics-i/review.md#L9-L19), [synthetic brackets](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/src/features/autocomplete/provisional-cells.ts#L25-L55) | [Point and affinity](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/standoff.ts#L28-L41), [admission](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L139-L157), [movement](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/ranges.ts#L35-L55) | [Contribution-local offsets](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/specifications/chrysalis-i/text-layers.md#L14-L22) | Historical “Cell” can mean a visual item. A logical Cell represents a character occurrence. An [authored inline atom](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/verification/emergence-ia/serialization.md#L7-L11) can consume a Cell and project U+FFFC. Neither supplies a generated source Cell. |
| Show a label in each view | [NoteMarkers retains inline markers and resolves passages](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/src/features/liminal/markers.tsx#L13-L44) | [Scoped renderer](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/html/standoff-rendering.ts#L78-L105), [withdrawal](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/html/standoff-rendering.ts#L146-L199), [Ink †](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L221-L226), [keyed SVG text](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/html/owned-drawing.ts#L167-L174) | [Visibility and generation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/specifications/chrysalis-i/text-layers.md#L17-L22) | Fixed paint can reuse these today. Reactive values still need a permitted observation and a targeted refresh for the affected binding. |
| Activate independently of text selection | [Prefix, ordinal, accessible button, reveal and presented index](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/src/features/liminal/markers.tsx#L44-L76) | [Caret query and fragment demand](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/mutable/annotation-drawer/controller.mts#L76-L111), [non-interactive overlay](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/html/segment-presentation.ts#L137-L147) | [Interaction and placement](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/specifications/chrysalis-i/text-layers.md#L77-L87) | Use existing inspection plus a focusable extension action for accessible activation. An SVG glyph alone supplies neither a keyboard action nor its own hit target. |
| Keep identity through width change | [Presentation ↔ source map](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/src/features/autocomplete/provisional-cells.ts#L54-L59) | [Clipping](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/html/segment-presentation.ts#L332-L351), [zero-width fragment](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/html/standoff-rendering.ts#L13-L47), [gap geometry](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/html/browser-range-geometry.ts#L324-L341) | [Ordered shaping, reflow and 9 → 10](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/specifications/chrysalis-i/text-layers.md#L96-L107) | Paint can change width without reserving space. True inline participation needs presentation-only gap insertion, shaping, hit/selection mapping and layout generation. Hold that CI-F30 subset until required. |

## Documentary discriminators

~~~algorithmica
given source ab, scalar gaps 0,1,2, point P at 1 targeting Note N
  paint † at 1 -> canonical ab and two scalar Cells, ordinary caret still at gap 1
  if future in-flow display a10b -> display offsets 1..3 belong to contribution L
    display hit on L -> L activation, canonical caret motion skips synthetic text
    interior offset 2 maps to (L,1), never a new source caret
    b begins at displayed 3 and canonical 1
    select source b -> canonical [1,2), copied b
  canonical copy, Find, index, Save and export exclude generated text
  separate copy-as-displayed would require explicit support and intent

for each eligible point at 0, 1 or EOF, including coincident points
  query exact gap, retain Property and Segment identities, inspect all eligible uses
  editing at gap -> before stays before, after follows inserted text
  range-linked Gloss -> use actual fragments and explicit inspection, no synthetic point
  absent label -> retain use and accessible activation
  fixed label -> same authored value independently of placement
  pending, unavailable or admitted empty -> preserve distinct statuses and underlying use
  activation -> select exact use then resolve permitted target, never edit at label offset
  withdraw one occurrence -> remove only its presentation and local demand
  deliberately change specification or delete association -> ordinary authorised history

given two uses of south-oriented N, one fixed and one in a footnote series
  observe each use and the admitted population under their respective demand
  insert preceding eligible member -> affected ordinal 9 becomes 10
    preserve use, point, N, fixed label, orientation and canonical text
    charge history to insertion alone, no derived Save, dirty change or Undo
    visible interested occurrences -> refresh affected paint or reflow if in flow
    hidden occurrence -> release display, revalidate on return
  unrelated typing with continuous proof -> carry generation and pending job
  changed or unknown inputs -> invalidate affected generation, withhold unproved values
  completion -> reconcile pending owner barrier, check Open, grant, demand, binding and slot
    merge only matching values into current observation at first eligible boundary
    superseded -> discard, never cancel a successor or publish an old snapshot
~~~

[Native hits](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L379-L433) include coincident points at EOF. A half-open query excludes points at its end. [Native comparison](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L277-L294) uses header rank then restoration order, then part rank and original position. CI-F30 proposes affinity, declared order and stable range ID for simultaneous contributions. Neither defines scholarly series order. Keep point versus use granularity, range eligibility, grouping, ties, collision layout and persistent binding open. A fixed and a derived label on separate uses require no per-Note number.

Follow [approved continuity and delivery](https://github.com/argimenes/mutable-os/blob/38724bf4784b6acea6800f08088f036a1ef9dba0/metamorphosis/verification/gloss-mode-local-references-i/domains.alg.md#L73-L208), including individual and domain withdrawal. For composition, selection or editing, require an exact source mapping or refuse the ambiguous action. The display adapter would consume only eligible changed IDs, use shared occurrence geometry and invalidate old/new regions and dependent wraps. Layout changes invalidate geometry independently of semantic evaluation. No new label service, synthetic DOM ownership, global registry or domain engine is proposed here.

## Glossary

[Cell](../../ontology/glossary.md#concept-character) distinguishes authored character, working identity and presentation. A [gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars from zero in one Block. [Evaluation generation](../../ontology/glossary.md#term-evaluation-generation) tracks continuous relevant evidence.
