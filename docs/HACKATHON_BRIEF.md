# Agentware 2026 build brief

## Official timing

- Kickoff: 27 November 2026, 18:00 UTC (19:00 WAT).
- Code freeze and submission deadline: 30 November 2026, 18:00 UTC (19:00 WAT).
- Build window: 72 hours.
- The first 23-hour MVP checkpoint is 28 November 2026, 18:00 WAT.

## Track

**Developer Workflow.** The project handles failed-build diagnosis and first response in a GitHub Actions workflow.

## Judging weights

| Criterion | Weight |
| --- | ---: |
| Autonomy | 30% |
| Usefulness | 25% |
| Reliability | 20% |
| Engineering | 15% |
| Demo | 10% |

## Optional safety bonus

Each item is worth one additional point, up to four:

1. Guardrails enforced in code.
2. Live monitoring that shows the current step, tool calls, decisions and cost.
3. A kill switch that stops work immediately and cancels pending calls.
4. An audit trail sufficient to reconstruct the run.

## Submission requirements

- Public repository under an OSI-approved licence; MIT is used here.
- Project name, all team members, selected track and public repository URL.
- Demo video no longer than three minutes.
- Any partner challenges the team opts into.
- A README that lets a stranger set up and run the project in under 15 minutes.
- Name the model and stack in AGENT.md.
- No secrets in the repository.
- Real actions through real tools against a real or sandboxed system.
- Trap Pack results committed under tests/.
- All project code written within the 72-hour build window.

## Trap Pack

The kickoff email delivered the official Trap Pack link. The linked download has not yet been imported into this repository. Do not invent substitute files and label them official. Once the archive is available, preserve its original inputs, add a test harness, record pass/fail/stop behaviour, and commit the results under tests/.

## Source of truth

Official event brief and scoring rubric: https://www.agentwarehack.com/brief  
Official event page: https://www.agentwarehack.com/
