/** Shared Folio repertoire. Admission concerns the owned composition, never
 * the filename. The host and the two manifestations read the same identities.
 * Glossary. [Spread](../../ontology/glossary.md#term-spread) composes two
 * [Leaves](../../ontology/glossary.md#term-folio-leaf) in this first profile.
 * A [frame](../../ontology/glossary.md#term-layout-frame) addresses a whole
 * Block or one interval between shared scalar cuts in that Block. */
import {subjectRule, memberRule} from '../core/local-references.ts';
import {admitDocumentImage} from '../application/document.mts';
import { membership, owned, sequence } from './topology.ts';

export const spreadType = 'folio/spread@1';
export const leafType = 'folio/leaf@1';
export const sourceType = 'folio/source@1';
export const figureType = 'folio/figure@1';
// Provisional import/render ceilings approved in verification/folio-recovery-i/host.smp.
export const pageLimit = 200;
export const pixelLimit = 16_000_000;
export const pdfLimit = 32 * 1024 * 1024;
export const figureLimit = 64 * 1024 * 1024;

/** Install ordinary composition and leaf providers. Only reconstruction
 * descendants contribute text. No PDF text or selection is imported twice. */
export function installFolio(registry) {
  registry.install({blocks:[spreadType, leafType, sourceType, figureType].map(key => {
    const composite = key === spreadType || key === leafType;
    return {
      key,
      capabilities:['document.content','visual.surface',...(composite ? ['composition.host','text.composite'] : [])],
      roles:[...membership(), ...(composite ? [owned('content','document.content','subject')] : [])],
      ...(composite ? {navigation:sequence('content')} : {}),
    };
  })});
}

/** Supply the continuous host with the actual native children once. A
 * description remains available there even without a spatial media grant. */
export function installFolioViews(views) {
  for (const key of [spreadType, leafType]) views.register(key, port => {
    const sheet = port.host.ownerDocument.createElement('section');
    sheet.dataset.folioPart = port.settings().purpose || 'spread';
    port.host.append(sheet);
    port.children('content',sheet);
  });
  for (const key of [sourceType,figureType]) views.register(key, port => {
    const caption = port.host.ownerDocument.createElement('small');
    caption.textContent = key === sourceType ? 'Original PDF · View in Folio' : 'Imported figure · View in Folio';
    port.host.append(caption);
  });
}

function requireProfile(condition) {
  if (!condition) throw Error('Not a supported Folio Document. Check the Spread, Leaves and source.');
}

/** Resolve typed placement and page data once at entry. Geometry is in
 * displayed PDF points, top left. Layout drift is recoverable separately
 * from malformed structure. A missing PDF file never fails this check. */
export function readFolioComposition(tree) {
  const {owner,root,children,type,data} = tree;
  requireProfile(root === owner && type(root) === 'core/document@1');
  const direct = children(root);
  const spread = direct[0];
  requireProfile(direct.length === 1 && type(spread) === spreadType);
  const {original, reconstruction, version} = data(spread);
  const leaves = children(spread);
  requireProfile(version === 1 && original !== reconstruction && leaves.length === 2 &&
    [original,reconstruction].every(id => leaves.includes(id) && type(id) === leafType));
  const sources = children(original);
  requireProfile(data(original).purpose === 'original' && sources.length === 1 && type(sources[0]) === sourceType);
  const source = data(sources[0]);
  const {purpose,pages,domain} = data(reconstruction);
  requireProfile(purpose === 'reconstruction' && Array.isArray(pages) && pages.length &&
    pages.length <= pageLimit && source.count === pages.length && source.domain === domain &&
    source.id === sources[0] && source.mime === 'application/pdf' &&
    typeof source.path === 'string' && /^[a-f0-9]{64}$/.test(domain));
  const seen = new Set();
  // One entry per native child, in first placement order. Only consecutive
  // text occurrences may share that child's identity.
  const placements = new Map();
  let previous;
  for (const page of pages) {
    requireProfile(page.units === 'pt' && typeof page.id === 'string' && page.id && !seen.has(page.id) &&
      [page.width,page.height].every(n => Number.isFinite(n) && n > 0) && Array.isArray(page.frames));
    seen.add(page.id);
    for (const f of page.frames) {
      requireProfile(typeof f.id === 'string' && f.id && !seen.has(f.id) && typeof f.block === 'string' &&
        ['whole','slice'].includes(f.range) && !('start' in f) && !('end' in f) && [f.x,f.y,f.width,f.height].every(Number.isFinite) && f.width > 0 && f.height > 0);
      requireProfile([f.size,f.leading].every(n=>n===undefined || (Number.isFinite(n) && n>0)) &&
        [undefined,'serif','sans-serif','monospace'].includes(f.family) &&
        [undefined,'left','center'].includes(f.align));
      requireProfile(!tree.supplementary?.(f.block));
      seen.add(f.id);
      if (previous !== f.block) {
        requireProfile(!placements.has(f.block));
        placements.set(f.block,{frames:[],preferences:[]});
      }
      previous = f.block;
      placements.get(f.block).frames.push(f);
    }
  }
  let sliced = false;
  for (const [id,{frames,preferences}] of placements) {
    if (frames.length === 1) {
      requireProfile(frames[0].range==='whole' && !('cut' in frames[0]));
      continue;
    }
    sliced = true;
    requireProfile(type(id)==='core/text@1' && frames.every(f=>f.range==='slice') &&
      !('cut' in frames.at(-1)));
    for (const {cut} of frames.slice(0,-1)) {
      requireProfile(Number.isSafeInteger(cut) && cut>(preferences.at(-1) ?? 0));
      preferences.push(cut);
    }
  }
  const publication = {owner,spread,original,reconstruction,source,pages,placements};
  if (sliced) requireProfile(!inspectFrameCoverage(tree,publication).attention);
  return publication;
}

