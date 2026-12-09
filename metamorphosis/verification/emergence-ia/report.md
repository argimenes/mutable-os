# Emergence I-A · Cabinet and Media Integration

Two historical Documents now open as editable native Chrysalis files. The review copies include the original, the unedited conversion, the result of a real browser edit and Save, and screenshots from both renderers. Independent checks matched all 407 Property identities, ranks, values, metadata and expected scalar anchors. [Michelangelo](specimens/michelangelo/report.json) · [Landucci](specimens/landucci/report.json) · [Independent review](evidence/independent-review.md)

| Witness | Ordered Text Blocks | Unicode scalars | Ranges | Points | Inspect |
|---|---:|---:|---:|---:|---|
| Michelangelo, January 1524 | 12 | 6,232 | 252 | 3 | [Original](specimens/michelangelo/source.ink) · [Native](specimens/michelangelo/converted.ink) · [Edited](specimens/michelangelo/edited.ink) · [Flint](specimens/michelangelo/flint.png) · [Chrysalis](specimens/michelangelo/chrysalis.png) |
| Landucci, 30 November 1515 | 199 | 12,625 | 141 | 11 | [Original](specimens/landucci/source.ink) · [Native](specimens/landucci/converted.ink) · [Edited](specimens/landucci/edited.ink) · [Flint](specimens/landucci/flint.png) · [Chrysalis](specimens/landucci/chrysalis.png) |

The host, converter and independent providers live under `metamorphosis/chrysalis-i`. The accepted baseline is `7cae1cfaa3cae6321c864c901323783101290e35`. The phase flag `CHRYSALIS_EMERGENCE_IA_ENABLED=0` disables construction of the new Cabinet host. The original Desktop remains available. [Roadmap](../../specifications/chrysalis-i/roadmap.md) · [Census and priorities](census.md) · [Legacy serialization](serialization.md) · [Qualification and readiness](qualification.md)

The ZIP contains the current Metamorphosis source tree, Atlas source, the legacy reader files cited in the investigation, the seven specimen packets and the raw qualification evidence. Each archived source and evidence entry has a SHA-256 in `REVIEW-SHA256.txt`. The ZIP was reopened and each entry compared with the working tree.

## Cabinet lifecycle and identity

A Cabinet is an ordinary directory containing a direct `.mutable` system directory. Creation uses an exclusive directory name. An existing ordinary folder needs explicit consent to initialise. Enumeration visits one chosen directory and hides the system directory. The new marker starts empty. Current system entries are short-lived Adoption receipts and staging files. Authored Documents and assets live in ordinary user directories. The feature exposes a trusted Node host and a CLI. Its external picker capability has no HTTP route. [Host entry](../../chrysalis-i/host/cabinet.mjs) · [Directory and selection capabilities](../../chrysalis-i/host/cabinet-files.mjs)

| Identity | Owner and lifetime |
|---|---|
| Active Cabinet | The host captures the canonical root, device/inode and marker identity. Switching changes the active destination for future requests. Closing the selection releases that current destination. |
| File binding | A validated relative name belongs to one rooted resolver. Existing paths resolve to their canonical spelling. Separate Cabinets can each hold the same relative name and authored IDs. A second filename for the same live semantic owner in one resolver is refused until the first releases. |
| Semantic owner and Block | Persistent IDs travel with the authored bytes. Copying a Cabinet creates another filesystem identity. Moving it preserves the directory identity on the same volume. Release old leases before rebinding a moved root or restored marker. Old captures check directory identity again at use. |
| Occurrence | Each open gets its own revocable lease and presentation lifetime. Multiple opens of one native binding in the host share a writer, revision and history. Separate host processes coordinate ordinary file changes through storage generations. |
| External selection | A trusted local picker or the CLI chooses one regular file. A live token resolves only in its issuing host and can be released. External drafts of the same canonical path and digest share an in-memory writer. Source replacement refuses a conflicting simultaneous selection. |

The nearest Cabinet boundary owns nested files. A parent may list the child directory, while the child must be opened to bind writes underneath it. The host rejects traversal, private system names, reserved file names, indirect member paths and hard-linked writable destinations. The trusted picker canonicalises the selected parent, opens a direct regular file, checks its identity during read and captures its bytes. These checks assume a trusted local account and filesystem. Directory sync and hard-link publication were exercised on macOS. Cross-platform filesystem implementations need their own native run.

## Adoption and failure boundaries

