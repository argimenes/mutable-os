/** Distinguish addressed Application operations from delegated physical gestures.
 * The existing command catalogue rechecks availability at entry. The gateway consults
 * only the focused scope and selected publisher, then shortcuts for that gesture.
 *
 * Glossary
 * [Command](../../ontology/glossary.md#term-command) — named operation on one admitted scope.
 */
import { commandRegistry } from '../application/commands.mts';
import { inputGateway } from '../application/input.ts';
import type { ApplicationCommand } from './contracts.mts';
interface InputPacket {
  /** Normalised physical shortcut from the shell. */
  gesture: string;
}
/** Allocate the shared command catalogue once, then one local command and gesture
 * index per resident. No unrelated resident is visited when a packet arrives. */
export function createCommandRouter(report: (error: unknown) => void) {
  const catalogue = commandRegistry(),
    gateway = inputGateway<InputPacket, string>();
  function scope() {
    const commands = catalogue.applicationScope(),
      gestures = new Map<string, string>();
    return {
      bind(command: ApplicationCommand) {
        if (command.gesture && gestures.has(command.gesture))
          throw Error('Duplicate scoped gesture');
        const release = commands.register(command.key, command);
        if (command.gesture) gestures.set(command.gesture, command.key);
        return () => {
          release();
          if (command.gesture) gestures.delete(command.gesture);
        };
      },
      execute: commands.execute,
      handle(gesture: string) {
        const key = gestures.get(gesture);
        if (!key || !commands.available(key)) return false;
        try {
          void Promise.resolve(commands.execute(key)).catch(report);
        } catch (error) {
          report(error);
        }
        return true;
      },
    };
  }
  return {
    scope,
    route(
      gesture: string,
      focused: ReturnType<typeof scope> | undefined,
      source: ReturnType<typeof scope> | undefined,
      shortcut: () => boolean,
    ) {
      return gateway.route({ gesture }, '', () =>
        focused?.handle(gesture) || (source !== focused && source?.handle(gesture)) || shortcut()
          ? 'consume'
          : 'delegate',
      );
    },
  };
}
