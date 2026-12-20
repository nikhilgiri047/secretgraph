# secretgraph

> **Most secret scanners find secrets. SecretGraph shows what breaks when you rotate one.**

Offline cross-format secret-exposure graph with rotation blast-radius simulation, environment drift detection, and redacted findings. Zero dependencies. Runs entirely offline.

**Who it's for:** onboarding to a repo with scattered .env and CI configs, planning bulk secret rotation without a vault, and auditing environment drift across staging and production.

<p align="center">
  <a href="https://github.com/nikhilgiri047/secretgraph/actions/workflows/ci.yml"><img src="https://github.com/nikhilgiri047/secretgraph/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/nikhilgiri047/secretgraph/releases"><img src="https://img.shields.io/github/v/release/nikhilgiri047/secretgraph?color=7c3aed&label=release" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e.svg" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/runtime-Node.js%2018%2B-339933?logo=node.js&logoColor=white" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/dependencies-zero-0ea5e9" alt="Zero dependencies" />
</p>

<p align="center">
  <img src="docs/screenshots/overview.png" alt="SecretGraph dashboard: exposure graph, rotation blast radius, and hygiene findings" width="100%" />
</p>

### The 4 analysis features

Load your config files and receive:

- **Cross-format extraction** — .env, YAML, JSON, TOML, Terraform, shell, generic text
- **Exposure graph** — secrets, files, and consumers as nodes with contains and uses edges
- **Rotation blast-radius** — simulation of what breaks when you rotate a secret
- **Hygiene findings** — weak secrets, reused values, secrets in templates, env drift

### What you'll get

Analyze your configs and receive:

- **Cross-format extraction** — .env, YAML, JSON, TOML, Terraform, shell, generic text
- **Provider patterns** — AWS, GitHub, Stripe, OpenAI, Anthropic, Slack, JWT, PEM, DB URIs
- **Secret-like names** — and Shannon entropy detection
- **Exposure graph** — secrets, files, and consumers as nodes
- **Rotation blast-radius simulation** — pick a secret, see every file, line, key, and consumer
- **Hygiene findings** — weak secrets, reused values, secrets in templates, env drift, undefined and unused keys
- **Redaction** — API returns masked values only; no raw secret leaves the engine
- **Demo workspace** — 7 files, 16 secrets, 48 findings, 3 environments, 9 consumers
- **Local dashboard** — with graph view
- **Zero runtime dependencies**

## Contents

