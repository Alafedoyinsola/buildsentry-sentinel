# BuildSentry Sentinel

BuildSentry Sentinel is an autonomous incident-response agent for GitHub Actions failures. It investigates a failed run, gathers repository evidence, proposes a bounded repair, verifies the change in a secret-free GitHub-hosted runner, and opens an evidence-backed pull request when verification succeeds.

**Track:** Developer Workflow  
**Status:** Hackathon build in progress (Agentware, 27–30 November 2026)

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

The initial repository bootstrap is being created at kickoff. Runtime implementation, tests, trace examples and the judge setup path are still in progress. Documentation will be updated to distinguish implemented controls from planned controls.

## Development

The exact install and run commands will be added after the runtime scaffold and lockfile are committed. Do not put credentials in this repository. Copy `.env.example` to `.env` locally and use a repository-scoped GitHub token.

## Submission target

A public OSI-approved project that a judge can install from the README in under 15 minutes, run against the included lab repository, observe through a live trace, and test against the official Agentware Trap Pack.

See [AGENT.md](AGENT.md), [SAFETY.md](SAFETY.md), and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
