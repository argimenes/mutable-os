/**
 * Register the workspace command and opaque iframe occurrence for desktop Folio.
 * The managed window owns activation and close requests; the reader inside the iframe owns the native document and its dirty state.
 *
 * Glossary
 * [Opaque widget](../../metamorphosis/ontology/glossary.md#term-opaque-widget) — A mounted block whose internal input is handled by its own reader view.
 * [Cavern identity](../../metamorphosis/ontology/glossary.md#term-cavern-identity) — The identifier that scopes managed asset references and the active vault session.
 * [Occurrence](../../metamorphosis/ontology/glossary.md#term-occurrence) — One mounted presentation of content that can also appear in another place.
 */
import { onCleanup, onMount } from 'solid-js';
import type { CodexFeature } from '../feature-api';
import type { ReactiveEditor } from '../reactive-editor/editor';
import { openDesktopWindow } from './desktop-applications';
import { useManagedWindowOwner } from '../rendering/window-manager';
import './folio.css';
/**
 * Register the application block and workspace-only launch command under the feature scope.
 * Mounted reader frames route focus and cancelable close requests through the window lifecycle.
 */
export function createFolioFeature(editor: ReactiveEditor): CodexFeature {
  return {
    id: 'folio',
    activate(scope) {
      /** Mount an opaque iframe occurrence. Its managed window receives focus activation from inside the frame and asks the reader to veto closing unsaved work. Unmount releases the mount, document listeners and guard. */
      const Reader = (props: {
        /** Mounted block occurrence key used to register the iframe with this editor. */
        nodeKey: string;
      }) => {
        const owner = useManagedWindowOwner();
        let readerFrame!: HTMLIFrameElement;
        let activeReaderDocument: Document | null = null;
        const activateOwningWindow = () => {
          if (owner && owner.manager.registry.activeWindowId !== owner.windowId) {
            owner.manager.lifecycle.activate(owner.windowId, false);
          }
        };
        /**
         * Detach capture listeners from the previous iframe document before binding the current one.
         * Passing null releases listeners during unmount.
         */
        function bindReaderDocument(doc: Document | null) {
          activeReaderDocument?.removeEventListener('pointerdown', activateOwningWindow, true);
          activeReaderDocument?.removeEventListener('focusin', activateOwningWindow, true);
          activeReaderDocument = doc;
          activeReaderDocument?.addEventListener('pointerdown', activateOwningWindow, true);
          activeReaderDocument?.addEventListener('focusin', activateOwningWindow, true);
        }
        onMount(() => {
          onCleanup(
            editor.mounts.register(props.nodeKey, {
              /** Mounted iframe owned by this block occurrence. */
              root: readerFrame,
              /** The host transfers keyboard focus to this frame before its inner reader receives input. */
              focusElement: readerFrame,
              /** Keep editing gestures inside the nested browsing context. */
              inputPolicy: 'opaque-widget',
              /** Activate browser focus without opening another reader occurrence. */
              focus: () => readerFrame.focus(),
            }),
          );
          if (owner) {
            onCleanup(
              // dispatchEvent returns false when the reader prevents closure. A missing document has no guard.
              owner.manager.lifecycle.guard(
                owner.windowId,
                () =>
                  readerFrame.contentDocument?.dispatchEvent(
                    new Event('folio-request-close', {
                      cancelable: true,
                    }),
                  ) ?? true,
              ),
            );
          }
          onCleanup(() => bindReaderDocument(null));
        });
        return (
          <iframe
            class="folio-window-reader"
            ref={readerFrame}
            title="Folio reader"
            src="/folio/"
            onLoad={() => bindReaderDocument(readerFrame.contentDocument)}
          />
        );
      };
      scope.own(
        editor.registry.register(
          {
            type: 'folio-application-block',
            capabilities: ['opaque-widget'],
            view: Reader,
          },
          scope.owner,
        ),
      );
      scope.own(
        editor.commandRegistry.register(
          {
            id: 'folio.open',
            label: 'Open Folio',
            canExecute: ({ targetKey }) => editor.node(targetKey)?.viewType === 'workspace-block',
            execute: ({ targetKey }) =>
              openDesktopWindow(
                editor,
                editor.node(targetKey)!.viewId,
                {
                  id: 'folio',
                  name: 'Folio',
                },
                {
                  type: 'folio-application-block',
                },
                {
                  w: Math.min(1120, Math.max(280, window.innerWidth - 32)),
                  h: Math.min(760, Math.max(240, window.innerHeight - 112)),
                },
              ),
          },
          scope.owner,
        ),
      );
    },
  };
}
