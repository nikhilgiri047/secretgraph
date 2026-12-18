import { analyze, rotate } from '../src/engine.js';
import { demoFiles } from '../src/demo.js';

const N = 200;
const t0 = process.hrtime.bigint();
let snap;
for (let i = 0; i < N; i++) snap = analyze({ files: demoFiles });
const t1 = process.hrtime.bigint();
const perAnalyze = Number(t1 - t0) / 1e6 / N;

const t2 = process.hrtime.bigint();
for (let i = 0; i < N; i++) rotate(snap, snap.secrets[0].id);
const t3 = process.hrtime.bigint();
const perRotate = Number(t3 - t2) / 1e6 / N;

console.log(JSON.stringify({
  files: demoFiles.length,
  secrets: snap.summary.secrets,
  findings: snap.summary.findings,
  analyzeMsPerRun: Number(perAnalyze.toFixed(4)),
  rotateMsPerRun: Number(perRotate.toFixed(4)),
  runs: N
}, null, 2));
