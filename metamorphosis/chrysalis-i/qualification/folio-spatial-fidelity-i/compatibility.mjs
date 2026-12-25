/** Verify actual accepted A/B refusal in memory before preparing any new file.
 * Glossary. [Frame](../../../ontology/glossary.md#term-layout-frame) identifies
 * a placement. The preferred cut counts Block-local Unicode scalars. */
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFolioComposition, wireTree } from '../../extensions/folio-profile.mjs';

const revision = '45febb79a4e406a22a8b707c0e7cd401fb1c06f6';
const accepted = path=>execFileSync('git',['show',revision+':metamorphosis/'+path],{encoding:'utf8'});
const topology = new URL('../../extensions/topology.ts',import.meta.url);
assert.equal(readFileSync(topology,'utf8'),accepted('chrysalis-i/extensions/topology.ts'));
const source = accepted('chrysalis-i/extensions/folio-profile.mjs').replace('./topology.ts',topology.href);
const old = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const file = JSON.parse(accepted('verification/folio-recovery-i/evidence/Workshop.ink'));
const book = old.readFolioComposition(old.wireTree(file));
assert.deepEqual(readFolioComposition(wireTree(file)).pages,book.pages);
const frames = book.pages[0].frames;
const frame = frames[1];
frame.range = 'slice';
frames.splice(2,0,{...frame,id:crypto.randomUUID()});
frame.cut = 43;
assert.throws(()=>old.readFolioComposition(old.wireTree(file)),/Not a supported Folio/);
console.log(revision,'whole pages preserved, old reader refused slice pair');
