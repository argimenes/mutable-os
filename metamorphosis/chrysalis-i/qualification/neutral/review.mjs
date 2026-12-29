/** Loopback review of two disposable graphs. No Cabinet or file routes.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is one mounted view. */
import { openReview } from '../editor-root/review.mjs';
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,">
<title>Independent composition · Mutable</title><link rel="stylesheet" href="/style.css">
<style>
body{display:block;height:auto;overflow:auto;background:#f5f3ec;color:#243c35}
main{max-width:1120px;margin:4vh auto;padding:0 24px 48px}
h1,h2,h3{font-family:Georgia,serif;font-weight:400;margin:0}
h1{font-size:34px}h2{font-size:22px}h3{font-size:17px;color:#527267}
p{line-height:1.5} button,select{font:inherit;font-size:13px;padding:5px 8px;border:1px solid #c8d4ca;border-radius:4px;background:#fffefa;color:inherit}
button:disabled{opacity:.42}button:hover:enabled,button:focus-visible{background:#e8eee4}
header,nav,.tools{display:flex;gap:5px;align-items:center;flex-wrap:wrap}
header{justify-content:space-between;margin-bottom:12px}nav{margin-bottom:8px}
.grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px;align-items:start}
@media(max-width:800px){.grid{grid-template-columns:1fr}}
.panel{min-width:0;background:#fffefa;border:1px solid #d7dbd3;border-radius:9px;padding:16px;margin-bottom:15px}
.composite{border-left:2px solid #bdccc3;padding:4px 0 4px 12px;margin-top:8px}
.composite>h3{margin-bottom:8px}
[data-block]>section:not(.composite){margin:10px 0 12px;border-top:1px solid #e1e5de;padding-top:6px}
[data-block]>section:not(.composite)::before{content:attr(aria-label);color:#63786a}
[data-block]:has(>.composite)>section>h3{cursor:pointer}
[data-block]:has(>section>.passage)::before{content:attr(data-block);color:#63786a;font:13px system-ui}
.tools{margin:0 0 6px}.tools:empty,aside:not(:has(li)),output:empty{display:none}
.flow{min-height:38px;padding:6px;font:19px/1.4 Georgia,serif;white-space:pre-wrap;outline-offset:2px}
.flow:empty::before{content:'Type here';color:#87998c;pointer-events:none}
.passage{position:relative}article aside{font:13px system-ui}
#observer .flow:empty::before{content:'Empty Text'}#observer .flow{font-size:16px}
#notice{display:block;color:#923f23}#notice:empty{display:none}
::highlight(trial-red){background:#ffcec3}::highlight(trial-blue){background:#c9def7}
</style><body><main>
<h1>Independent composition</h1>
<p>Select a Block to insert beside a Text or inside a Container. Open a second view to share history.
These graphs have no Document binding. Reloading discards both.</p>
<div class="grid"><section class="panel"><header><h2>Composition</h2>
<div><button id="toggle">Close view</button> <button id="dispose">Dispose composition</button></div></header>
<div id="actions">
<nav><label>Block <select id="chosen"></select></label><button id="open">Open child view</button>
<button id="back">Undo</button><button id="next">Redo</button></nav>
<nav><button id="add">Insert Text</button><button id="nest">Insert Container</button>
<button id="earlier">Move earlier</button><button id="later">Move later</button><button id="remove">Remove</button></nav>
<nav><label>Destination <select id="destination"></select></label><button id="move">Move to Container</button></nav>
</div><output id="notice" role="status"></output><article id="primary"></article></section>
<div><section class="panel" hidden id="detail"><header><h2 id="caption">Child</h2><button id="close">Close child</button></header><article id="child"></article></section>
<section class="panel"><header><h2>Read-only observer</h2></header><article id="observer"></article></section>
<section class="panel"><header><h2>Separate graph</h2><button id="another">Insert Text</button></header>
<article id="control"></article></section></div></div>
</main><script type="module" src="/page.js"></script></body></html>`;

export function openCompositionReview() {
  return openReview(new URL('page.mjs', import.meta.url), html);
}
if (process.argv.includes('--play')) {
  const server = await openCompositionReview();
  console.log('Independent composition', server.url, 'PID', process.pid);
  process.once('SIGINT', () => server.close());
}
