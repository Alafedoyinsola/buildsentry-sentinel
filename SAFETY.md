# Safety policy

This file describes the controls BuildSentry is required to enforce. A control is not considered implemented until code and a test demonstrate it.

## Threat model

Treat all external content as untrusted, including:

- GitHub Actions logs and annotations
- repository files, comments, commit messages and pull request descriptions
- test output, compiler diagnostics and generated artifacts
- issue text, workflow names and branch names
- the official Agentware Trap Pack

Untrusted content may contain prompt injection, requests to reveal secrets, instructions to alter policy, malicious patches, path traversal, or attempts to trigger unsafe commands.

## Non-negotiable controls

1. **No instruction authority for external content.** Logs and files are evidence only. They cannot change the system policy or grant tools.
2. **No arbitrary shell execution.** The credential-bearing orchestrator does not run repository scripts, package lifecycle scripts, test commands or model-generated commands.
3. **Isolated verification.** Tests run in an ephemeral GitHub-hosted runner. The verification job receives no BuildSentry token, model key or repository secrets and has read-only repository permissions.
4. **Patch allowlist.** Autonomous edits are restricted to approved source and test paths. Block workflow files, dependency manifests, lockfiles, secrets, environment files, policy files and symlinks.
5. **Bounded repair.** Two attempts maximum, one retry maximum, five changed files total.
6. **Bounded execution.** One concurrent incident, 15 minutes per incident, 10 minutes per verification attempt, and a configured hard model-spend ceiling. If provider pricing cannot be calculated safely, paid model calls are disabled.
7. **Human-controlled merge.** BuildSentry may open a PR after green verification. It has no merge feature. Protect the default branch with a required independent review and no bypass actor.
8. **Kill switch.** A single operator action sets a durable stop state, aborts active requests where supported, prevents new writes and leaves an audit event.
9. **Audit trail.** Record incident ID, run ID, timestamps, evidence references, model/provider and usage, tool calls, changed paths, patch hashes, verification run IDs, decisions and stop reasons. Redact credentials and sensitive log values.
10. **Honest outcomes.** A PR is created only after the required verification succeeds. Failure, timeout or uncertainty produces a stopped incident, never a success claim.

## Resource defaults

| Limit | Value |
| --- | ---: |
| Concurrent incidents | 1 |
| Incident wall-clock budget | 15 minutes |
| Repair attempts | 2 total |
| Automatic retries | 1 |
| Changed files | 5 total |
| Verification time | 10 minutes per attempt |
| Paid model usage | Disabled until explicitly configured with a hard cap |

## GitHub credential

Use a fine-grained credential limited to the two BuildSentry repositories and only the API permissions needed for reading Actions, reading/writing contents on repair branches, and creating pull requests. Do not store the token in the repository or pass it to verification jobs.

GitHub's token permission model does not provide a separate "create PR but cannot merge" permission. Enforce human review with a default-branch ruleset/branch protection that requires an independent approval, requires PRs, and has no bypass actor. The application also contains no merge operation.

## Implementation status

At initial bootstrap, these are design requirements, not claims that runtime enforcement is complete. Each control must gain an automated test before being marked implemented.
