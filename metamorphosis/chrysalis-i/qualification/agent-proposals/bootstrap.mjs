/** Start the real Desktop with the additional native authoring witnesses.
 * Glossary. [Qualification](../../../ontology/glossary.md#term-qualification)
 * observes actual authority and effects at one candidate revision.
 */
import { startBundledDesktop } from '../../mutable/app.mjs';
import { report } from '../../mutable/ui.mjs';
import { createNativeEmphasisWitnesses } from './emphasis-extensions.mts';

startBundledDesktop(createNativeEmphasisWitnesses()).catch(report);
