/** Trusted terminal entry point. Paths following the command are explicit local
 * selections. Each conversion gets a fresh destination name and ordinary manual
 * Cabinet binding. Diagnostics and per-file status are printed as JSON.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — selected directory owning destination files.
 * [Adoption](../../ontology/glossary.md#concept-adoption) — exclusive verified copy or conversion.
 */
import path from 'node:path';
import { createCabinetHost } from '../host/cabinet.mjs';
const host = createCabinetHost();
const [command, ...args] = process.argv.slice(2);
function requireArgs(count) {
  if (args.length < count)
    throw Error(
      'Expected: create DIR | initialise DIR --consent | list DIR [SUBDIR] | inspect FILE | convert CABINET KEY FILE [ASSET ...] | batch CABINET FILE ... | copy-binary CABINET KEY FILE | receipts CABINET | recover CABINET RECEIPT',
    );
}
/** Open through the same external-file capability as the desktop adapter. Each
 * dependent asset must be named by the caller and relative to this source. */
async function convertSelection(filename, key, assets = []) {
  const grant = await host.selectFile(filename),
    media = await host.openMedia(grant);
  const selected = new Map();
  try {
    if (media.kind === 'protected') throw Error(JSON.stringify(media.report));
    if (media.kind !== 'external') throw Error('Choose an external Document or legacy source');
    for (const asset of assets)
      selected.set(
        path
          .relative(path.dirname(path.resolve(filename)), path.resolve(asset))
          .split(path.sep)
          .join('/'),
        await host.selectFile(asset),
      );
    const resource = await host.adopt(media, key, selected);
    resource.close();
    return { destination: key, ...media.report };
  } finally {
    media.resource?.close({ discard: true });
    grant.release();
    for (const a of selected.values()) a.release();
  }
}
try {
  requireArgs(1);
  if (command === 'create') console.log(await host.create(args[0]));
  else if (command === 'initialise')
    console.log(await host.initialise(args[0], { consent: args[1] === '--consent' }));
  else if (command === 'inspect') {
    const grant = await host.selectFile(args[0]),
      media = await host.openMedia(grant);
    console.log(
      JSON.stringify(
        {
          kind: media.kind,
          report: media.report,
          firstText: media.resource?.first
            ? media.resource.editor(media.resource.first).read()
            : undefined,
        },
        null,
        2,
      ),
    );
    media.resource?.close();
    grant.release();
  } else {
    await host.open(args[0]);
    if (command === 'list') console.log(JSON.stringify(await host.enumerate(args[1]), null, 2));
    else if (command === 'convert') {
      requireArgs(3);
      console.log(JSON.stringify(await convertSelection(args[2], args[1], args.slice(3)), null, 2));
    } else if (command === 'batch') {
      requireArgs(2);
      for (const source of args.slice(1)) {
        try {
          console.log(
            JSON.stringify(
              await convertSelection(
                source,
                path.basename(source, path.extname(source)) + '.chrysalis.ink',
              ),
            ),
          );
        } catch (reason) {
          console.error(JSON.stringify({ source, error: reason.message }));
          process.exitCode = 1;
        }
      }
    } else if (command === 'copy-binary') {
      requireArgs(3);
      const grant = await host.selectFile(args[2]);
      console.log(JSON.stringify(await host.adoptBinary(grant, args[1])));
      grant.release();
    } else if (command === 'receipts') console.log(JSON.stringify(await host.pendingAdoptions()));
    else if (command === 'recover') {
      requireArgs(2);
      console.log(await host.recover(args[1]));
    } else throw Error('Unknown media command');
  }
} catch (reason) {
  console.error(reason.message);
  process.exitCode = 1;
} finally {
  host.close();
}
