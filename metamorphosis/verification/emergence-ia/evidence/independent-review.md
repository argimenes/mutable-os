# Independent fresh-reader review

Reviewed on 9 December 2026, using Node v22.12.0 on Darwin 27.2.0 arm64. The controls used disposable Cabinet directories, source-file selections and a fresh process. The reviewer made no changes to the implementations under inspection.

## Scholarship and source fidelity

The reader traced native envelope admission in `src/persistence/native-resource.ts`, the definition table and edge decoder in `src/history/stage-c-gates/portable.ts`, and the anchor policies in `src/block-tree/inline-sequence.ts`. The old portable gate expands text into Unicode scalar Cells. An ordinary range includes the Cell at each end. A zero-width point occupies a gap in the enclosing Block. The decoder permits the historical zero-width spellings with an inclusive end equal to the start or one less than the start. The earlier nested JSON for these two specimens uses `zeroPoint` and equal endpoints. Their later portable files use `isZeroWidth` and an end one less than the start. This comparison supports the converter's point decision independently of the output schema. Child placements supply reading order even when the definition table is sorted by identity.

| Original in `vaults/imported/documents` | Ordered text Blocks | Scalars | Ranges | Points | Properties checked |
| --- | ---: | ---: | ---: | ---: | ---: |
| `michelangelo-letters/1524-01-[dede44d6].ink` | 12 | 6,232 | 252 | 3 | 255 |
| `luca-landucci_diary/1515-11-30-[6b33649b].ink` | 199 | 12,625 | 141 | 11 | 152 |

For both witnesses the reader compared the corresponding earlier `.json` under `../codex-data/data` with the `.ink` source. The ordered child IDs, complete text, property IDs, order, values and metadata agreed. Independent headless assertions compared the corresponding native scalar anchors, point affinity, property ranks and values, exercised U+1D11E insertion, Undo, Redo and manual Save, revoked the last editor and reopened with a new resolver. Every unaffected header and anchor survived. The replayable specimen checks and edited wire copies are in [the qualification program](../../../chrysalis-i/qualification/emergence-ia/qualify-media.mjs) and [the specimens directory](../specimens/).

The legacy visual controls ran the following commands from the repository root. Both runs completed, captured a pre-edit screenshot and observed restored text after replay. The two typing samples exercise the browser input path. They do not establish a typing-latency threshold.

```sh
visual=$(mktemp -d)
for specimen in 'michelangelo-letters/1524-01-[dede44d6]' 'luca-landucci_diary/1515-11-30-[6b33649b]'; do
  BENCHMARK_DOCUMENT_PATH="vaults/imported/documents/${specimen}.ink" \
  BENCHMARK_OUTPUT="$visual/${specimen##*/}" BENCHMARK_TYPING_SAMPLES=2 \
  BENCHMARK_SKIP_CPU_PROFILE=1 node scripts/benchmark-flint-typing-browser.mjs
done
```

The following independent command compares the published native files to the earlier nested JSON and the final edited wire. Python string indexes count Unicode code points in both specimens. Run from the repository root with the original sibling collection present.

```sh
sed -n '/^```python$/,/^```$/p' metamorphosis/verification/emergence-ia/evidence/independent-review.md |
  sed '1d;$d' | python3
```

