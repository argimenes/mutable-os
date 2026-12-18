# Ephemeral Cells I · exploratory realisation

**Purpose:** let Iian and Sophia play with one reusable editor mechanism before
committing to a particular mixed Cell projection, native writer change or Scry III
construction. See the [intent](../../intent.md) and [proposed Algorithmica](../../behaviour.alg.md).
This is not production qualification. Only the provisional experiment is authorised.

## Question

Can ordinary presentation Cells with an `isEphemeral` discriminator inhabit an
editable text occurrence naturally, support the usual local visual/event behaviour,
yet remain outside the canonical Text, character indices and authored annotation
space? Can the browser maintain the author's real caret between two coincident
noncanonical marker runs, including as native text is inserted?

Prefer a reuse-based specimen using the actual current projection/input seam from
the [Chrysalis SDK](../../../../../chrysalis-i/sdk/cell-projection.ts) and
[HTML projection](../../../../../chrysalis-i/html/text-projection.ts), if cheap.
A minimal separately executable HTML/JS surrogate is equally acceptable to
explore browser mechanics, provided it does **not** claim to establish Chrysalis
native owner, History, clipboard or receipt correspondence. No Graph, Cabinet,
Flint multi-Document environment, Scry Workstation or real entity creation required.
Use disposable data only. Avoid external services and new dependencies.

## Small playable environment

- One editable text block with ordinary text (e.g. "The painter visited Florence.")
  and a word long enough to wrap; a simple second independent effect (a footnote
  marker or label) demonstrates that the mechanism is not Scry-specific.
- A compact adjacent inspector: visible Cell/run observation, canonical text,
  native index presence/absence, active ephemeral group and last marker event.
  Show only useful details; minimal controls.
- Typing an active pair `[[` or `((` at the caret invokes an effect; both open and
  close markers have real visible Cells, distinct visual placement, and a usable
  caret inside. The interior remains ordinary native text in a reuse-based
  specimen, or editable canonical surrogate text in a standalone one.
- Give the marker Cells their own muted CSS treatment and demonstrate optional
  presentation-owned SVG drawing based on a marker's measured geometry (if
  achievable without a second renderer). Clicking/hovering exposes a marker's
  identity/event and geometry, not a made-up authorial index.
- Escape retires the active pair's Cells and associated presentation bindings.
  An independent label remains. Preserve the typed words; no native annotation
  or canonical marker text is created by the effect.
- Show one simple literal-close interaction using the existing owner only if it
  supports the necessary semantics, otherwise a visibly labelled simulation or
  an explicit unimplemented boundary. Do not introduce the proposed compound
  Core writer, new public Delta variant or empty-point Mention writer merely to
  complete this specimen.

~~~algorithmica
procedure ObserveRun(existingMountedCells)
  display existingMountedCells.map(cell =>
    { value, isEphemeral, canonicalIndex? where !isEphemeral, geometry? })
  convenienceText = join(values where !isEphemeral)
  // authoritative canonical text is supplied independently by native owner
  // or explicitly labelled surrogate owner; do not manufacture a full Cell array

on Retire(group):
  remove only group.cells and its local presentation bindings
  preserve native text and independent effects
~~~

## Play with these cases

| Interactive exercise | What to notice |
|---|---|
| Type an opener before whitespace or at end of block; type a few letters | Caret between generated pairs; visible text changes; canonical text contains the letters, not the markers. |
| Type an opener immediately before a word, then inside a word | Closing placement at the word/suffix end in the proposed capture; inspect actual source and caret. If historical inside-word behaviour cannot be established cheaply, report precisely what the specimen models. |
| Move the caret, select across a bracket, copy and paste | Observe actual caret/selection mapping. Canonical clipboard/edit data should exclude generated markers; disclose where a browser default or surrogate path differs. |
| Resize until the line wraps; hover or click a marker | Its geometry and presentation effects follow reflow; no authored index is invented. |
| Escape, while the unrelated label is mounted | Both markers physically removed; typed words/native text unchanged; label remains. Try invocation again. |
| Type the matching closing pair; if provided, Undo | Observe literal punctuation exactly once, not a link. Native one-entry History is an explicitly untested requirement unless exercised on the real native owner. |

Where possible try an actual browser interaction, including normal backspace,
navigation and composition. Do not pretend that a controlled event fixture is an
OS-native IME witness. If the caret slot cannot be represented faithfully, that is
valuable evidence; bring the design question back rather than replacing the editor.

## Delivery and stop

One small specimen, a short exploratory browser walkthrough, and a few notes.
Provide a directly openable self-contained HTML/JS file or small package with its
instructions, or a disposable worktree with a single documented launch command and
URL. Prefer a portable artifact if that is practical. The author should be able
to try it quickly without configuring a real Cabinet. Record exact source and
artifact/runtime provenance and label substitutions in the specimen itself.

Do not implement Inline Scry's production search, registration, Graph or authoring
contracts. Do not commit to the proposed paired splice or qualify a runtime patch.
No system-wide UI audits, formal performance suite or new qualification budget.

QUESTION(Astra) [ETS-SPEC-1] Which existing pieces were cheaply redeployable in
the specimen, which had to be substituted, and what was the smallest boundary
that prevented closer correspondence? Return discrepancies as proposed
Architectural Code changes, including any actual browser caret constraint.

After Iian has played with it, we may refine the architecture, request another
specimen, or separately approve production design and qualifications.