- [Why secretgraph?](#why-secretgraph)
- [Key features](#key-features)
- [Quick start](#quick-start)
- [Example output](#example-output)
- [The 4 analysis features](#the-4-analysis-features)
- [How it works](#how-it-works)
- [API](#api)
- [Dashboard](#dashboard)
- [Limitations](#limitations)
- [Documentation](#documentation)
- [FAQ](#faq)
- [Getting help](#getting-help)
- [Contributing](#contributing)
- [License](#license)
- [Roadmap](#roadmap)

## Why secretgraph?

Gitleaks and TruffleHog find secrets. SecretGraph shows what breaks when you rotate one. Load any mix of .env, Compose, Kubernetes, GitHub Actions, Terraform, and JSON configs. SecretGraph finds secrets by value and by name, builds a graph of every file and consumer that touches each secret, and simulates rotation blast radius.

| | SecretGraph | Typical alternative |
| --- | :---: | :---: |
| Maps what uses each secret | Yes | Finding list only |
| Simulates rotation blast radius | Yes | No |
| Multiple config formats in one graph | Yes | Per-format tools |
| Environment drift detection | Yes | Manual |

## Key features

- Cross-format extraction: .env, YAML, JSON, TOML, Terraform, shell, generic text
- Provider patterns (AWS, GitHub, Stripe, OpenAI, Anthropic, Slack, JWT, PEM, DB URIs), secret-like names, and Shannon entropy
- Exposure graph: secrets, files, and consumers as nodes with contains and uses edges
- Rotation blast-radius simulation: pick a secret and see every file, line, key, and consumer to change
- Hygiene findings: weak secrets, reused values, secrets in templates, env drift, undefined and unused keys
- Redaction: API returns masked values only; no raw secret leaves the engine
- Demo workspace: 7 files, 16 secrets, 48 findings, 3 environments, 9 consumers
- Local dashboard with graph view; zero runtime dependencies

## Quick start

**Requirements:** Node.js 18+. Zero runtime dependencies.

1. Install:

   ```bash
   npm install
   ```

2. Start the dashboard:

   ```bash
   node src/cli.js serve --port 8170
   ```

   Open http://127.0.0.1:8170 for a demo graph with 16 secrets across 7 files.

3. Run tests:

   ```bash
   npm test
   ```

## Example output

```
SecretGraph v1.0.0
Demo workspace: 7 files, 16 secrets, 3 environments, 9 consumers

Secrets found:
  1. AWS Access Key (AKIA...) — 3 files, 2 consumers
  2. Database URL — 2 files, 3 consumers
  3. GitHub Token — 1 file, 1 consumer
  4. OpenAI API Key — 2 files, 1 consumer

Rotation blast radius (AWS Access Key):
  Files to change: 3
  Lines to change: 5
  Consumers affected: 2
  Environments: production, staging
  Estimated effort: 15 minutes

Hygiene findings:
  ⚠️  Weak secret: "password123" (low entropy)
  ⚠️  Reused value: same secret in 2 files
  ⚠️  Secret in template: .env.example contains real value
  ⚠️  Env drift: production has 2 extra keys
  ⚠️  Undefined key: API_KEY referenced but not defined
```

## The 4 analysis features

**Cross-format extraction** — .env, YAML, JSON, TOML, Terraform, shell, generic text. One tool for all config formats.

**Exposure graph** — secrets, files, and consumers as nodes with contains and uses edges. See the full blast radius of each secret.

**Rotation blast-radius** — simulation of what breaks when you rotate a secret. Pick a secret and see every file, line, key, and consumer.

**Hygiene findings** — weak secrets, reused values, secrets in templates, env drift, undefined and unused keys. Know your secret hygiene.

## How it works

The analysis is deterministic and explainable. Core building blocks:

- Shannon entropy for secret detection
- Exposure graph and blast-radius scoring
- Format-invariant value matching
- Redaction for API safety

Every result is computed locally. No cloud calls, no telemetry, no hidden heuristics.

## API

```js
import { analyze, extractSecrets, buildGraph, simulateRotation } from 'secretgraph';

const result = analyze('./configs');
console.log(result.secrets.length, 'secrets,', result.findings.length, 'findings');

const secrets = extractSecrets(result);
console.log(secrets[0].type, secrets[0].files, secrets[0].consumers);

const graph = buildGraph(result);
console.log(graph.nodes, graph.edges);

const rotation = simulateRotation(result, 'AWS Access Key');
console.log(rotation.files, rotation.lines, rotation.consumers, rotation.environments);
```

Advanced helpers are available on the same instance: `getHygiene, getRedactedValues, getEnvDrift, getWeakSecrets`.

## Dashboard

The local dashboard (`ui/dashboard.html`) shows the exposure graph, rotation blast radius, and hygiene findings. It supports light and dark themes. It runs fully offline: no CDNs, no network calls.

## Limitations

- Input must be config files (.env, YAML, JSON, TOML, Terraform, shell, text).
- Secret detection uses pattern matching and entropy; some secrets may be missed.
- Rotation simulation assumes static config; dynamic references are not tracked.
- The dashboard shows sample data; load your own configs to see real numbers.

## Documentation

- [`docs/`](docs/) — architecture, API, and benchmarks (API.md, ARCHITECTURE.md, BENCHMARKS.md, SHOULD.md)
- [PRIOR_ART.md](PRIOR_ART.md) — prior art and where this project adds value
- [SECURITY.md](SECURITY.md) — how to report a vulnerability
- [CONTRIBUTING.md](CONTRIBUTING.md) — development setup and pull request rules
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards

## FAQ

**Does it run in a browser?** The dashboard is plain HTML/CSS/JS and works offline. The secretgraph engine runs on Node.js.

**Can I use it in CI?** Yes. Call the API functions in a Node script and fail the build on hygiene findings.

**Does it send data anywhere?** No. All computation runs on your machine. No raw secret leaves the engine.

**Why not just use gitleaks?** Gitleaks finds secrets. SecretGraph shows what breaks when you rotate one.

## Getting help

- Open an [issue](https://github.com/nikhilgiri047/secretgraph/issues) for bugs or feature requests.
- Start a [discussion](https://github.com/nikhilgiri047/secretgraph/discussions) for questions.
- See [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the test suite, and keep changes focused.

```bash
npm install
npm test
```

## License

MIT &copy; [nikhilgiri047](https://github.com/nikhilgiri047/secretgraph). See [LICENSE](LICENSE). This project is free to use, modify, and distribute.

## Roadmap

- [ ] GitHub Action for CI secret scanning
- [ ] More config formats (Ansible, Helm, etc.)
- [ ] VS Code extension with inline findings
- [ ] Integration with secret managers (Vault, AWS Secrets Manager)

## Star this repo

If secretgraph helps you manage your secrets, please star the repo. It helps others discover the project.

## Star history

<p align="center">
  <a href="https://star-history.com/#nikhilgiri047/secretgraph&Date"><img src="https://api.star-history.com/svg?repos=nikhilgiri047/secretgraph&type=Date" alt="Star history chart" width="600" /></a>
</p>
