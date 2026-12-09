# Independent Mutable II Desktop qualification

Chrome exercised the shipped application, its loopback transport and two disposable Cabinets on Darwin arm64. The first Cabinet held the converted Michelangelo letter. A byte-for-byte copy of the legacy Landucci specimen supplied the external selection. The browser changed Documents only through the visible controls, keyboard input and native selection. Separate Node filesystem reads checked the persistence results.

## Workflows

| User action | Independent observation |
| --- | --- |
| Open an unrecognised source | The protected-source dialog explained refusal. No Document tab opened, and the file retained its original bytes. |
| Edit Michelangelo and invoke Save | Typing updated the visible text and the dirty tab immediately. The file remained byte-identical. Chrome recorded zero filesystem transport requests during the edit. The close prompt respected **Keep editing**. Undo and Redo restored the expected text, then Control-S installed the edited file. |
| Open a second Flint Window | Editing the second occurrence updated the first. Closing the second left the first editable and able to save the shared content. |
| Inspect entity mentions | LER displayed entity groups, narrowed them by the user's filter and selected the exact quoted passage. A subsequent local edit preserved the existing group control's DOM identity. |
| Navigate the Minimap | It represented all 12 text Blocks. Clicking the first row reached the beginning. Clicking the last reached scroll position 1,523 CSS pixels in the 2,221-pixel source with a 698-pixel viewport. The mapped indicator followed the scroll during the coordinator's paint phase. |
| Invoke Scry with Control-K | Literal search and entity lookup returned results. Arrow keys and Enter selected a result, and Escape returned focus to the source occurrence. |
| Administer a Cardex entity | Create, alias search, soft delete and restore all worked. Scry found the restored alias. Attempting to attach the new session-only entity to a scholarly Document produced the expected refusal. |
| Adopt an edited external diary | An existing destination refused the copy and left the working text available. A fresh destination contained the new native Document and its typed prefix. The external source remained byte-identical. |
| Move and resize Flint | Pointer gestures moved the window 27 pixels right and 13 down and reduced its width and height by 41 and 30 pixels. |
| Restore and switch Cabinets | A fresh server and fresh browser context reopened both native tabs. Edited text and window bounds survived. The second Cabinet had no Document tabs. Reopening the first restored its own Workspace. |

The run recorded ten named journeys and no uncaught page exceptions. [Raw browser assertions](independent-desktop-result.json) · [Restarted Desktop](independent-desktop-restart.png)

## Findings corrected during qualification

**Workspace persistence after Adoption.** Two Documents in one Flint pane initially received the same Workspace Window z-order. First replacement of an existing destination correctly refused. When the next attempt used a fresh filename, its subsequent Workspace persistence failed with `Duplicate identity or order: 19`. The corrected app retains separate route ordering and pane placement. The independent recheck verified the destination's edited bytes and reopened both tabs in a fresh process.

**Document order in the Minimap.** An early run navigated LER to a later paragraph, then clicked the final Minimap row. The source returned to its first paragraph. Establishing reading order from the mounted Document after presentation fixed the reversed addresses. The corrected control checks top and bottom positions against the source extent and then waits for the coordinated marker paint. [Earlier visual observation](independent-desktop-earlier-map.png)

## Reproduction and scope

Run both commands from the checkout root with the Chrysalis and Atlas Viewer dependencies installed and the Chrome stable channel available.

```sh
npm --prefix metamorphosis/chrysalis-i run build:mutable
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/emergence-ib/independent-desktop.mjs
```

The program starts its own server on loopback with `MUTABLE_PORT=0`, launches real Chrome through Playwright, inspects saved files independently and terminates its disposable servers and browser sessions. It uses launch-selected files and directories. Finder's picker, native clipboard integration, hardware assistive technologies and physical-device input remain outside this independent run. These tests exercise a headless rendering environment and make no user-visible latency claim. [Executable browser control](../../../chrysalis-i/qualification/emergence-ib/independent-desktop.mjs)

## Glossary

- [Cabinet](../../../ontology/glossary.md#concept-cabinet) is the ordinary filesystem directory containing its own `.mutable` system area.
- [Adoption](../../../ontology/glossary.md#concept-adoption) publishes the working Document as a verified Cabinet copy.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) is one mounted presentation with its own selection, focus and release.
- [Viewport](../../../ontology/glossary.md#term-viewport) is the visible part of the mounted source. This report measures its scroll origin from the top of that source in CSS pixels.
