/** Independent SDK consumer. A collator counts sheets while checking a physical edition.
 * Each instance owns its tally and can run at a workbench or in a headless session.
 * Its only persisted data is the versioned count. No source Document participates.
 *
 * Glossary
 * [Definition](../../../ontology/glossary.md#term-definition) — the independently registered starter for this tool.
 * [Window](../../../ontology/glossary.md#term-window-pane) — optional presentation showing one collator's current count.
 */
import type { ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';

export const tallyDefinitionKey = 'collation/sheet-tally@1';
export const tallyCommandKey = 'collation/count-sheet@1';
export const tallyGesture = 'Mod+Shift+y';

/** Restore a count of whole sheets from an earlier explicit Workspace capture.
 * Unknown versions and impossible counts reject this instance's start. The owner
 * can reinstall a compatible version without losing the original saved payload. */
function readCollatedSheets(state: unknown): number {
  if (state === undefined || state === null) return 0;
  if (
    typeof state !== 'object' ||
    !('version' in state) ||
    state.version !== 1 ||
    !('sheets' in state) ||
    typeof state.sheets !== 'number' ||
    !Number.isSafeInteger(state.sheets) ||
    state.sheets < 0
  ) {
    throw Error('Unrecognised saved collation tally');
  }
  return state.sheets;
}

/** Return a provider ready for registration on any Desktop. Windowed instances
 * display the count in their host-provided presentation. Headless instances
 * accept precisely the same commands and persist the same instance-owned state. */
export function createCollationTally(windowed = true): ApplicationDefinition {
  return {
    key: tallyDefinitionKey,
    title: 'Collation tally',
    start(context, input) {
      let sheets = readCollatedSheets(input.state);
      let display: HTMLOutputElement | undefined;
      if (windowed) {
        const pane = context.window();
        display = pane.body.ownerDocument.createElement('output');
        display.setAttribute('aria-label', 'Sheets collated');
        display.value = String(sheets);
        pane.body.append(display);
      }
      context.bind({
        key: tallyCommandKey,
        gesture: tallyGesture,
        run() {
          if (sheets === Number.MAX_SAFE_INTEGER) throw Error('Sheet count at its maximum');
          sheets += 1;
          if (display) display.value = String(sheets);
        },
      });
      return { capture: () => ({ version: 1, sheets }) };
    },
  };
}