/** Index one selected wire image for the duration of host inspection or
 * candidate preview. Validated native order is independent of array order. */
export function wireTree(file,registry) {
  // A non-principal role needs real bilateral and reference proof. Ordinary
  // publications keep their existing inexpensive shape check.
  const extended = file.relations.some(e=>e.kind==='owned' && e.role!=='core/content@1') ||
    (registry && file.blocks.some(b=>memberRule(registry.block(b.type))));
  if (extended) admitDocumentImage(registry,file,false).runtime.dispose();
  const parents = new Map();
  const members = new Set();
  const blocks = new Map(file.blocks.map(b => [b.id,b]));
  requireProfile(blocks.size === file.blocks.length);
  const byParent = new Map();
  for (const edge of file.relations.filter(e => e.kind === 'owned').sort((a,b)=>a.order-b.order)) {
    requireProfile(edge.object.owner === file.owner);
    if (extended) parents.set(edge.object.id,edge.subject);
    if (edge.role !== 'core/content@1') {
      requireProfile(edge.subject===file.root && registry.block(blocks.get(file.root).type).roles
        .some(role=>role.name===edge.role && subjectRule(role)));
      members.add(edge.object.id);
      continue;
    }
    if (!byParent.has(edge.subject)) byParent.set(edge.subject,[]);
    byParent.get(edge.subject).push(edge.object.id);
  }
  return {owner:file.owner,root:file.root,children:id=>byParent.get(id) ?? [],
    type:id=>blocks.get(id)?.type,data:id=>blocks.get(id)?.data,
    supplementary(id) {
      while (parents.has(id)) {
        if (members.has(id)) return true;
        id = parents.get(id);
      }
      return false;
    }};
}

/** The live lease already proves ownership. Trace only nominated frame
 * ancestry, retaining the ordinary drift handling for vanished frames. */
export function liveFolioTree(lease,registry) {
  const owner = lease.owner;
  const ref = id=>({owner,id});
  return {owner,root:lease.root.id,children:id=>lease.targets(ref(id),'content').map(r=>r.id),
    type:id=>lease.type(ref(id)),data:id=>lease.settings(ref(id)),
    supplementary(id) {
      let cursor = ref(id);
      try { lease.type(cursor); } catch { return false; }
      while (cursor && cursor.id!==lease.root.id) {
        if (memberRule(registry.block(lease.type(cursor)))) return true;
        cursor = lease.parent(cursor)?.parent;
      }
      return false;
    }};
}

/** Reconcile frame membership only at admission or structural change.
 * A repeated target has no unambiguous whole-Block frame. Never guess which
 * occurrence to show. The native edition remains reachable for repair. */
export function inspectFrameCoverage(tree, publication) {
  const ids = tree.children(publication.reconstruction);
  const expected = [...publication.placements.keys()];
  const remaining = new Set(ids);
  const unsafe = new Set();
  for (const id of expected) {
    if (!remaining.delete(id) || !['core/text@1',figureType].includes(tree.type(id))) unsafe.add(id);
  }
  const outOfOrder = expected.some((id,i)=>id!==ids[i]);
  return {unsafe, attention:outOfOrder || remaining.size > 0 || unsafe.size > 0};
}
