'use strict';

// Secret exposure graph builder
function buildExposureGraph(secrets) {
  const nodes = new Map();
  const edges = [];
  for (const s of secrets) {
    if (!nodes.has(s.value)) nodes.set(s.value, { id: s.value.slice(0,8), type: 'secret', files: new Set() });
    nodes.get(s.value).files.add(s.file);
    if (!nodes.has(s.file)) nodes.set(s.file, { id: s.file, type: 'file', secrets: new Set() });
    nodes.get(s.file).secrets.add(s.value);
    edges.push({ from: s.file, to: s.value.slice(0,8), type: 'contains' });
  }
  return { nodes: [...nodes.values()].map(n => ({ ...n, files: n.files ? [...n.files] : undefined, secrets: n.secrets ? [...n.secrets] : undefined })), edges, secretCount: [...nodes.values()].filter(n => n.type === 'secret').length };
}

// Blast radius calculation
function blastRadius(secrets, targetValue) {
  const affectedFiles = new Set(secrets.filter(s => s.value === targetValue).map(s => s.file));
  const relatedSecrets = new Set();
  for (const s of secrets) {
    if (affectedFiles.has(s.file)) relatedSecrets.add(s.value);
  }
  return { targetValue: targetValue.slice(0,8) + '...', affectedFiles: affectedFiles.size, relatedSecrets: relatedSecrets.size - 1, blastRadius: affectedFiles.size > 5 ? 'critical' : affectedFiles.size > 2 ? 'high' : 'medium' };
}

// Secret rotation planner
function rotationPlan(secrets) {
  const uniqueSecrets = new Set(secrets.map(s => s.value));
  const plan = [];
  for (const secret of uniqueSecrets) {
    const affected = secrets.filter(s => s.value === secret);
    plan.push({ secret: secret.slice(0,8) + '...', files: [...new Set(affected.map(s => s.file))], priority: affected.length > 3 ? 'high' : 'medium', estimatedEffort: affected.length * 15 + ' min' });
  }
  return plan.sort((a, b) => (a.priority === 'high' ? -1 : 1));
}

// Format-invariant detection (detect secrets across formats)
function formatInvariantScan(text) {
  const findings = [];
  // Base64 encoded secrets
  const base64Matches = text.match(/[A-Za-z0-9+\/]{20,}={0,2}/g) || [];
  for (const m of base64Matches) {
    try {
      const decoded = Buffer.from(m, 'base64').toString('utf8');
      if (/[a-zA-Z0-9]{8,}/.test(decoded) && decoded.length > 8) {
        findings.push({ type: 'base64-encoded', value: m.slice(0, 20) + '...', decoded: decoded.slice(0, 20) + '...' });
      }
    } catch (e) {}
  }
  // Hex encoded
  const hexMatches = text.match(/[0-9a-fA-F]{32,}/g) || [];
  for (const m of hexMatches) {
    findings.push({ type: 'hex-encoded', value: m.slice(0, 20) + '...' });
  }
  // URL encoded
  const urlEncoded = text.match(/%[0-9a-fA-F]{2}/g) || [];
  if (urlEncoded.length > 5) {
    findings.push({ type: 'url-encoded', count: urlEncoded.length });
  }
  return findings;
}

export { buildExposureGraph, blastRadius, rotationPlan, formatInvariantScan };