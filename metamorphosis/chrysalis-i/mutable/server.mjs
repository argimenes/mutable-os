/** Serve the Mutable II local application with an exclusive live browser session.
 * The loopback origin and unguessable launch credential restrict filesystem grants
 * to the launched Desktop. Accepted operations retain their original root through shutdown.
 *
 * Glossary
 * [Session token](../../ontology/glossary.md#term-session-token) — credential scoped to a live browser session.
 */
import http from 'node:http';
import path from 'node:path';
import { homedir } from 'node:os';
import * as fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { localFolder } from '../host/folder.mjs';
import { presets } from './background-sources.mjs';
import { createProfileMedia } from '../host/profile-media.mjs';
import { createLocalIdentity } from '../host/local-identity.mjs';
import { createDesktopFileService } from './cabinet-service.mjs';
if (process.env.CHRYSALIS_EMERGENCE_IB_ENABLED === '0')
  throw Error('Mutable II disabled. Use npm run start:i2 for the previous Desktop.');
// Only these six exact URLs join the static GET table. No caller-provided path is resolved.
const backgroundFiles = new Map(presets.flatMap(({path,thumbnail}) => [[path,path.slice(1)],[thumbnail,thumbnail.slice(1)]]));
const dir = fileURLToPath(new URL('../dist/mutable/', import.meta.url)),
  launch = randomUUID();
const choices = [];
for (let i = 2; i < process.argv.length; i += 2) {
  const kind = { '--cabinet': 'cabinet', '--folder': 'folder', '--external': 'external' }[
    process.argv[i]
  ];
  if (!kind || !process.argv[i + 1])
    throw Error('Expected --cabinet DIR, --folder DIR or --external FILE');
  choices.push({ kind, location: process.argv[i + 1] });
}
let sessionStream;
let identity;
const settingsDirectory = process.env.MUTABLE_SETTINGS_DIR ?? path.join(homedir(), '.config', 'mutable');
const files = createDesktopFileService(choices, notice => {
  if (!sessionStream || sessionStream.destroyed) return;
  if (sessionStream.writableLength > 65536) sessionStream.destroy();
  else sessionStream.write(JSON.stringify(notice) + '\n');
});
// Discard private selected bytes after the final accepted request for a disconnected session.
function retireSessionGrants() {
  if (!session && !operations) files.releaseSession();
}
let session,
  operations = 0;
const server = http.createServer(async (req, res) => {
  const json = (code, data) => {
    res.writeHead(code, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  try {
    const host = '127.0.0.1:' + server.address().port;
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== 'http://' + host)
    )
      return json(403, 'Local Desktop only');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // Direct media and picked blobs are passive destinations only. The
    // Desktop's own scripts and connections still belong to its local origin.
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' http: https: blob:; media-src 'self' http: https: blob:; frame-src https:; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    );
    if (req.method === 'GET' && req.url.startsWith('/profile-background/')) {
      if (await identity?.deliverBackground(req,res)) return;
      return json(404,'Background unavailable');
    }
    const asset = backgroundFiles.get(req.url) ?? {
      '/': 'index.html',
      '/app.js': 'app.js',
      '/folio-pdf.js': 'folio-pdf.js',
      '/folio-worker.js': 'folio-worker.js',
      '/style.css': 'style.css',
      '/flint.png': 'flint.png',
      '/cardex.png': 'cardex.png',
      '/browse.png': 'browse.png',
      '/search.png': 'search.png',
    }[req.url];
    if (req.method === 'GET' && typeof asset === 'string') {
      const data = await fs.readFile(path.join(dir, asset));
      res.writeHead(200, {
        'Content-Type': {
          html: 'text/html',
          js: 'text/javascript',
          css: 'text/css',
          png: 'image/png',
          jpg: 'image/jpeg',
          mp4: 'video/mp4',
          json: 'application/json',
        }[asset.split('.').pop()],
      });
      return res.end(data);
    }
    if (req.method !== 'POST' || req.headers['x-launch'] !== launch)
      return json(403, 'Open the launch URL printed by the host');
    if (req.url === '/session') {
      if (session || operations) return json(409, 'Another Desktop is still connected');
      const id = randomUUID();
      session = id;
      res.on('close', () => {
        if (session === id) {
          session = undefined;
          sessionStream = undefined;
          identity?.close();
          identity = undefined;
          files.retireKnowledge();
          retireSessionGrants();
        }
      });
      try {
        const opening = await createLocalIdentity(await localFolder(settingsDirectory), createProfileMedia(settingsDirectory));
        if (session !== id) { opening.close(); return; }
        identity = opening;
      } catch (error) {
        if (session !== id) return;
        session = undefined;
        throw error;
      }
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      sessionStream = res;
      res.write(id + '\n');
      return;
    }
    // Raw File bodies stay outside the JSON request buffer. The current
    // session and Profile interval must both admit the request.
    if (req.url === '/profile-background' && session && identity && req.headers['x-session'] === session) {
      operations++;
      try {
        const h = req.headers;
        const choice = await identity.stageBackground({
          profileId:h['x-profile'], expectedParticipation:h['x-participation'],
          requestId:h['x-request'], size:Number(h['content-length']),
          value:decodeURIComponent(h['x-name']), kind:h['x-kind'], fit:h['x-fit'],
        }, req);
        return json(200,choice);
      } finally {
        operations--;
        retireSessionGrants();
      }
    }
    if (req.url !== '/file' || !session || req.headers['x-session'] !== session)
      return json(403, 'Expired session');
    const chunks = [];
    let size = 0;
    for await (const b of req) {
      size += b.length;
      if (size > 64 * 1024 * 1024)
        throw Object.assign(Error('Local request exceeds 64 MiB'), { code: 'request-too-large' });
      chunks.push(b);
    }
    if (req.headers['x-session'] !== session) return json(403, 'Expired session');
    operations++;
    try {
      const admittedSession = session;
      const body = JSON.parse(Buffer.concat(chunks));
      /* <site id="desktop.check-current-session" contributes="assertion:VerticalArchitecturalRealisationTrace"/> */
      const checkSession = () => {
        if (session !== admittedSession)
          throw Object.assign(Error('Desktop session retired'), { code: 'unavailable' });
        // Deferred derivation, Adoption and explicit discovery rebuild are cancellable
        // before their commitment boundaries. An admitted ordinary Save can finish.
        if (['adopt', 'folio-import', 'folio-publish', 'save-as', 'rebuild-transclusion-index', 'knowledge-saved-linked-text'].includes(body.op) && res.destroyed)
          throw Object.assign(Error('Cabinet request retired'), { code: 'unavailable' });
      };
      const result = typeof body.op === 'string' && body.op.startsWith('identity-')
        ? await identity.request(body)
        : await files(body, checkSession, identity);
      json(200, result);
    } finally {
      operations--;
      retireSessionGrants();
    }
  } catch (e) {
    json(e.code === 'conflict' ? 409 : 400, { error: e.message, code: e.code });
  }
});
server.listen(Number(process.env.MUTABLE_PORT ?? 4322), '127.0.0.1', () =>
  console.log('Mutable II · http://127.0.0.1:' + server.address().port + '/#' + launch),
);
