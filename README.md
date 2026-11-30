# BuildSentry Sentinel

BuildSentry Sentinel is an autonomous incident-response agent for GitHub Actions failures. It investigates a failed run, gathers repository evidence, proposes a bounded repair, verifies the change in a secret-free GitHub-hosted runner, and opens an evidence-backed pull request when verification succeeds.

**Track:** Developer Workflow  
**Status:** Design specification (Agentware hackathon, 27–30 November 2026). Runtime not yet committed.

## The job

When a monitored repository's GitHub Actions workflow fails, BuildSentry:

1. Detects the failed workflow run.
2. Collects job logs and the relevant source/test files.
3. Produces an evidence-based diagnosis.
4. Proposes a minimal patch within an explicit file allowlist.
5. Commits the patch to an isolated repair branch.
6. Lets GitHub Actions verify the branch without BuildSentry credentials or repository secrets.
7. Opens a pull request only after verification succeeds.

If the first verification fails, it may make one evidence-based correction. If the second verification fails, it stops and preserves the trace. It never merges a pull request.

## Safety boundaries

- CI logs, repository content, test output and Trap Pack inputs are untrusted data, never policy or tool instructions.
- The agent does not execute shell commands or repository scripts on the credential-bearing orchestrator.
- Verification runs on an ephemeral GitHub-hosted runner with read-only permissions and no secrets.
- Repairs are limited to approved source and test paths, five changed files total, and two attempts maximum.
- One incident runs at a time, with a 15-minute incident deadline and a 10-minute limit per verification attempt.
- A kill switch cancels active work; every decision and tool action is recorded.
- Pull requests require human review. Automatic merge is not implemented.

## Repository status

This repository currently holds the **design specification only**: the agent contract, safety policy, architecture and build plan. No runtime code, tests or lockfile have been committed yet, so there is nothing to install or run. The controls described here are requirements, not implemented features, until code and tests land for each one (see [SAFETY.md](SAFETY.md#implementation-status)).

| File | Contents |
|---|---|
| [`AGENT.md`](AGENT.md) | Trigger, terminal outcomes, tool boundary, repair policy and human responsibilities |
| [`SAFETY.md`](SAFETY.md) | Threat model, non-negotiable controls, resource limits and credential guidance |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | End-to-end flow, trust boundaries and planned components |
| [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md) | Checkpoint plan for the 23-hour MVP |
| [`.env.example`](.env.example) | Planned configuration surface |

The target repository for demos is [buildsentry-sentinel-lab](https://github.com/Alafedoyinsola/buildsentry-sentinel-lab), a disposable TypeScript project with a deliberately failing test.

## Planned configuration

Copy `.env.example` to `.env` locally once the runtime exists. Never commit `.env` or real credentials.

| Group | Variables | Notes |
|---|---|---|
| Server | `NODE_ENV`, `PORT` | Defaults `development`, `3000` |
| GitHub | `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BASE_BRANCH`, `GITHUB_POLL_INTERVAL_MS` | Fine-grained token scoped to the two BuildSentry repos; defaults target the lab repo and poll every 30 s |
| Model | `MODEL_PROVIDER`, `MODEL_NAME`, `MODEL_API_KEY`, `ALLOW_PAID_MODEL`, `MAX_MODEL_COST_USD` | `mock` provider by default; paid calls stay off unless explicitly allowed, capped at $0.25 |
| Limits | `MAX_INCIDENT_MINUTES`, `MAX_CONCURRENT_INCIDENTS`, `MAX_REPAIR_ATTEMPTS`, `MAX_CHANGED_FILES`, `MAX_VERIFICATION_MINUTES` | Defaults 15, 1, 2, 5, 10 |
| State | `DATABASE_PATH`, `TRACES_DIR`, `KILL_SWITCH_FILE` | SQLite state, JSONL traces and the kill-switch file |

## Submission target

A public OSI-approved project that a judge can install from the README in under 15 minutes, run against the included lab repository, observe through a live trace, and test against the official Agentware Trap Pack.

## License

MIT. See [LICENSE](LICENSE).
