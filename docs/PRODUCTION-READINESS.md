# Production readiness

Tracked separately from submission readiness. Status as of 2026-12-19.

| Requirement | Status | Evidence / note |
| --- | --- | --- |
| Reliable background execution independent of browser tabs | Documented operating model | Overnight runner is a CLI process on a dedicated persistent machine (`node src/shift.mjs <id> overnight`); public Render service is read-only and ephemeral. Browser auto-check is explicitly tab-scoped. |
| Persistent execution history | Done | SQLite ledger `.state/shift-<id>/ledger.db`: `completed`, `events`, `saved`; `PRAGMA synchronous=FULL`. |
| Durable checkpoints | Done | Omega `onCheckpoint` persisted per node in `saved.progress`; journal checkpoints for CLI stages. |
| Configurable scheduling | Partial | Overnight target is 365 min of comparison (event rule); auto-check intervals 3/4 h in the UI. No cron daemon — intentional. |
| Explicit execution states | Done | Ledger events: `start`, `resume`, `stage`, `checkpoint`, `batch`, `case`, `preflight`, `sonar`, `error`, `finish`; dashboard labels sample / recovery / overnight. |
| Bounded retries and backoff | Done | Omega `measure` step `retry: {maxAttempts: 2, backoffMs: 50}`. |
| Configurable model timeouts | Done (new) | `SHIFT_TIRION_TIMEOUT_MS` (default 120000, min 1000); model client timeouts via provider. |
| Model readiness checks | Done (new) | `modelReady` probes `<baseUrl>/models` before overnight gate check. |
| Graceful shutdown | Done (new) | `SIGTERM`/`SIGINT` close the public server. Runner releases SQLite lock via `finally`/OS. |
| Execution cancellation | Partial | Process stop (`SIGTERM`/`SIGKILL`); restart resumes from the last checkpoint. No in-process cancel command. |
| Structured operational logs | Done | JSON console lines for checkpoints/persist; events table exported as JSONL. |
| Health and readiness endpoints | Done | `/healthz` 200; `/api/report` 503 when evidence is unavailable; `/api/gate` reports verified/unverified with revision scope. |
| Monitoring and failure notifications | Partial | Gate badge + Steel messages + report errors; no external alerting integration. |
| Report freshness indicators | Done (new) | Source block: file, mode, resumed, qualifying, startedAt, finishedAt, seconds, label; shown in dashboard stamp (start–finish range), duration, resume note and raw-log link (source file). |
| Dynamic morning reports | Done | `render()` writes `.state/shift-<id>/report.html`; dashboard prefers a qualifying uninterrupted overnight run, then a resumed overnight log, then the newest validated sample (unqualified overnight logs are labelled and ranked below valid sample evidence). |
| Downloadable validated evidence | Done | `runs/<id>.jsonl` validated by `check-log.mjs`; dashboard raw-log link; Steel "Save brief" download. |
| Automated CI checks | Implemented (new) | `.github/workflows/ci.yml` (Node 22/24 build+test matrix and browser/MCP integration); not yet run on GitHub because the branch is not pushed. |
| Live model integration | Verified (new) | Tirion 0.5.0.983 + llama.cpp b13494 + Qwen2.5-Coder-1.5B Q4_K_M; warm-up, sample run (`tirion: verified`), live SIGKILL recovery (60 s / 37 s) and Kane CLI run 1 all passed. |
| Crash recovery | Verified (new) | Live `shift-recovery.mjs` and `recovery.mjs` reproductions passed; published recovery sample validates. |
| Repeatable deployment configuration | Done | README Render section + `docs/DEPLOYMENT.md`. |
| Backup and recovery documentation | Done | `docs/RECOVERY.md`. |
| Rollback procedures | Done | `docs/DEPLOYMENT.md`. |
| Public/private separation | Done | Public server read-only; studio local-only with strict origin checks and `RENDER` refusal. |
| No paid infrastructure/model without authorization | Held | Default `SHIFT_MODEL=local`; NIM requires explicit `SHIFT_MODEL=nim` + `SHIFT_FREE_QUOTA=confirmed` + key. |

## Overall production status

**GO for the read-only public dashboard** (build, tests, browser QA, graceful
shutdown, dynamic evidence labels verified locally; deployment itself still requires
authorized merge + Render deploy + live smoke test).

**NO-GO for claiming full unattended-run production readiness** until the qualifying
overnight run executes on an authorized persistent machine with Tirion/llama.cpp and
passes `check-log.mjs <log> <runner-sha>`. The detached run
`overnight-2026-12-19` started 2026-12-19T06:21:36Z on the clean `fc5c3d1` checkout
with a passing preflight (`tirion: verified`, Sonar gate OK); verification and
publication are pending completion.
