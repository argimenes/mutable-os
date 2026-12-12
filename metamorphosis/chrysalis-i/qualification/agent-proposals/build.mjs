/** Build a separate browser entry for the real-authority agent witness. The
 * qualification runner supplies it to its own Chrome pages only.
 * Glossary. [Desktop](../../../ontology/glossary.md#term-desktop) hosts the
 * same Applications and authority boundaries in both compositions.
 */
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

/** Bundle the named qualification entry into the runner's disposable directory. */
export async function buildAgentQualificationBrowser(outfile) {
  await build({
    absWorkingDir: fileURLToPath(new URL('../../', import.meta.url)),
    entryPoints: ['qualification/agent-proposals/bootstrap.mjs'],
    bundle: true,
    platform: 'browser',
    format: 'esm',
    conditions: ['browser'],
    outfile,
  });
}
