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
| 8 | Main passes required SonarQube gate | [x] | New main `360ddc4` analyzed 2026-12-19: `Sonar way` OK, 0 open issues (`node src/sonar.mjs 360ddc4...` exit 0); earlier `fc5c3d1` analysis `8553ca8b-...` also verified. |
| 9 | Six-hour unattended execution proven | [x] | `runs/overnight-2026-12-19.jsonl` — 16,320 cases, 510 batches, 0 mismatches, 1,020 traces, 6 h 7 m, max gap 2 m 25 s, uninterrupted, `tirion: verified`; `node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` exit 0. |
| 10 | Genuine crash recovery demonstrated | [x] | `runs/recovery-sample-2026-12-17.jsonl` (65.724 s SIGKILL sample); live `shift-recovery.mjs` (60 s, native Omega) and `recovery.mjs` (37 s, CLI) passed 2026-12-19. |
| 11 | Demo video complete, ≤ 3 minutes | [x] | `submission/demo.mp4` — 62.48 s narrated real-capture demo (title card from live report, dashboard with overnight evidence + Steel + export, recovery-sample view, real `check-log.mjs` output and published-log excerpt); narrator voice `en-US-AndrewMultilingualNeural` (ElevenLabs key unavailable); script in `submission/DEMO-NARRATION.md`, reproducible via `record-demo.mjs` + `narrate-demo.mjs`. |
| 12 | Submission links work | [x] | `https://rootmind.cv/`, `https://github.com/RafalW3bCraft/rootmind-nightshift`, and SonarCloud main all return 200; repo `main` is `360ddc4`. Live `rootmind.cv` still serves old `fc5c3d1` until Render deploys (its gate badge now shows "Check unavailable"). |
| 13 | Feedback form prepared | [~] | `submission/FEEDBACK-DRAFT.md` ready; submission blocked: WeMakeDevs feedback page requires a signed-in account and no browser session/credentials exist in this environment. |
| 14 | Registration / submission actions identified | [~] | Submit on the WeMakeDevs Night Shift project page (repo, SonarQube link, demo video, feedback form, optional X/LinkedIn links). Browser reached the page, but Register/Submit requires WeMakeDevs sign-in; blocked on account session/credentials. |
| 15 | Production deployment current | [~] | Live `rootmind.cv` is healthy but still serves old `fc5c3d1`; Render has not auto-deployed `360ddc4`. Blocked: no Render dashboard/API credentials in this environment. Once deployed, run `/healthz`, `/api/report`, `/api/gate` smoke test. |
| 16 | Branch merged / CI green | [x] | `release/production-readiness` merged fast-forward into `main` and pushed (`360ddc4`); GitHub Actions run `50491320102` passed all jobs (Node 22, Node 24, browser+MCP); SonarQube main gate green. |
| 17 | Kane CLI browser QA | [x] | Run 1 passed against the recovery sample (`result_code 100`, session `347cf74f-...`, `docs/evidence/kane-dashboard-2026-12-19.ndjson`). Run 3 passed against the published overnight evidence (`result_code 100`, session `fb44597d-...`, `docs/evidence/kane-overnight-2026-12-19.ndjson`); two earlier attempts were automation/expectation issues, preserved under `docs/evidence/`. |
| 18 | Automated regression suite | [x] | 44 tests: default 43 pass / 1 documented skip; baseline and candidate checkouts 44/44 each on Node 22 and 24; build OK; Playwright dashboard suite passes. |

## Event-window note

The overnight run must start early enough to complete 365 minutes of comparison
before 2026-12-23T18:29Z — i.e. no later than about 12:24 UTC on December 23.
