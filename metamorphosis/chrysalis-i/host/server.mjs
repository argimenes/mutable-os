import http from 'node:http';
import net from 'node:net';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { homedir } from 'node:os';
import { readFile, realpath } from 'node:fs/promises';
import { localFolder } from './folder.mjs';
import { fileKey } from '../application/storage.mjs';
if (process.env.CHRYSALIS_I2_ENABLED === '0') {
  console.log('Chrysalis I2 is disabled.');
  process.exit(0);
}
const directory = path.resolve(process.argv[2] || path.join(homedir(), 'Documents', 'Chrysalis'));
const workspace = fileKey(process.env.CHRYSALIS_WORKSPACE || 'workspace.ink');
const folder = await localFolder(directory);
// The kernel releases this per-folder listener even after an unclean process exit.
const folderHash = createHash('sha256')
  .update(await realpath(directory))
  .digest()
  .readUInt32BE();
const guard = net.createServer((socket) => socket.end());
await new Promise((resolve, reject) => {
  guard.once('error', () => reject(Error('Local writer reservation unavailable for this folder')));
  guard.listen(20000 + (folderHash % 18000), '127.0.0.1', resolve);
});
let desktopToken,
  writes = 0;
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/desktop.js', ['desktop.js', 'text/javascript']],
  ['/desktop.css', ['desktop.css', 'text/css']],
]);
const server = http.createServer(async (req, res) => {
  function json(status, value) {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(value));
  }
  try {
    const host = '127.0.0.1:' + server.address().port;
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== 'http://' + host)
    )
      return json(403, { error: 'Local application only' });
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    );
    const asset = assets.get(req.url);
    if (req.method === 'GET' && asset) {
      const data = await readFile(new URL('../dist/i2/' + asset[0], import.meta.url));
      res.writeHead(200, { 'Content-Type': asset[1] + '; charset=utf-8' });
      res.end(data);
      return;
    }
    if (req.method === 'GET' && req.url === '/config') return json(200, { workspace, directory });
    if (
      req.url === '/session' &&
      req.method === 'POST' &&
      req.headers['content-type'] === 'application/json'
    ) {
      if (desktopToken || writes)
        return json(409, {
          error: 'This folder already has an active application. Close it and retry.',
        });
      const token = randomUUID();
      desktopToken = token;
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      res.write(token + '\n');
      res.on('close', () => {
        if (desktopToken === token) desktopToken = undefined;
      });
      return;
    }
    if (!desktopToken || req.headers['x-chrysalis-session'] !== desktopToken)
      return json(403, { error: 'Application session expired' });
    if (
      !['/read', '/replace'].includes(req.url) ||
      req.method !== 'POST' ||
      req.headers['content-type'] !== 'application/json'
    )
      return json(404, { error: 'Unknown operation' });
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 64 * 1024 * 1024) return json(413, { error: 'Request exceeds local host limit' });
      chunks.push(chunk);
    }
    const { key, expected, bytes } = JSON.parse(Buffer.concat(chunks).toString());
    if (req.url === '/read') return json(200, (await folder.read(key)) ?? null);
    if (typeof bytes !== 'string' || !(expected === null || typeof expected === 'string'))
      throw Error('Invalid replacement');
    if (req.headers['x-chrysalis-session'] !== desktopToken)
      return json(403, { error: 'Application session expired' });
    writes++;
    try {
      const delay = Number(process.env.CHRYSALIS_SAVE_DELAY_MS || 0);
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      json(200, await folder.replace(key, expected, bytes));
    } finally {
      writes--;
    }
  } catch (e) {
    json(e.code === 'conflict' ? 409 : 400, { error: e.message, code: e.code });
  }
});
server.listen(Number(process.env.CHRYSALIS_PORT ?? 4318), '127.0.0.1', () => {
  console.log('Chrysalis · http://127.0.0.1:' + server.address().port + ' · ' + directory);
});