```python
import json
from pathlib import Path
review = Path("metamorphosis/verification/emergence-ia/specimens")
for edition, source in [
    ("michelangelo", "michelangelo-letters/1524-01-[dede44d6]"),
    ("landucci", "luca-landucci_diary/1515-11-30-[6b33649b]"),
]:
    def read(name):
        return json.loads(Path(name).read_bytes())
    oldest = read("../codex-data/data/" + source + ".json")
    portable = read(review / edition / "source.ink")
    assert (review / edition / "source.ink").read_bytes() == Path("vaults/imported/documents/" + source + ".ink").read_bytes()
    native, edited = (read(review / edition / f"{name}.ink") for name in ("converted", "edited"))
    old_by_id = {b["id"]: b for b in portable["document"]["blocks"]}
    ordered = [b["id"] for b in oldest["children"]]
    root = old_by_id[oldest["id"]]
    assert [edge["target"]["blockId"] for edge in root["children"]] == ordered
    assert [edge["object"]["id"] for edge in sorted(native["relations"], key=lambda r:r["order"])] == ordered
    assert edited["relations"] == native["relations"]
    assert native["owner"] == native["root"] == oldest["id"]
    assert len(native["standoff"]) == len(edited["standoff"])
    count = scalars = 0
    for index, paragraph in enumerate(oldest["children"]):
        block = old_by_id[paragraph["id"]]
        def text_record(file):
            return next(b for b in file["blocks"] if b["id"] == block["id"])["data"]["text"]
        text = "".join(a["text"] for a in block["inline"])
        assert text == paragraph["text"] == text_record(native)
        assert text_record(edited) == ("𝄞" if index == 0 else "") + text
        scalars += len(text)
        old_marks = paragraph.get("standoffProperties", [])
        source_marks = block["properties"].get("standoffProperties", [])
        def marks(file):
            return sorted((m for m in file["standoff"] if m["owner"]["block"] == block["id"]), key=lambda m:m["order"])
        for old, source_mark, original, changed in zip(old_marks, source_marks, marks(native), marks(edited), strict=True):
            count += 1
            assert old["id"] == source_mark["id"] == original["id"]
            assert old["type"] == source_mark["type"] == original["meta"]["legacyType"]
            for key in ("metadata", "value"):
                assert old.get(key) == source_mark.get(key)
            assert original["value"] == old.get("value")
            assert original["meta"]["authored"].get("metadata") == old.get("metadata")
            start, end = old["start"], old["end"]
            if old.get("zeroPoint"):
                assert (source_mark["start"], source_mark["end"]) == (start, start - 1)
                affinity = source_mark.get("affinity", "before" if start == len(text) else "after")
                anchor = {"kind":"point","at":start,"affinity":affinity}
            else:
                assert (source_mark["start"], source_mark["end"]) == (start,end)
                anchor = {"kind":"range","start":start,"end":end+1}
            assert original["segments"][0]["anchor"] == anchor
            if index == 0:
                if anchor["kind"] == "range":
                    anchor["start"] += 1
                    anchor["end"] += 1
                elif anchor["at"] or anchor["affinity"] == "after":
                    anchor["at"] += 1
            original["segments"][0]["anchor"] = anchor
            assert original == changed
    print(edition, len(ordered), scalars, count)
```

## Reader predictions, decision sites and release

The reader sampled the initial converter and provider modules in filename order with the accepted baseline hash prefix `7cae1cfa`. Modulo the file count selected the converter. The quotient modulo the function count selected the local placement helper. Its original name `localPlacement` suggested a placement object. Reading its caller exposed its actual return value, a target Block ID after ownership checks. The revised `requireOwnedLocalTargetId(edge)` now predicts both refusal and return value at its caller. The module contract now locates retained original bytes at the opener. Actual protected admissions covered an empty text span, a whitespace-only placement identity and a mismatched root/resource ID with no admitted metadata override.

For an ordinary edit the first useful breakpoint is the leased editor's command dispatch. The edit reaches the native Document authority. Conversion, Cabinet enumeration, dependency discovery and filesystem replacement are absent from that path. The independent filesystem control inserted α, adopted the editable working copy, switched Cabinets, then inserted β and explicitly saved through the adopted lease. The original Cabinet contained βα followed by the source text. Original file bytes were unchanged. An open attempted at the destination acknowledgement hook refused with `Adoption pending verification`. The final release breakpoint is `releaseResidentPin` in `application/resolver.mts`. After closing the last lease, the borrowed editor rejected further access and another acquisition reconstructed a fresh epoch.

The independent architecture regression command completed with 31 passes, zero failures and zero skips. Its delta oracle measures directory and overlap work while retaining suffix identities, its persisted-header oracle holds the number of participants constant as unrelated content grows, and its property descriptor oracle bounds reads. The legacy browser controls above each reported zero snapshots and zero status reads during sampled input.

