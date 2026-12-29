/** Loopback-only disposable presentation. The server has three static assets,
 * no Cabinet routes and no write operations.
 * Glossary. [Block](../../../ontology/glossary.md#concept-block) names the admitted individual. */
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { once } from 'node:events';

const sections = ['first', 'second']
  .map(
    (id, i) => `
<section id="${id}" aria-label="Text ${i + 1}">
  <header><h2>Text ${i + 1}</h2><small></small><nav></nav></header>
  <article></article>
</section>`,
  )
  .join('');
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,"><title>Independent Text · Mutable</title>
<link rel="stylesheet" href="/style.css">
<style>
body{display:block;height:auto}
main{max-width:880px;margin:5vh auto;padding:0 22px 40px}
h1,h2{font-family:Georgia,serif;font-weight:400;color:var(--ink)}
h1{font-size:36px;margin:0 0 8px}
p,small{color:var(--focus)}
main>section{margin-top:24px;background:var(--paper);border:1px solid var(--line);border-radius:8px}
header{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:12px 18px;border-bottom:1px solid var(--rule)}
h2{font-size:21px;margin:0}
nav{margin-left:auto}
button:hover,button:focus-visible{background:var(--control-hover)}
.tools{padding:8px 14px;display:flex;flex-wrap:wrap;gap:3px}
.tools:empty,aside:not(:has(li)),output:empty{display:none}
.passage{position:relative;margin:0 18px 14px}
.flow{font-size:21px;min-height:96px;padding:12px 8px;outline-offset:3px}
.flow:focus{outline:1px solid var(--focus)}
aside,output{padding:12px 18px;font-size:13px}
aside ul{padding:0;list-style:none}
aside li{display:flex;align-items:center;gap:12px}
aside h3{margin:0;font-size:13px}
::highlight(trial-red){background:#ffcec3}
::highlight(trial-blue){background:#c9def7}
</style>
<body><main><h1>Independent Text</h1>
<p>No Document binding. Each Text has its own history. Close a view to keep your words. Dispose or reload to discard them.</p>
${sections}</main><script type="module" src="/page.js"></script></body></html>`;

/** Bundle the actual registered Text presenter in memory for this isolated
 * journey. The caller owns the returned server until test or play exit. */
export async function openReview(entry = new URL('page.mjs', import.meta.url), markup = html) {
  const bundle = await build({
    entryPoints: [fileURLToPath(entry)],
    format: 'esm',
    platform: 'browser',
    bundle: true,
    write: false,
  });
  const css = await readFile(new URL('../../mutable/style.css', import.meta.url));
  const files = new Map([
    ['/', ['text/html', markup]],
    ['/page.js', ['text/javascript', bundle.outputFiles[0].contents]],
    ['/style.css', ['text/css', css]],
  ]);
  const server = createServer((req, res) => {
    const entry = files.get(req.url.split('?')[0]);
    if (!entry || req.method !== 'GET') return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': entry[0] + '; charset=utf-8', 'cache-control': 'no-store' });
    res.end(entry[1]);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { url: 'http://127.0.0.1:' + server.address().port + '/', close: () => server.close() };
}
