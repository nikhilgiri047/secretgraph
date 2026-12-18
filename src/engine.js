import crypto from 'node:crypto';

// ---------- helpers ----------
function str(x) { return x == null ? '' : String(x); }
function num(x) { const n = Number(x); return Number.isFinite(n) ? n : 0; }
function sha256(s) { return crypto.createHash('sha256').update(s).digest('hex'); }
function shortHash(s) { return sha256(s).slice(0, 12); }

function shannonEntropy(s) {
  if (!s) return 0;
  const counts = new Map();
  for (const c of s) counts.set(c, (counts.get(c) || 0) + 1);
  const len = s.length;
  let e = 0;
  for (const n of counts.values()) {
    const p = n / len;
    e -= p * Math.log2(p);
  }
  return e;
}

const SECRET_NAME_RE = /(secret|token|password|passwd|pwd|api[_-]?key|apikey|access[_-]?key|private[_-]?key|client[_-]?secret|auth[_-]?token|bearer|credential|jwt|session[_-]?key|encryption[_-]?key|signing[_-]?key|webhook[_-]?secret)/i;

const WEAK_VALUES = new Set([
  '', 'password', 'pass', '123456', '12345678', 'changeme', 'change_me', 'secret', 'token',
  'admin', 'root', 'test', 'demo', 'example', 'your-key-here', 'your_api_key', 'xxx', 'yyy',
  'zzz', 'null', 'undefined', 'none', 'default', 'letmein', 'qwerty', 'abc123', 'password123',
  'changeme123', 'secret123', 'token123', 'placeholder', 'replace-me', 'replace_me', 'todo',
]);

