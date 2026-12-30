# Stage C Correction I · Q1 and Q2

[Authority](stage-c-correction.smp) · [Decisions](stage-c-decisions.md) · [Fidelity](stage-c-fidelity.alg.md#q1--validate-the-original-native-annotation-intent-before-projection) · [Focus](stage-c-commit.alg.md#q2--keep-editing-restores-native-authoring-focus) · [Semantex](stage-c-presentation.stx)

The clean local and published handback `2cdb90ff24996a9edd679afa7fefcbcd3b859ff5` matched `c194942db6167c00d15c6a778bb5a4d54163dbf5` at product tree `1ca6fd4f317a05eb4b9258922f30c7955cf30f67`. Approval and governing refinements landed at `c915070bfd1cc67329e6c8f982727396b34d3348`. The [native](stage-c-correction-i/before.tap) and [mounted](stage-c-correction-i/before.log) failures were pinned at `e5c92eecde6a54b29a37ae19b80f27c6abafa4f4` before implementation. The isolated baseline used a copy of the [original qualified assets](stage-c-construction-i/build.log) verified against both recorded hashes.

## Algorithmica Balance and reconciliation

~~~algorithmica
Q1  abcd + Bold [0,1) with non-enumerable own meta
  before -> Bold installed, g 3→4, transactions 3→4, one draft and one Text delivery, Redo lost
  after  -> Unsupported annotation.meta, g 3, transactions 3, zero deliveries or captures
            both graph images and both history directions unchanged
  ordinary Bold without meta -> one native mark, g 4, one transaction and one delivery per channel
            D unchanged, Undo removes mark and opens Redo
Q2  second Text “workshop Ω🙂”, directed DOM offsets 4→2, Cancel → Keep editing → x
  before -> Type “atelierx”, Text unchanged
  after  -> same Text occurrence “woxshop Ω🙂”, Type “atelier”, both D passages unchanged
            draft Undo restores fixture, manual Save equals original D
  empty G -> Insert Text receives focus
~~~

- **Q1** · [Borrow](https://github.com/argimenes/mutable-os/blob/8776fc335f24806f18b785e3fd028b1940a76ec2/metamorphosis/chrysalis-i/shared/borrowed-editor.ts#L103-L116) passes the original request through the [private graph profile](https://github.com/argimenes/mutable-os/blob/8776fc335f24806f18b785e3fd028b1940a76ec2/metamorphosis/chrysalis-i/core/independent-graph.ts#L60-L66). [Capture](https://github.com/argimenes/mutable-os/blob/8776fc335f24806f18b785e3fd028b1940a76ec2/metamorphosis/chrysalis-i/extensions/gloss-composition.mts#L54-L99) checks original own keys before copying data descriptors. This prevents spread from deleting the evidence and keeps getters out of annotation capture. Work follows the command and supplied ranges. Existing read-only refusal, post-capture and final writer guards remain. The [valid-range control](https://github.com/argimenes/mutable-os/blob/8776fc335f24806f18b785e3fd028b1940a76ec2/metamorphosis/chrysalis-i/test/gloss-composition.test.mjs#L711-L787) exercises the actual editor. No ordinary Flint data loss was inferred.
- **Q2** · The [discard question](https://github.com/argimenes/mutable-os/blob/8776fc335f24806f18b785e3fd028b1940a76ec2/metamorphosis/chrysalis-i/mutable/providers/flint-gloss.mts#L139-L165) retains focus separately from source restoration. The [mounted draft](https://github.com/argimenes/mutable-os/blob/8776fc335f24806f18b785e3fd028b1940a76ec2/metamorphosis/chrysalis-i/mutable/providers/flint-gloss-draft.mts#L162-L217) checks the live activation, mount, revision and endpoint containment before restoring the native directed selection. Controls retain their own focus. A missing target uses current draft entry. Only the prompt holds this temporary position. The [next-key control](https://github.com/argimenes/mutable-os/blob/8776fc335f24806f18b785e3fd028b1940a76ec2/metamorphosis/chrysalis-i/qualification/satellite-a/browser.mjs#L168-L199) distinguishes the actual second Text from the first Text, Type and D. The earlier fallback reached Type.

## Qualified revision

`8776fc335f24806f18b785e3fd028b1940a76ec2` · product tree `0233be30d5bc3313d459da7dbe5bdfa5131e5aca`. An intermediate type check caught a misnamed moving offset. The corrected revision passed [TypeScript and isolated production build](stage-c-correction-i/build.log), [17 Gloss controls](stage-c-correction-i/native.tap) including R4 and [two targeted borrow controls](stage-c-correction-i/borrow.tap) for shared read-only and final authority behaviour. [One Chrome composition journey](stage-c-correction-i/browser.log) passed all three checkpoints including Commit, Undo, Redo, Save and reopen. The earlier 115 native passes and 23 overlapping Chrome checkpoints remain [historical](stage-c-construction-i.md).

~~~sh
node --experimental-transform-types --test test/gloss-composition.test.mjs
node --experimental-transform-types --test --test-name-pattern='different issuers, stale revision|last authority check covers' test/independent-graph.test.mjs
npm run check
npm run build:mutable
node --experimental-strip-types qualification/satellite-a/browser.mjs --composition
~~~

Corrected play uses `127.0.0.1:65188` with a private launch fragment, isolated build `/tmp/eri-correct-RvskTXUL/build` and disposable `satellite-a-sfy9uT/Cabinet`. Server 97545 serves the verified application hash. Open Native.ink, select “words”, create a Gloss, select part of a draft Text, Cancel, Keep editing and type. Port 63219 retains original C. All seven earlier listeners, protected refs and the canonical unstaged SQLite change were preserved.

Implementing agent assessment against the approved obligations finds two conformity corrections and no new normative decision. [DW-079](../../semantica/deferred.md#dw-079-native-draft-admission) remains open. Independent assessment, human play and Approval III remain due. Consolidation and reclamation require separate authority.

## Glossary

[Occurrence](../../ontology/glossary.md#term-occurrence) means one mounted view. [Text gaps](../../ontology/glossary.md#term-text-gap) count Unicode scalars in native Text. Browser selection offsets in this fixture count UTF-16 units.
