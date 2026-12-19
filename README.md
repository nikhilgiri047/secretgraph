<div align="center">
  <img src="docs/banner.svg" alt="SecretGraph banner" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/nikhilgiri047/secretgraph/actions/workflows/ci.yml"><img src="https://github.com/nikhilgiri047/secretgraph/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/nikhilgiri047/secretgraph/releases"><img src="https://img.shields.io/github/v/release/nikhilgiri047/secretgraph?color=7c3aed&label=release" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e.svg" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/runtime-Node.js%2018%2B-339933?logo=node.js&logoColor=white" alt="Node.js 18+" />
  <a href="https://github.com/nikhilgiri047/secretgraph/stargazers"><img src="https://img.shields.io/github/stars/nikhilgiri047/secretgraph?style=social" alt="GitHub stars" /></a>
</p>

<h3 align="center">Find secrets across config files — and see exactly what breaks before you rotate one.</h3>

<p align="center">Offline cross-format secret-exposure graph with rotation blast-radius simulation, environment drift detection, and redacted findings.</p>

<p align="center">
  <a href="#quick-start"><strong>Quick start</strong></a> &middot;
  <a href="#key-features"><strong>Features</strong></a> &middot;
  <a href="#how-it-works"><strong>How it works</strong></a> &middot;
  <a href="https://github.com/nikhilgiri047/secretgraph/discussions"><strong>Discussions</strong></a>
</p>

<p align="center">
  <img src="docs/screenshots/overview.png" alt="SecretGraph dashboard" width="100%" />
</p>

## Why SecretGraph?

Gitleaks and TruffleHog find secrets. SecretGraph shows what breaks when you rotate one. Load any mix of .env, Compose, Kubernetes, GitHub Actions, Terraform, and JSON configs. SecretGraph finds secrets by value and by name, builds a graph of every file and consumer that touches each secret, and simulates rotation blast radius.

| | SecretGraph | Typical alternative |
| --- | :---: | :---: |
| Maps what uses each secret | Yes | Finding list only |
| Simulates rotation blast radius | Yes | No |
| Multiple config formats in one graph | Yes | Per-format tools |

## Who it's for

- Onboarding to a repo with scattered .env and CI configs
- Planning bulk secret rotation without a vault
- Auditing environment drift across staging and production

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

```bash
npm install
node src/cli.js serve --port 8170
# open http://127.0.0.1:8170
```

A local server starts with a demo graph showing 16 secrets across 7 files.

## Usage

```bash
node src/cli.js serve --port 8170
npm test
```

## How it works

The analysis is deterministic and explainable. Core building blocks:

- Shannon entropy for secret detection
- Exposure graph and blast-radius scoring
- Format-invariant value matching

Every result is computed locally. No cloud calls, no telemetry, no hidden heuristics.

## Documentation

- [`docs/`](docs/) — architecture, API, and benchmarks (API.md, ARCHITECTURE.md, BENCHMARKS.md, SHOULD.md)
- [PRIOR_ART.md](PRIOR_ART.md) — prior art and where this project adds value
- [SECURITY.md](SECURITY.md) — how to report a vulnerability
- [CONTRIBUTING.md](CONTRIBUTING.md) — development setup and pull request rules
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the test suite, and keep changes focused.

## License

MIT &copy; [nikhilgiri047](https://github.com/nikhilgiri047/secretgraph). See [LICENSE](LICENSE).
