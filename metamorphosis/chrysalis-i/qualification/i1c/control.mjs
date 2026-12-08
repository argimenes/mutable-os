/** Load the historical I1 package and its foundation extension from a Git archive. Each
 * extraction lives in an owned temporary directory, so the archived writer and the
 * working-tree writer can run in one comparison without changing either checkout. */

/**
 * Glossary
 * Control — The historical package extracted from the requested Git commit.
 * Package root — The directory containing that version’s semantic and foundation entry
 * points.
 * Extraction — A temporary tree holding a Git archive, owned by the caller until close().
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
export const revision = 'd0badbfe725e9da813130b8d92e7ffeb5cb1a26c';
export const current = fileURLToPath(new URL('../../', import.meta.url));
/** Extract the named commit, defaulting to the recorded I1 control. A successful caller
 * owns close(); failure before handoff removes the partial extraction and propagates the
 * Git or tar error. */
export function control(commit = revision) {
  const temporaryRoot = mkdtempSync(join(tmpdir(), 'chrysalis-control-'));
  const removeExtraction = () => rmSync(temporaryRoot, { recursive: true, force: true });
  try {
    const archiveBytes = execFileSync('git', ['archive', commit, 'metamorphosis/chrysalis-i'], {
      cwd: join(current, '../..'),
    });
    execFileSync('tar', ['-xf', '-', '-C', temporaryRoot], { input: archiveBytes });
    return {
      path: join(temporaryRoot, 'metamorphosis/chrysalis-i'),
      close: removeExtraction,
    };
  } catch (e) {
    removeExtraction();
    throw e;
  }
}
/** Import the two entry points from the supplied package root. The absolute file URLs keep
 * different archived revisions distinct in the module cache. */
export async function load(packageRoot) {
  return {
    ...(await import(pathToFileURL(join(packageRoot, 'index.ts')))),
    ...(await import(pathToFileURL(join(packageRoot, 'extensions/foundation.ts')))),
  };
}
