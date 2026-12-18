import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze, rotate, redact } from './engine.js';
import { demoFiles } from './demo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC = path.resolve(__dirname, '..', 'static');

const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': CSP
  });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

function readBody(req, max = 50_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > max) { reject(new Error('request too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { resolve({ text: raw }); }
    });
    req.on('error', reject);
  });
}

function parseInput(body) {
  if (body && body.files) return body;
  if (body && body.text != null) return { files: [{ path: body.path || 'input.env', content: body.text }] };
  if (body && body.content != null) return { files: [{ path: body.path || 'input.env', content: body.content }] };
  return body;
}

function serveStatic(req, res) {
  let url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') url = '/index.html';
  const filePath = path.join(STATIC, url);
  if (!filePath.startsWith(STATIC)) { send(res, 403, 'forbidden', 'text/plain'); return; }
  fs.readFile(filePath, (err, buf) => {
    if (err) { send(res, 404, 'not found', 'text/plain'); return; }
    const ext = path.extname(filePath).toLowerCase();
    const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Content-Security-Policy': CSP });
    res.end(buf);
  });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = req.url.split('?')[0];
    const method = req.method;
    try {
      if (url === '/favicon.ico') { res.writeHead(204, { 'Content-Security-Policy': CSP }); res.end(); return; }
      if (url === '/api/health' && method === 'GET') return send(res, 200, { status: 'ok', version: '1.0.0' });
      if (url === '/api/demo' && method === 'GET') return send(res, 200, { files: demoFiles });
      if (url === '/api/analyze' && method === 'POST') {
        const b = await readBody(req);
        return send(res, 200, analyze(parseInput(b)));
      }
      if (url === '/api/rotate' && method === 'POST') {
        const b = await readBody(req);
        const snap = b.snapshot != null ? b.snapshot : analyze(parseInput(b));
        return send(res, 200, rotate(snap, b.secretId));
      }
      if (url === '/api/redact' && method === 'POST') {
        const b = await readBody(req);
        const snap = b.snapshot != null ? b.snapshot : analyze(parseInput(b));
        return send(res, 200, redact(snap));
      }
      return serveStatic(req, res);
    } catch (e) {
      return send(res, 500, { error: e.message });
    }
  });
}

export function start(port = 8170, host = '127.0.0.1') {
  const server = createServer();
  server.listen(port, host, () => console.log(`SecretGraph listening on http://${host}:${port}`));
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = parseInt(process.env.PORT || '', 10) || 8170;
  start(port);
}
