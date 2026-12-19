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
| Overnight verifier positive/negative tests | `test/overnight.test.mjs` | `node --test test/overnight.test.mjs` |
| CI workflow | `.github/workflows/ci.yml` | GitHub Actions after authorized push |
| Test results | `docs/TEST-REPORT.md` | Re-run commands |
| Audit findings | `docs/AUDIT.md` | — |
| Overnight qualifying log | `runs/overnight-2026-12-19.jsonl` | **In progress** — started 2026-12-19T06:21:36Z; verify with `node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1...` after completion |
| Demo video | — | **Not yet recorded** — script in `submission/DEMO-SCRIPT.md` |
