/** Start the normal Mutable browser composition using the local transport.
 * Glossary. [Desktop](../../ontology/glossary.md#term-desktop) hosts the
 * configured Applications and their independent resource sessions.
 */
import { startBundledDesktop } from './app.mjs';
import { report } from './ui.mjs';

startBundledDesktop().catch(report);
