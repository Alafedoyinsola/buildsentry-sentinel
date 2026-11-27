# BuildSentry Sentinel

BuildSentry Sentinel is an autonomous incident-response agent for GitHub Actions failures. It investigates a failed run, gathers repository evidence, proposes a bounded repair, verifies the change in a secret-free GitHub-hosted runner, and opens an evidence-backed pull request when verification succeeds.

**Track:** Developer Workflow  
**Status:** MVP implementation in progress (Agentware, 27–30 November 2026)

## The job

When a monitored repository's GitHub Actions workflow fails, BuildSentry is intended to:

1. Detect the failed workflow run.
2. Collect job logs and relevant source/test files.
3. Produce an evidence-based diagnosis.
4. Propose a minimal patch within an explicit file allowlist.
5. Commit the patch to an isolated repair branch.
6. Let GitHub Actions verify the branch without BuildSentry credentials or repository secrets.
7. Open a pull request only after verification succeeds.

If the first verification fails, it may make one evidence-based correction. If the second verification fails, it stops and preserves the trace. It never merges a pull request.

## Current implementation status

The first runtime checkpoint is implemented on the `feat/runtime-bootstrap` branch:

- TypeScript/Node.js runtime and Fastify health/status API.
- Zod configuration validation with the agreed hard limits.
- SQLite incident, processed-run and audit-event schema.
- Append-only JSONL trace writer with credential redaction.
- Source/test-only repair path validator with file-count and size limits.
- Read-only GitHub repository identity check.
- Local kill-switch activation endpoint.
- GitHub Actions CI for type-checking, tests and production build.

The following are **not implemented yet**: workflow polling, job-log collection, incident orchestration, a hosted model provider, patch application, verification-run observation, pull-request creation, and a live dashboard. The current model mode is deterministic mock; paid model calls are disabled.

## Safety boundaries

- CI logs, repository content, test output and Trap Pack inputs are untrusted data, never policy or tool instructions.
- The credential-bearing orchestrator must not execute repository scripts or model-generated shell commands.
- Verification must run on an ephemeral GitHub-hosted runner with read-only permissions and no secrets.
- Repairs are limited to approved source and test paths, five changed files total, and two attempts maximum.
- One incident runs at a time, with a 15-minute incident deadline and a 10-minute limit per verification attempt.
- Pull requests require human review. Automatic merge is not implemented.

## Development

Requirements: Node.js 24 or newer.

PowerShell:

```powershell
npm install
Copy-Item .env.example .env
npm run check
npm run dev
```

The API binds to `127.0.0.1:3000` by default:

- `GET /health` — runtime and database health.
- `GET /api/status` — configured limits and kill-switch status.
- `GET /api/github/check` — read-only repository access check; requires `GITHUB_TOKEN`.
- `POST /api/kill-switch` — writes the local stop marker and audit event.

Keep real credentials in the local `.env` only. Never commit it. The first `npm install` creates a lockfile; retain and commit that lockfile before submission for reproducible installs.

The current kill-switch endpoint records the stop marker. Full cancellation and orchestration-wide enforcement are still pending and must not be represented as complete.

## Submission target

A public OSI-approved project that a judge can install from the README in under 15 minutes, run against the included lab repository, observe through a live trace, and test against the official Agentware Trap Pack.

See [AGENT.md](AGENT.md), [SAFETY.md](SAFETY.md), and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
