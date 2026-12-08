// Extract only the immutable I1 trial, with no checkout of the user's tree.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
export const revision = 'd0badbfe725e9da813130b8d92e7ffeb5cb1a26c';
export const current = fileURLToPath(new URL('../../', import.meta.url));
export function control(commit = revision) {
  const dir = mkdtempSync(join(tmpdir(), 'chrysalis-control-'));
  try {
    const bytes = execFileSync('git', ['archive', commit, 'metamorphosis/chrysalis-i'], {
      cwd: join(current, '../..'),
    });
    execFileSync('tar', ['-xf', '-', '-C', dir], { input: bytes });
    return {
      path: join(dir, 'metamorphosis/chrysalis-i'),
      close: () => rmSync(dir, { recursive: true, force: true }),
    };
  } catch (e) {
    rmSync(dir, { recursive: true, force: true });
    throw e;
  }
}
export async function load(dir) {
  return {
    ...(await import(pathToFileURL(join(dir, 'index.ts')))),
    ...(await import(pathToFileURL(join(dir, 'extensions/foundation.ts')))),
  };
}
