import { keyboard, type CodexFeature } from '../../feature-api';
import { annotationCapabilities } from '../../application/annotation-capabilities';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { anchorAt, pivotSession, pivotSessions } from './model';

export function createPivotFeature(host: ReactiveEditor): CodexFeature {
  return {
    id: 'semantic-pivot',
    activate(scope) {
      const api = annotationCapabilities(host, scope);
      const session = pivotSession(api);
      pivotSessions.set(host, session);
      const caretAnchor = (key: string) => {
        const handle = host.mounts.get(key);
        if (handle?.inputPolicy !== 'standoff') return;
        const index = handle.captureInlineSelection?.()?.head ?? host.mounts.inlineSelection(key)?.head;
        return index === undefined ? undefined : anchorAt(host, key, index);
      };
      api.register.command({
        id: 'pivot.open',
        label: 'Unfold Pivot',
        canExecute: ({ targetKey }) => !!caretAnchor(targetKey),
        execute: ({ targetKey }) => {
          const a = caretAnchor(targetKey);
          if (a) session.open(a);
        },
      });
      api.register.binding({
        id: 'pivot.open',
        name: 'Unfold Pivot',
        description: 'Unfold semantic perspectives around the linked mention at the caret.',
        category: 'Entities',
        tags: ['semantic', 'mention'],
        scope: 'editor/standoff',
        defaults: [keyboard('p', 'Alt', 'Shift')],
        handler: (c) => c.run('pivot.open'),
      });
      scope.own(() => pivotSessions.delete(host));
    },
  };
}
