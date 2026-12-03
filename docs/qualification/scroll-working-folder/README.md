# Scroll material acquisition correction

Add to Space opens the configured working folder, **imported** on the tested Mac. Its sidebar button returns there in one click. The last successfully browsed folder is available separately, with its parent navigation restored after relaunch.

**Original failure.** Documents, Desktop and Downloads all called `showDirectoryPicker`. macOS consequently disabled regular files before Scroll could apply any file-type or permission checks. Those shortcuts now call the multi-file picker. Choose folder retains the directory chooser. Standalone Scroll had also explicitly omitted the configured folder, and the desktop browser labelled the root “Current folder”.

| Desktop check | Observed result |
| --- | --- |
| Open Add while the Cavern index was pending | The live desktop listed `imported` directly. Selecting `Draft of Keats.ink` opened the native Document on the canvas. [Working folder](01-working-folder.png) · [Opened Document](02-native-document.png) |
| Navigate and select across folders | Entered `documents/michelangelo-letters`, went up and back, selected a letter and a root-level Document, and dragged both onto the canvas. Reopening Add showed the default. The last-folder shortcut also worked after reload. [Subfolder selection](03-subfolder-selection.png) |
| Open standalone Scroll without semantic services | A second server read the same configured folder with no active Cavern or index. The standalone Space displayed three linked native originals. [Standalone Space](04-standalone.png) |
| Use the Documents shortcut | The real macOS file chooser opened in Documents and displayed regular files. macOS accessibility automation was unavailable, so the final system Open click was not verified. A separate desktop drop placed an existing native file from outside the working folder. [System chooser](05-macos-file-chooser.png) |

The three Vault sources retained their paths, SHA-256 hashes, inodes, sizes and modification times. The working folder retained the same directory entries. No Space was saved during the run. [Recorded results](results.json)
