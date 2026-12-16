# Palette I · Contextual controls and independent presentation

**TO-BE for Human Approval II.** Human Approval I authorises this design on accepted main `25a2292debb4552f42603e040c2991d48c290c84`. The proposal starts with the stock Flint Context Menu and a disposable independent-host witness. Ovid's delivery sequence now leaves its motion and arrangement design until the Architect has used the in-menu Palette. [Commission](commission.smp) · [Source inventory and present journey](as-is.md)

## What the author would use

Select a range in one editable Flint TextBlock and right-click inside it or press Shift+F10. A **Palette** button appears where Formatting was shown. Click it or use the Context Menu's existing keyboard opening to reveal two rows. **Formatting** contains Bold, Italic and Underline. **Alignment** contains Left, Center and Right and acts on the containing TextBlock. These rows move from the selected-text root menu into the Palette. The existing toolbar still offers direct formatting. A successful operation dismisses the contextual menu as it does today. Back or Escape returns from the child to the Palette opener, and a fresh invocation takes a fresh capture. A bare caret adds no Palette button. The existing URL, Entity, existing-note, Grid, Tabs, Save As and discovered routes remain where their current eligibility puts them. CARDex retains its own Inspect record option. No operation is added to the writers. [Current affordances](as-is.md#controls-and-disposition) · [Current menu key routing](../../chrysalis-i/mutable/providers/context-menu.mts#L179)

