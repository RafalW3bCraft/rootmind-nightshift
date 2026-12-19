# Rootmind Night Shift — project description

**Which issue needs a maintainer first?** RootMind Night Shift checks whether
Account Desk's public browser interface and its MCP handoff recommend the same next
step when they see the same GitHub data — and produces auditable evidence either
way.

## The problem

Maintainers increasingly rely on AI-facing MCP tools alongside web UIs. When the
two disagree about what to work on first, trust in both drops and triage silently
drifts. Existing dashboards report what an app displays; they do not continuously
verify that two interfaces agree on real, pinned inputs.

## What it does

- **Measured comparison, not opinion.** For each controlled input, the runner
  drives Account Desk's real `docs/index.html` in Chromium at 375 px and 1280 px
  and calls its real `live/mcp.js` `project_handoff` RPC against the same snapshot.
  It compares top-five ordering, top source link, membership, pull-request
  filtering and stale-export blocking.
- **A real finding.** On the pinned baseline (`40e94ec`), a test issue with
  *unknown* ownership ranked above an explicitly unassigned issue in the browser
  while MCP ranked the explicitly unassigned issue first. The review branch
  (`57f25a1`) matches MCP in all 32 replayed controlled cases; the original
  differed in all 32.
- **Tirion in the loop.** When drift is measured, Tirion (local Qwen2.5-Coder via
  llama.cpp) designs a new test ordering. Rootmind accepts only an exact
  permutation and replays it through both interfaces — model output is never
  executed or merged.
- **Omega orchestration.** Each batch of 32 cases runs through the native
  `@future-agi/omega-core` workflow: `measure` tool → `analyst` agent → `reviewer`
  agent → `final`, with a distinct trace per agent, checkpoint after every node and
  SQLite durability per case.
- **SonarQube verification.** Before an overnight run, the runner requires the
  exact checked-out revision to have passed the default `Sonar way` gate on main
  and passes that receipt to the Omega agents. The public dashboard shows which
  revision it verified (deployed commit on Render, GitHub main locally).
- **Crash recovery.** A SIGKILL after the analyst checkpoint resumes at the
  reviewer without repeating completed measurement or analysis; published sample
  covers 65.724 s, 8 unique cases, two distinct traces.
- **Honest public dashboard.** Steel is an evidence-backed assistant (deterministic
  intent matching, no model) that recomputes rankings from the published evidence,
  traces the recovery sequence, reports the gate and exports a Markdown brief. It
  labels the evidence source — recovery sample, sample run or completed overnight
  run — with file, timestamps and duration. Auto-check refreshes report and gate in
  the tab; it never starts the private runner.

## Why it is trustworthy

- Pinned target checkouts by file fingerprint; a changed digest stops reuse.
- Every case ID is reproducible from `scenario(id)`; the verifier recomputes all
  inputs and rejects unreported drift.
- Public log exports only ranking fields, case IDs, checkpoint states and trace
  IDs — no titles, users, raw API responses, credentials or model prose.
- The public service is read-only with no credentials; the studio is local-only.
- Nothing is merged or deployed automatically; every change awaits human review.

## AI development tools used (disclosed)

- **Tirion** (primary coding tool for the event): generated module and test
  drafts; integrated in the runner as the regression test designer.
- **Omega**: agent orchestration inside the product.
- **Claude Code / ECC guidance**: planning, audit, regression tests, dashboard
  hardening and verification in this release iteration.
- Earlier iterations used Codex for integration and review (per README history).

## Status

Verified locally on 2026-12-19: build OK; 44 tests (default 43 pass / 1 documented
skip; baseline and candidate checkouts 44/44, zero skips, on Node 22 and 24); SonarQube main gate OK at
`fc5c3d1`; Tirion/llama.cpp live sample and SIGKILL recovery reproductions passed;
Kane CLI runs 1 and 3 passed against the local dashboard (recovery sample and
published overnight evidence). The six-hour qualifying run
`overnight-2026-12-19` completed at 12:28:50Z on the clean `fc5c3d1` checkout
(16,320 cases, 510 batches, 0 mismatches, 1,020 traces, 6 h 7 m, uninterrupted) and
passed `check-log.mjs`; it is published at `runs/overnight-2026-12-19.jsonl`.
The release branch was merged into `main` and pushed (`1c89c98`); GitHub Actions
passed on Node 22, Node 24 and browser+MCP integration, and SonarQube Cloud's
`Sonar way` gate passes on `main` with 0 open issues. The 62.48 s narrated demo is
at `submission/demo.mp4`. Render deployment of the merged revision and the portal
submission remain pending; see `docs/KNOWN-LIMITATIONS.md`.
