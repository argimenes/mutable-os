# Architecture Atlas Viewer

A local, read-only browser for the Metamorphosis architecture corpus. It reads the Markdown and Mermaid files in `metamorphosis/` and resolves citations into the surrounding checkout, including the optional `codex.netcore-master/` archive.

## Run locally

On macOS, double-click `launch-atlas.command` in the repository root. You can also run it from a terminal:

```sh
./launch-atlas.command
```

The launcher opens the local Atlas in your browser and reuses a viewer already listening on the chosen port. A fresh start requires Node.js 22.12 or later and installs the viewer’s dependencies on first use. Keep the server terminal open and press Control-C there to stop it. [Open the local Atlas](http://127.0.0.1:4317)

Fonts, scripts, the search index and diagram rendering are local during use. `PORT` changes the listening port. `ATLAS_REPO` selects a different checkout containing a `metamorphosis/` directory when starting a server. `ATLAS_VIEWER_ENABLED=0` disables the viewer. The package has its own dependency lock and build.

## Review an architectural decision

1. Open a phase report from **Overview**, or press **Command-K / Control-K** to search titles, paths and body text. Each opened document gets a tab.
2. Hover or focus an internal reference for an excerpt. Choose **Open beside**, or press **Alt-Enter** on a focused reference, for a second reading pane. Drag the divider or focus it and use the arrow keys. The top-right pane control can also open a second view of the current document. Narrow screens stack the panes.
3. Follow a source anchor to inspect code. Academic catalogue entries with a line or range open at that location. Use **Go to line** or select a line number for a shareable local address. Source contents reflect the current files on disk. The catalogue records the revision or digest used in the original investigation.
4. Use **Entity hierarchy** to follow parents, constituents, named runtime relationships and witnesses. **Relationship graph** shows document citations and offers a document-focus selector, draggable nodes, zoom and fit. The overview map groups documents by collection and samples cross-collection citations.
5. Open **Specification maturity**, select a status, and follow a domain to the underlying evidence. The coverage cells come from the Markdown matrix. The constituent ledger supplies the later phase-specific qualifications.
6. Pin a document to the **Reading board**. Arrange and resize its card or use the keyboard arrows on its move handle. Read two pinned documents in separate panes.

A source citation can include a one-based inclusive line range. Opening the link beside the current document keeps the citing passage visible while the source pane highlights those lines.

The browser remembers tabs, reading positions, splits, board cards and graph arrangements in local storage for this address. Use **Reload Atlas from disk** at the foot of the sidebar after editing source Markdown. If referenced code or the academic archive is absent, the source pane identifies the missing file.

## Try the Chrysalis reference prototypes

Open the Chrysalis I review in the reader and select **Open the two interactive text prototypes**. A separate local tab runs the existing compact Document and lightweight Cell models on disposable fixtures. Try replacing text, closing an occurrence, undoing, and inspecting inclusive range endpoints. The prototype entry is built with the viewer and remains usable on a custom port. The example uses the earlier Mutable semantics. [Chrysalis review](../metamorphosis/specifications/chrysalis-i/README.md)

## Authoring and verification

Existing Markdown headings, explicit anchors, relative links, tables and Mermaid fences supply the navigation and diagrams. Optional YAML front matter is displayed as metadata. Hierarchy and maturity views interpret the existing passport and matrix conventions. Their source documents remain accessible when those conventions change. The viewer creates its search index in memory and writes no architectural records.

```sh
npm test
npm run test:browser
```

Run these commands in the `atlas-viewer` directory. To investigate a missing source, check the link in the citing Markdown first. The catalogue stores its repository-relative target, and the server checks that target against the citation allowlist and the file on disk before returning text. A failed preview and a failed source pane use the same inspection endpoint.

The browser check uses an installed Google Chrome, a temporary local server and a fresh browser profile. It exercises the real Atlas corpus, including a line-linked Academic Codex citation. The catalogue tests run against temporary Markdown fixtures.

## Glossary

- [Catalogue](../metamorphosis/ontology/glossary.md#term-catalogue) — A read-only projection of the Markdown documents in the selected checkout, including their headings, links and collections.
- [Cited source](../metamorphosis/ontology/glossary.md#term-cited-source) — A repository path linked by a catalogue document, inspected through the local source API.
- [Pane](../metamorphosis/ontology/glossary.md#term-atlas-pane) — One independently selected and scrolled set of tabs in the Atlas browser.
- [Board card](../metamorphosis/ontology/glossary.md#term-board-card) — A pinned document identified by its repository path, positioned in integer grid cells.