![Annotated Palette I proposal. Flint's selected-text Context Menu opens a child with the existing two control rows. A qualification-only panel hosts the same rows at the same captured source.](palette-interaction.svg)

The left panel shows one additional disclosure using the existing Classic child menu, with the existing constrained-width Back behaviour. The right panel shows the entire six-control Palette mounted once in a plain labelled witness panel owned by a fixture. It shares the Classic paper, borders, focus treatment and current control names. The witness is a local inline surface with its own close control. The actual stock screen used to trace the proposed changes is preserved separately. [Stock screenshot](baseline-context-menu.png) · [Classic assets](../../chrysalis-i/extensions/typography/classic.mts) · [Existing menu and embedded styling](../../chrysalis-i/mutable/style.css#L690)

## Meaning and decision

| Status | Finding or decision |
| --- | --- |
| Established | The toolbar and menu share formatting definitions and the same typed mutation handler. The toolbar takes its own fresh selection, and each path wires the controls separately. Alignment performs a registered Block Property edit from the menu. The generic Context Menu has a reusable child opener, label renderer and input frames, with action and draft wiring private to the menu. [Observed paths](as-is.md#walkthrough-of-the-mounted-path) |
| Authorised | Deliver a working Context Menu Palette and prove independent hosting using the same definitions, operation binding and eligible source. Presentation, command authority and authored content have their existing independent owners. The product detachment interaction is reserved. [Approved meaning](commission.smp#PaletteMeaning) |
| Proposed | Give this Palette the Flint-local ID `ink/text-palette` and retain the existing row and leaf IDs. Wrap it in the existing child-menu entry. Share the six action bindings and minimal action mounting across menu and witness. The witness supplies its own mounted destination, display scope and focus policy. Keep rich drafts with the current menu owners. |
| Consequential decision | Approve the extra disclosure for Formatting and Alignment and the scope of those six controls. URL and Entity remain visible in References, and note and structural drafts retain their existing contexts. The attached commission names those operations to preserve. Independent rich forms or a Palette at a bare caret would need a separately justified interaction decision. |

The observed reuse of the Bold definition and the source guard have independent support in the stock run and source. They establish a reusable operation with an exact source. They do not entail that a host can derive write authority from its DOM location or the currently focused editor. A counterexample is an independent panel beside Text B that still holds the admitted capture from Text A. A still-eligible A can receive the action. A retired, hidden or revised A must refuse, even when B uses the same local Block ID. Physical adjacency and a logical control ID cannot confer B's authority. This distinguishes the approved presentation independence from target following. [Invocation source guard](../../chrysalis-i/application/invocation.mts#L31) · [Authoritative meaning](../../semantica/revisions/context-menu-i.xml#ContextMenuInvocationIdentity) · [Semantic Non-Entailment](../../constitution/principles.md#semantic-non-entailment)

| Design option | Cost and consequence |
| --- | --- |
| Add a child entry and use the current toolbar as the witness | Small menu edit, but the toolbar follows the current editor at click time and has no Alignment. It would only re-demonstrate definition reuse, leaving exact independent invocation unproved. |
| **Recommended.** Bind a Flint-local Palette to the explicit capture, share the existing action mounting at the presenter seam, and use the existing child menu for the stock route | One new reveal, one local binding factory and a small reuse of the action mounting seam. Both consumers see the same ordered groups and control contract. Native text and registered writers stay in place. Keyboard routing and placement remain owned by each presenter. |
| Share the entire menu surface or generalise all controls and forms into a new host framework | A reused popover still makes the witness a Context Menu. Generalising forms brings draft focus, provider retirement and future arrangement questions into this slice without a present need. |

## Ownership, algorithm and bounds

| Resident data | Owner, trigger and release |
| --- | --- |
| Palette, row and leaf definitions | Flint provider module. Stable IDs, existing labels, ordering and glyphs. No lease, live state or DOM in a definition. Future Ovid hosts can reuse the definition and ask their approved caller for an eligible capture. |
| Bound actions for one invocation | Flint occurrence adapter. Retains the owner-qualified Block reference, directed scalar range, lease epoch/revision and source lifetime already captured. On reveal it samples three existing exact mark queries and one Block-local property read for alignment. It builds two rows of three action values with no registry discovery. The capture belongs to the source occurrence. Each presenter supplies its own lifetime at activation and releases its actions with that mount. |
| Host occurrence and controls | The menu frame or witness owns its own nodes, local AbortController and focus callback. Both use the same binding and paint/activation machinery with host-appropriate keyboard semantics. No host receives a writer or a second target input. An optional registration signal remains part of a registered action's lifetime. The proposed six direct actions have typed owner checks and no synthetic command registration. |
| Authored state | The Document lease admits the Standoff or Block Property change under its existing grant. Text content, edit history, dirty state and manual Save/reopen use their normal paths. Palette arrangement and pending input have no serialized representation. |

```text
Offer the Palette button for one eligible captured Flint selection.
    Put the existing child opener in the contextual item list.
    When revealed, require the original source occurrence, owner and version.
    Bind the fixed Formatting and Alignment definitions to that capture.
    Deliver those bound groups to the requesting mount.

Mount the bound groups in the menu frame or the disposable inline witness.
    Use the current control painter and share action binding at its existing seam.
    Give the host its normal focus, close and status handling.
    At activation, check host/source lifetime and the original occurrence's
    eligibility, lease epoch and revision. Check a registration signal when supplied.
    Invoke the existing semantic or Block Property action with the original arguments.
    On acceptance, retire this presentation. On refusal, surface the reason
    without choosing another target. On close, abort only this mount's work.
```

The Flint adapter supplies an eligibility check against its original mounted source and tab layout. A retained hidden layout can still be connected, so DOM connectivity alone is insufficient. A scope that remains mounted across a programmatic tab change must refuse on reveal and activation. Escape, outside focus and source retirement keep their existing meanings. The menu retains its menuitem roles, Back and input frames. The inline witness uses labelled native buttons and pressed state with no menu-mode takeover. Each mount restores focus only when it owned focus and the source remains eligible. After an accepted mutation changes revision, use the existing simple-focus fallback instead of restoring outdated offsets.

Keep the factory beside Flint's existing contextual provider. The existing presenter delegates action-button painting and lifetime binding to the shared mount, and retains its child, draft and placement logic. The qualification fixture imports that same factory and mount through the local extension boundary. It never needs a stock UI switch or a browser-global test hook for mounting the witness.

| Caller moment | Real boundary and work |
| --- | --- |
| Text → Context Menu | `bindFlintContextMenu` captures an exact Text occurrence before focus moves. The TextBlock-local range is half-open in Unicode scalar gaps. `createContextMenu` composes the existing explicit and discovered controls once at open. It places the root using viewport CSS pixels. |
| Palette button → child or independent host | The existing `children` opener prepares the six actions on demand. The independent fixture instead calls the same factory through its eligible Flint source and mounts the resulting groups in its own region. Neither path reuses DOM from the other or asks a selected editor to supply a replacement target. |
| Activate → owner | The existing paint/binding seam forwards only the exact bound action with the mount lifetime. `toggleInkFormatting` or `lease.changeBlockProperty` reuses the Document's normal authority and native Undo. Any other Context Menu command still takes its existing `captureInvocation` or Application admission path. |
| Dismiss → next native edit or Save | The closing frame releases its listeners and actions and restores focus conditionally. Native Undo/Redo and manual Save use the same Document lease. A later open prepares fresh state. |

Keep the product button enabled in its eligible context under the normal Flint composition. The independent host exists only in qualification and ends with its fixture. There is no commissioned variability requiring a feature flag. Closed-menu typing adds no selection observer, action preparation, hidden mount, geometry read, discovery, serialization, file call or Cabinet scan. Opening at a selected range creates one opener and leaves the six Palette controls lazy. Reveal does work proportional to those controls and the affected Text's existing range-query results. Menu geometry remains one placement pass per opened layer. No new state survives the active presentation. Stable definitions plus fresh binding allow future placement, rehosting and target-policy decisions without repacking authored Documents. [Reuse Before Reinvention](../../constitution/principles.md#reuse-before-reinvention) · [Time Travelling Feature](../../constitution/conservation-and-temporal-opportunity.md#b21-time-travelling-feature)

## Proposed qualification budget

Use one disposable native Ink Document with two distinct TextBlocks. Reuse the existing stock Chrome launcher and Context Menu fixture. Two TextBlocks let the witness detect inadvertent focus-based retargeting. A second production Cabinet or large corpus adds no discriminating case.

1. **Stock menu.** Open the Palette over a selection by keyboard. Exercise child Escape and the existing focus contract, then use Bold. Confirm the peer Text is untouched. Use native Undo/Redo and manual Save, reopen once, and compare the exact Standoff and source Block. Confirm the normal reference and insertion entries remain reachable. The archived baseline supplies the missing-opener control.
2. **Independent presentation.** Mount the same Palette from one eligible source in an inline fixture region. Check the same two group IDs, all six leaf IDs and states. Activate Center after deliberately focusing elsewhere while the source remains eligible. Verify one Block Property history change on the original target and normal Undo. Then attempt a retained action after revision change or source retirement and verify refusal and no extra history or mutation. Close the witness and verify its listeners and local state retire without reclaiming outside focus. This case qualifies alignment authoring and the absence of retargeting in one journey.
3. **Preservation and bounded work.** Reuse the existing CARDex exact row and registration-replacement checks and the closed-menu typing interval. Count Palette preparations/mounts, menu discovery, popup geometry reads and registrations, unrelated CARDex row changes and `/file` requests. Require zero in the closed typing interval and one Palette preparation on deliberate reveal. Reuse temporary discovery instrumentation documented in the existing witness if needed. This is an operation count, with no latency or general performance claim. [Existing browser witness](../../chrysalis-i/qualification/context-menu-i/browser.mjs) · [Existing Node controls](../../chrysalis-i/test/context-menu-i.test.mjs) · [Prior bounded-work observation](../context-menu-i-construction/bounded-work.json)

Use existing Semantica obligations `ContextMenuComposition`, `InstrumentPresentationIndependence`, `ContextMenuInvocationIdentity`, `ContextMenuScopedLifetime` and `ClassicVisualVocabulary`. Preserve `ContextualDraftIndependence`. After approval, extend the existing `ContextMenu.Composition` witness to include the complete independent Palette under exact invocation and add a source anchor at the shared action mount if the current one no longer covers it. The first source-level review should trace capture, action admission, stale refusal and focus cleanup alongside the closed-menu work counter. The supplied requirements introduce no new Core or public SDK concept. [Context Menu obligations](../../semantica/revisions/context-menu-i.xml) · [Classic obligations](../../semantica/revisions/mutable-classic-i.xml) · [Legibility standard](../../constitution/human-legibility.md)

Approve the six-control in-menu disclosure, the shared local binding seam, the independent inline witness and this bounded plan together. The detachment gesture, floating/docking UI, pinning or caret following, layout persistence, Mustering Point and motion await the later use-informed Ovid decisions. Pivot I and Morphogenesis retain their existing roadmap positions. [Roadmap](../../specifications/metamorphic-interface/roadmap.md) · [Reservation](commission.smp#NoConstructionBeforeApproval)

## Glossary

- [Captured invocation](../../ontology/glossary.md#term-captured-invocation) — The exact source and selection for this hosting attempt.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — A mounted instance owned by one host.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — Work counted against the operation's actual dependencies and a defined fixture.
