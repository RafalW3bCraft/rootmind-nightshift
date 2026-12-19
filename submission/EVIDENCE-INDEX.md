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
| CI workflow | `.github/workflows/ci.yml` | GitHub Actions after push |
| Test results | `docs/TEST-REPORT.md` | Re-run commands |
| Audit findings | `docs/AUDIT.md` | — |
| Overnight qualifying log | `runs/first-night.jsonl` | **Not yet produced** — see `submission/CHECKLIST.md` item 9 |
| Demo video | — | **Not yet recorded** — script in `submission/DEMO-SCRIPT.md` |
