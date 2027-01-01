# DW-007 · Ghost Text Recovery I · Construction I

[Construction authority](construction.smp) · [Algorithmica](recovery.alg.md) · [GhostTextI](presentation.stx) · [Authorised checks](qualification.md)

| Boundary | Revision |
| --- | --- |
| Accepted integration and adverse baseline | `fe7693e4ea615c9640668785de6693a0e2a6bdf8` |
| Reviewed Design I | `e780d2f1499c9abc4286a80d2ad231c0009605ac` |
| Human Approval II, R1 and R2 before implementation | `9f04d3ea14b6f5e32cafa4988daaca17a86259aa` |
| Tested executable, group and driver | `e3584bfba49038aab6a6ad4e402af91d4a2af85c` |
| Production and Play app.js SHA-256 | `9928fce95e6af5e8c508f8320b741caeb9922ba75814c3dd8dcc643a2a57dc45` |

## Writer timeline

~~~algorithmica
1  Menu captures one active occurrence → directed scalar gaps at revision r
2  Ink validates the Text path, whole characters, local inventory and exact retained identity
3  One ticket → detached command → issuing lease → owner guard at r
4  Compare frozen image with provider reread, prepare only elected participants
     Unwrite → selected splice, lost styles, new F under new or existing G, styles and point
     Restore → one caret insertion, copied styles, derivation range
     Remove → deactivate F and remove any current point, preserve attributed copies
5  Check actual participants, final command grant and invocation lifetime
     refusal → release private staging, revision and Redo unchanged
6  Install once → one checkpoint and inverse → publish r+1 → restore live UI focus
7  Manual Save → ordinary file → independent Open, resolve origin by exact ID on demand
~~~

