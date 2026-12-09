/**
 * Serve one local desktop for a canonical storage folder. A kernel-owned reservation
 * listener advertises the HTTP port. The HTTP server exposes static assets and one
 * streaming desktop session, then authenticates that session’s file operations against the
 * local folder provider.
 *
 * Glossary
 * [Reservation port](../../ontology/glossary.md#term-reservation-port) — per-folder discovery listener on loopback.
 * [Desktop session](../../ontology/glossary.md#term-desktop-session) — open HTTP response carrying the capability token for file requests.
 * [In-flight write](../../ontology/glossary.md#term-in-flight-write) — accepted replacement still awaiting completion.
 * [Guard collision](../../ontology/glossary.md#term-guard-collision) — two paths mapping to the same reservation port.
 */
import http from 'node:http';
import { once } from 'node:events';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { homedir } from 'node:os';
import { readFile, realpath } from 'node:fs/promises';
import { localFolder as openLocalFolderStorage } from './folder.mjs';
import { fileKey as validateStorageKey } from '../application/storage.mjs';
if (process.env.CHRYSALIS_I2_ENABLED === '0') {
  console.log('Chrysalis I2 is disabled.');
  process.exit(0);
}
const directory = path.resolve(process.argv[2] || path.join(homedir(), 'Documents', 'Chrysalis'));
const workspace = validateStorageKey(process.env.CHRYSALIS_WORKSPACE || 'workspace.ink');
const folder = await openLocalFolderStorage(directory);
// The kernel releases this per-folder listener even after an unclean process exit.
const root = await realpath(directory);
const folderHash = createHash('sha256').update(root).digest().readUInt32BE();
/** Map the canonical path hash into a stable local reservation range (20000–37999). A
 * collision only indicates a possible existing host; discovery verifies its advertised
 * directory. */
const reservationPort = 20000 + (folderHash % 18000);
const desktopPort = Number(process.env.CHRYSALIS_PORT ?? 4318);
const loopback = '127.0.0.1';
let activeSessionToken;
let inFlightWrites = 0;
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/desktop.js', ['desktop.js', 'text/javascript']],
  ['/desktop.css', ['desktop.css', 'text/css']],
  ['/geometry-lab', ['geometry-lab.html', 'text/html']],
  ['/geometry-lab.js', ['geometry-lab.js', 'text/javascript']],
  ['/geometry-lab.css', ['geometry-lab.css', 'text/css']],
]);
/** Serve public shell assets/config and negotiate a desktop session before accepting
 * storage requests. The session owns an open response stream; disconnection removes its
 * token. In-flight writes pin exclusive access. */
