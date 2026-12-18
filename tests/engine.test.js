import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, rotate, redact } from '../src/engine.js';
import { demoFiles } from '../src/demo.js';

test('analyze demo', () => {
  const snap = analyze({ files: demoFiles });
  assert.equal(snap.format, 'secretgraph');
  assert.equal(snap.files.length, demoFiles.length);
  assert.ok(snap.summary.secrets > 0);
  assert.ok(snap.summary.findings > 0);
  assert.ok(Array.isArray(snap.secrets));
  assert.ok(Array.isArray(snap.edges));
});

test('rotate blast radius', () => {
  const snap = analyze({ files: demoFiles });
  const sec = snap.secrets[0];
  const r = rotate(snap, sec.id);
  assert.equal(r.secretId, sec.id);
  assert.ok(r.occurrenceCount >= 1);
  assert.ok(Array.isArray(sec.files));
});

test('rotate unknown throws', () => {
  const snap = analyze({ files: demoFiles });
  assert.throws(() => rotate(snap, 'sec:doesnotexist'));
});

test('redact marks snapshot', () => {
  const snap = analyze({ files: demoFiles });
  const r = redact(snap);
  assert.equal(r.redacted, true);
  assert.equal(r.summary.secrets, snap.summary.secrets);
});

test('single string input', () => {
  const snap = analyze('API_KEY=sk-abcdefghijklmnopqrstuvwxyz012345\nDB_PASSWORD=hunter2\n');
  assert.ok(snap.summary.secrets >= 1);
  assert.equal(snap.files.length, 1);
});

test('weak secret finding', () => {
  const snap = analyze({ files: [{ path: '.env', content: 'PASSWORD=123456\nAPI_KEY=sk-abcdefghijklmnopqrstuvwxyz012345\n' }] });
  assert.ok(snap.findings.some(f => f.kind === 'weak-secret'));
});

test('env drift finding', () => {
  const snap = analyze({ files: [
    { path: '.env.development', content: 'FOO=bar\n' },
    { path: '.env.production', content: 'BAZ=qux\n' }
  ]});
  assert.ok(snap.findings.some(f => f.kind === 'env-drift-missing'));
});

test('value reuse finding', () => {
  const snap = analyze({ files: [{ path: '.env', content: 'A=sharedsecretvalue123456\nB=sharedsecretvalue123456\n' }] });
  assert.ok(snap.findings.some(f => f.kind === 'value-reuse'));
});

test('empty input throws', () => {
  assert.throws(() => analyze(''));
  assert.throws(() => analyze(null));
});

test('masking in snapshot', () => {
  const snap = analyze({ files: [{ path: '.env', content: 'API_KEY=sk-abcdefghijklmnopqrstuvwxyz012345\n' }] });
  const e = snap.secretEntries[0];
  assert.ok(!e.value.includes('abcdefghijklmnopqrstuvwxyz'));
});