```sh
node --experimental-strip-types --test \
  metamorphosis/chrysalis-i/test/delta.test.mjs \
  metamorphosis/chrysalis-i/test/standoff-persistence.test.mjs \
  metamorphosis/chrysalis-i/test/block-property-persistence.test.mjs \
  metamorphosis/chrysalis-i/test/external.test.mjs
```

## Recovery, ownership and restored providers

The following executable witness uses the public host to exercise recovery, the nested Cabinet boundary, real native admissions and provider restoration. Run it from the repository root.

```sh
sed -n '/^```javascript$/,/^```$/p' metamorphosis/verification/emergence-ia/evidence/independent-review.md |
  sed '1d;$d' | node --experimental-strip-types --input-type=module
```

```javascript
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createCabinetHost} from './metamorphosis/chrysalis-i/host/cabinet.mjs';
import {mediaServices} from './metamorphosis/chrysalis-i/media/convert.mjs';
import {newDocument} from './metamorphosis/chrysalis-i/application/profile.mts';
import {types} from './metamorphosis/chrysalis-i/extensions/foundation.ts';

const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'independent-cabinet-'));
const parent = path.join(temp, 'P'), child = path.join(parent, 'C');
const services = mediaServices(), host = createCabinetHost({services});
try {
  await host.create(parent);
  await host.create(child);
  const native = newDocument('review', 'text');
  const nested = path.join(child, 'nested.ink');
  await fs.writeFile(nested, JSON.stringify(native));
  const grant = await host.selectFile(nested);
  await host.open(parent);
  assert.equal(await host.belongs(grant), false);
  await assert.rejects(host.openDocument('C/nested.ink'), {code:'NESTED_CABINET'});
  const external = await host.openMedia(grant);
  assert.equal(external.kind, 'external');
  await assert.rejects(async () => external.resource.save());
  external.resource.close();
  await host.open(child);
  assert.equal(await host.belongs(grant), true);
  const member = await host.openMedia(grant);
  assert.equal(member.kind, 'member');
  member.resource.close(); grant.release();
  console.log('nested ownership and parent external read passed');

  const marker = path.join(child, '.mutable'), receipt = 'adoption-review1';
  await fs.mkdir(path.join(marker, receipt));
  await fs.writeFile(path.join(marker, receipt, '0'), 'uncommitted asset');
  await fs.writeFile(path.join(marker, receipt, 'manifest.preparing'), '{');
  assert.deepEqual(await host.pendingAdoptions(), [receipt]);
  assert.equal(await host.recover(receipt), 'rolled back');
  assert.deepEqual(await host.pendingAdoptions(), []);
  assert.equal(await fs.readFile(nested, 'utf8'), JSON.stringify(native));
  console.log('incomplete receipt removed and existing media preserved');

  const unknownType = 'review/manuscript-witness@1';
  const annotated = structuredClone(native);
  const property = {id:'witness',type:unknownType,value:{folio:4},meta:{edition:'B'}};
  annotated.blocks[1].properties.push(property);
  const source = path.join(temp, 'edition.ink');
  const untouched = JSON.stringify(annotated);
  await fs.writeFile(source, untouched);
  const sourceGrant = await host.selectFile(source);
  const refused = await host.openMedia(sourceGrant);
  assert.equal(refused.kind, 'protected');
  assert.equal(refused.read().toString(), untouched);
  assert.match(refused.report.uncertainties.join(' '), /Missing Block Property provider/);
  services.registry.install({blockProperties:[{
    key:unknownType, group:'manuscript', inherit:false,
    appliesTo:['visual.surface'], scopes:['entity'], validateValue:v=>v.folio===4,
  }]});
  const restored = await host.openMedia(sourceGrant);
  assert.equal(restored.kind, 'external');
  assert.deepEqual(restored.resource.blockProperties(restored.resource.first),
    [{id:property.id,type:unknownType,value:{folio:4}}]);
  await assert.rejects(host.adopt(restored, 'unqualified.ink'), /Unknown Block Property dependency/);
  assert.equal(await fs.readFile(source, 'utf8'), untouched);
  restored.resource.close(); sourceGrant.release();
  console.log('provider restoration recovered the value and kept relocation restricted');

  const styled = structuredClone(native);
  styled.schema = 2;
  const header = {id:'mark',type:types.blue,order:0,owner:{kind:'block',block:'text'},
    value:null,meta:{},segments:[{id:'s',block:'text',order:0,anchor:{kind:'range',start:0,end:1}}],
    extensionField:{url:'facsimile.png'}};
  styled.standoff = [header];
  const styledSource = path.join(temp, 'styled.ink'), assetSource = path.join(temp, 'facsimile.png');
  await fs.writeFile(assetSource, Buffer.from([1,2,3]));
  const assetGrant = await host.selectFile(assetSource);
  const supplied = new Map([['facsimile.png',assetGrant]]);
  async function openStyled() {
    await fs.writeFile(styledSource, JSON.stringify(styled));
    const input = await host.selectFile(styledSource), media = await host.openMedia(input);
    assert.equal(media.kind, 'external');
    return {media,close(){media.resource.close();input.release();}};
  }
  let opened = await openStyled();
  await assert.rejects(host.adopt(opened.media, 'opaque.ink', supplied), /Unqualified Standoff payload/);
  opened.close();
  delete header.extensionField;
  styled.blocks[1].properties = [{id:'head',type:'core/heading@1',value:1,meta:{},extra:{url:'facsimile.png'}}];
  opened = await openStyled();
  await assert.rejects(host.adopt(opened.media, 'opaque.ink', supplied), /Unqualified Block Property payload/);
  opened.close();
  delete styled.blocks[1].properties[0].extra;
  styled.blocks[1].properties[0].meta = {nested:[{url:'facsimile.png'}]};
  header.meta = {nested:[{url:'facsimile.png'}]};
  opened = await openStyled();
  await assert.rejects(host.adopt(opened.media, 'edition.ink'), /Select the referenced asset explicitly/);
  const admitted = await host.adopt(opened.media, 'edition.ink', supplied);
  admitted.close(); opened.close(); assetGrant.release();
  assert.deepEqual(await fs.readFile(path.join(child, 'facsimile.png')), Buffer.from([1,2,3]));
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(child, 'edition.ink'), 'utf8')).standoff[0].meta, header.meta);
  console.log('opaque fields refused and declared locator copied with its verified asset');
} finally {
  host.close();
  await fs.rm(temp, {recursive:true,force:true});
}
```

