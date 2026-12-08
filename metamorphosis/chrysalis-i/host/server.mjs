import http from 'node:http';
import { once } from 'node:events';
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
const root = await realpath(directory);
const folderHash = createHash('sha256').update(root).digest().readUInt32BE();
const guardPort = 20000 + (folderHash % 18000);
const requestedPort = Number(process.env.CHRYSALIS_PORT ?? 4318);
const loopback = '127.0.0.1';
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
    if (req.method === 'GET' && req.url === '/config')
      return json(200, {
        workspace,
        directory,
        interactions: process.env.CHRYSALIS_I4_ENABLED !== '0',
        topology: process.env.CHRYSALIS_I3_ENABLED !== '0',
      });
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
// Publish the actual HTTP port, including one assigned by the OS for port 0.
const guard = http.createServer((req, res) => {
  if (
    req.method !== 'GET' ||
    req.url !== '/host' ||
    req.headers.host !== loopback + ':' + guardPort
  ) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ chrysalisPort: server.address()?.port }));
});

async function readLocal(port, route) {
  try {
    const response = await fetch('http://' + loopback + ':' + port + route, {
      redirect: 'error',
      signal: AbortSignal.timeout(1200),
    });
    if (response.ok) return await response.json();
  } catch {
    /* Older reservation listeners simply close the connection. */
  }
}

async function reportExisting() {
  const advertised = await readLocal(guardPort, '/host');
  // I2 hosts from before discovery was introduced can be identified at their configured port.
  const port = advertised?.chrysalisPort ?? requestedPort;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return false;
  const config = await readLocal(port, '/config');
  if (
    typeof config?.directory !== 'string' ||
    typeof config.workspace !== 'string' ||
    (await realpath(config.directory).catch(() => undefined)) !== root
  )
    return false;
  const url = 'http://' + loopback + ':' + port;
  if (config.workspace !== workspace) {
    console.error(
      'This folder is serving ' +
        config.workspace +
        ' at ' +
        url +
        '. Stop that host before starting ' +
        workspace +
        '.',
    );
    process.exitCode = 1;
  } else console.log('Chrysalis is already running · ' + url + ' · ' + directory);
  return true;
}

async function start() {
  try {
    guard.listen(guardPort, loopback);
    await once(guard, 'listening');
  } catch (error) {
    if (error.code === 'EADDRINUSE' && (await reportExisting())) return;
    throw Error(
      'Cannot reserve ' +
        root +
        ' on local port ' +
        guardPort +
        ' (' +
        (error.code ?? error.message) +
        '). Check which process holds that port.',
    );
  }
  try {
    server.listen(requestedPort, loopback);
    await once(server, 'listening');
  } catch (error) {
    guard.close();
    throw Error(
      'Cannot start the application on port ' +
        requestedPort +
        ' (' +
        (error.code ?? error.message) +
        '). Choose another CHRYSALIS_PORT.',
    );
  }
  console.log('Chrysalis · http://' + loopback + ':' + server.address().port + ' · ' + directory);
}
try {
  await start();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
