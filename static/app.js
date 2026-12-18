'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const state = { snap: null, view: 'graph', inputTab: 'files', layout: 'force', showConsumers: true, selected: null, rotate: null };

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function setStatus(msg, kind = '') { const el = $('#status'); el.textContent = msg; el.className = 'status ' + kind; }

async function post(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
  return j;
}

async function analyzeNow() {
  try {
    setStatus('Analyzing…');
    let body;
    if (state.inputTab === 'text') {
      const text = $('#textInput').value;
      if (!text.trim()) { setStatus('Enter some text or load the demo.', 'err'); return; }
      body = { files: [{ path: $('#filePath').value || '.env', content: text }] };
    } else {
      const raw = $('#filesInput').value.trim();
      if (!raw) { setStatus('Enter a JSON array of files or load the demo.', 'err'); return; }
      let parsed;
      try { parsed = JSON.parse(raw); } catch { setStatus('Files input is not valid JSON.', 'err'); return; }
      body = Array.isArray(parsed) ? { files: parsed } : parsed;
    }
    const snap = await post('/api/analyze', body);
    state.snap = snap; state.selected = null; state.rotate = null;
    setStatus(`Analyzed ${snap.summary.files} files · ${snap.summary.secrets} secrets · ${snap.summary.findings} findings.`, 'ok');
    renderAll();
  } catch (e) { setStatus('Error: ' + e.message, 'err'); }
}

async function loadDemo() {
  try {
    setStatus('Loading demo…');
    const r = await fetch('/api/demo'); const j = await r.json();
    $('#filesInput').value = JSON.stringify(j.files, null, 2);
    state.inputTab = 'files'; switchInputTab('files');
    await analyzeNow();
  } catch (e) { setStatus('Error: ' + e.message, 'err'); }
}

function switchInputTab(tab) {
  state.inputTab = tab;
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  $('#tab-files').classList.toggle('hidden', tab !== 'files');
  $('#tab-text').classList.toggle('hidden', tab !== 'text');
}

function switchView(view) {
  state.view = view;
  $$('.vtab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
  for (const v of ['graph', 'inventory', 'findings', 'envs', 'rotate']) {
    const el = $('#view-' + v); if (el) el.classList.toggle('hidden', v !== view);
  }
}

function renderAll() {
  if (!state.snap) return;
  renderInventory();
  renderFindings();
  renderEnvs();
  renderRotateSelect();
  renderGraph();
}

function buildGraphData() {
  const snap = state.snap;
  const nodes = [];
  const ids = new Set();
  for (const s of snap.secrets) {
    nodes.push({ id: s.id, kind: 'secret', label: s.keys[0] || s.hash, data: s });
    ids.add(s.id);
  }
  for (const f of snap.fileNodes) {
    nodes.push({ id: f.id, kind: 'file', label: f.path, data: f });
    ids.add(f.id);
  }
  if (state.showConsumers) {
    for (const c of snap.consumerNodes) {
      nodes.push({ id: c.id, kind: 'consumer', label: c.name, data: c });
      ids.add(c.id);
    }
  }
  const edges = snap.edges.filter(e => ids.has(e.from) && ids.has(e.to))
    .map((e, i) => ({ ...e, _i: i }));
  return { nodes, edges };
}

function layoutGraph(nodes, edges, W, H) {
  const byId = new Map(nodes.map(n => [n.id, n]));
  if (state.layout === 'radial') {
    const groups = ['file', 'consumer', 'secret'];
    const cx = W / 2, cy = H / 2;
    for (let g = 0; g < groups.length; g++) {
      const list = nodes.filter(n => n.kind === groups[g]);
      const r = (g === 0 ? 0.30 : g === 1 ? 0.40 : 0.18) * Math.min(W, H);
      list.forEach((n, i) => {
        const a = (i / Math.max(1, list.length)) * Math.PI * 2 + g;
        n.x = cx + Math.cos(a) * r; n.y = cy + Math.sin(a) * r;
      });
    }
    return byId;
  }
  // deterministic force layout
  nodes.forEach((n, i) => {
    const a = (i / nodes.length) * Math.PI * 2;
    const rad = 0.24 * Math.min(W, H);
    n.x = W / 2 + Math.cos(a) * rad; n.y = H / 2 + Math.sin(a) * rad;
  });
  const area = W * H;
  const k = Math.sqrt(area / Math.max(1, nodes.length)) * 0.55;
  let temp = Math.min(W, H) * 0.12;
  for (let it = 0; it < 180; it++) {
    const disp = new Map(nodes.map(n => [n.id, { x: 0, y: 0 }]));
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        let dx = a.x - b.x, dy = a.y - b.y;
        let dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
        const force = (k * k) / dist;
        dx = (dx / dist) * force; dy = (dy / dist) * force;
        disp.get(a.id).x += dx; disp.get(a.id).y += dy;
        disp.get(b.id).x -= dx; disp.get(b.id).y -= dy;
      }
    }
    for (const e of edges) {
      const a = byId.get(e.from), b = byId.get(e.to);
      if (!a || !b) continue;
      let dx = a.x - b.x, dy = a.y - b.y;
      let dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const force = (dist * dist) / k;
      dx = (dx / dist) * force; dy = (dy / dist) * force;
      disp.get(a.id).x -= dx; disp.get(a.id).y -= dy;
      disp.get(b.id).x += dx; disp.get(b.id).y += dy;
    }
    for (const n of nodes) {
      const d = disp.get(n.id);
      const len = Math.sqrt(d.x * d.x + d.y * d.y) || 0.01;
      const lim = Math.min(len, temp);
      n.x += (d.x / len) * lim; n.y += (d.y / len) * lim;
      n.x = Math.max(30, Math.min(W - 30, n.x));
      n.y = Math.max(30, Math.min(H - 30, n.y));
    }
    temp *= 0.985;
  }
  return byId;
}

