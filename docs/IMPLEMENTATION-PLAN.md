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
| — | Documentation and submission package (`docs/`, `submission/`) | this branch | IMPLEMENTED |

## Remaining work and dependencies

| Item | Dependency | Owner action |
| --- | --- | --- |
| Six-hour qualifying overnight run (`node src/shift.mjs <id> overnight`) | Dedicated persistent machine, clean `main` == `origin/main`, llama.cpp + Qwen2.5-Coder 1.5B GGUF, Tirion CLI, Playwright Chromium, passing Sonar gate on the runner SHA | Install Tirion + llama.cpp + model (~1 GB) and commit to a ≥ 6 h awake machine, or run on a dedicated runner |
| Crash-recovery demonstration (`node src/shift-recovery.mjs`, `node src/recovery.mjs`) | Same model + Tirion environment as above | Runs in minutes once tools exist |
| Kane CLI browser QA | `kane-cli` installation and LambdaTest account/credentials (external service) | Provide authorization/credentials; Playwright coverage already committed as deterministic fallback |
| Push branch, open PR, merge to main | GitHub write authorization | Push and PR; CI then runs; SonarQube analyzes the new main |
| Render deployment + live smoke test | Render authorization | Deploy after merge and verify `/healthz`, `/api/report`, `/api/gate` |
| Demo video (≤ 3 min) | Genuine overnight evidence + recording of Tirion/Omega/recovery | Record from real runs; script in `submission/DEMO-SCRIPT.md` |
| Feedback form submission | Explicit authorization | Submit after all evidence exists |

## Sequencing for the overnight run

1. Provision Tirion + llama.cpp (two servers: 9931 with `orders.gbnf` for test design, 9932 unrestricted for Omega).
2. Merge this branch to `main` (CI + Sonar must be green on the exact SHA).
3. Clean checkout of `main` at `origin/main` on the dedicated machine.
4. Warm-up prompt (README "Before starting an unattended run"), export `SHIFT_SPLIT_MODEL=1`, `SHIFT_TIRION_TIMEOUT_MS=300000` if cold.
5. `node src/shift.mjs <fresh-id> overnight`; do not interact for ≥ 6 h.
6. `node src/check-log.mjs runs/<fresh-id>.jsonl "$RUNNER_SHA"`.
7. Publish `runs/<fresh-id>.jsonl` — the dashboard automatically selects it and labels it "Overnight run".
