/** Start the qualification catalogue with the generated Research surface.
 * Glossary. [Qualification](../../../ontology/glossary.md#term-qualification)
 * here measures the actual host and installed native authoring operation.
 */
import { startBundledDesktop } from '../../mutable/app.mjs';
import { report } from '../../mutable/ui.mjs';
import { createNativeEmphasisWitnesses } from '../../qualification/agent-proposals/emphasis-extensions.mts';
import { presentSemantexAgentReview } from './agent-review-view';

startBundledDesktop(createNativeEmphasisWitnesses(), presentSemantexAgentReview).catch(report);
