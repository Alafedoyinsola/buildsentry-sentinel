# Agent specification

## Identity

**Name:** BuildSentry Sentinel  
**Agentware track:** Developer Workflow  
**Job:** Resolve a narrow class of failed GitHub Actions runs by investigating evidence, preparing a minimal repair, verifying it, and opening a pull request.

## Trigger and completion

The first MVP trigger is a newly completed GitHub Actions workflow run with conclusion `failure` in the configured lab repository. Polling is used initially; webhook delivery may be added only if it improves reliability without expanding permissions unnecessarily.

A run is complete only when one of these terminal outcomes is recorded:

- `pull_request_opened`: a repair branch passed verification and an evidence-backed PR was created.
- `stopped_unresolved`: the diagnosis is uncertain, the safety policy blocks the action, or both repair attempts failed.
- `stopped_by_operator`: the kill switch was activated.
- `stopped_by_limit`: a time, cost, file-count or other resource limit was reached.

## Tool boundary

The model may request only typed, allowlisted operations. It cannot issue arbitrary shell commands, choose arbitrary URLs, change its own policy, or access credentials. All tool arguments are validated by application code before execution.

Target operations:

- list recent workflow runs
- retrieve a run's jobs and logs
- read selected repository files
- create a repair branch
- write an approved patch to that branch
- inspect verification workflow results
- create a pull request after a green verification result

There is no merge operation.

## Repair policy

- Maximum two repair attempts in total, including the initial attempt.
- At most one evidence-based retry after failed verification.
- Five changed files maximum across the entire incident.
- Only allowlisted source and test paths may be changed.
- No workflow, dependency, lockfile, environment, policy or documentation edits during autonomous repair.
- A patch must be tied to the diagnosis and supporting evidence.
- A failed or ambiguous verification is not success.

## Runtime and model

The runtime is Node.js 24 with TypeScript, Fastify, Zod, Octokit, SQLite and Vitest. The current provider mode is deterministic mock; paid model execution is disabled. A hosted provider may be added only after usage accounting and a hard spend ceiling are enforced. GitHub Actions is the intended source of CI evidence and isolated verification environment.

## Human responsibilities

A human creates and scopes the GitHub credential, configures branch protection, reviews every PR, and decides whether to merge. The agent does not approve or merge its own work.

## Implementation checkpoint

The `feat/runtime-bootstrap` branch contains the first runtime checkpoint: configuration validation, SQLite schema, redacted JSONL tracing, repair-path validation, a loopback health/status API, a local kill-switch marker endpoint, a read-only GitHub repository check, and CI. Workflow polling, incident orchestration, log collection, model-backed diagnosis, patch application, verification observation, PR creation and a live dashboard remain future checkpoints.
