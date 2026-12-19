# Prior Art and Gap Analysis: SecretGraph

SecretGraph sits next to established tools in this space. This page describes what common
alternatives cover and where SecretGraph adds value.

## Capability comparison

| Capability | SecretGraph | Typical alternative |
| --- | :---: | :---: |
| Maps what uses each secret | Yes | Finding list only |
| Simulates rotation blast radius | Yes | No |
| Multiple config formats in one graph | Yes | Per-format tools |

## The gap this project closes

Gitleaks and TruffleHog find secrets. SecretGraph shows what breaks when you rotate one. Load any mix of .env, Compose, Kubernetes, GitHub Actions, Terraform, and JSON configs. SecretGraph finds secrets by value and by name, builds a graph of every file and consumer that touches each secret, and simulates rotation blast radius.

## What is intentionally out of scope

- No hosted service, user accounts, or cloud sync.
- No telemetry: all analysis runs locally on your machine.
- Input formats and languages are limited to those listed in the README.

## Status

This gap analysis is reviewed with each release. Comments and corrections are welcome in
[Discussions](https://github.com/nikhilgiri047/secretgraph/discussions).