The recovery and provider witness exited 0. The parent returned false for membership, refused its member-open with `NESTED_CABINET`, and allowed read-only source access by explicit selection. The child admitted the same selected file as a member. A staged asset with partial `manifest.preparing` rolled back, its receipt disappeared, and the pre-existing Document remained byte-identical. Restoring the declared Block Property provider exposed its original `{folio:4}` value on a fresh opening. Moving that separately supplied provider’s payload still required a qualified dependency contract. Adoption rejected opaque top-level fields on both a Standoff Property and a Block Property, including when asset grants were supplied. An admitted nested `url` required its own grant and the copied binary matched all three bytes. The test simulates the pre-publication filesystem state and does not claim a physical power-loss trial.

A further lifecycle probe replaced only the system directory while the Cabinet was closed, emulating a manual restore from backup. Reopening in the same host admitted the directory, then enumeration refused with `Cabinet moved or replaced; reopen it`. The previously cached binding retained the old marker inode. Source files remained intact. The reader reported the stale-cache finding for correction.

## Glossary

- [Adoption](../../../ontology/glossary.md#concept-adoption) — copies a working Document and its qualified dependencies to a verified destination.
- [Cabinet](../../../ontology/glossary.md#concept-cabinet) — identifies the selected ordinary directory with its own `.mutable` system directory.
- [Lease](../../../ontology/glossary.md#term-lease) — gives one caller revocable access to the admitted resident.
- [Text gap](../../../ontology/glossary.md#term-text-gap) — measures a boundary in Unicode scalars from the start of a specific Text Block at a particular revision.
