/** Adapt one registered Text view to its issued native Echo. Source coordinate
 * and Standoff reads use the exact native editor's indices. Only the available
 * Echo repertoire can author. The normal view mount owns browser resources.
 *
 * Glossary
 * [Echo](../../ontology/glossary.md#term-echo) — Revocable dependent delivery from the authored Text.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — Independently mounted Text and selection.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Offset between scalars from the Originator's start.
 */
import type { ResidentEcho } from '../application/public.mts';
import type { Editor } from '../sdk.ts';

/** Supply the ordinary registered view with live source reads and scoped input.
 * The view wraps this port in its own mount lifetime. Every write crosses native
 * Echo admission, independently of the rendered control's enabled state. */
/* <site id="edition.scope-native-echo-input" contributes="assertion:MountedResidentTextEcho assertion:ResidentEchoWriterAuthority"/> */
export function createResidentEchoEditor(native: Editor, echo: ResidentEcho): Editor {
  if (native.target.owner !== echo.originator.owner || native.target.id !== echo.originator.id)
    throw Error('The editor does not address this Echo Originator');

  const dispatch: Editor['dispatch'] = (command, revision, origin) => {
    if (command.kind === 'replace') return echo.dispatch(command, revision, origin);
    if (command.kind === 'annotate') {
      const { start, end, type } = command;
      return echo.dispatch({ kind: 'createProperty', type, value: true, anchor: { kind: 'range', start, end } }, revision);
    }
    throw Error('This Text Echo supports replacement and local mark creation');
  };

  // Inherit the immutable read/index methods and their native lease guards.
  // The occurrence view wraps subscriptions and strips every other native write.
  return Object.freeze(Object.create(native, {
    revision: { get: () => echo.revision },
    read: { value: () => echo.read() },
    subscribe: { value: echo.subscribe },
    dispatch: { value: dispatch },
  }) as Editor);
}