const PROVIDER_PATTERNS = [
  { id: 'aws-access-key', name: 'AWS Access Key', re: /AKIA[0-9A-Z]{16}/ },
  { id: 'aws-secret', name: 'AWS Secret Key', re: /(?:aws_secret_access_key|aws_secret)\s*[:=]\s*["']?([A-Za-z0-9/+=]{40})["']?/i },
  { id: 'github-pat', name: 'GitHub PAT', re: /gh[pousr]_[A-Za-z0-9]{36,}/ },
  { id: 'github-fine', name: 'GitHub Fine-grained PAT', re: /github_pat_[A-Za-z0-9_]{82}/ },
  { id: 'stripe-live', name: 'Stripe Live Key', re: /sk_live_[A-Za-z0-9]{24,}/ },
  { id: 'stripe-test', name: 'Stripe Test Key', re: /sk_test_[A-Za-z0-9]{24,}/ },
  { id: 'stripe-restricted', name: 'Stripe Restricted Key', re: /rk_live_[A-Za-z0-9]{24,}/ },
  { id: 'openai', name: 'OpenAI API Key', re: /sk-[A-Za-z0-9]{20,}/ },
  { id: 'anthropic', name: 'Anthropic API Key', re: /sk-ant-[A-Za-z0-9_-]{80,}/ },
  { id: 'slack-token', name: 'Slack Token', re: /xox[baprs]-[A-Za-z0-9-]{10,}/ },
  { id: 'slack-webhook', name: 'Slack Webhook', re: /https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+/ },
  { id: 'discord-webhook', name: 'Discord Webhook', re: /https:\/\/discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+/ },
  { id: 'google-api', name: 'Google API Key', re: /AIza[0-9A-Za-z_-]{35}/ },
  { id: 'twilio', name: 'Twilio', re: /SK[0-9a-fA-F]{32}/ },
  { id: 'sendgrid', name: 'SendGrid', re: /SG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}/ },
  { id: 'npm-token', name: 'npm Token', re: /npm_[A-Za-z0-9]{36}/ },
  { id: 'pypi-token', name: 'PyPI Token', re: /pypi-[A-Za-z0-9_-]{50,}/ },
  { id: 'jwt', name: 'JWT', re: /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/ },
  { id: 'private-key', name: 'Private Key PEM', re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
  { id: 'basic-auth-url', name: 'Basic Auth in URL', re: /https?:\/\/[^/\s:@]+:[^/\s@]+@/ },
  { id: 'postgres-uri', name: 'Postgres URI with password', re: /postgres(?:ql)?:\/\/[^:\s]+:[^@\s]+@/i },
  { id: 'mongodb-uri', name: 'MongoDB URI with password', re: /mongodb(?:\+srv)?:\/\/[^:\s]+:[^@\s]+@/i },
  { id: 'redis-uri', name: 'Redis URI with password', re: /redis:\/\/[^:\s]*:[^@\s]+@/i },
];

function detectProvider(value) {
  for (const p of PROVIDER_PATTERNS) {
    if (p.re.test(value)) return p;
  }
  return null;
}

function isSecretKey(key) {
  return SECRET_NAME_RE.test(key);
}

function isSecretValue(value, key) {
  if (value == null) return false;
  const v = str(value).trim();
  if (!v) return false;
  if (detectProvider(v)) return true;
  if (isSecretKey(key)) return true;
  if (v.length >= 16 && shannonEntropy(v) >= 3.6) return true;
  if (v.length >= 24 && shannonEntropy(v) >= 3.0) return true;
  // looks like base64/hex high-entropy blob
  if (/^[A-Za-z0-9+/=_-]{24,}$/.test(v) && shannonEntropy(v) >= 3.0) return true;
  return false;
}

function strengthOf(value, provider) {
  const v = str(value).trim();
  if (WEAK_VALUES.has(v.toLowerCase())) return 'weak';
  if (v.length < 8) return 'weak';
  if (shannonEntropy(v) < 2.5 && v.length < 16) return 'weak';
  if (provider) return 'strong';
  if (shannonEntropy(v) >= 3.5) return 'strong';
  if (v.length >= 12) return 'medium';
  return 'weak';
}

function inferFormat(path) {
  const p = str(path).toLowerCase();
  if (/(^|\/)\.env(\.|$)/.test(p) || p.endsWith('.env')) return 'env';
  if (p.endsWith('.json')) return 'json';
  if (p.endsWith('.yml') || p.endsWith('.yaml')) return 'yaml';
  if (p.endsWith('.toml')) return 'toml';
  if (p.endsWith('.tf') || p.endsWith('.tfvars')) return 'terraform';
  if (p.endsWith('.sh')) return 'shell';
  return 'text';
}

function inferEnv(path) {
  const p = str(path).toLowerCase();
  if (/prod|production/.test(p)) return 'production';
  if (/staging|stage/.test(p)) return 'staging';
  if (/dev|development/.test(p)) return 'development';
  if (/local/.test(p)) return 'local';
  if (/test/.test(p)) return 'test';
  return 'default';
}

const REF_PATTERNS = [
  /\$\{([A-Za-z_][A-Za-z0-9_.]*)\}/g,
  /\$([A-Za-z_][A-Za-z0-9_]*)/g,
  /\{\{\s*\.?(?:Values|Env|Secrets)\.([A-Za-z_][A-Za-z0-9_.]*)\s*\}\}/g,
  /secrets\.([A-Za-z_][A-Za-z0-9_]*)/g,
  /env\.([A-Za-z_][A-Za-z0-9_]*)/g,
  /\$\(([A-Za-z_][A-Za-z0-9_]*)\)/g,
];

function extractRefs(text) {
  const refs = new Set();
  for (const re of REF_PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      refs.add(m[1]);
    }
  }
  return [...refs];
}

function normalizeFile(f, idx) {
  if (typeof f === 'string') return { path: `file-${idx}.env`, content: f };
  const path = str(f.path || f.name || `file-${idx}`);
  const content = str(f.content != null ? f.content : f.text != null ? f.text : '');
  return { path, content };
}

function parseInput(input) {
  if (input == null) throw new Error('input required');
  if (typeof input === 'string') {
    if (!input.trim()) throw new Error('empty input');
    return { files: [{ path: '.env', content: input }] };
  }
  if (Array.isArray(input)) {
    return { files: input.map(normalizeFile) };
  }
  if (typeof input === 'object') {
    if (Array.isArray(input.files)) return { files: input.files.map(normalizeFile) };
    if (input.text != null) return { files: [{ path: input.path || '.env', content: str(input.text) }] };
    if (input.content != null) return { files: [{ path: input.path || '.env', content: str(input.content) }] };
    // single file object with path+content already handled above; fallback: treat keys as files? no
    throw new Error('input must contain files[] or text/content');
  }
  throw new Error('invalid input');
}

// ---------- extractors ----------
function parseEnvEntries(content, file) {
  const entries = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    // export KEY=VALUE
    let m = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.]*)\s*=\s*(.*)$/);
    if (!m) {
      // KEY: value (yaml-ish in env? skip)
      continue;
    }
    const key = m[1];
    let rawVal = m[2].trim();
    // strip trailing comment
    let comment = '';
    if (rawVal.startsWith('"') || rawVal.startsWith("'")) {
      const quote = rawVal[0];
      const end = rawVal.indexOf(quote, 1);
      if (end > 0) {
        comment = rawVal.slice(end + 1).trim();
        rawVal = rawVal.slice(1, end);
      }
    } else {
      const ci = rawVal.indexOf(' #');
      if (ci >= 0) { comment = rawVal.slice(ci + 1).trim(); rawVal = rawVal.slice(0, ci).trim(); }
    }
    entries.push({ key, value: rawVal, line: i + 1, comment, format: 'env' });
  }
  return entries;
}

