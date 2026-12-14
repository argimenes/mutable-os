# Annotation Editing I · Semantic delta

The reconciled design commit `541cddca6d5d80dab1711f0373c76cab90421e20` includes live main `0638e3e20d3d0059bd2e7da9347b388e75ccf68d`. Construction starts from that design. The architect's construction submission approves the requirements reading and six-group qualification. [Commission](commission.smp) · [Supplied meaning](architect-meaning.xml)

| Delta | Prior meaning and authority | Consequence |
| --- | --- | --- |
| Superseded | The reconciled design proposed following across eligible Text Blocks. The construction submission confirms the originally intersecting local ranges as the boundary. | At an outer gap the Drawer remains open even though a range ending there has ceased to cover the caret. One gap farther in the same Block closes it. A crossing range may appear in the strip but cannot extend the original region. Point-only and empty invocations retain one exact gap. |
| Refined | Continuously moving a selected segment must remain possible with Drawer focus. | Drawer controls retain the exact selected segment, even if an edit moves it past the stationary caret. Source focus resumes the region policy. `AnnotationDrawer.Overlap` and `AnnotationDrawer.InvocationRegion` distinguish the two behaviours. |
| Preserved | The reviewed two-line visual hierarchy, detached styling, scoped editing, Cell Semantics II and native history remain authoritative. | Preserve the existing five assertion and five scenario identities. The construction meaning adds a region witness and a demand witness. Use the accepted character view for ordinary controls and the existing native writer for actual changes. |

The historical reviewed preview and the original design review remain in their existing locations. [Corrected design](../annotation-editing-i-design/design.md) · [Construction semantics](../../semantica/revisions/annotation-editing-i.xml)

## Glossary

- [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted instance of Text in the Edition.
- [Text gap](../../ontology/glossary.md#term-text-gap) — the boundary at an offset from the beginning of one Block.
