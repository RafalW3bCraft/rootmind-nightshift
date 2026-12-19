# Implementation plan

Status legend: DISCOVERED · REPRODUCED · PLANNED · IN PROGRESS · IMPLEMENTED · BUILT · TESTED · VERIFIED · BLOCKED

## Done in this iteration (branch `release/production-readiness`)

| ID | Change | Commit | Status |
| --- | --- | --- | --- |
| F-01 | Allowlist the run's own exported log in the overnight clean-checkout identity check | `3247d35` | VERIFIED |
| F-02 | `SHIFT_TIRION_TIMEOUT_MS`, `SHIFT_LOCAL_URL`, `modelReady` preflight | `3247d35` | VERIFIED |
| F-03 | Dynamic validated evidence selection + explicit source metadata and labels | `2e9a3f2` | VERIFIED |
| F-04 | Steel validates and describes uninterrupted runs | `2e9a3f2` | VERIFIED |
| F-06 | Playwright dashboard regression suite (5 viewports, chat, views, export, auto-check, keyboard, error state) | `2e9a3f2` | VERIFIED |
| F-07 | Graceful `SIGTERM`/`SIGINT` shutdown | `2e9a3f2` | VERIFIED |
| F-05 | GitHub Actions CI (Node 22/24 matrix + browser/MCP integration job) | `c54ce91` | IMPLEMENTED (needs push) |
| F-15 | Deterministic model-readiness test; consistent `modelReady` errors and provider key forwarding | `bbbff88` | VERIFIED |
| F-16 | `loadReport` skips malformed `runs/*.jsonl` instead of crashing | `bbbff88` | VERIFIED |
| F-17 | Positive and negative `checkWindow` coverage for uninterrupted six-hour logs | `bbbff88` | VERIFIED |
| — | Live toolchain verification (Tirion, Omega sample, live SIGKILL recovery, Kane CLI run 1) | `d7c65b8` | VERIFIED (evidence in `docs/TEST-REPORT.md`, `docs/RECOVERY.md`, `docs/evidence/`) |
| — | Documentation and submission package (`docs/`, `submission/`) | this branch | IMPLEMENTED |

## Remaining work and dependencies

| Item | Dependency | Owner action |
| --- | --- | --- |
| Six-hour qualifying overnight run (`node src/shift.mjs <id> overnight`) | Dedicated persistent machine, clean `main` == `origin/main`, llama.cpp + Qwen2.5-Coder 1.5B GGUF, Tirion CLI, Playwright Chromium, passing Sonar gate on the runner SHA | **VERIFIED** — `overnight-2026-12-19` completed 2026-12-19T12:28:50Z on clean `fc5c3d1`: 16,320 cases, 510 batches, 0 mismatches, 1,020 traces, 6 h 7 m, max gap 2 m 25 s; `check-log.mjs` with `fc5c3d1` passed; published at `runs/overnight-2026-12-19.jsonl` |
| Crash-recovery demonstration (`node src/shift-recovery.mjs`, `node src/recovery.mjs`) | Same model + Tirion environment as above | **DONE** — live SIGKILL reproductions passed (60 s and 37 s) |
| Kane CLI browser QA | `kane-cli` installation and LambdaTest account/credentials (external service) | **DONE (run 1)** — session `347cf74f-...`; optional follow-up run against the published overnight evidence |
| Push branch, open PR, merge to main | GitHub write authorization | **BLOCKED** — user authorization required before any push; CI and branch SonarQube analysis follow the push |
| Render deployment + live smoke test | Render authorization | **BLOCKED** — deploy after authorized merge and verify `/healthz`, `/api/report`, `/api/gate` |
| Demo video (≤ 3 min) | Genuine overnight evidence + recording of Tirion/Omega/recovery | **CAPTURE READY** — `submission/record-demo.mjs` records the real dashboard, recovery sample, and verifier output to `submission/demo.mp4`; narration remains optional for the operator |
| Feedback form submission | Explicit authorization | **BLOCKED** — draft ready in `submission/FEEDBACK-DRAFT.md`; do not submit without authorization |

## Sequencing for the overnight run

1. Provision Tirion + llama.cpp (two servers: 9931 with `orders.gbnf` for test design, 9932 unrestricted for Omega). **Done.**
2. Clean checkout of `main` at `origin/main` on the dedicated machine (`~/Desktop/nightshift-runner` at `fc5c3d1`). **Done.**
3. Warm-up prompt (README "Before starting an unattended run"), export `SHIFT_SPLIT_MODEL=1`; `SHIFT_TIRION_TIMEOUT_MS=300000` if cold (the runner SHA predates that fix, so warm the cache first). **Done.**
4. `node src/shift.mjs <fresh-id> overnight` detached from the operator session; do not interact for ≥ 6 h. **Done (`overnight-2026-12-19`, started 2026-12-19T06:21:36Z, finished 12:28:50Z).**
5. `node src/check-log.mjs runs/<fresh-id>.jsonl "$RUNNER_SHA"`. **Passed.**
6. Publish `runs/<fresh-id>.jsonl` — the dashboard automatically selects it and labels it "Overnight run". **Published and verified.**
7. Merge this branch to `main` only after the qualifying run is complete (pushing/merging requires explicit authorization); then CI + Sonar run on the new main and Render can be deployed.
