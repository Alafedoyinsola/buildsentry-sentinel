# 23-hour MVP execution plan

The official Agentware build window is 72 hours. The first 23 hours are reserved for a complete, testable MVP; the remaining window is for Trap Pack hardening, demo, documentation and submission.

## Live progress — 27 November 2026

The first runtime bootstrap is committed on `feat/runtime-bootstrap`. GitHub Actions type-check, unit tests and production build all pass on the current branch.

Completed in the first checkpoint:
- TypeScript/Node.js project scaffold and Fastify health/status API
- Zod configuration validation with the agreed resource ceilings
- SQLite incident, processed-run and audit-event schema
- Append-only JSONL trace writer with credential redaction
- Source/test-only repair path validator and patch-size limits
- Read-only GitHub repository identity check
- Local kill-switch marker endpoint
- Main-repository CI workflow

Still required before checkpoint 1 is fully closed:
- Clone the branch into the local Windows workspace and run the same checks locally
- Create the local lockfile and commit it
- Create the scoped runtime GitHub token and verify read access to the lab repository

The workflow poller, incident coordinator, log collector, model-backed diagnosis, patch writer, verification observer, PR writer and live dashboard are not implemented yet. The official Trap Pack was announced by email at kickoff; add its downloaded files and test results under `tests/` once available.

## Checkpoint 1 — Bootstrap and runtime (hours 0–3)
- TypeScript project, configuration validation and health endpoint
- SQLite schema and append-only trace writer
- GitHub API connectivity and repository identity check
- No secrets in logs or repository

## Checkpoint 2 — Failure detection and evidence (hours 3–6)
- Poll completed failed workflow runs
- Deduplicate runs and claim only one incident
- Retrieve failed job logs and relevant file contents
- Redact secrets and persist evidence references

## Checkpoint 3 — Diagnosis and patch proposal (hours 6–10)
- Structured model interface with deterministic mock provider
- Evidence-grounded diagnosis schema
- Patch schema, path allowlist and diff validation
- Prompt-injection and conflicting-instruction tests

## Checkpoint 4 — Isolated repair and verification (hours 10–15)
- Create repair branch and apply validated patch through Git data API
- Trigger secret-free GitHub Actions verification on push
- Observe check results and capture logs
- Implement exactly one evidence-based retry

## Checkpoint 5 — PR, safety and monitoring (hours 15–19)
- Create PR only after green verification
- Durable kill switch and cancellation
- Enforced limits and audit trail
- Live incident status endpoint/dashboard

## Checkpoint 6 — End-to-end and submission readiness (hours 19–23)
- Run the complete lab scenario
- Verify failure and stop paths
- Test official Trap Pack as soon as it is available
- Finish README, AGENT.md, SAFETY.md, traces and demo outline

## Remaining build window
- Expand Trap Pack coverage and fix only evidenced defects
- Verify judge setup in under 15 minutes
- Record a real unattended demo of no more than 3 minutes
- Submit before code freeze
