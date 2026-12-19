# Evidence index

| Evidence | Location | How to verify |
| --- | --- | --- |
| Recovery sample log (65.724 s, SIGKILL, 8 cases, resumed) | `runs/recovery-sample-2026-12-17.jsonl` | `node src/check-log.mjs runs/recovery-sample-2026-12-17.jsonl` |
| Recovery sample rejected as overnight proof | `test/overnight.test.mjs` | `node --test test/overnight.test.mjs` |
| Controlled 32-case replay | `replay.json` | `node src/build.mjs`; `test/console.test.mjs` `verifiedReplay` |
| Recovery sample narrative | `runs/README.md` | — |
| Dashboard evidence selection / labels | `src/evidence.mjs`, `public/client.mjs` | `node --test test/evidence.test.mjs` |
| Dashboard browser QA (5 viewports, chat, views, export, auto-check, keyboard, error state) | `test/dashboard.test.mjs` | `CHROMIUM=<chromium> node --test test/dashboard.test.mjs` |
| Target checkout pins | `src/pins.mjs` | `checkPin` on both Account Desk checkouts |
| SonarQube main gate (fc5c3d1) | analysis `8553ca8b-c12a-4011-902e-ffc6ca0ab3c7` | `node src/sonar.mjs fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` |
| Live Tirion/Omega sample run | clean checkout `fc5c3d1` (prior pass) | `node src/shift.mjs example sample`; documented in `docs/RECOVERY.md` |
| Live SIGKILL recovery (Omega + CLI) | `docs/RECOVERY.md` | `node src/shift-recovery.mjs` (60 s), `node src/recovery.mjs` (37 s) |
| Kane CLI run 1 transcript | `docs/evidence/kane-dashboard-2026-12-19.ndjson` | session `347cf74f-1793-496c-963b-b26df1eb0b7f`; `kane-cli` evidence pack |
| Kane CLI overnight-evidence transcript | `docs/evidence/kane-overnight-2026-12-19.ndjson` | session `fb44597d-2628-45dc-b6d1-4d9147100d38`; `result_code 100`, `success.complete` |
| Kane CLI attempt transcripts | `docs/evidence/kane-overnight-attempt-1-2026-12-19.ndjson`, `...attempt-2...` | automation misstep / duration-expectation correction; no product defect |
| Demo video (62.48 s narrated real capture) | `submission/demo.mp4` | `CHROMIUM=<chromium> node submission/record-demo.mjs` then `node submission/narrate-demo.mjs`; narration script in `submission/DEMO-NARRATION.md` |
| CI runs on main | GitHub Actions `50489476539`, `50489840666`, `50491111461`, `50491320102` | all jobs passed (Node 22, Node 24, browser+MCP) |
| SonarQube main analysis (current) | analysis `c2e4c6fe-33d6-4660-95f8-5ef009d79d99` on `360ddc4` | `node src/sonar.mjs 360ddc4f8690fe9e371dff538e8be30aa0a100fd` |
| Overnight verifier positive/negative tests | `test/overnight.test.mjs` | `node --test test/overnight.test.mjs` |
| CI workflow | `.github/workflows/ci.yml` | GitHub Actions after authorized push |
| Test results | `docs/TEST-REPORT.md` | Re-run commands |
| Audit findings | `docs/AUDIT.md` | — |
| Overnight qualifying log | `runs/overnight-2026-12-19.jsonl` | `node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` → exit 0; 16,320 cases, 510 batches, 6 h 7 m, uninterrupted, `tirion: verified` |
| Overnight local report | `.state/shift-overnight-2026-12-19/report.html` (runner checkout) | `CHROMIUM=<chromium> node src/check-report.mjs <path>` → passed 320/375/768/1280 px |
| Demo narration script | `submission/DEMO-NARRATION.md` | exact script/timing for `submission/demo.mp4` |
