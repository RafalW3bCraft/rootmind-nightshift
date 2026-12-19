# Feedback draft — WeMakeDevs Night Shift

> Draft only. Do not submit without explicit authorization.

## What worked well

- The emphasis on measurable, verifiable evidence rather than a demo-only AI
  wrapper pushed the project toward a real verification harness: pinned target
  checkouts, reproducible case IDs, an offline log verifier and an explicit
  rejection of resumed logs as overnight proof.
- Requiring a specific coding agent (Tirion) plus a quality gate (SonarQube) created
  useful discipline: model output had to be validated (exact permutation, replay)
  and the exact commit had to pass the gate before an unattended run.
- Crash-recovery as a first-class requirement led to durable checkpoints, SQLite
  transactions and a SIGKILL sample that genuinely demonstrates resumption.

## What was difficult

- Running a genuine six-hour unattended job needs a dedicated always-on machine and
  a local model server; documenting that honestly (and refusing to simulate it) is
  harder than producing a quick demo.
- Tooling setup (local llama.cpp grammar server, Tirion offline mode, cold-start
  timeouts) is where most integration time goes.
- Proving "no human intervention" is impossible from a log alone; the 5-minute gap
  threshold and revision binding are safeguards, not proof.

## Suggestions

- Publish a reference runner image or setup script for the local model + agent CLI.
- Clarify whether a resumed run can ever count, and provide an official verifier
  checklist for the six-hour requirement.
- Encourage projects to label evidence provenance (sample vs live vs overnight) in
  the UI — it improved trustworthiness here.

## Disclosure

Development used Tirion with local Qwen2.5-Coder 1.5B (llama.cpp), Omega Core for
agent orchestration, and Claude Code / ECC guidance for audit, regression tests and
verification in this iteration. No paid model usage was enabled.
