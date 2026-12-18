# SecretGraph

Offline secret-exposure graph. Load any mix of `.env`, Docker Compose, Kubernetes, GitHub Actions, Terraform and JSON config files. SecretGraph finds secrets by value and by name, builds a graph of every file and consumer that touches each secret, and simulates what breaks when you rotate one.

One Node process. Zero npm dependencies. Zero network calls.

## Why it is different

Secret scanners (gitleaks, TruffleHog, detect-secrets) stop at "a secret is here". Secret managers (Doppler, Vault) store values but do not read your raw config files. `keyspan` builds a blast-radius graph, but it needs gitleaks/trufflehog findings as entry points and focuses on Kubernetes/CI ownership. SecretGraph reads raw config files directly with no external scanner, groups secrets by **value** (so any format is covered), and adds an interactive rotation blast-radius simulation plus environment drift and hygiene findings.

See `docs/PRIOR_ART.md` for sources and gaps.

## Run

```bash
node src/cli.js serve --port 8170
# open http://127.0.0.1:8170
```

Or with Docker:

```bash
docker compose up
```

## Features

- **Cross-format extraction**: `.env`, YAML (Compose/K8s/Actions), JSON, TOML/Terraform, shell, generic text.
- **Detection**: provider patterns (AWS, GitHub, Stripe, OpenAI, Anthropic, Slack, JWT, PEM, DB URIs, ...), secret-like key names, Shannon entropy.
- **Exposure graph**: secrets, files and consumers as nodes; `contains` and `uses` edges.
- **Rotation blast-radius simulation**: pick a secret, see every file/line/key that must change and which consumers break.
- **Hygiene findings**: weak secrets, reused values, secrets in template files, env drift (missing keys, value divergence), undefined references, possibly-unused keys.
- **Environment comparison**: keys per environment.
- **Redaction**: API returns masked values only; no raw secret leaves the engine.

## API

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/api/health` | — | `{status, version}` |
| GET | `/api/demo` | — | `{files}` |
| POST | `/api/analyze` | `{files:[{path,content}]}` or `{text,path}` | snapshot |
| POST | `/api/rotate` | `{snapshot, secretId}` or `{files, secretId}` | blast-radius report |
| POST | `/api/redact` | `{snapshot}` or `{files}` | redacted snapshot |

## Tests

```bash
npm test
npm run lint
node scripts/benchmark.js
```

## Docs

- `docs/PRIOR_ART.md` — what exists, what we differ on.
- `docs/ARCHITECTURE.md` — engine and UI design.
- `docs/API.md` — endpoint details.
- `docs/BENCHMARKS.md` — measured numbers.