const server = http.createServer(async (request, response) => {
  function sendJsonResponse(status, value) {
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(value));
  }
  try {
    const host = '127.0.0.1:' + server.address().port;
    if (
      request.headers.host !== host ||
      (request.headers.origin && request.headers.origin !== 'http://' + host)
    ) {
      return sendJsonResponse(403, { error: 'Local application only' });
    }
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    );
    const asset = assets.get(new URL(request.url, 'http://' + host).pathname);
    if (request.method === 'GET' && asset) {
      const data = await readFile(new URL('../dist/i2/' + asset[0], import.meta.url));
      response.writeHead(200, { 'Content-Type': asset[1] + '; charset=utf-8' });
      response.end(data);
      return;
    }
    if (request.method === 'GET' && request.url === '/config') {
      return sendJsonResponse(200, {
        /** Relative binding key of the Workspace shell for this desktop. */

        workspace,
        /** Configured filesystem folder identified by the local host during discovery. */

        directory,
        /** Enables scoped command, menu and lookup routing unless I4 was disabled by the host. */

        interactions: process.env.CHRYSALIS_I4_ENABLED !== '0',
        blockProperties: process.env.CHRYSALIS_I5B_ENABLED !== '0',
        semanticPresentation: process.env.CHRYSALIS_I5C_ENABLED !== '0',
        /** Enables topology laboratory views and navigation unless I3 was disabled by the host. */
        topology: process.env.CHRYSALIS_I3_ENABLED !== '0',
      });
    }
    if (
      request.url === '/session' &&
      request.method === 'POST' &&
      request.headers['content-type'] === 'application/json'
    ) {
      if (activeSessionToken || inFlightWrites) {
        return sendJsonResponse(409, {
          error: 'This folder already has an active application. Close it and retry.',
        });
      }
      const token = randomUUID();
      activeSessionToken = token;
      response.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      response.write(token + '\n');
      response.on('close', () => {
        if (activeSessionToken === token) {
          activeSessionToken = undefined;
        }
      });
      return;
    }
    if (!activeSessionToken || request.headers['x-chrysalis-session'] !== activeSessionToken) {
      return sendJsonResponse(403, { error: 'Application session expired' });
    }
    if (
      !['/read', '/replace'].includes(request.url) ||
      request.method !== 'POST' ||
      request.headers['content-type'] !== 'application/json'
    ) {
      return sendJsonResponse(404, { error: 'Unknown operation' });
    }
    /** The 64 MiB HTTP body cap applies to encoded JSON transport bytes, including escaped file
     * contents. It bounds buffered input in this local host; it is separate from file-format
     * validity. */
    let requestBytes = 0;
    const bodyChunks = [];
    for await (const chunk of request) {
      requestBytes += chunk.length;
      if (requestBytes > 64 * 1024 * 1024) {
        return sendJsonResponse(413, { error: 'Request exceeds local host limit' });
      }
      bodyChunks.push(chunk);
    }
    const { key, expected, bytes } = JSON.parse(Buffer.concat(bodyChunks).toString());
    if (request.url === '/read') {
      return sendJsonResponse(200, (await folder.read(key)) ?? null);
    }
    if (typeof bytes !== 'string' || !(expected === null || typeof expected === 'string')) {
      throw Error('Invalid replacement');
    }
    if (request.headers['x-chrysalis-session'] !== activeSessionToken) {
      return sendJsonResponse(403, { error: 'Application session expired' });
    }
    inFlightWrites++;
    try {
      const delay = Number(process.env.CHRYSALIS_SAVE_DELAY_MS || 0);
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      sendJsonResponse(200, await folder.replace(key, expected, bytes));
    } finally {
      inFlightWrites--;
    }
  } catch (e) {
    sendJsonResponse(e.code === 'conflict' ? 409 : 400, { error: e.message, code: e.code });
  }
});
// Publish the actual HTTP port, including one assigned by the OS for port 0.
const reservationServer = http.createServer((request, response) => {
  if (
    request.method !== 'GET' ||
    request.url !== '/host' ||
    request.headers.host !== loopback + ':' + reservationPort
  ) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify({ chrysalisPort: server.address()?.port }));
});

/** Probe a loopback discovery endpoint with redirects disabled. The 1.2-second discovery
 * timeout bounds startup delay from an unrelated or legacy listener. */
async function requestLoopbackDiscovery(port, route) {
  try {
    const response = await fetch('http://' + loopback + ':' + port + route, {
      redirect: 'error',
      signal: AbortSignal.timeout(1200),
    });
    if (response.ok) {
      return await response.json();
    }
  } catch {
    /* Older reservation listeners simply close the connection. */
  }
}

/** Verify the advertised server serves this canonical directory, then report its URL or
 * flag a different active Workspace. An unknown listener does not count as a matching
 * host. */
async function reportExistingHost() {
  const advertised = await requestLoopbackDiscovery(reservationPort, '/host');
  // I2 hosts from before discovery was introduced can be identified at their configured port.
  const port = advertised?.chrysalisPort ?? desktopPort;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return false;
  }
  const config = await requestLoopbackDiscovery(port, '/config');
  if (
    typeof config?.directory !== 'string' ||
    typeof config.workspace !== 'string' ||
    (await realpath(config.directory).catch(() => undefined)) !== root
  ) {
    return false;
  }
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
  } else {
    console.log('Chrysalis is already running · ' + url + ' · ' + directory);
  }
  return true;
}

/** Acquire the per-folder reservation before binding the desktop HTTP server. Release it if
 * the second listen fails. */
async function startHost() {
  try {
    reservationServer.listen(reservationPort, loopback);
    await once(reservationServer, 'listening');
  } catch (error) {
    if (error.code === 'EADDRINUSE' && (await reportExistingHost())) {
      return;
    }
    throw Error(
      'Cannot reserve ' +
        root +
        ' on local port ' +
        reservationPort +
        ' (' +
        (error.code ?? error.message) +
        '). Check which process holds that port.',
    );
  }
  try {
    server.listen(desktopPort, loopback);
    await once(server, 'listening');
  } catch (error) {
    reservationServer.close();
    throw Error(
      'Cannot start the application on port ' +
        desktopPort +
        ' (' +
        (error.code ?? error.message) +
        '). Choose another CHRYSALIS_PORT.',
    );
  }
  console.log('Chrysalis · http://' + loopback + ':' + server.address().port + ' · ' + directory);
}
try {
  await startHost();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