function parseJsonEntries(content, file) {
  const entries = [];
  let obj;
  try { obj = JSON.parse(content); } catch { return entries; }
  function walk(o, path) {
    if (o && typeof o === 'object' && !Array.isArray(o)) {
      for (const [k, v] of Object.entries(o)) walk(v, path ? path + '.' + k : k);
    } else if (Array.isArray(o)) {
      o.forEach((v, i) => walk(v, path + '[' + i + ']'));
    } else {
      const leafKey = path.split('.').pop().replace(/\[\d+\]$/, '');
      if (typeof o === 'string') {
        entries.push({ key: path, value: o, line: null, format: 'json' });
      } else if (typeof o === 'number' || typeof o === 'boolean') {
        // only treat as secret if name suggests
        if (isSecretKey(leafKey)) entries.push({ key: path, value: String(o), line: null, format: 'json' });
      }
    }
  }
  walk(obj, '');
  return entries;
}

function parseYamlEntries(content, file) {
  const entries = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    // list item: - KEY=VALUE or - KEY: VALUE
    let m = trimmed.match(/^-\s+([A-Za-z_][A-Za-z0-9_.-]*)\s*[:=]\s*(.*)$/);
    if (m) {
      entries.push({ key: m[1], value: stripYamlValue(m[2]), line: i + 1, format: 'yaml' });
      continue;
    }
    // KEY: VALUE
    m = trimmed.match(/^([A-Za-z_][A-Za-z0-9_.-]*)\s*:\s*(.+)$/);
    if (m && !m[1].match(/^(services|jobs|steps|env|environment|secretKeyRef|valueFrom|metadata|spec|data)$/i)) {
      const val = stripYamlValue(m[2]);
      if (val !== '' && !val.endsWith(':')) {
        entries.push({ key: m[1], value: val, line: i + 1, format: 'yaml' });
      }
      continue;
    }
    // KEY=VALUE (env style inside yaml)
    m = trimmed.match(/^([A-Za-z_][A-Za-z0-9_.]*)\s*=\s*(.*)$/);
    if (m) {
      entries.push({ key: m[1], value: stripYamlValue(m[2]), line: i + 1, format: 'yaml' });
    }
  }
  // secretKeyRef / valueFrom handling: capture name+key pairs
  // e.g. secretKeyRef: { name: db-creds, key: password }
  const refRe = /secretKeyRef:\s*\{?\s*name:\s*([^\s,}]+)\s*,?\s*key:\s*([^\s,}]+)/g;
  let mm;
  while ((mm = refRe.exec(content)) !== null) {
    entries.push({ key: `secretKeyRef.${mm[2]}`, value: `\${${mm[1]}/${mm[2]}}`, line: null, format: 'yaml', ref: true });
  }
  return entries;
}

