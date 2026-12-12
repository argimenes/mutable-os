// Generated from Semantex. Edit the source and regenerate.
import { createSignal } from 'solid-js';
import { bindCabinetDirectory } from "./cabinet-directory";
import { FilterInput, InstrumentPanel, InstrumentToolbar } from "./components";
import { DirectoryResult } from "./directory-result";
import type { CabinetDirectoryController } from "./cabinet-directory";
import type { CabinetDirectoryDeclarations as DeclarationContext } from "./cabinet-directory";

export function createCabinetDirectoryReaderState() {
  const [state0, setState0] = createSignal<string>("");
  return { path: state0, setPath: setState0 };
}

export function bindCabinetDirectoryReaderReads(context: DeclarationContext) {
  const read0 = bindCabinetDirectory(context.ports.documentDirectory, context.controller.directoryIntent, context.signal);
  return { directory: read0 };
}

export function CabinetDirectoryReader(props: { controller: CabinetDirectoryController; local: ReturnType<typeof createCabinetDirectoryReaderState> & ReturnType<typeof bindCabinetDirectoryReaderReads> }) {
  const controller = props.controller;
  const local = props.local;
  return (
    <InstrumentPanel title={"Cabinet Directory"} status={controller.panelStatus}>
      <InstrumentToolbar>
        <FilterInput label={"Cabinet-relative directory"} value={local.path} onInput={controller.setPath} />
      </InstrumentToolbar>
      <DirectoryResult result={local.directory} />
    </InstrumentPanel>
  );
}
