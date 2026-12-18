# SecretGraph

Offline cross-format secret-exposure graph with rotation blast-radius simulation built
from raw config files and value-based grouping, with zero external scanners.

SecretGraph finds secrets by value and by name across `.env`, Docker Compose, Kubernetes,
GitHub Actions, Terraform and JSON config, builds a graph of every file and consumer that
touches each secret, and simulates what breaks when you rotate one.

One Node process. Zero npm dependencies. Zero network calls.

## Demo snapshot

```
7 files · 16 secrets · 48 findings · 3 environments · 9 consumers
analyzed in 1.0916 ms · rotation report in 0.0080 ms
```

## Top README

Load a `.env` alongside a Kubernetes manifest and a GitHub Actions workflow. SecretGraph
tells you the same `DATABASE_URL` is in four files, who consumes it, what becomes
unhealthy if it changes, and whether any value is shared with `STRIPE_KEY`.

## World-first capability

**Offline cross-format secret-exposure graph with rotation blast-radius simulation built
from raw config files and value-based grouping, with zero external scanners.**

No external scanner required: SecretGraph extracts sessions directly from `.env`, Compose,
K8s, GitHub Actions, Terraform and JSON. Groups by secret value hash, like
`omerta`/`rotate-cli`, so the same secret in different formats is one node with one blast
radius. Interactive browser graph (secrets / files / consumers) plus a rotation simulation
that lists every file, line and key to change and the consumers that break. Environment
drift and hygiene findings in the same pass.

Honest scope: static, offline exposure mapper and rotation planner — not a live credential
validator (no network — no credentials needed).

## Run

```bash
npm install            # one-time, no runtime deps
node src/cli.js serve --port 8170
# open http://127.0.0.1:8170
```

Or with Docker / compose:

```bash
docker compose up
```

## Screen

![secret exposure graph](docs/screenshots/overview.png)

## Out-edge against the field

| Capability | Gitleaks | TruffleHog | Detect-secrets / dotenv-sentinel | keyspan | SecretGraph |
| --- | --- | --- | --- | --- | --- |
| Standard VPN open-source, rules-based, entry from Scanner gitleaks ¶ | Yes | Yes | Yes | No (uses findings as input) | Yes |
| Reads raw config of multiple formats directly | No | No | Partial (.env) | No | Yes |
| Groups same secret value across formats as one node | No | No | No | Yes (value hash) | Yes |
| Interactive browser graph (secrets / files / consumers) | No | No | No | CLI only, CI/K8s focus | Yes |
| Rotation blast-radius simulation (file · line · key · consumers) | No | No | No | CLI (ownership, not raw config) | Yes |
| Environment drift and hygiene findings in pass | No | No | Partial (validate against example file) | No | Yes |
| No network / no cloud | Yes | Partial (verification) | Yes | Yes | Yes |
| Zero external scanner needed | Yes (owns) | Yes | Yes | No | Yes |

## Docs

- `docs/API.md` — endpoints, body, response shapes
- `docs/ARCHITECTURE.md` — pipeline, extractors, group logic, blast score, graph
- `docs/BENCHMARKS.md` — measured numbers and method
- `docs/PRIOR_ART.md` — sources and what each tool leaves out

## Security hygiene

The engine masks values everywhere: API returns masked values only, no raw secret leaves
the engine. Findings report the key name and key length only, not the value.

## Rotate simulation

`POST /api/rotate` with `{snapshot, secretId}` or `{files, secretId}` returns:
- `secretId`, `hash`, `keys` (all alias forms)
- `byFile` — every file/line/key/env to change
- `consumers` — services that break
- `occurrenceCount`, `mustUpdateCount`, `estimatedBreakage`
- `note` — plain-English explanation

## Tests

```bash
npm test          # 17 tests: 10 engine + 7 API
npm run lint      # syntax checks
node scripts/benchmark.js
```

## Why this project matters

For a small team or a solo maintainer, SecretGraph is the difference between:

- thinking you have secrets in config (and not knowing the blast radius) and
- seeing the exact file and line for each secret, who uses it, and what breaks if you
  rotate it

Especially useful for:
- onboarding to a repo with scattered `.env` and CI configs
- planning bulk secret rotation without a vault
- auditing environment drift across staging / prod / development
- presenting the whole chain to a reviewer who wants evidence, not alerts

## License

MIT
