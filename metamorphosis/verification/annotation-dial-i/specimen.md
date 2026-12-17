# Annotation Dial I · In-situ design specimen

![Four proposed Flint states showing the concentric three-action Dial, Bold preview and reflow, the neutral aperture, and the constrained Context Menu fallback.](specimen.svg)

This is a static design illustration. The type is drawn in normal and bold Georgia on the same sample passage to show the proposed visual effect and reflow. The positions model the interaction for design review. The centre is empty of controls. The native selection head supplies the concentric Mustering Point on invocation. When exploring Bold shifts the head to a later line, the Dial's options retain their previous geometry. A neutral movement clears the effect while that exploration holds the ring. The first ring offers only Bold, Italic and Underline. Any future options require separate review and exclude structural Block actions. The narrow example shows the ordinary menu in place, with a reason for unavailable Dial and an accessible Palette. [Approved Classic reference](../../specifications/metamorphic-interface/reference/mutable-classic-approved.webp) · [Accepted Flint Palette](../palette-i/palette-stock.png) · [Design decisions](design.md#first-slice-and-alternatives-for-decision)

- **Typeface interaction.** Bold and Italic add actual native run styling or omit the registered contribution selected by the normal toggle. If a separate authored style overlaps, its remaining effect stays visible. Underline previews the selected range's actual blue stroke or its withdrawal through the local renderer. A neutral or cancelled state restores the base presentation, including any temporary underline gutter.
- **Control focus.** The sage outline marks the active eligible option. Accessible labels announce effects such as “Remove Bold” and explain refusals. The centre delegates no action. Left/Right traverse the three choices. Up/Down leave the first ring unchanged. Enter or a real button click confirms once. Escape restores eligible native focus after cancellation, and Tab leaves the Dial mode.
- **Material.** A quiet white annulus carries compact, separated controls. No shadow, neutral region or motion effect supplies a pointer target by itself. At an edge or constrained pane, the rectangular fallback preserves the actual caret context rather than offsetting the annulus. Reduced motion leaves the same options, focus and outcomes.

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) is the exact mounted Flint Text presentation behind the Dial.
- [Geometry demand](../../ontology/glossary.md#term-geometry-demand) provides revision-bound occurrence-local fragments. The specimen's points are viewport-pixel design positions.
- [Preview](../../ontology/glossary.md#term-preview) is a temporary presentation effect whose underlying selection and authority retain their original identities.
