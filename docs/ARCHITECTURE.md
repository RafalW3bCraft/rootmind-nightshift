# Architecture

Rootmind Night Shift is a Node.js (ESM, Node 22.18+) application that compares how
Account Desk's public browser interface and its MCP handoff rank GitHub issues, and
records that comparison as auditable evidence. Account Desk is a separate repository
used only as a read-only test target.

## Components

| Area | Files | Responsibility |
| --- | --- | --- |
| Public dashboard | `src/console.mjs`, `public/index.html`, `public/client.mjs`, `public/steel-ui.mjs`, `public/steel-core.mjs`, `public/display.mjs` | Serves the read-only UI, `/api/report`, `/api/gate`, `/api/mode`, `/healthz`. Steel is a deterministic, evidence-backed assistant that runs in the browser. |
| Evidence | `src/evidence.mjs`, `src/logreview.mjs`, `src/continuity.mjs`, `replay.json`, `runs/` | Validates run logs, selects the newest validated log, attaches source metadata and joins the 32-case controlled replay. |
| Measurement | `src/probe.mjs`, `src/driver.mjs`, `src/triage.mjs`, `src/observe.mjs`, `src/batch.mjs`, `src/matrix.mjs`, `src/pins.mjs` | Drives Account Desk's real `docs/index.html` in Chromium at 375 px and 1280 px and its real `live/mcp.js` `project_handoff` RPC against the same snapshot. Pins both target checkouts by file fingerprint. |
| Omega workflow | `src/graph.mjs`, `src/perform.mjs`, `src/round.mjs`, `src/agents.mjs`, `src/receipt.mjs`, `src/model.mjs` | Native `@future-agi/omega-core` workflow: `measure` tool → `analyst` agent → `reviewer` agent → `final`. Each batch records distinct Omega trace IDs. |
| Tirion | `src/action.mjs`, `regression.md`, `orders.gbnf` | Asks Tirion (local Qwen2.5-Coder via llama.cpp) for a novel issue ordering, validates it is an exact permutation, and replays it through both interfaces. |
| Runner | `src/shift.mjs`, `src/sweep.mjs`, `src/ledger.mjs`, `src/state.mjs`, `src/exportlog.mjs`, `src/identity.mjs`, `src/bind.mjs` | Sample and overnight modes. SQLite ledger (`completed`, `events`, `saved`), atomic journal checkpoints, exclusive lock, identity digest, public JSONL export. |
| Diagnostics | `src/cli.mjs`, `src/workflow.mjs`, `src/report.mjs`, `src/facts.mjs`, `src/proof.mjs`, `src/state.mjs` | Single-snapshot run with stage journal and HTML morning report. |
| Recovery tools | `src/recovery.mjs`, `src/shift-recovery.mjs`, `src/shift.mjs` | Kill-and-restart demonstrations for the CLI workflow and the native Omega batch. |
| Verifiers | `src/check-log.mjs`, `src/check-report.mjs`, `src/sonar.mjs`, `src/compare.mjs` | Offline log verification, report layout/keyboard check, SonarQube Cloud main gate verification, bounded replay comparison. |
| Private studio | `src/studio.mjs` | Local-only (`127.0.0.1:3030`) controls: Ask Omega and Run local checks. Same-origin, header and body checks; never exposed publicly. |

## Data flow

1. `collect` reads the public GitHub endpoints for Account Desk and projects only
   ranking-relevant fields (commit SHAs, issue numbers, presence of assignees,
   filtered labels, pull-request flag). Titles, users and raw responses are dropped.
2. `identity` hashes the application source, target pins, mode and provider. Overnight
   mode also requires a clean `main` checkout whose HEAD equals `origin/main`.
3. `workflow.run` records snapshot, inputs, live audit, baseline audit, controlled
   audit, Tirion proposal, regression replay and browser probe proof through a
   journaled step cache, then hands evidence to the Omega analyst and reviewer.
4. `sweep` performs preflight (report facts, SonarQube main gate, model readiness),
   then runs batches of 32 controlled cases. Each case measures the candidate
   checkout at both widths against MCP; each completed case is committed to SQLite
   together with its event in one transaction.
5. Each batch runs through the native Omega workflow. A checkpoint after every node
   allows a restarted process to resume from the next node without repeating
   completed measurement or agent work.
6. `exportLog` atomically writes the public event log to `runs/<id>.jsonl`. The
   dashboard (`loadReport`) validates every `runs/*.jsonl` with `inspectLog`, prefers
   a completed overnight run, and serves the chosen report with explicit source
   metadata.

## Trust boundaries

- Public server: GET-only, no studio worker, no credentials. Missing evidence returns
  503; unknown paths 404; CSP `default-src 'self'`.
- Private studio: binds `127.0.0.1:3030`, refuses `RENDER`, requires loopback peer,
  exact `Host` and `Origin`, the `x-steel` header and an empty body.
- Model output is never executed. A Tirion proposal must be an exact permutation and
  is re-measured by both interfaces. Omega prose is narrative only.
- Evidence integrity: `inspectLog` recomputes every case from `scenario(id)`,
  `checkWindow` enforces the event window, six hours, uninterrupted execution and the
  SonarQube receipt for the exact runner revision.