function stripYamlValue(v) {
  v = str(v).trim();
  if (v.startsWith('"') || v.startsWith("'")) {
    const q = v[0];
    const end = v.indexOf(q, 1);
    if (end > 0) return v.slice(1, end);
  }
  // remove trailing comment
  const ci = v.indexOf(' #');
  if (ci >= 0) v = v.slice(0, ci).trim();
  return v;
}

function parseTomlEntries(content) {
  const entries = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith('#')) continue;
    const m = t.match(/^([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*)$/);
    if (m) entries.push({ key: m[1], value: stripYamlValue(m[2]), line: i + 1, format: 'toml' });
  }
  return entries;
}

function parseGenericEntries(content) {
  // fallback: env-style lines + yaml-ish + refs
  const entries = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t || t.startsWith('#') || t.startsWith('//')) continue;
    let m = t.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_.]*)\s*=\s*(.*)$/);
    if (m) { entries.push({ key: m[1], value: stripYamlValue(m[2]), line: i + 1, format: 'text' }); continue; }
    m = t.match(/^([A-Za-z_][A-Za-z0-9_.-]*)\s*:\s*(.+)$/);
    if (m) { entries.push({ key: m[1], value: stripYamlValue(m[2]), line: i + 1, format: 'text' }); }
  }
  return entries;
}

