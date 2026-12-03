import { onCleanup, onMount } from 'solid-js';
import { WorkspaceSession } from '../../application/workspace-session';
import { materializeLocalWorkspace } from '../../reactive-editor/workspace-manifest';
import { WorkspacePresentationView } from '../../application/workspace-presentation-view';
import type { ReactiveEditorConfiguration } from '../../configuration';
import '../../demo/workspace-demo.css';

export default function StandaloneScroll(props: { configuration: ReactiveEditorConfiguration }) {
  const session = new WorkspaceSession(
    materializeLocalWorkspace({ type: 'workspace-block', children: [] }),
    props.configuration,
  );
  onMount(() => {
    session.editor.installGateway(document);
    void session.editor.commandRegistry.execute('scrollspace.open', {
      targetKey: session.projection.state.rootKey,
      args: {},
    });
  });
  onCleanup(() => session.dispose());
  return (
    <main class="workspace-demo workspace-demo--canonical scroll-standalone" data-window-work-area>
      <WorkspacePresentationView session={session} />
    </main>
  );
}
