# Submission checklist — WeMakeDevs Night Shift

Deadline: December 23, 2026, 11:59 PM IST (18:29 UTC). Today: December 19, 2026.

Legend: [x] done and verified · [~] prepared, blocked on external action · [ ] pending

| # | Requirement | State | Evidence / blocker |
| --- | --- | --- | --- |
| 1 | Public repository accessible | [x] | https://github.com/RafalW3bCraft/rootmind-nightshift |
| 2 | Open-source license present | [x] | `LICENSE` (MIT) |
| 3 | README complete and truthful | [x] | `README.md`, updated 2026-12-19 |
| 4 | Architecture documented | [x] | `docs/ARCHITECTURE.md` |
| 5 | Tirion genuinely used as required | [x] | Tirion 0.5.0.983 + llama.cpp/Qwen2.5-Coder live: warm-up sessions (`sess_48b0f54ff4977c94`, `sess_df727631461b3ea3`, `sess_5244644e0f2ebac5`), sample log `tirion: verified`, live overnight preflight `tirion: verified`; integration in `src/action.mjs`, `regression.md`, `orders.gbnf`. |
| 6 | Omega agents function correctly | [x] | Native `@future-agi/omega-core` workflow; recovery sample shows measure → analyst → reviewer → final with distinct traces. |
| 7 | Integration between Tirion, Omega and SonarQube | [x] | Tirion proposal replayed through both interfaces → Omega measure/analyst/reviewer; Sonar gate receipt passed into agents and logged. |
| 8 | Main passes required SonarQube gate | [x] | `node src/sonar.mjs fc5c3d1...` → `Sonar way` OK, analysis `8553ca8b-...`; re-verified 2026-12-19. Branch commits not analyzed until pushed. |
| 9 | Six-hour unattended execution proven | [x] | `runs/overnight-2026-12-19.jsonl` — 16,320 cases, 510 batches, 0 mismatches, 1,020 traces, 6 h 7 m, max gap 2 m 25 s, uninterrupted, `tirion: verified`; `node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` exit 0. |
| 10 | Genuine crash recovery demonstrated | [x] | `runs/recovery-sample-2026-12-17.jsonl` (65.724 s SIGKILL sample); live `shift-recovery.mjs` (60 s, native Omega) and `recovery.mjs` (37 s, CLI) passed 2026-12-19. |
| 11 | Demo video complete, ≤ 3 minutes | [x] | `submission/demo.mp4` — 48.28 s real-capture demo (title card from live report, dashboard with overnight evidence + Steel + export, recovery-sample view, real `check-log.mjs` output and published-log excerpt); reproducible via `submission/record-demo.mjs`. Silent; narration optional. |
| 12 | Submission links work | [x] | `https://rootmind.cv/`, `https://github.com/RafalW3bCraft/rootmind-nightshift`, and SonarCloud main all return 200 (checked 2026-12-19); live `/healthz`, `/api/mode`, `/api/gate` healthy on deployed `fc5c3d1`. |
| 13 | Feedback form prepared | [x] | `submission/FEEDBACK-DRAFT.md` (do not submit without authorization) |
| 14 | Registration / submission actions identified | [x] | Hackathon pages listed in project brief; submit via WeMakeDevs Night Shift portal after items 9 and 11. |
| 15 | Production deployment current | [~] | Live `rootmind.cv` is healthy and its deployment-scope gate verifies `fc5c3d1` (old main, sample evidence). Deploying the release branch requires authorized push/merge + Render deploy, then live smoke test. |
| 16 | Branch merged / CI green | [~] | `release/production-readiness` committed locally (see `git log`; includes independent-review fixes); needs authorized push + PR + merge. CI and branch SonarQube run after push. |
| 17 | Kane CLI browser QA | [x] | Run 1 passed against the recovery sample (`result_code 100`, session `347cf74f-...`, `docs/evidence/kane-dashboard-2026-12-19.ndjson`). Run 3 passed against the published overnight evidence (`result_code 100`, session `fb44597d-...`, `docs/evidence/kane-overnight-2026-12-19.ndjson`); two earlier attempts were automation/expectation issues, preserved under `docs/evidence/`. |
| 18 | Automated regression suite | [x] | 44 tests: default 43 pass / 1 documented skip; baseline and candidate checkouts 44/44 each on Node 22 and 24; build OK; Playwright dashboard suite passes. |

## Event-window note

The overnight run must start early enough to complete 365 minutes of comparison
before 2026-12-23T18:29Z — i.e. no later than about 12:24 UTC on December 23.
