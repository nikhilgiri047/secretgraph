# Architecture

## Process

- `src/engine.js` — pure analysis. No I/O, no network.
- `src/server.js` — `node:http` static + JSON API with strict CSP.
- `src/cli.js` — `serve [--port] [--host]`.
- `src/demo.js` — embedded multi-format demo files.
- `static/` — vanilla HTML/CSS/JS UI, no CDN.

## Engine pipeline

1. `parseInput` accepts `{files:[...]}`, `{text}`, `{content}`, a string, or an array.
2. Per file: infer `format` from path, infer `env` from filename (`production`, `staging`, `development`, `local`, `test`, default).
3. Extractors per format:
   - `.env`/shell: `KEY=VALUE`, quoted values, trailing comments.
   - JSON: recursive walk, leaf strings and secret-like numbers.
   - YAML: `key: value`, list `- KEY=VALUE`, plus `secretKeyRef {name,key}`.
   - TOML/Terraform: `key = value`.
   - Generic fallback.
4. References (`${VAR}`, `$VAR`, `{{ .Values.X }}`, `secrets.X`, `env.X`, `$(X)`) are collected per file.
5. Consumers: Compose service names, Kubernetes `metadata.name`, Actions job names; fallback = file path.
6. Secret classification: provider regex, secret-like key name, Shannon entropy thresholds (16+ chars and >=3.6 bits, or 24+ chars and >=3.0), skipping reference values and structural keys.
7. Group secret occurrences by SHA-256 of the trimmed value (first 12 hex) -> one node per value.
8. Blast score = files + consumers + 2*(keys-1) + weak bonus + provider bonus.
9. Graph edges: `file -> secret` (`contains`), `consumer -> secret` (`uses`).
10. Findings: weak-secret, value-reuse, secret-in-template, env-drift-missing, env-drift-value, undefined-reference, possibly-unused.
11. Values are masked in every output (first 4 chars + dots).

## Rotation simulation

`rotate(snapshot, secretId)` returns occurrences grouped by file with key/line/env, plus consumers, occurrence count and estimated breakage.

## UI

- Vanilla JS. State in `static/app.js`.
- Graph: deterministic force-directed or radial layout rendered to SVG. Nodes: secret (amber circle), file (violet rect), consumer (teal diamond). Click a node to highlight its edges and open the detail panel. `Esc` clears selection.
- Views: Graph, Inventory, Findings, Environments, Rotation.
- Theme toggle persisted in localStorage. `prefers-reduced-motion` respected. 360px layout with no horizontal overflow.

## Constraints

- No AI/LLM calls, no cloud credentials, no network at runtime.
- Zero npm dependencies.
