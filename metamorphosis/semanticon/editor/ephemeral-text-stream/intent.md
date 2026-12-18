# Ephemeral Text Stream · intent

Status: joint-review draft, transcribed by Sophia from Iian's stated Inline Scry requirements. The conceptual distinction and noncanonical nature are explicit human directions. The representation and admission design are open.

## Iian's formulation (verbatim excerpts)

> An ephemeral text stream is a list of zero or more Cells which are stored with regular Cells but are not part of the regular text stream: ontologically they are not part of the text stream, they do not appear in the serialised text-block's Text property, they cannot be annotated, etc. They exist in the Cell array and in the DOM along with the other characters and so they trigger all the events that a normal Cell would trigger but they just aren't considered part of the canonical output of the text-block. They are used for labels, footnote numbers, auto-complete/auto-mention brackets, etc.

> Main stream text is canonical text which can be serialised and deserialised from the text-block.

REQUIRE [ET-01] Distinguish authored Main Stream text from Ephemeral Text Stream Cells. Ephemeral Cells participate in the local displayed Cell sequence, geometry and event handling but do not belong to canonical text, native authorial offsets or authored annotation extents. They do not appear in the serialised Text property, or become text merely because they are displayed, clicked, copied from a DOM representation or measured.

REQUIRE [ET-02] Effects have a lifetime. Retirement destroys/removes the affected ephemeral Cells, not just their visibility. Independent ephemeral groups remain independent. Support reusable effects beyond autocomplete; do not make a Scry-only imitation of Cells. The pilot need not build label or footnote features.

REQUIRE [ET-03] Main Stream editing continues through the native owner. An ephemeral effect itself is presentational, not an authorial History entry or unsaved canonical edit. Literalisation if explicitly chosen is a distinct authorial action.

PROPOSE [ET-04] One lifetime-scoped group may own two or more separately anchored runs. This models an opening and closing delimiter even when a canonical phrase lies between them. For an empty phrase, both share one canonical gap with distinct presentation placement. Preserve Iian's Cell-sequence semantics at the appropriate mounted projection rather than assuming every logical Cell of a Document must be instantiated. See [behaviour](behaviour.alg.md).

QUESTION(Astra) [ET-Q1] What current Cell, occurrence, native position and HTML renderer contracts actually support this distinction? Can the current rendering sequence admit separately typed ephemeral Cells, including local geometry and events, without canonical offset leakage? Identify the nearest existing lower-level capability; compare mature historical provisional Cells and newer Chrysalis Cell semantics.

QUESTION(Astra) [ET-Q2] What anchor mechanism can track both sides of a growing main-stream run through admitted native local edits, reflow, selection, virtualization and retirement? How does an empty anchor distinguish visual sides? State the ordinary editing/IME and event mapping consequences. Do not prescribe a full-text array or global scan merely to realise this.

QUESTION(Astra) [ET-Q3] How can explicit materialisation of opening AND closing runs be one coherent native edit while preserving the interior text, annotation identities and native rebase rules? Is an existing multi-insertion transaction sufficient? If not, disclose the smallest owner-side gap.

Related: [candidate semantic contract](contract.xml), [Algorithmica](behaviour.alg.md), [Inline Scry](../../instruments/inline-scry/intent.md). Existing [Document and occurrence authorities](../../../semantica/entities.xml), [historical qualification](https://github.com/argimenes/mutable-os/blob/677d4d997c6aa7f5475cb304f74ad6bc2532e642/docs/development/scry/SCRY_PROVISIONAL_CELLS_QUALIFICATION.md).