function nodeShape(n) {
  if (n.kind === 'secret') return `<circle class="node node-secret" r="13" data-id="${esc(n.id)}"></circle>`;
  if (n.kind === 'file') return `<rect class="node node-file" x="-13" y="-13" width="26" height="26" rx="5" data-id="${esc(n.id)}"></rect>`;
  return `<polygon class="node node-consumer" points="0,-13 13,0 0,13 -13,0" data-id="${esc(n.id)}"></polygon>`;
}

function renderGraph() {
  const svg = $('#graph');
  const W = 900, H = 600;
  const { nodes, edges } = buildGraphData();
  const byId = layoutGraph(nodes, edges, W, H);
  const parts = [];
  parts.push(`<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="currentColor"/></marker></defs>`);
  for (const e of edges) {
    const a = byId.get(e.from), b = byId.get(e.to);
    if (!a || !b) continue;
    const hl = state.selected && (e.from === state.selected || e.to === state.selected);
    const dim = state.selected && !hl;
    parts.push(`<line class="edge ${e.type}${hl ? ' highlight' : ''}${dim ? ' dim' : ''}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" data-edge="${e._i}"></line>`);
  }
  for (const n of nodes) {
    const id = n.id;
    const sel = state.selected === id;
    parts.push(`<g class="gnode${state.selected && !sel ? ' dim' : ''}" transform="translate(${n.x.toFixed(1)},${n.y.toFixed(1)})" data-node="${esc(id)}">${nodeShape(n)}<text class="node-label" y="${n.kind === 'secret' ? 26 : 26}" text-anchor="middle">${esc(n.label)}</text></g>`);
  }
  svg.innerHTML = parts.join('');
  $('#graphStats').textContent = `${nodes.length} nodes · ${edges.length} edges`;
  svg.querySelectorAll('[data-node]').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-node');
      state.selected = state.selected === id ? null : id;
      showDetail(id); renderGraph();
    });
  });
  if (state.selected) showDetail(state.selected);
  else $('#detail').classList.add('hidden');
}

function showDetail(id) {
  const el = $('#detail');
  if (!id || !state.snap) { el.classList.add('hidden'); return; }
  const snap = state.snap;
  let html = '';
  if (id.startsWith('sec:')) {
    const s = snap.secrets.find(x => x.id === id);
    if (!s) { el.classList.add('hidden'); return; }
    html = `<h3>Secret ${esc(s.keys[0])}</h3>
      <div class="row"><span class="badge ${s.strength === 'weak' ? 'weak' : s.strength === 'medium' ? 'medium-str' : 'strong'}">${esc(s.strength)}</span>
      <span class="chip">hash ${esc(s.hash)}</span><span class="chip">entropy ${s.entropy}</span><span class="chip">blast ${s.blastScore}</span></div>
      <div class="row"><span class="chip">preview ${esc(s.valuePreview)}</span></div>
      <div class="row">Keys: ${s.keys.map(k => `<span class="chip">${esc(k)}</span>`).join('')}</div>
      <div class="row">Files: ${s.files.map(f => `<span class="chip">${esc(f)}</span>`).join('')}</div>
      <div class="row">Consumers: ${s.consumers.map(c => `<span class="chip">${esc(c)}</span>`).join('')}</div>
      <div class="row">Providers: ${(s.providers || []).map(p => `<span class="chip">${esc(p)}</span>`).join('') || '<span class="chip">none</span>'}</div>`;
  } else if (id.startsWith('file:')) {
    const f = snap.fileNodes.find(x => x.id === id);
    if (!f) { el.classList.add('hidden'); return; }
    html = `<h3>File ${esc(f.path)}</h3>
      <div class="row"><span class="chip">format ${esc(f.format)}</span><span class="chip">env ${esc(f.env)}</span><span class="chip">secrets ${f.secretCount}</span><span class="chip">entries ${f.totalEntries}</span></div>
      <div class="row">Consumers: ${f.consumers.map(c => `<span class="chip">${esc(c)}</span>`).join('') || '<span class="chip">none</span>'}</div>`;
  } else if (id.startsWith('consumer:')) {
    const c = snap.consumerNodes.find(x => x.id === id);
    if (!c) { el.classList.add('hidden'); return; }
    html = `<h3>Consumer ${esc(c.name)}</h3><div class="row">Files: ${c.files.map(f => `<span class="chip">${esc(f)}</span>`).join('')}</div>`;
  }
  el.innerHTML = html; el.classList.remove('hidden');
}