function extractEntries(file) {
  const fmt = inferFormat(file.path);
  let entries = [];
  if (fmt === 'env' || fmt === 'shell') entries = parseEnvEntries(file.content, file);
  else if (fmt === 'json') entries = parseJsonEntries(file.content, file);
  else if (fmt === 'yaml') entries = parseYamlEntries(file.content, file);
  else if (fmt === 'toml' || fmt === 'terraform') entries = parseTomlEntries(file.content, file);
  else entries = parseGenericEntries(file.content, file);
  // fallback: if no entries found, try generic
  if (entries.length === 0) entries = parseGenericEntries(file.content, file);
  // de-dupe exact duplicates
  const seen = new Set();
  const out = [];
  for (const e of entries) {
    const k = `${e.line}|${e.key}|${e.value}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
  }
  return out;
}

function extractConsumers(file, content) {
  const consumers = [];
  const fmt = inferFormat(file.path);
  if (fmt === 'yaml') {
    // docker-compose services
    const lines = content.split(/\r?\n/);
    let inServices = false;
    let servicesIndent = -1;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*services:\s*$/.test(line)) { inServices = true; servicesIndent = line.search(/\S/); continue; }
      if (inServices) {
        if (line.trim() === '' ) continue;
        const indent = line.search(/\S/);
        if (indent <= servicesIndent && line.trim() !== '') { inServices = false; continue; }
        if (indent === servicesIndent + 2) {
          const m = line.trim().match(/^([A-Za-z0-9_-]+):/);
          if (m) consumers.push({ name: m[1], kind: 'service', file: file.path });
        }
      }
    }
    // k8s metadata name
    const nameRe = /metadata:\s*\n\s*name:\s*([A-Za-z0-9_.-]+)/g;
    let m;
    while ((m = nameRe.exec(content)) !== null) consumers.push({ name: m[1], kind: 'workload', file: file.path });
    // github actions jobs
    const jobsIdx = content.indexOf('jobs:');
    if (jobsIdx >= 0) {
      // collect top-level under jobs:
      const after = content.slice(jobsIdx);
      const jobRe = /^  ([A-Za-z0-9_-]+):\s*$/gm;
      let jm;
      while ((jm = jobRe.exec(after)) !== null) consumers.push({ name: jm[1], kind: 'job', file: file.path });
    }
  }
  if (consumers.length === 0) consumers.push({ name: file.path, kind: 'file', file: file.path });
  // de-dupe
  const seen = new Set();
  return consumers.filter(c => { const k = c.name + '|' + c.kind; if (seen.has(k)) return false; seen.add(k); return true; });
}
// ---------- analysis ----------
function buildSecretRecords(files) {
  const out = [];
  for (const f of files) {
    const entries = extractEntries(f);
    const consumers = extractConsumers(f, f.content);
    const refs = extractRefs(f.content);
    out.push({ path: f.path, content: f.content, format: inferFormat(f.path), env: inferEnv(f.path), entries, consumers, refs });
  }
  return out;
}

function normalizeKeyForMatch(k) {
  return str(k).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function analyze(input) {
  const { files } = parseInput(input);
  const records = buildSecretRecords(files);

  const rawEntries = [];
  for (const r of records) {
    for (const e of r.entries) {
      rawEntries.push({ file: r.path, env: r.env, format: r.format, line: e.line, key: e.key, value: str(e.value), comment: e.comment });
    }
  }

  const secretEntries = [];
  for (const e of rawEntries) {
    if (e.key.startsWith('secretKeyRef.')) continue;
    if (/\$\{|\{\{/.test(e.value)) continue;
    const DENY = new Set(['file','uses','image','name','runs-on','needs','container','command','args','port','version','kind','apiVersion']);
    if (DENY.has(e.key.toLowerCase()) && !detectProvider(e.value)) continue;
    if (!isSecretValue(e.value, e.key)) continue;
    const provider = detectProvider(e.value);
    secretEntries.push({
      ...e,
      provider: provider ? provider.id : null,
      providerName: provider ? provider.name : null,
      strength: strengthOf(e.value, provider),
      weak: WEAK_VALUES.has(str(e.value).trim().toLowerCase()) || str(e.value).trim().length < 8,
      entropy: shannonEntropy(str(e.value).trim()),
      hash: shortHash(str(e.value).trim()),
    });
  }

  const secretMap = new Map();
  for (const e of secretEntries) {
    if (!secretMap.has(e.hash)) {
      secretMap.set(e.hash, {
        id: `sec:${e.hash}`,
        hash: e.hash,
        valuePreview: maskValue(e.value),
        keys: new Set(),
        providers: new Set(),
        strengths: new Set(),
        files: new Set(),
        envs: new Set(),
        consumers: new Set(),
        entries: [],
        weak: false,
        entropy: e.entropy,
      });
    }
    const node = secretMap.get(e.hash);
    node.keys.add(e.key);
    if (e.provider) node.providers.add(e.providerName);
    node.strengths.add(e.strength);
    node.files.add(e.file);
    node.envs.add(e.env);
    node.entries.push(e);
    if (e.weak) node.weak = true;
    node.entropy = Math.max(node.entropy, e.entropy);
  }

  const consumerSet = new Set();
  for (const r of records) {
    for (const c of r.consumers) consumerSet.add(c.name);
  }
  const fileConsumers = new Map(records.map(r => [r.path, r.consumers.map(c => c.name)]));

  for (const node of secretMap.values()) {
    for (const e of node.entries) {
      const cs = fileConsumers.get(e.file) || [];
      for (const c of cs) { node.consumers.add(c); }
    }
  }

  const secretNodes = [...secretMap.values()].map(n => ({
    id: n.id,
    hash: n.hash,
    valuePreview: n.valuePreview,
    keys: [...n.keys],
    providers: [...n.providers],
    strength: n.strengths.has('weak') ? 'weak' : (n.strengths.has('medium') ? 'medium' : 'strong'),
    weak: n.weak,
    entropy: Number(n.entropy.toFixed(3)),
    files: [...n.files],
    envs: [...n.envs],
    consumers: [...n.consumers],
    entryCount: n.entries.length,
    blastScore: 0,
  }));

  for (const n of secretNodes) {
    n.blastScore = n.files.length + n.consumers.length + (n.keys.length - 1) * 2 + (n.weak ? 3 : 0) + (n.providers.length ? 2 : 0);
  }

  const fileNodes = records.map(r => ({
    id: `file:${r.path}`,
    path: r.path,
    format: r.format,
    env: r.env,
    secretCount: secretEntries.filter(e => e.file === r.path).length,
    totalEntries: r.entries.length,
    consumers: fileConsumers.get(r.path) || [],
  }));

  const consumerNodes = [...consumerSet].map(name => ({
    id: `consumer:${name}`,
    name,
    files: records.filter(r => (fileConsumers.get(r.path) || []).includes(name)).map(r => r.path),
  }));

  const edges = [];
  for (const e of secretEntries) {
    edges.push({ from: `file:${e.file}`, to: `sec:${e.hash}`, type: 'contains', key: e.key, line: e.line, env: e.env });
  }
  for (const r of records) {
    for (const c of (fileConsumers.get(r.path) || [])) {
      const secsInFile = new Set(secretEntries.filter(e => e.file === r.path).map(e => e.hash));
      for (const h of secsInFile) {
        edges.push({ from: `consumer:${c}`, to: `sec:${h}`, type: 'uses', file: r.path });
      }
    }
  }
  const edgeSeen = new Set();
  const uniqEdges = edges.filter(ed => {
    const k = `${ed.from}|${ed.to}|${ed.type}|${ed.key || ''}`;
    if (edgeSeen.has(k)) return false;
    edgeSeen.add(k);
    return true;
  });

  const findings = [];
  for (const n of secretNodes) {
    if (n.weak) findings.push({ kind: 'weak-secret', severity: 'high', secretId: n.id, message: `Secret "${n.keys[0]}" is weak or too short (entropy ${n.entropy}).`, files: n.files });
  }
  for (const n of secretNodes) {
    if (n.keys.length > 1) findings.push({ kind: 'value-reuse', severity: 'medium', secretId: n.id, message: `Same secret value reused under ${n.keys.length} keys: ${n.keys.join(', ')}.`, files: n.files });
  }
  for (const e of secretEntries) {
    if (/\.(example|sample|template|dist)$/i.test(e.file) || e.file.includes('.example')) {
      findings.push({ kind: 'secret-in-template', severity: 'high', secretId: `sec:${e.hash}`, message: `Real-looking secret in template file ${e.file} (key ${e.key}).`, files: [e.file] });
    }
  }
  const allKeys = new Set(rawEntries.map(e => e.key));
  const envs = [...new Set(records.map(r => r.env))];
  for (const k of allKeys) {
    const presentIn = envs.filter(env => records.some(r => r.env === env && r.entries.some(e => e.key === k)));
    const missingIn = envs.filter(env => !presentIn.includes(env));
    if (presentIn.length > 0 && missingIn.length > 0 && envs.length > 1) {
      findings.push({ kind: 'env-drift-missing', severity: 'medium', key: k, message: `Key "${k}" present in [${presentIn.join(', ')}] but missing in [${missingIn.join(', ')}].`, envs: { presentIn, missingIn } });
    }
  }
  for (const k of allKeys) {
    const byEnv = new Map();
    for (const e of secretEntries) {
      if (e.key !== k) continue;
      if (!byEnv.has(e.env)) byEnv.set(e.env, new Set());
      byEnv.get(e.env).add(e.hash);
    }
    const envsWith = [...byEnv.keys()];
    if (envsWith.length > 1) {
      const hashes = new Set([...byEnv.values()].flatMap(s => [...s]));
      if (hashes.size > 1) {
        findings.push({ kind: 'env-drift-value', severity: 'low', key: k, message: `Key "${k}" has different values across environments: ${envsWith.join(', ')}.`, envs: envsWith });
      }
    }
  }

  const definedKeys = new Set(rawEntries.map(e => e.key));
  const allRefs = new Set();
  for (const r of records) for (const ref of r.refs) allRefs.add(ref);
  for (const ref of allRefs) {
    if (!definedKeys.has(ref)) {
      const norm = normalizeKeyForMatch(ref);
      const found = [...definedKeys].some(k => normalizeKeyForMatch(k) === norm);
      if (!found) findings.push({ kind: 'undefined-reference', severity: 'medium', key: ref, message: `Reference "${ref}" is used but never defined in any file.` });
    }
  }
  if (allRefs.size > 0) {
    for (const k of definedKeys) {
      const isRef = allRefs.has(k) || [...allRefs].some(r => normalizeKeyForMatch(r) === normalizeKeyForMatch(k));
      const e = secretEntries.find(x => x.key === k);
      if (e && !isRef) {
        findings.push({ kind: 'possibly-unused', severity: 'low', key: k, message: `Secret key "${k}" is defined but not referenced anywhere in the scanned files.` });
      }
    }
  }

  const envComparison = {};
  for (const env of envs) {
    const ks = new Set(records.filter(r => r.env === env).flatMap(r => r.entries.map(e => e.key)));
    envComparison[env] = { keys: [...ks], count: ks.size, files: records.filter(r => r.env === env).map(r => r.path) };
  }

  const dupGroups = secretNodes.filter(n => n.keys.length > 1).map(n => ({ secretId: n.id, keys: n.keys, files: n.files }));

  const summary = {
    files: records.length,
    secrets: secretNodes.length,
    secretOccurrences: secretEntries.length,
    consumers: consumerNodes.length,
    findings: findings.length,
    highFindings: findings.filter(f => f.severity === 'high').length,
    weakSecrets: secretNodes.filter(n => n.weak).length,
    reusedValues: secretNodes.filter(n => n.keys.length > 1).length,
    envs: envs.length,
    totalBlastScore: secretNodes.reduce((a, n) => a + n.blastScore, 0),
  };

  const snapshot = {
    format: 'secretgraph',
    version: '1.0.0',
    files: records.map(r => ({ path: r.path, format: r.format, env: r.env, entries: r.entries.map(e => ({ key: e.key, value: maskValue(e.value), line: e.line })), consumers: r.consumers, refs: r.refs })),
    secretEntries: secretEntries.map(e => ({ ...e, value: maskValue(e.value) })),
    secrets: secretNodes,
    fileNodes,
    consumerNodes,
    edges: uniqEdges,
    findings,
    envs,
    envComparison,
    dupGroups,
    summary,
  };
  return snapshot;
}

function maskValue(v) {
  const s = str(v);
  if (s.length <= 4) return '•'.repeat(s.length);
  if (s.length <= 8) return s.slice(0, 2) + '•'.repeat(s.length - 2);
  return s.slice(0, 4) + '•'.repeat(Math.min(s.length - 4, 12)) + (s.length > 16 ? '…' : '');
}

function rotate(snapshot, secretId) {
  const sec = (snapshot.secrets || []).find(s => s.id === secretId);
  if (!sec) throw new Error('secret not found');
  const occurrences = (snapshot.secretEntries || []).filter(e => e.hash === sec.hash);
  const byFile = {};
  for (const o of occurrences) {
    if (!byFile[o.file]) byFile[o.file] = [];
    byFile[o.file].push({ key: o.key, line: o.line, env: o.env });
  }
  return {
    secretId,
    hash: sec.hash,
    keys: sec.keys,
    files: sec.files,
    consumers: sec.consumers,
    occurrenceCount: occurrences.length,
    byFile,
    mustUpdateCount: occurrences.length,
    estimatedBreakage: sec.consumers.length + sec.files.length,
    note: 'Rotate by updating every occurrence listed; revoke old value only after all consumers confirmed.',
  };
}

function redact(snapshot) {
  const copy = JSON.parse(JSON.stringify(snapshot));
  copy.redacted = true;
  return copy;
}

export { analyze, rotate, redact };
export default { analyze, rotate, redact };
