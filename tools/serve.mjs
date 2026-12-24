// Tiny static server for local play-testing:  node tools/serve.mjs [port]
// Then open http://localhost:8080/  (or /dist/elemental-keep.html after a build)
//
// Also hosts the Dev Mode save endpoint (DESIGN.md v20, part 2), loopback-only:
//   GET  /__dev/ping  -> { ok: true, save: true }
//   POST /__dev/save  -> body { elements: [...], baseOverrides: {...} } (max 2 MB)
//                        writes src/custom-elements.js in the same format as EL.Tech.exportText()
import { createServer } from 'node:http';
import { readFile, writeFile, rename, unlink } from 'node:fs/promises';
import { join, extname, dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2]) || 8080;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

// Save endpoint settings
const MAX_BODY = 2 * 1024 * 1024;
const ID_RE = /^[a-z0-9_]+$/; // same as ID_RE in src/techtree.js
const ID_MAX = 24;
const BASE_IDS = ['water', 'air', 'earth', 'fire', 'aether'];
const SAVE_TARGET = join(root, 'src', 'custom-elements.js');
const SAVE_REL = 'src/custom-elements.js';

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const isPlainObject = (v) => {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
};

const isLoopback = (addr) => addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';

// Host header: "localhost[:port]" or "127.0.0.1[:port]", port must be ours (default 80).
function hostOk(value) {
  if (typeof value !== 'string') return false;
  const m = value.match(/^(localhost|127\.0\.0\.1)(?::(\d+))?$/);
  return !!m && (m[2] ? Number(m[2]) : 80) === port;
}