function renderInventory() {
  const snap = state.snap;
  const rows = [...snap.secrets].sort((a, b) => b.blastScore - a.blastScore);
  $('#invBody').innerHTML = rows.map(s => `<tr data-sec="${esc(s.id)}">
    <td><strong>${esc(s.keys[0])}</strong><br><span class="hint">${esc(s.valuePreview)}</span></td>
    <td>${s.keys.map(k => `<span class="chip">${esc(k)}</span>`).join(' ')}</td>
    <td><span class="badge ${s.strength === 'weak' ? 'weak' : s.strength === 'medium' ? 'medium-str' : 'strong'}">${esc(s.strength)}</span></td>
    <td>${s.files.length}</td><td>${s.consumers.length}</td><td><strong>${s.blastScore}</strong></td></tr>`).join('');
  $$('#invBody tr').forEach(tr => tr.addEventListener('click', () => {
    state.selected = tr.dataset.sec; switchView('graph'); renderGraph();
  }));
}

function renderFindings() {
  const snap = state.snap;
  const order = { high: 0, medium: 1, low: 2 };
  const list = [...snap.findings].sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));
  $('#findingsList').innerHTML = list.length ? list.map(f => `<div class="finding severity-${esc(f.severity)}">
    <div class="fk">${esc(f.kind)} · ${esc(f.severity)}</div>
    <div class="fm">${esc(f.message)}</div>
    ${f.files ? `<div class="ff">${f.files.map(esc).join(' · ')}</div>` : ''}
  </div>`).join('') : '<div class="hint">No findings. Clean.</div>';
}

function renderEnvs() {
  const snap = state.snap;
  const envs = Object.entries(snap.envComparison || {});
  $('#envsView').innerHTML = envs.map(([env, info]) => `<div class="env-card">
    <h3>${esc(env)}</h3>
    <div class="kv">${info.count} keys · ${info.files.length} files</div>
    <div class="kv">${info.keys.map(esc).join(', ')}</div>
  </div>`).join('') || '<div class="hint">No environments detected.</div>';
}

function renderRotateSelect() {
  const snap = state.snap;
  const sel = $('#rotateSel');
  sel.innerHTML = [...snap.secrets].sort((a, b) => b.blastScore - a.blastScore)
    .map(s => `<option value="${esc(s.id)}">${esc(s.keys[0])} — blast ${s.blastScore} (${s.files.length} files)</option>`).join('');
}

async function simulateRotate() {
  if (!state.snap) return;
  const secretId = $('#rotateSel').value;
  try {
    const r = await post('/api/rotate', { snapshot: state.snap, secretId });
    state.rotate = r;
    const files = Object.entries(r.byFile || {});
    $('#rotateResult').innerHTML = `<h3>Rotation blast radius</h3>
      <div class="row"><span class="chip">${r.occurrenceCount} occurrences</span><span class="chip">${r.files.length} files</span><span class="chip">${r.consumers.length} consumers</span><span class="chip">breakage ${r.estimatedBreakage}</span></div>
      <p class="hint">${esc(r.note)}</p>
      ${files.map(([file, occ]) => `<div class="file-block"><div class="fp">${esc(file)}</div><ul>${occ.map(o => `<li>${esc(o.key)}${o.line ? ' (line ' + o.line + ')' : ''} · ${esc(o.env)}</li>`).join('')}</ul></div>`).join('')}`;
  } catch (e) { $('#rotateResult').innerHTML = `<div class="hint">Error: ${esc(e.message)}</div>`; }
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', cur);
  try { localStorage.setItem('sg-theme', cur); } catch {}
}

function init() {
  try { const t = localStorage.getItem('sg-theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch {}
  $('#btnDemo').addEventListener('click', loadDemo);
  $('#btnAnalyze').addEventListener('click', analyzeNow);
  $('#btnTheme').addEventListener('click', toggleTheme);
  $$('.tab').forEach(t => t.addEventListener('click', () => switchInputTab(t.dataset.tab)));
  $$('.vtab').forEach(t => t.addEventListener('click', () => switchView(t.dataset.view)));
  $('#layoutSel').addEventListener('change', e => { state.layout = e.target.value; renderGraph(); });
  $('#showConsumers').addEventListener('change', e => { state.showConsumers = e.target.checked; renderGraph(); });
  $('#btnResetView').addEventListener('click', () => { state.selected = null; renderGraph(); });
  $('#btnRotate').addEventListener('click', simulateRotate);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { state.selected = null; renderGraph(); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) analyzeNow();
  });
  loadDemo();
}
document.addEventListener('DOMContentLoaded', init);
