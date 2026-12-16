# Flint Viewport Scroll I · Qualification

Executable and browser witnesses were pinned to `4d437f707a867576494dd815cfb1177c1c779965` on `review/flint-viewport-scroll-i`. The stock run used Chrome 159.0.8154.59 and Node 22.12.0. Its bundle SHA-256 was `6cb1dffc5ecf5fb474535a9f236562afeff89f89eb7622b2136609237398873b`. The isolated stock build redirected only the asset output directory. Test input came from Playwright's native Chrome wheel and keyboard paths. The unchanged Michelangelo specimen had SHA-256 `3f28838a0957c037a473acb3f52a6bd63aee4fc293633b902a60b3dd667f11fd`. [Walkthrough](implementation.md) · [Stock trace](candidate-stock.json)

| Approved scenario | Observed result |
| --- | --- |
| Stock Flint and the disposable Michelangelo letter | Ten downward wheel events advanced the reading position by 655 CSS pixels. The caret stayed at UTF-16 offset 1 in Block 4. Ten Arrow Down presses from the last visible line moved the caret from offset 503 to 1468 inside the same TextBlock, with 388 CSS pixels of native scroll advance. Both sequences had 0 CSS pixels of backwards movement among common visible wrappers and settled without a later snap. The copy's Document bytes matched the original. The physical Mac trackpad witness remains pending. |
| Heterogeneous fixture with disjoint input demand | Fifteen downward wheel events and fifteen return events opened and closed an interior spacer after the pinned p4. The exact wrapper had zero DOM moves, remained attached and kept its native focus and caret. Downward visual reversal was 0 CSS pixels. Peak settled mounting was 14 against a fixture bound of 17, including one disjoint pin. Ten last-visible-line Arrow Down presses advanced from UTF-16 offset 225 to 785 in the exact native Text node. The caret and reading position settled with no late change. |
| Idle preceding height change | p3 grew from 43.1875 to 124.1875 CSS pixels. The exact p4 edge was initially −18.25 and moved to +62.75 CSS pixels with native scrollTop still at 269. The candidate added 81 CSS pixels of scroll, returning the same edge to −18.25. Later samples kept both that edge and scrollTop 350. |

The baseline overlay added the initial heterogeneous wheel witness to the approved investigation revision `d25070de650b7df8bf648cb79b46203869ac176c` before changing the runtime. It failed on 60 direct-child mutation records involving the retained p4 wrapper and loss of the exact native caret. This is distinct from the original stock causal trace, which captured the focused native move and its counterfactual. [Overlay result](baseline-overlay.txt) · [Investigation](investigation.md) · [Viewport observations](candidate-viewport.txt)

## Preservation checks

- Viewport I passed the existing comparison of 64 and 128 logical Blocks. Both had 10 mounted initially, then 15 hoists and 10 retirements on the tested wheel movement, with zero wrapper moves. The navigation witness preserved reverse selection, native edit/Undo, the focus pin and the offscreen edit. The mounted Standoff and Echo retired and returned with current source content and unchanged receiving state. [Viewport log](candidate-viewport.txt)
- Split View I exercised shared authorship, pane-local selection and scroll, independent occurrence retirement and the surviving pane. Both panes had independent mounting and scroll outcomes, and the browser reported no errors. [Split View log](candidate-split.txt)
- The prior Viewport I selection of 17 focused Node regressions passed. The Chrysalis TypeScript check, root TypeScript check, isolated stock build, Semantica generation check and Semantica validation passed. [Focused TAP](candidate-focused.tap)
- The mechanism and measurements cover this Chrome run, the selected documents and the approved input and idle sequences. The witness does not measure physical momentum, OS-level IME composition or perceived typing latency. [Deferred physical witness](../../semantica/deferred.md#dw-039-flint-trackpad-witness)

To repeat the automated browser checks at the candidate revision:

```sh
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/viewport-i/browser.mjs
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/split-view-i/browser.mjs
node --experimental-strip-types metamorphosis/chrysalis-i/qualification/viewport-i/scroll-investigation.mjs --qualify
```

## Disposable Mac trackpad check

From the existing repository root with dependencies installed, run the candidate in an isolated worktree with its own build and settings directory. The demo seeds a disposable Cabinet from the bundled specimens. The port is allocated automatically.

```sh
flint_review_root="$(pwd -P)"
flint_review_dir="$(mktemp -d)"
git worktree add --detach "$flint_review_dir/candidate" 4d437f707a867576494dd815cfb1177c1c779965
ln -s "$flint_review_root/node_modules" "$flint_review_dir/candidate/node_modules"
ln -s "$flint_review_root/metamorphosis/chrysalis-i/node_modules" "$flint_review_dir/candidate/metamorphosis/chrysalis-i/node_modules"
MUTABLE_PORT=0 MUTABLE_SETTINGS_DIR="$flint_review_dir/settings" \
  npm --prefix "$flint_review_dir/candidate/metamorphosis/chrysalis-i" run demo:mutable
```

In the isolated rehearsal, the normal demo bundle and the repeated stock qualification used matching bytes from that worktree, SHA-256 `4365ca6c958516a55c553ab08c50eb0cbca79b88a12878440f5033d66de49c12`. The disposable server served the Desktop with the copied letter available.

1. Open the full printed URL in Chrome and open **Michelangelo letter.ink** in the demo Cabinet.
2. Put the caret in the long paragraph. Use a downward two-finger trackpad gesture and let momentum finish after lifting. Watch the text until it settles.
3. Return near the starting position. Put the caret on the last visible line of the same paragraph, with more lines below, and press Arrow Down repeatedly. Watch the caret and reading line until they settle.
4. Record whether either sequence snaps backwards. If it does, record the reading line and whether the fingers were still moving or had lifted. Stop the demo with Control-C.

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — An observation and its executable, input, procedure and limitations.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — The exact mounted Block wrapper and its registered view.
- [Viewport](../../ontology/glossary.md#term-viewport) — The visible rectangle measured in pane-relative CSS pixels.
- [UTF-16 unit](../../ontology/glossary.md#term-utf16-unit) — Browser caret offset measured from the beginning of the active Text or TextBlock as specified.
