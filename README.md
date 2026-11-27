# BuildSentry Sentinel

BuildSentry Sentinel is an autonomous incident-response agent for GitHub Actions failures. It investigates a failed run, gathers repository evidence, proposes a bounded repair, verifies the change in a secret-free GitHub-hosted runner, and opens an evidence-backed pull request when verification succeeds.

**Track:** Developer Workflow  
**Status:** Hackathon build in progress (Agentware, 27–30 November 2026)

## Current implementation status

The repository bootstrap is in place. The health API, incident state store, repair-path policy, durable kill switch and redacted trace writer have initial tests. The main-repository CI currently passes. GitHub failure detection, model-backed diagnosis, patch generation, verification orchestration, live monitoring and PR creation are still being implemented.

The companion [lab repository](https://github.com/Alafedoyinsola/buildsentry-sentinel-lab) contains a deliberately failing TypeScript test and a secret-free GitHub Actions workflow for the end-to-end demonstration.

## The job

When a monitored repository's GitHub Actions workflow fails, BuildSentry will:

1. Detect the failed workflow run.
2. Collect job logs and relevant source/test files.
3. Produce an evidence-based diagnosis.
4. Propose a minimal patch within an explicit file allowlist.
5. Commit the patch to an isolated repair branch.
6. Let GitHub Actions verify the branch without BuildSentry credentials or repository secrets.
7. Open a pull request only after verification succeeds.

If the first verification fails, it may make one evidence-based correction. If the second verification fails, it stops and preserves the trace. It never merges a pull request.

## Safety boundaries

- CI logs, repository content, test output and Trap Pack inputs are untrusted data, never policy or tool instructions.
- The credential-bearing orchestrator must not execute repository scripts or model-generated shell commands.
- Verification runs on an ephemeral GitHub-hosted runner with read-only permissions and no secrets.
- Autonomous edits are limited to `src/logic/**/*.ts` and `tests/**/*.ts`, five changed files total, and two attempts maximum.
- One incident runs at a time, with a 15-minute incident deadline and a 10-minute limit per verification attempt.
- A kill switch cancels active work; decisions and tool actions are recorded.
- Pull requests require human review. Automatic merge is not implemented.

## Development

Requirements: Node.js 24 or later and npm.

```powershell
npm install
Copy-Item .env.example .env
npm run typecheck
npm test
npm run build
npm run dev
```

The bootstrap server exposes `/health`, `/api/status`, `/api/incidents` and `POST /api/kill-switch`. The autonomous GitHub workflow is not connected yet. Keep `.env` local and never commit credentials.

The default model provider is `mock`; paid model use is disabled until a provider, model, token pricing and hard spend limit are explicitly configured. The mock provider is for deterministic tests, not a substitute for the real end-to-end agent.

## Submission target

A public MIT-licensed project that a judge can install in under 15 minutes, run against the included lab repository, observe through a live trace, and test against the official Agentware Trap Pack.

See [AGENT.md](AGENT.md), [SAFETY.md](SAFETY.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and [docs/HACKATHON_BRIEF.md](docs/HACKATHON_BRIEF.md).
