# SecretGraph — honest field comparison

This file captures the top competitors in the secret-exposure space, what each one does,
its strengths, the gaps, and how SecretGraph differs. Keep this as a working reference
while writing the README. It is not meant to be user-facing. It can be folded into
`docs/PRIOR_ART.md` as the honest gap analysis before push.

## What each well-known comparable does

| Project | Primary job | What it is good at | Where the gap is |
|---|---|---|---|
| **Gitleaks** | Secrets scanning (repo, dir, stdin, archives) | Huge ruleset, fast, widely installed | Detection only; no graph, no blast radius, no value-based grouping across formats, no rotation sim |
| **TruffleHog** | Secrets scanning + verification | Many detectors, verification of live credentials when you give access | Verification leaves the machine (network), no raw-config graph, no rotation sim, no multi-format config graph |
| **detect-secrets** (Yelp) | Baseline-file workflow for secrets | Clever baseline approach to reduce noise | Plugin regex + entropy, no graph, no rotation, no multi-format config |
| **dotenv-sentinel** | `.env` validation / hygiene / git exposure | Validates `.env` against `.env.example`, git exposure, hygiene | Narrow to `.env`, no graph, no rotation across systems |
| **dotenv-doctor** | Dashboard for scattered `.env` files | Tight `.env` focus, leak detection | No cross-format graph, no rotation sim |
| **env-sentry** (PyPI) | `.env` scan / diff / merge / prune / usage / gen | A lot of `.env` operations | No graph, no rotation sim across systems |
| **keyspan** | Secret blast-radius graph | Reads repos / CI / K8s manifests, groups by value, answers "what breaks if I rotate", confidence + provenance | CLI only, needs gitleaks/trufflehog findings as entry points, covers K8s/CI ownership, not arbitrary raw config |
| **secretbank** | Offline secrets manager with dependency graph + blast preview + rotation | Good org, stores creds manually by issuer, can rotate, can preview blast | Manual per-issuer entry, desktop app, not multi-format raw config ingestion |
| **rotate-cli** | Agent-first rotation (value-hash dedup, verify grace) | Nice rotation dedup, verify-based grace period | No exposure graph, no multi-config ingestion |
| **rotate-env** | Bulk rotate an env var across `.env` / `.mcp.json` | Rotation across env files | No graph, no hygiene, no multi-system read |
| **UnENVerse** | Self-hosted vault + rotation across consumers | Rotation reaches all consumers, vault integration | Requires vault/infra architecture, creds live in the vault |
| **secrets-drift** | Sprawl auditor against vault backends | Vault backends | Needs vault, no raw multi-config exposure graph |
| **secretref** | Config files that name secrets instead of holding values | Clean concept | Needs setup, not a ready-to-run exposure graph + rotation for existing raw configs |
| **omerta** | Value-based leak detection — checks actual `.env` values in git | Great idea, value-based | Only answers "is my value in git", no graph, no rotation, no multi-format config |

## How SecretGraph differs (where the edge is real)

1. Reads **raw config** of multiple formats (`.env`, Compose, K8s, GitHub Actions, Terraform JSON) directly — **no external scanner**.
2. Groups the same secret value across formats as one node using a value hash.
3. Interactive browser graph (secrets / files / consumers) in an offline browser page.
4. Rotation simulation: lists every file, line, and key to change, plus the consumers that break.
5. Hygiene + environment drift + possibly-unused keys in the same pass.
6. Offline, zero npm deps, zero network, redaction (API returns masked values only).

## Honest scope

- Not a live credential validator. Verification against an upstream service would need
  network and credentials, which SecretGraph does not have by design.
- Not a replacement for detection of non-config secret leaks (secrets in logs, binaries,
  snapshots). It is an **exposure mapper and rotation planner** built from static config
  files.
- The value proposition is "offline exposure graph + rotation planner with no external
  scanner", **not** "beats TruffleHog or Gitleaks in detection".

## What the README should claim (and what it should soften)

Claim carefully:

- Reads raw `.env`, `docker-compose`, Kubernetes, GitHub Actions, Terraform, JSON.
- Groups by value hash across formats.
- Rotates: blast-radius simulation lists files, lines, keys to change plus consumers that break.
- Hygiene + environment drift + possibly-unused keys in one pass.
- No external scanner needed; offline, zero npm deps, zero network; redaction throughout.

Soften or avoid:

- Do not claim "better detection than gitleaks/trufflehog". Write "a different job:
  exposure and rotation, not detection", with prior art cited honestly.
- Do not claim it replaces a vault. Write: "useful before you have to touch a live
  system and before you own a vault".

## Competitive verdict

SecretGraph is not trying to become a giant scanner. It solves a question no scanner
currently answers in one offline pass: "what actually breaks if I rotate this secret,
across my whole raw config?" That is a real, useful niche for:

- smaller teams who don't own a vault,
- onboarding into a repo with scattered `.env` and CI configs,
- planning bulk rotation without touching a live system,
- presenting the whole chain to a reviewer who wants evidence, not a list of alerts.

It is a credible star-earning description if the README is honest about scope and
cites prior art. The goal is not to out-star gitleaks; it is to stand out as the
interpretable exposure + rotation tool that lives one step upstream of a live change.

## Note for README writing

Use this sheet to set the honest edge claims. Then get counts / latest README version
for the 3–4 closest comparables (Gitleaks, TruffleHog, keyspan, secretbank) so the
README can state the gap without puffery. Then push SecretGraph with a real GitHub page.
