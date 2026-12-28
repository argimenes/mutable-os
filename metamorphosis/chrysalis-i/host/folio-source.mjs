/** Resolve only the original or a named figure of an admitted publication.
 * The browser supplies the Document binding and resource ID, never an asset path.
 * Glossary. [Cabinet](../../ontology/glossary.md#concept-cabinet) owns the files.
 * [Leaf](../../ontology/glossary.md#term-folio-leaf) identifies a reading surface. */
import path from 'node:path';
import { requireVerifiedBinding } from './cabinet-adoption.mjs';
import { parseFile } from '../application/profile.mts';
import { relativeMediaName, readCheckedLocalSource } from './cabinet-files.mjs';
import { readFolioComposition, wireTree, figureType, pdfLimit, figureLimit } from '../extensions/folio-profile.mjs';

// One compact dependency projection per live Cabinet, keyed by the exact
// saved generation and interpreter. Never retain the admitted runtime or text.
const dependencies = new WeakMap();

/** Resolve only the admitted original and reconstruction figures on a cache miss. */
function resolveDependencies(root,registry,key,stored) {
  const prior = dependencies.get(root);
  if (prior && prior.registry===registry && prior.key===key && prior.token===stored.token) return prior;
  const tree = wireTree(parseFile(stored.bytes,'document',{rejectSignedZero:true}),registry);
  const {owner,source,reconstruction} = readFolioComposition(tree);
  const figures = new Map();
  for (const id of tree.children(reconstruction))
    if (tree.type(id)===figureType) figures.set(id,tree.data(id));
  const result = {owner,registry,key,token:stored.token,source,figures};
  dependencies.set(root,result);
  return result;
}

/** Reject foreign native profiles before generic file acquisition could
 * convert one into a working image. For media recheck the saved generation
 * and resolve its own typed dependency under the same live Cabinet grant. */
export async function readFolioSource(root, request, current, registry) {
  const key = relativeMediaName(request.key);
  await requireVerifiedBinding(root.folder,key);
  await root.folder.resolve(key,true);
  const stored = await root.disk.read(key);
  current();
  if (!stored) throw Error('Publication unavailable');
  let publication;
  try {
    publication = resolveDependencies(root,registry,key,stored);
  } catch {
    throw Error('Not a supported Folio Document. Use Import PDF for local PDFs.');
  }
  if (request.op === 'folio-check') return {owner:publication.owner,token:stored.token};
  if (request.owner !== publication.owner || request.token !== stored.token)
    throw Error('Saved publication changed. Reopen to verify the original.');
  const original = request.asset === publication.source.id;
  const asset = original ? publication.source : publication.figures.get(request.asset);
  if (!asset) throw Error('Unknown Folio dependency');
  if (!original && !['image/png','image/jpeg'].includes(asset.mime))
    throw Error('Unsupported figure format');
  const locator = relativeMediaName(asset.path);
  const location = await root.folder.resolve(path.posix.join(path.posix.dirname(key),locator));
  const file = await readCheckedLocalSource(location,{maxBytes:original ? pdfLimit : figureLimit});
  current();
  if (file.token !== asset.domain) throw Error('Source file changed');
  return encodeFolioAsset(file.bytes,asset.mime);
}

/** Keep the existing JSON envelope. Validate the display type before sending
 * any bytes. The page renderer receives only a PDF or a raster image. */
export function verifyFolioMedia(bytes,mime) {
  const valid = mime === 'application/pdf' ? bytes.subarray(0,1024).includes('%PDF-') :
    mime === 'image/png' ? bytes.subarray(0,8).toString('hex') === '89504e470d0a1a0a' :
    mime === 'image/jpeg' && bytes[0] === 255 && bytes[1] === 216;
  if (!valid) throw Error('Unsupported Folio media');
}

/** The same-origin JSON transport needs one base64 conversion on delivery.
 * Source admission itself never allocates a second encoded PDF. */
export function encodeFolioAsset(bytes,mime) {
  verifyFolioMedia(bytes,mime);
  return {mime,base64:bytes.toString('base64')};
}
