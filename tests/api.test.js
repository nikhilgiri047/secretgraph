import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createServer } from '../src/server.js';
import { demoFiles } from '../src/demo.js';

let server, port;
test.before(async () => {
  server = createServer();
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => { port = server.address().port; resolve(); });
  });
});
test.after(() => { server.close(); });

function req(path, opts = {}) {
  return new Promise((resolve, reject) => {
    const data = opts.body ? JSON.stringify(opts.body) : '';
    const r = http.request({ hostname: '127.0.0.1', port, path, method: opts.method || 'GET', headers: { 'Content-Type': 'application/json' } }, (res) => {
      let buf = '';
      res.on('data', c => buf += c);
      res.on('end', () => {
        let json = {};
        try { json = JSON.parse(buf); } catch {}
        resolve({ status: res.statusCode, body: json });
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

test('health', async () => {
  const r = await req('/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'ok');
});

test('demo', async () => {
  const r = await req('/api/demo');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.body.files));
  assert.ok(r.body.files.length > 0);
});

test('analyze', async () => {
  const r = await req('/api/analyze', { method: 'POST', body: { files: demoFiles } });
  assert.equal(r.status, 200);
  assert.ok(r.body.summary.secrets > 0);
});

test('analyze text', async () => {
  const r = await req('/api/analyze', { method: 'POST', body: { text: 'API_KEY=sk-abcdefghijklmnopqrstuvwxyz012345\n' } });
  assert.equal(r.status, 200);
  assert.ok(r.body.summary.secrets >= 1);
});

test('rotate', async () => {
  const snap = await req('/api/analyze', { method: 'POST', body: { files: demoFiles } }).then(r => r.body);
  const sec = snap.secrets[0];
  const r = await req('/api/rotate', { method: 'POST', body: { snapshot: snap, secretId: sec.id } });
  assert.equal(r.status, 200);
  assert.equal(r.body.secretId, sec.id);
});

test('redact', async () => {
  const r = await req('/api/redact', { method: 'POST', body: { files: demoFiles } });
  assert.equal(r.status, 200);
  assert.equal(r.body.redacted, true);
});

test('bad analyze', async () => {
  const r = await req('/api/analyze', { method: 'POST', body: {} });
  assert.equal(r.status, 500);
});
