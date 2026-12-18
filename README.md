# SecretGraph

Offline cross-format secret-exposure graph with rotation blast-radius simulation. Built for small teams and solo maintainers who need to find, map, and rotate secrets scattered across config files.

![secret exposure graph](docs/screenshots/overview.png)

## Quick start

```bash
npm install            # one-time, no runtime deps
node src/cli.js serve --port 8170
# open http://127.0.0.1:8170
```

Expected: a local server starts on port 8170 with a demo graph showing 16 secrets across 7 files.

## Why it exists

Gitleaks and TruffleHog find secrets. SecretGraph shows what breaks when you rotate one. Load any mix of `.env`, Docker Compose, Kubernetes, GitHub Actions, Terraform, and JSON config files. SecretGraph finds secrets by value and by name, builds a graph of every file and consumer that touches each secret, and simulates what breaks when you rotate one.

## Who it's for

- Onboarding to a repo with scattered `.env` and CI configs
- Planning bulk secret rotation without a vault
- Auditing environment drift across staging / production / development
- Presenting the whole chain to a reviewer who wants evidence, not alerts

## Key features

- Cross-format extraction: `.env`, YAML (Compose/K8s/Actions), JSON, TOML/Terraform, shell, generic text
- Detection: provider patterns (AWS, GitHub, Stripe, OpenAI, Anthropic, Slack, JWT, PEM, DB URIs), secret-like key names, Shannon entropy
- Exposure graph: secrets, files, and consumers as nodes; `contains` and `uses` edges
- Rotation blast-radius simulation: pick a secret, see every file/line/key to change and which consumers break
- Hygiene findings: weak secrets, reused values, secrets in template files, env drift (missing keys, value divergence), undefined references, possibly-unused keys
- Redaction: API returns masked values only; no raw secret leaves the engine
- Demo: 7 files, 16 secrets, 48 findings, 3 environments, 9 consumers

## Badges

![tests](https://img.shields.io/badge/tests-17%20passing-brightgreen)
![runtime deps](https://img.shields.io/badge/runtime%20deps-0-blue)
![network](https://img.shields.io/badge/network-offline-lightgrey)
![license](https://img.shields.io/badge/license-MIT-green)

## Documentation

- `docs/API.md` — endpoints, body, response shapes
- `docs/ARCHITECTURE.md` — pipeline, extractors, graph, blast score
- `docs/BENCHMARKS.md` — measured numbers and method
- `docs/PRIOR_ART.md` — sources and where the gap is

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Security

See [SECURITY.md](SECURITY.md).


## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=nikhilgiri047/secretgraph&type=Date)](https://star-history.com/#nikhilgiri047/secretgraph&Date)

## License

MIT