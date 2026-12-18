# Prior art and gaps

Researched 2026-12-18. Sources:

- **gitleaks** — https://github.com/gitleaks/gitleaks — rule-based regex + entropy scanner for git/dir/stdin. Stops at detection; no consumer graph. README says feature-complete, maintenance moved to Betterleaks.
- **TruffleHog** — https://github.com/trufflesecurity/trufflehog — 800+ detectors, optional live verification (needs network), AGPL-3.0. Detection only; verification leaves the machine.
- **detect-secrets** — https://github.com/Yelp/detect-secrets — baseline-file workflow; plugin regex + entropy; no graph.
- **omerta** — https://github.com/shcherbak-ai/omerta — value-based leak detection (searches your actual .env values in git). Great idea, but only answers "is my value in git", not "who consumes it".
- **dotenv-sentinel** — https://github.com/MrLouisWright/dotenv-sentinel — validates .env against .env.example/schema, hygiene, git exposure.
- **dotenv-doctor** — https://github.com/zigamedved/dotenv-doctor — dashboard for scattered .env files, leak detection.
- **env-sentry** — https://pypi.org/project/env-sentry — scan/diff/merge/prune/usage/gen for .env.
- **keyspan** — https://github.com/alexremn/keyspan — OSS secret blast-radius graph. The closest prior art. Reads repos, CI configs and K8s/ESO manifests and ingests gitleaks/trufflehog findings as graph entry points; answers "what breaks if I rotate" with confidence and provenance. Gap: needs an external scanner's findings, is a CLI, covers K8s/CI ownership rather than arbitrary raw config values.
- **secrets-drift** — https://github.com/becash143/secrets-drift — cross-tool sprawl auditor against vault backends.
- **secretbank** — https://secretbank.app/ — offline secrets manager with a dependency graph and blast-radius preview, but stores credentials manually by issuer and is a desktop app.
- **secretref** — https://github.com/janbalitaan/secretref — config files that name secrets instead of holding values.
- **rotate-cli** — https://github.com/crafter-station/rotate-cli — agent-first rotation with dedup by value hash and verify-based grace period.
- **rotate-env** — https://github.com/yangsi7/rotate-env — bulk rotate an env var across .env/.mcp.json.
- **geiger** — https://github.com/puck-security/geiger — ranks credential blast radius via read-only live recon (network).
- **UnENVerse** — https://unenverse.darthdemono.com/ — self-hosted vault where configs point at vault entries; rotation reaches all consumers.

## Our gap and world-first

SecretGraph is an **offline cross-format secret-exposure graph with rotation blast-radius simulation built from raw config files and value-based grouping, with zero external scanners**.

Concretely, compared with the tools above:

- No external scanner needed: SecretGraph extracts sessions directly from `.env`, docker-compose, Kubernetes, GitHub Actions, Terraform and JSON.
- Groups by secret **value hash**, like omerta/rotate-cli, so the same secret pasted into different formats is one node with one blast radius.
- Interactive browser graph (secrets / files / consumers), plus a rotation simulation that lists every file, line and key to change and the consumers that break.
- Environment drift and hygiene findings in the same pass.

Honest scope: this is not a live credential validator (no network), and it does not read git history. It is a static, offline exposure mapper and rotation planner.