1. `selectFile` and `openMedia` return binary bytes, a protected source with a diagnostic, a Cabinet member or an external working lease. A normal Save on an external working lease refuses. The user may edit that working copy before choosing a Cabinet.
2. `adopt(media,key,grants)` reserves a destination and freezes draft mutations for the transfer. It captures the current resident wire image, including unsaved changes. Each relative dependency must have an explicitly matching selection from beside the source. Unsupported address schemes, traversal and unqualified provider payloads refuse relocation. HTTP(S) locators remain authored strings. The operation never fetches them.
3. The host prepares a private journal and asset bytes. An atomic rename publishes the receipt before any final name appears. Each ordinary asset name is created exclusively, flushed and compared by digest. The existing resolver and file binding perform the Document's conditional create and manual Save. In-flight Adoption prevents switching the initiating host. Previously accepted ordinary Saves continue on their original Cabinet binding across a switch.
4. Only verified Document and dependency bytes release the destination for normal opening. On success the caller receives a new writable lease. Other occurrences still point at the original working draft and retain their history. The caller can explicitly close that draft after inspecting the adopted copy. The adopted Document starts its own session history.
5. A failure before Document publication removes only the operation's own installed asset links, identified by inode. Pre-existing files survive collisions. A complete matching destination can be verified after an uncertain acknowledgement. An ambiguous result retains a receipt, blocks normal acquisition of that name and requires explicit recovery or inspection. A pre-manifest interruption can be rolled back since publication has yet to begin. The public recovery command refuses a live publisher. Receipt recovery is local to the original directory.

`adoptBinary` copies a separately selected binary by exclusive installation and verifies its digest. A crash can leave a private `copy-*` staging directory. Its public destination is complete or absent. Empty ordinary asset parent directories may survive failed Adoption. A missing Document destination parent must be chosen or created explicitly. Selected file bytes are held in memory, so large streaming media remains future work. [Adoption implementation](../../chrysalis-i/host/cabinet-adoption.mjs) · [Dependency discovery](../../chrysalis-i/media/asset-references.mjs) · [Fault and lifecycle tests](../../chrysalis-i/test/emergence-media.test.mjs)

## Running the converter

From the repository root, the following commands create a new Cabinet, inspect a real historical file and convert it under a chosen unused name. Choose a writable destination for `cabinet`. Commands never rename the original collections.

```sh
pkg=metamorphosis/chrysalis-i
cabinet="$PWD/Renaissance Review"
letter="$PWD/vaults/imported/documents/michelangelo-letters/1524-01-[dede44d6].ink"
diary="$PWD/vaults/imported/documents/luca-landucci_diary/1515-11-30-[6b33649b].ink"
npm --prefix "$pkg" run media -- create "$cabinet"
npm --prefix "$pkg" run media -- inspect "$letter"
npm --prefix "$pkg" run media -- convert "$cabinet" "Letter.ink" "$letter"
npm --prefix "$pkg" run media -- batch "$cabinet" "$letter" "$diary"
npm --prefix "$pkg" run media -- list "$cabinet"
```

Use `initialise DIR --consent` to select an existing ordinary directory. Use `convert CABINET KEY SOURCE ASSET...` when a source has relative dependencies. Batch assigns each source basename a `.chrysalis.ink` suffix, reports each failure and continues. Use `copy-binary CABINET KEY FILE` for a selected standalone asset. `receipts CABINET` lists interrupted transfers and `recover CABINET RECEIPT` reconciles their verified bytes. Commands return a failing exit code on refusal. [CLI](../../chrysalis-i/media/cli.mjs)

## Extension costs

The twelve witnessed annotation types required independent SDK registrations. Two add independent bold and italic run renderers. The image Block adds independent membership, data validation and a caption/locator view. Its external bytes require explicit selection. No provider changed an SDK contract or the authoritative core. The host needed one reusable resolver capability, `captureForAdoption(key)`, to export unsaved resident bytes without acknowledging Save. It is only available on the host-owned resolver. The converter also reuses the existing lossless JSON spelling check. No Document typing or geometry path changed. [Provider registrations](../../chrysalis-i/media/legacy-providers.mjs) · [Resolver](../../chrysalis-i/application/resolver.mts) · [Converter](../../chrysalis-i/media/convert.mjs)

## Glossary

- [Cabinet](../../ontology/glossary.md#concept-cabinet) — the ordinary filesystem directory that owns a writable binding.
- [Adoption](../../ontology/glossary.md#concept-adoption) — a verified copy or conversion under Cabinet stewardship.
- [Lease](../../ontology/glossary.md#term-lease) — revocable access to a resident writer for one client.
