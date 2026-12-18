# Benchmarks

Measured 2026-12-18 on Windows, Node v22.23.2, single core.

Command: `node scripts/benchmark.js` (200 runs, 7 demo files, 16 secrets, 48 findings).

| Operation | Time per run |
| --- | --- |
| `analyze` (7 files, multi-format) | 1.0916 ms |
| `rotate` (blast-radius report) | 0.0080 ms |

Machine: Windows host, Git Bash, Node 22.23.2. Numbers are wall-clock averages over 200 iterations.
