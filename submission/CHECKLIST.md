# Submission checklist — WeMakeDevs Night Shift

Deadline: December 23, 2026, 11:59 PM IST (18:29 UTC). Today: December 19, 2026.

Legend: [x] done and verified · [~] prepared, blocked on external action · [ ] pending

| # | Requirement | State | Evidence / blocker |
| --- | --- | --- | --- |
| 1 | Public repository accessible | [x] | https://github.com/RafalW3bCraft/rootmind-nightshift |
| 2 | Open-source license present | [x] | `LICENSE` (MIT) |
| 3 | README complete and truthful | [x] | `README.md`, updated 2026-12-19 |
| 4 | Architecture documented | [x] | `docs/ARCHITECTURE.md` |
| 5 | Tirion genuinely used as required | [~] | Tirion request/validation/replay integration in `src/action.mjs`, `regression.md`, `orders.gbnf`; sample log records `tirion: verified`. Live re-run blocked: `tirion` + `llama-server` not installed here. |
| 6 | Omega agents function correctly | [x] | Native `@future-agi/omega-core` workflow; recovery sample shows measure → analyst → reviewer → final with distinct traces. |
| 7 | Integration between Tirion, Omega and SonarQube | [x] | Tirion proposal replayed through both interfaces → Omega measure/analyst/reviewer; Sonar gate receipt passed into agents and logged. |
| 8 | Main passes required SonarQube gate | [x] | `node src/sonar.mjs fc5c3d1...` → `Sonar way` OK, analysis `8553ca8b-...`. Re-verify after merge. |
| 9 | Six-hour unattended execution proven | [ ] | **BLOCKED** — needs dedicated persistent machine + Tirion + llama.cpp + Qwen2.5-Coder 1.5B GGUF; `node src/shift.mjs <fresh-id> overnight` then `node src/check-log.mjs runs/<id>.jsonl "$RUNNER_SHA"`. |
| 10 | Genuine crash recovery demonstrated | [x] | `runs/recovery-sample-2026-12-17.jsonl` (65.724 s SIGKILL sample); live reproduction blocked on model tooling. |
| 11 | Demo video complete, ≤ 3 minutes | [ ] | Script and shot list ready (`submission/DEMO-SCRIPT.md`, `DEMO-SHOT-LIST.md`); recording requires genuine overnight footage. |
| 12 | Submission links work | [~] | Rootmind https://rootmind.cv/, repo, Sonar project. Verify after deployment. |
| 13 | Feedback form prepared | [x] | `submission/FEEDBACK-DRAFT.md` (do not submit without authorization) |
| 14 | Registration / submission actions identified | [x] | Hackathon pages listed in project brief; submit via WeMakeDevs Night Shift portal after items 9 and 11. |
| 15 | Production deployment current | [~] | Render config documented; deploy requires authorized merge + Render action. |
| 16 | Branch merged / CI green | [~] | `release/production-readiness` committed locally; needs push + PR + merge. |

## Event-window note

The overnight run must start early enough to complete 365 minutes of comparison
before 2026-12-23T18:29Z — i.e. no later than about 12:24 UTC on December 23.
