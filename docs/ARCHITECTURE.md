# Initial architecture

## End-to-end flow

1. A poller queries the configured repository for newly completed failed GitHub Actions runs.
2. The incident coordinator claims one run and starts a 15-minute deadline.
3. The evidence collector retrieves run metadata, failed jobs, log output and only the source/test files relevant to the failure.
4. The investigator returns a structured diagnosis with exact evidence references. It cannot call arbitrary tools.
5. The patch planner proposes a minimal set of file replacements/diffs. Application code validates paths, file count, size and patch shape.
6. The GitHub adapter creates an isolated repair branch and writes the approved patch. No test or repository script runs in the orchestrator.
7. A push to the repair branch triggers a GitHub Actions verification workflow. That workflow has read-only permissions, no secrets, no persisted checkout credentials and a hard job timeout.
8. If verification succeeds, the PR writer opens one PR containing the diagnosis, changed files, verification run link and safety notes.
9. If verification fails once, the investigator may make one evidence-based correction and trigger verification again. A second failure stops the incident.
10. The trace writer records each state transition and tool result.

## Trust boundaries

- **Orchestrator:** holds the scoped GitHub token and optional model credential. It never executes repository code.
- **Model:** receives redacted evidence and returns schema-validated data. It never receives credentials or direct network/shell access.
- **Verification runner:** executes repository tests in a disposable GitHub-hosted runner. It receives no BuildSentry or model secrets.
- **GitHub:** stores branches, workflow evidence and PRs. Default-branch protection supplies the independent human review gate.

## Main components

- Configuration and policy validator
- GitHub Actions poller and API adapter
- Incident state machine
- Evidence collector and redactor
- Model provider interface (mock first; hosted provider optional)
- Patch validator and Git data writer
- Verification-run observer
- Pull request writer
- Kill-switch controller
- SQLite incident store and append-only JSONL trace writer
- Live status API and dashboard

## Initial technology choices

- Node.js and TypeScript
- Octokit for GitHub REST operations
- Fastify for the local API
- Zod for configuration and model-output validation
- SQLite for durable incident state
- JSONL traces for human-readable audit evidence
- Vitest for unit and integration tests

The exact model provider is intentionally not hard-coded in this bootstrap. Paid model execution remains disabled until a provider, model and hard cost accounting are configured.