**A–B.** [Flint menu](../../chrysalis-i/mutable/providers/flint-context-menu.mts) supplies occurrence withdrawal and focus checks to [the controls](../../chrysalis-i/mutable/providers/flint-ghost.mts#L42). [Ink](../../chrysalis-i/extensions/ink-ghost.mts#L234) preserves directed input for the interaction and orders gaps for extraction. [Transfer](../../chrysalis-i/extensions/ink-ghost.mts#L62) admits complete local stock or foundation Bold/Italic in current rank order. The retained group remains a fixed role. [Its existing projection](../../chrysalis-i/extensions/ink-rich-views.mts#L135-L145) mounts the read-only entry with optional controls only in the authoring host.

**C–D.** [resolveForWrite](../../chrysalis-i/extensions/ink-ghost.mts#L153) separates immutable historical IDs from current attachment. [Remove preview](../../chrysalis-i/extensions/ink-ghost.mts#L365) holds one fragment and revision through confirmation. It checks local binding addresses. Existing structural and incoming descriptor checks still apply. [R1](construction.smp#R1) keeps a historical ID on the receiver. [R2](construction.smp#R2) permits a missing point and charges an existing point to its actual owner. No automatic reassociation. The old provider profile remains readable. No relocation or Adoption support for the new Ink range.

**E.** [Private handoff](../../chrysalis-i/core/retained-passage.ts) follows the issuer precedent in IMP-I-036 without using its first-installation witness. [Command dispatch](../../chrysalis-i/application/commands.mts) selects structure for Unwrite/Remove and edit for Restore. [Lease](../../chrysalis-i/application/lease.mts#L362) checks source participants and seed authority. [Graph](../../chrysalis-i/core/graph.ts#L669) passes the verified parent, child and role to [membership staging](../../chrysalis-i/core/structure.ts#L146). The copy route has no structural mutation. [DocumentWriter](../../chrysalis-i/core/document.ts#L975) compares actual removed text and loss identities. [StandoffCatalogue](../../chrysalis-i/core/standoff.ts#L632) merges outgoing membership and prospective arrivals before ordinary installation. Break at these two methods to distinguish nomination failure from installation. The writer retains its fail-closed interruption rule. History owns inactive members. Tickets expire on return and occurrence controls on withdrawal.

**Review scope.** Compared `e780d2f1..e3584bfb` and isolated product diff `9f04d3ea..e3584bfb` against [VincentGhostRetention](../../semantica/revisions/repertoire-recovery-ii-vincent-price.xml#VincentGhostRetention), [Standoff](../../semanticon/editor/standoff/behaviour.alg.md), [Flint](../../semanticon/applications/flint/presentation.stx) and the approved amendments. Realised obligation with changed policy for historical derivation and optional association. Preserved independent draft and Note/Gloss paths, IMP-I-034–036, native history, manual persistence and existing role declarations. No adoption disposition here. Source review checked the new command variants, typed effects, grant targets, membership and inverse order, declaration comments, local Glossaries, bounded reads and release paths. The graph passes one preparation closure over its existing owner and staging map. No extra positional parameters on the shared structural writer. No independently authored assessment of this build is claimed.

## Checks

**Before construction.** Run the [baseline harness](../../chrysalis-i/qualification/ghost-text/baseline.mjs) by feeding it to `node --experimental-strip-types --input-type=module` from the integration checkout’s `metamorphosis/chrysalis-i/qualification/contextual-note` directory. The first stdin invocation from the package root had the wrong relative import base. [Corrected run](evidence/baseline.log) reports absent registration, mixed-seed refusal and actual suffix result A instead of AC. No missing-command assertion counted as a behavioural failure.

**Node 22.12.0.** Ran exactly the [listed group and controls](qualification.md#c--nearest-controls-and-checks) from Chrysalis. The [native group](evidence/native.log) passed 3/3. [Earliest owner observer](evidence/owner.log) and [typed replacement](evidence/standoff.log) each passed 1/1, zero skips. An early type check identified union narrowing in command routing and optional removal text. After narrowing these paths [TypeScript](evidence/typescript.log) and [production build](evidence/build.log) exited zero.

| [Witness](../../chrysalis-i/test/ghost-text.test.mjs) | Observed |
| --- | --- |
| G1 | A🌱BC [1,3) → AC, exact 🌱B with Bold and Italic, one before point at 1. First observer saw one coherent revision. Undo/Redo compared inventory and checkpoint. Adjacent X left point at 1 with zero unrelated deliveries, whole Text reads, mark inventories and segment visits. |
| G2 | Copy in second Text, Remove despite attribution, resolution restored on Undo and unavailable on Redo. Existing group accepted a plain second fragment. Native removeProperty detached it. Restore and retirement succeeded with old-source edit denied and no new point. Manual Save and independent Open preserved ordered wire marks, IDs, relations and editable copies. |
| G3 | Crossing mark, staged source-edit denial and real sibling issuer refusal preserved inventory, revisions, dirty, history observations and publications. Real Redo succeeded. |

**Chrome 159.0.8154.113.** [Single journey](evidence/browser.log) using [the stock driver](../../chrysalis-i/qualification/ghost-text/browser.mjs). From Chrysalis use fresh directories and the URL printed by the temporary host.

~~~sh
node --experimental-strip-types qualification/ghost-text/browser.mjs seed "$cabinet"
node --experimental-strip-types --input-type=module -e 'import {openCabinetKnowledge} from "./host/cabinet-knowledge.mjs";openCabinetKnowledge(process.argv[1]).close()' "$cabinet"
MUTABLE_PORT=0 MUTABLE_SETTINGS_DIR="$settings" node --experimental-strip-types mutable/server.mjs --cabinet "$cabinet"
node --experimental-strip-types qualification/ghost-text/browser.mjs run "$cabinet" "$url"
~~~

The marker led to the exact retained entry. Unwrite returned focus to gap 10. The copy remained editable after confirmed removal. Undo restored inspection, Redo restored unavailable status. A second Unwrite reused the group. Checked surviving Bold and edited attribution in the saved file, reloaded, inspected both origin states and typed again. No driver retry. Native G2 covers detached actions. The UI checks immediate caret returns and replay outcomes without a separate guarantee about selection after every toolbar replay. Native writer history remains authoritative.

**Structural checks.** [Initial drift](evidence/pilot-before-refresh.log) was confined to source hashes and locator lines. Inspected changed sites, ran `python3 metamorphosis/semantica/generate_pilot.py` and `python3 metamorphosis/semantica/validate_pilot.py` from root. Only locations.xml regenerated. [3,264 references checked](evidence/pilot.log). Logs have outer whitespace trimmed.

**Limits.** Explicit actions may segment participating Text, examine local intervals, traverse current typed association headers and copy touched child arrays. Opening the chooser reads a short preview per child. No new typing subscription or Cabinet scan. The bounded witness covers one adjacent edit. No benchmark, cross-Document survey, broader annotation transfer, nested/multiple association authoring or portability inference. Prior Vincent, Note, Gloss and graph evidence retains its original scope.

## Unwrite toolbar follow-up

The Human Architect requested a direct link because macOS takes Shift+F10 for mute. Tested revision `7b326c2eac25368dd6dbe6fa49eeb4c9b9c91524` adds a labelled [Flint toolbar button](../../chrysalis-i/mutable/providers/flint.mts#L215-L251) beside formatting. The menu remains available. Both paths use the same Ink capture and writer. Pointer press keeps the directed selection. The click checks the active occurrence and native range through admission, then restores the caret at the lower scalar gap. No new typing listener, scan, grant or persistence effect.

The focused [driver](../../chrysalis-i/qualification/ghost-text/browser.mjs) used the seed and launch steps above with `toolbar` in place of `run`. The control was absent on the earlier production bundle. After a TypeScript guard correction, `npm run check`, `npm run build:mutable` and structural validation passed. [Chrome result](evidence/toolbar.log) covers the changed route through Undo/Redo. The original full journey remains pinned at `e3584bfb`. The temporary Toolbar listener stopped. The existing Play listener now serves the rebuilt app.js, verified SHA-256 `9ac4e59b889850893d5268dd1518b86091a2b5fcf41e402450c615a03ecab815`.

## Play and retirement

**Superseded.** The [refined specimen and retirement record](presentation-evidence.md#play) replace the following historical instructions.

Codex owns `/Users/iianneill/Documents/GitHub/mutable-ghost-i` on `review/ghost-text-recovery-i` for isolated review and one live disposable specimen. The integration checkout remains separate. Root, Chrysalis and atlas-viewer dependency links borrow speedy-ts-reactive. Protect the links’ targets, generated `dist/mutable` and `/tmp/ghost-i.YUebQ2JP` including Play, Play-settings and listener 35353 on loopback 60190. Journey listener 35216 stopped. No launch credential in Git. At authorised consolidation or explicit abandonment apply standing retirement checks. All Mutable data is ephemeral.

Open River.ink. Select “below the bridge” including its trailing space, then click **Unwrite** beside the formatting buttons. Invoke the menu at ◇ and inspect. At the end of Field notes choose Restore Ghost Text here… and Restore copy. Inspect origin inside the copy, remove the original at the retained entry, then inspect again and try Undo/Redo. Save manually.

## Glossary

A [Text gap](../../ontology/glossary.md#term-text-gap) counts scalars from one Text start at the captured revision. A [lease](../../ontology/glossary.md#term-lease) is one client’s authority. [Qualification](../../ontology/glossary.md#term-qualification) records the checks and their limits.
