import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allowed, catalogueReader } from './catalogue.mjs';

if (process.env.ATLAS_VIEWER_ENABLED === '0') {
  console.log('Architecture Atlas is disabled by ATLAS_VIEWER_ENABLED.');
  process.exit(0);
}
const app = path.dirname(fileURLToPath(import.meta.url));
const repo = await fs.realpath(process.env.ATLAS_REPO || path.join(app, '..'));
const atlas = path.join(repo, 'metamorphosis');
const readCatalogue = catalogueReader(repo, atlas);
const textFile =
  /\.(?:md|txt|cs|cshtml|[cm]?[jt]sx?|jsonl?|sql|xml|ya?ml|toml|css|html|py|ps1|sh|bat|razor|sln|csproj)$/i;
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};
function reject(status, message) {
  throw Object.assign(new Error(message), { status });
}
async function inspect(id) {
  if (!allowed(id)) reject(403, 'Outside the source catalogue.');
  const { sources } = await readCatalogue();
  if (!sources.has(id) && !sources.has(path.posix.dirname(id)))
    reject(403, 'This file has no source reference in the Atlas.');
  const target = await fs.realpath(path.join(repo, id));
  if (path.relative(repo, target).split(path.sep).join('/') !== id)
    reject(
      403,
      'Source references must resolve directly inside the workspace.'
    );
  const stat = await fs.stat(target);
  if (stat.isDirectory() && sources.has(id)) {
    const entries = (await fs.readdir(target, { withFileTypes: true })).filter(
      (e) => e.isFile() && allowed(e.name) && textFile.test(e.name)
    );
    return { id, files: entries.map((e) => id + '/' + e.name).sort() };
  }
  if (!stat.isFile() || !textFile.test(id))
    reject(415, 'This reference is not a supported text source.');
  if (stat.size > 5_000_000)
    reject(413, 'This source exceeds the 5 MB inspection limit.');
  return { id, text: await fs.readFile(target, 'utf8') };
}
const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD')
      reject(405, 'Read-only viewer.');
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || ''))
      reject(403, 'Local requests only.');
    const url = new URL(req.url, 'http://localhost');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
    );
    if (url.pathname.startsWith('/api/')) {
      let body;
      if (url.pathname === '/api/atlas')
        body = { docs: (await readCatalogue()).docs };
      else if (url.pathname === '/api/source') {
        body = await inspect(url.searchParams.get('file'));
        if (body.text !== undefined && url.searchParams.has('previewLine')) {
          const line = Math.max(
            1,
            Number.parseInt(url.searchParams.get('previewLine'), 10) || 1
          );
          body.text = body.text
            .split(/\r?\n/)
            .slice(Math.max(0, line - 2), line + 4)
            .join('\n')
            .slice(0, 4000);
        }
      } else reject(404, 'Endpoint unavailable.');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(req.method === 'HEAD' ? undefined : JSON.stringify(body));
      return;
    }
    const asset = decodeURIComponent(url.pathname.slice(1)) || 'index.html';
    if (!allowed(asset)) reject(404, 'Asset unavailable.');
    const data = await fs.readFile(path.join(app, 'dist', asset));
    res.setHeader(
      'Content-Type',
      mime[path.extname(asset)] || 'application/octet-stream'
    );
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (error) {
    res.statusCode = error.status || (error.code === 'ENOENT' ? 404 : 500);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: error.status
          ? error.message
          : error.code === 'ENOENT'
            ? 'File unavailable in this checkout.'
            : 'Unable to read this resource.',
      })
    );
    if (res.statusCode === 500) console.error(error);
  }
});
server.on('error', (e) => {
  console.error(e.message);
  process.exitCode = 1;
});
server.listen(Number(process.env.PORT || 4317), '127.0.0.1', () =>
  console.log('Architecture Atlas · http://127.0.0.1:' + server.address().port)
);