// Origin (if sent): http(s)://localhost or 127.0.0.1 on our port. "null" fails to parse, so it is refused.
function originOk(value) {
  if (value === undefined) return true;
  let u;
  try { u = new URL(value); } catch { return false; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  if (u.hostname !== 'localhost' && u.hostname !== '127.0.0.1') return false;
  const p = u.port ? Number(u.port) : (u.protocol === 'https:' ? 443 : 80);
  return p === port;
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let failed = false;
    req.on('data', (c) => {
      if (failed) return;
      size += c.length;
      if (size > MAX_BODY) { failed = true; reject(new HttpError(413, 'Body too large (max 2 MB)')); return; }
      chunks.push(c);
    });
    req.on('end', () => { if (!failed) resolve(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', (e) => { if (!failed) reject(e); });
  });
}

// Returns an error message, or null when the shapes are right.
function validateGameData(data) {
  if (!isPlainObject(data)) return 'Body must be a JSON object { elements, baseOverrides }';
  const { elements, baseOverrides } = data;
  if (!Array.isArray(elements)) return 'elements must be an array';
  for (let i = 0; i < elements.length; i++) {
    const e = elements[i];
    if (!isPlainObject(e)) return 'elements[' + i + '] must be an object';
    if (typeof e.id !== 'string' || e.id.length === 0 || e.id.length > ID_MAX || !ID_RE.test(e.id)) {
      return 'elements[' + i + '].id must be a non-empty string of lowercase letters, digits or _ (max ' + ID_MAX + ' chars)';
    }
  }
  if (!isPlainObject(baseOverrides)) return 'baseOverrides must be an object';
  for (const k of Object.keys(baseOverrides)) {
    if (!BASE_IDS.includes(k)) return 'baseOverrides key "' + k + '" is not a base element (water, air, earth, fire, aether)';
    if (!isPlainObject(baseOverrides[k])) return 'baseOverrides.' + k + ' must be an object';
  }
  return null;
}

// Must stay byte-for-byte in structure with EL.Tech.exportText() in src/techtree.js.
function buildCustomElementsFile(elements, baseOverrides) {
  return '// custom-elements.js — OWNER: base-builder (data exported from Dev Mode)\n' +
    "// Built-in compound elements. Dev Mode > Export produces this whole file's content.\n" +
    'window.EL = window.EL || {};\n' +
    'EL.CUSTOM_ELEMENTS = ' + JSON.stringify(elements, null, 2) + ';\n' +
    '// Edited base elements (only the fields that differ from config.js).\n' +
    'EL.BASE_ELEMENT_OVERRIDES = ' + JSON.stringify(baseOverrides, null, 2) + ';\n';
}

// Parses, validates, writes via temp file + rename. Returns the byte count written.
async function saveGameData(rawText) {
  let data;
  try { data = JSON.parse(rawText); } catch { throw new HttpError(400, 'Body is not valid JSON'); }
  const err = validateGameData(data);
  if (err) throw new HttpError(400, err);
  const content = buildCustomElementsFile(data.elements, data.baseOverrides);
  const tmp = SAVE_TARGET + '.' + process.pid + '.' + Date.now() + '.tmp';
  try {
    await writeFile(tmp, content, 'utf8');
    await rename(tmp, SAVE_TARGET);
  } catch (e) {
    await unlink(tmp).catch(() => {});
    throw e;
  }
  return Buffer.byteLength(content, 'utf8');
}

async function handleDev(req, res, pathOnly) {
  const remote = req.socket.remoteAddress;
  const reject = (status, error) => {
    console.log('[' + new Date().toISOString() + '] ' + req.method + ' ' + pathOnly + ' rejected (' + status + '): ' + error + ' [client ' + remote + ']');
    sendJson(res, status, { ok: false, error });
  };
  if (!isLoopback(remote)) return reject(403, 'Loopback clients only');
  if (!hostOk(req.headers.host)) return reject(403, 'Host must be localhost or 127.0.0.1 on port ' + port);
  if (!originOk(req.headers.origin)) return reject(403, 'Origin must be localhost or 127.0.0.1 on port ' + port);

  if (pathOnly === '/__dev/ping') {
    if (req.method !== 'GET') return reject(405, 'Use GET');
    return sendJson(res, 200, { ok: true, save: true });
  }

  if (pathOnly === '/__dev/save') {
    if (req.method !== 'POST') return reject(405, 'Use POST');
    try {
      const text = await readBody(req);
      const bytes = await saveGameData(text);
      console.log('[' + new Date().toISOString() + '] saved ' + SAVE_REL + ' (' + bytes + ' bytes) from ' + remote);
      return sendJson(res, 200, { ok: true, file: SAVE_REL, bytes });
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      return reject(status, e.message || 'Save failed');
    }
  }

  return reject(404, 'Unknown dev endpoint');
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(text);
}

// Static files. Every segment is checked after decoding, with both / and \ as separators.
// A segment starting with "." (.git, .claude, ..) or a Windows 8.3 short name (GIT~1) gets 404.
async function handleStatic(req, res) {
  const rawPath = req.url.split('?')[0];
  let decoded;
  try { decoded = decodeURIComponent(rawPath); } catch { return sendText(res, 400, 'Bad request: malformed URL'); }
  if (decoded.includes('\0')) return sendText(res, 400, 'Bad request: NUL byte in URL');
  const segments = decoded.split(/[\\/]+/).filter((s) => s !== '');
  if (segments.some((s) => s.startsWith('.') || /~\d/.test(s))) return sendText(res, 404, 'Not found');
  const wantsIndex = segments.length === 0 || /[\\/]$/.test(decoded);
  const file = resolve(root, ...segments, wantsIndex ? 'index.html' : '');
  if (!file.startsWith(root + sep)) return sendText(res, 403, 'Forbidden');
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': (types[extname(file)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch { sendText(res, 404, 'Not found'); }
}

async function handleRequest(req, res) {
  const pathOnly = req.url.split('?')[0];
  if (pathOnly.startsWith('/__dev/')) return handleDev(req, res, pathOnly);
  return handleStatic(req, res);
}

// Nothing a request does may end the process: any failure becomes a 500 and the server keeps running.
const handler = (req, res) => {
  Promise.resolve().then(() => handleRequest(req, res)).catch((e) => {
    console.error('[' + new Date().toISOString() + '] request error on ' + req.method + ' ' + req.url + ': ' + (e && e.message));
    if (!res.headersSent) sendText(res, 500, 'Server error');
    else res.end();
  });
};
process.on('unhandledRejection', (e) => console.error('[unhandled rejection] ' + (e && e.stack || e)));

// Loopback only: 127.0.0.1 is required; ::1 is added when IPv6 is available.
function listenOn(host) {
  const srv = createServer(handler);
  return new Promise((resolveListen, rejectListen) => {
    srv.once('error', rejectListen);
    srv.listen(port, host, () => {
      srv.removeListener('error', rejectListen);
      srv.on('error', (e) => console.error('[server ' + host + '] ' + e.message));
      resolveListen(srv);
    });
  });
}

function failAndExit(host, e) {
  if (e.code === 'EADDRINUSE') {
    console.error('Port ' + port + ' is already in use on ' + host + '. Stop the other server, or pick another port: node tools/serve.mjs <port>');
  } else {
    console.error('Could not listen on ' + host + ':' + port + ': ' + (e.code || '') + ' ' + e.message);
  }
  process.exit(1);
}

const servers = [];
try {
  servers.push(await listenOn('127.0.0.1'));
} catch (e) { failAndExit('127.0.0.1', e); }
try {
  servers.push(await listenOn('::1'));
} catch (e) {
  if (e.code === 'EADDRINUSE') {
    for (const s of servers) s.close();
    failAndExit('::1', e);
  }
  console.log('IPv6 loopback (::1) not available (' + (e.code || e.message) + '); serving on 127.0.0.1 only.');
}
console.log(`Serving on http://localhost:${port}/ (loopback only: ${servers.length === 2 ? '127.0.0.1 and ::1' : '127.0.0.1'})`);
