# API

Base URL: `http://127.0.0.1:8170`.

## GET `/api/health`

`{ "status": "ok", "version": "1.0.0" }`

## GET `/api/demo`

Returns `{ "files": [ { "path": "...", "content": "..." }, ... ] }` — a multi-format sample set.

## POST `/api/analyze`

Body:

- `{ "files": [ { "path": ".env", "content": "API_KEY=..." } ] }`, or
- `{ "text": "API_KEY=...", "path": ".env" }` (path optional).

Response: snapshot

```
{
  "format": "secretgraph",
  "version": "1.0.0",
  "files": [...],
  "secretEntries": [...],   // masked values
  "secrets": [...],         // one per distinct value
  "fileNodes": [...],
  "consumerNodes": [...],
  "edges": [...],
  "findings": [...],
  "envs": [...],
  "envComparison": {...},
  "dupGroups": [...],
  "summary": {...}
}
```

Errors return HTTP 500 `{ "error": "..." }`.

## POST `/api/rotate`

Body: `{ "snapshot": <snapshot>, "secretId": "sec:<hash>" }` or `{ "files": [...], "secretId": "..." }`.

Response:

```
{
  "secretId": "sec:...",
  "hash": "...",
  "keys": [...],
  "files": [...],
  "consumers": [...],
  "occurrenceCount": 2,
  "mustUpdateCount": 2,
  "estimatedBreakage": 4,
  "byFile": { ".env.development": [ { "key": "...", "line": 3, "env": "development" } ] },
  "note": "..."
}
```

## POST `/api/redact`

Body: `{ "snapshot": <snapshot> }` or `{ "files": [...] }`.

Response: the snapshot with `"redacted": true`. Values are already masked by the engine.
