# Physical focus and presentation lifetime

**AS-IS qualification.** Chrome 158.0.8127.108 passed 44 of 44 browser assertions against the corrected working tree. The same driver, independently authored participants, browser and expected observations passed 19 of 44 against control `ff88a8e52f5118e42f35bd4cb6ba79c024a85fc3`. The control failed the separately isolated case in which a physically focused, startup-mounted Window closes. That failure also reproduced without the late-mount readiness defect. [Control observations](evidence/focus-control.json) · [Candidate observations](evidence/focus-candidate.json)

## What the participants observed

| Operation | Control observation | Candidate observation |
| --- | --- | --- |
| Start headlessly, then mount a Window | The writer owned a live Document lease and accepted addressed commands. The late Window remained inert. The host attributed input to the writer while Chrome typed into its peer. | The same writer acquired and kept its lease. Both its first Window and its replacement became ready. Chrome focused the requested component and typed into the writer. |
| Relinquish a physically focused Window | Chrome left the Window. The host retained its former input owner. | The host relinquished input. The writer executed a command through its original target and read the same lease during the headless interval. |
| Ask an unavailable surface to focus | Chrome kept keyboard focus on the peer after a request to a disabled or hidden component, or an inert, hidden or detached pane. The host sent the next gesture to the reader. | Host ownership matched Chrome in all six unavailable-target cases, including a detached preferred component. The next keypress reached the observed physical owner. |
| Close and reuse an instance ID | Some control observations of the replacement were obscured by its inert Window. | Stale notifications, provider handles and title-bar close requests left newer surfaces operational. Explicit Application closure called the provider disposer once, closed its original lease and expired its command target. The replacement acquired its own live lease. |
| Transfer between components, Applications and browser tabs | Native tab departure and return already worked in the control. | Moving between the writer’s components preserved its independently selected contextual source. Leaving the Desktop and switching to another tab relinquished input. Returning to Chrome’s remembered component restored the matching keyboard target. |

The reentrant cases redirected native focus into another Application, relinquished the requesting Window during acquisition, or closed its Application during acquisition. The corrected host agreed with the final native owner in all three. A first candidate accepted a dispatched `focusout` while Chrome still focused the peer. The independent driver caught the mismatch. The production adapter now accepts trusted browser notifications, and the final candidate passed both counterfeit focus-event cases. The witness also restored activation and source while the requested physical input was disabled. [Browser driver](../../chrysalis-i/qualification/authority-completion/focus-browser.mjs) · [Independent participants](../../chrysalis-i/qualification/authority-completion/focus-participants.mjs)

## Authority and bounded work

The driver reads native ownership from `document.hasFocus()` and the pane containing `document.activeElement`. It reads the canonical owner independently from `host.snapshot()`. It sends real keyboard input and records the actual command recipient. For unavailable-target tests it clears the contextual fallback before sending the gesture. For top-level tab transitions it disables Playwright’s focus emulation on both tabs and waits for the browser’s own focus observation to change. The seeded resource uses the public resource service, resolver and lease. The Cabinet transport advertises an empty selection list.

The host retains command arbitration and scopes incoming reports to the current presentation of the live generation. The browser adapter performs the DOM observation. This allocation preserves the Atlas distinction between activation, native focus and mounting. An Application may continue accepting addressed commands while headless. A host explicitly configured without any presentation adapter can direct input logically. These checks use independently registered participants and the real package exports. [Application sovereignty](../../constitution/application-sovereignty.md) · [Desktop Atlas](../../atlas/macroarchitecture/desktop.md) · [Input Atlas](../../atlas/macroarchitecture/input.md)

A separate presenter withholds focus confirmation until instructed, exposing any host that grants ownership on request alone. Node v22.12.0 passed two of three protocol tests on the control and all three on the candidate. With one or 100 live Windows, each trial charged one focus request to the target adapter, two calls to that target command’s availability predicate and one handler invocation. No unrelated predicate or handler ran. These counters cover host request dispatch and command routing. Native layout and Window stacking have different costs. [Protocol and bounded-work tests](../../chrysalis-i/test/authority-completion-focus.test.mjs) · [Control TAP](evidence/focus-presenter-control.tap) · [Candidate TAP](evidence/focus-presenter-candidate.tap)

## Reproduction and limits

From `metamorphosis/chrysalis-i`, run:

```sh
node qualification/authority-completion/focus-browser.mjs
node --experimental-strip-types --test test/authority-completion-focus.test.mjs
```

Set `MUTABLE_AUTHORITY_PACKAGE` to an absolute path to a frozen Chrysalis package to run the same drivers against another revision. Browser output includes every assertion, the independently observed values and the Chrome version. A failed assertion sets a nonzero exit code. The browser run covers installed desktop Chrome on macOS with Playwright’s headless launcher. Other browser engines, native OS application switching and accessibility technology were outside this witness.

The source review checked the mounting and retirement call sites, the input adapter’s failure paths and the command recipients. The fixtures document the lifetime of original generations, saved targets and stale presentation handles where they are retained. The physical-focus change adds no dependency on Document serialization, persistence or layout measurement to keyboard routing. [Activation policy](../../chrysalis-i/desktop/activation.mts) · [Host mounting and retirement](../../chrysalis-i/desktop/host.mts) · [Browser Window adapter](../../chrysalis-i/mutable/windows.mjs)

## Glossary

- [Window](../../ontology/glossary.md#term-window-pane) — One optional mounted presentation of an Application.
- [Application](../../ontology/glossary.md#concept-application) — An independently admitted participant. Its generation lasts until that admission retires.
- [Lease](../../ontology/glossary.md#term-lease) — Revocable access to a resident Document which can span successive presentations.
- [Input scope](../../ontology/glossary.md#term-input-scope) — Eligible bindings offered for a physical keyboard action.
