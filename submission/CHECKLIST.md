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
| 9 | Six-hour unattended execution proven | [~] | **IN PROGRESS** — detached run `overnight-2026-12-19` started 2026-12-19T06:21:36Z on clean `fc5c3d1` (`main` == `origin/main`); preflight `tirion: verified` + Sonar gate OK. After completion: `node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1...` and publish. |
| 10 | Genuine crash recovery demonstrated | [x] | `runs/recovery-sample-2026-12-17.jsonl` (65.724 s SIGKILL sample); live `shift-recovery.mjs` (60 s, native Omega) and `recovery.mjs` (37 s, CLI) passed 2026-12-19. |
| 11 | Demo video complete, ≤ 3 minutes | [~] | Script and shot list ready (`submission/DEMO-SCRIPT.md`, `DEMO-SHOT-LIST.md`); recording needs the verified overnight log and operator. |
| 12 | Submission links work | [~] | Rootmind https://rootmind.cv/, repo, Sonar project. Verify after deployment. |
| 13 | Feedback form prepared | [x] | `submission/FEEDBACK-DRAFT.md` (do not submit without authorization) |
| 14 | Registration / submission actions identified | [x] | Hackathon pages listed in project brief; submit via WeMakeDevs Night Shift portal after items 9 and 11. |
| 15 | Production deployment current | [~] | Render config documented; deploy requires authorized merge + Render action. |
| 16 | Branch merged / CI green | [~] | `release/production-readiness` committed locally (see `git log`; includes independent-review fixes); needs authorized push + PR + merge. CI and branch SonarQube run after push. |
| 17 | Kane CLI browser QA | [x] | Run 1 passed 2026-12-19 (`result_code 100`, `success.complete`, session `347cf74f-...`); transcript in `docs/evidence/kane-dashboard-2026-12-19.ndjson`. |
| 18 | Automated regression suite | [x] | 44 tests: default 43 pass / 1 documented skip; baseline and candidate checkouts 44/44 each on Node 22 and 24; build OK; Playwright dashboard suite passes. |

## Event-window note

The overnight run must start early enough to complete 365 minutes of comparison
before 2026-12-23T18:29Z — i.e. no later than about 12:24 UTC on December 23.
