import { DrawerIcon } from './icon';
import { createEffect, createSignal, createUniqueId, onMount, onCleanup, Show, type JSX } from 'solid-js';
import { preferredHeight, savePreference, threadPreferences as prefs } from './preferences';
import type { DrawerInteraction } from './interaction';
import { SemanticThreadLayer } from './thread-layer';
import './view.css';

export function SemanticDrawer(props: {
  title: string; count: number; settingsKey: string; initialHeight?: number; scope: DrawerInteraction; class: string;
  close(): void; actions?: JSX.Element; settings?: JSX.Element; children: JSX.Element;
  onEntry?(root: HTMLElement, previous: EventTarget | null): void; focusControl?(button: HTMLButtonElement): void;
}) {
  const id = createUniqueId();
  const [height,setHeight] = createSignal(preferredHeight(props.settingsKey, props.initialHeight ?? 312));
  const [maximized, maximize] = createSignal(false), [notice,setNotice] = createSignal('');
  const [expanded, expand] = props.scope.expanded;
  const [root, setRoot] = createSignal<HTMLElement>();
  let content!: HTMLDivElement, menu!: HTMLDetailsElement;
  let start: { y: number; height: number; scale: number; max: number } | undefined;
  const limit = () => {
    const host = root()?.closest<HTMLElement>('.page-drawer-layer,.liminal-frame');
    return Math.max(90,(host?.clientHeight || window.innerHeight) - 110);
  };
  const resize = (value: number) => {
    expand(true); maximize(false); setHeight(Math.min(start?.max ?? limit(),Math.max(90,value)));
  };
  const save = () => savePreference(props.settingsKey + '.height', String(height()));
  onMount(() => {
    const host = root()!.closest<HTMLElement>('.page-drawer-panel,.liminal-frame')!;
    createEffect(() => host.style.setProperty('--semantic-extent', !expanded() ? '48px' : maximized() ? '100%' : height()+'px'));
    const outside = (e: PointerEvent) => { if (menu.open && !menu.contains(e.target as Node)) menu.open = false; };
    document.addEventListener('pointerdown', outside,true);
    onCleanup(() => { document.removeEventListener('pointerdown',outside,true); host.style.removeProperty('--semantic-extent'); expand(true); });
  });
  const fitContent = () => {
    expand(true);
    const notes = content.querySelector<HTMLElement>('.liminal-body');
    const scrollport = notes ?? content;
    const last = notes?.querySelector<HTMLElement>('.liminal-item:nth-last-child(2)') ?? content.lastElementChild;
    if (!last) return;
    const box = scrollport.getBoundingClientRect();
    const scale = box.height / scrollport.offsetHeight || 1;
    const extent = (last.getBoundingClientRect().bottom - box.top) / scale + scrollport.scrollTop;
    resize(Math.ceil(extent + (notes ? 78 : 54))); save();
  };
  const finish = () => { if (start) { start=undefined; save(); } };
  return <section ref={setRoot} class={'semantic-drawer ' + props.class} aria-label={props.title} data-collapsed={!expanded()}
    onPointerDown={e=>props.onEntry?.(e.currentTarget, document.activeElement)} onFocusIn={e=>props.onEntry?.(e.currentTarget,e.relatedTarget)}>
    <button type="button" class="semantic-resize" aria-label={'Adjust ' + props.title + ' height'} title="Drag to resize or double-click to fit"
      onPointerDown={e=>{
        if (e.button!==0) return;
        const el=root()!, r=el.getBoundingClientRect();
        start={y:e.clientY,height:el.offsetHeight,scale:r.height/el.offsetHeight || 1,max:limit()};
        e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault();
      }} onPointerMove={e=>{if(start) resize(start.height+(start.y-e.clientY)/start.scale);}}
      onPointerUp={finish} onLostPointerCapture={finish}
      onDblClick={fitContent}
      onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();resize(height()+(e.key==='ArrowUp'?24:-24));save();}}}/>
    <header class="semantic-header">
      <DrawerIcon/><h3>{props.title}</h3><span class="semantic-count">{props.count}</span>
      <div class="semantic-actions">{props.actions}
        <details ref={menu} class="semantic-settings" onKeyDown={e=>{if(e.key==='Escape' && menu.open){e.stopPropagation();menu.open=false;menu.querySelector('summary')!.focus();}}}>
          <summary title="Drawer settings" aria-label={props.title+' settings'}>⚙</summary>
          <div>{props.settings}
            <label>Height <input type="range" min="90" max={Math.max(height(),Math.min(900,window.innerHeight))} step="1" aria-label={'Resize '+props.title}
              value={height()} onInput={e=>resize(e.currentTarget.valueAsNumber)} onChange={save}/></label>
            <label><input type="checkbox" checked={prefs.threads.get()} onChange={e=>prefs.threads.set(e.currentTarget.checked)}/>Semantic threads</label>
            <label><input type="checkbox" checked={prefs.highlights.get()} onChange={e=>prefs.highlights.set(e.currentTarget.checked)}/>Highlight counterparts</label>
            <details class="semantic-thread-settings"><summary>Thread preferences</summary><div>
              <label>Hover delay (ms) <input type="number" min="0" max="1000" step="50" value={prefs.delay()} onChange={e=>prefs.setDelay(e.currentTarget.valueAsNumber)}/></label>
              <label><input type="checkbox" checked={prefs.indicators.get()} onChange={e=>prefs.indicators.set(e.currentTarget.checked)}/>Off-screen indicators</label>
              <label><input type="checkbox" checked={prefs.animate.get()} onChange={e=>prefs.animate.set(e.currentTarget.checked)}/>Animate connections</label>
            </div></details>
            <button type="button" onClick={()=>{maximize(v=>!v);expand(true);menu.open=false;}}>{maximized()?'Restore height':'Maximise drawer'}</button>
          </div>
        </details>
        <button ref={el=>props.focusControl?.(el)} type="button" aria-controls={id} aria-expanded={expanded()} aria-label={(expanded()?'Collapse ':'Expand ')+props.title} onClick={()=>expand(v=>!v)}>{expanded()?'⌄':'⌃'}</button>
        <button type="button" aria-label={'Close '+props.title} onClick={props.close}>×</button>
      </div>
    </header>
    <div ref={content} id={id} class="semantic-content" hidden={!expanded()}>{props.children}</div>
    <Show when={notice()}><small class="semantic-direction" role="status">{notice()}</small></Show>
    <Show when={root()}>{el=><SemanticThreadLayer scope={props.scope} shell={el()} notice={setNotice}/>}</Show>
  </section>;
}
