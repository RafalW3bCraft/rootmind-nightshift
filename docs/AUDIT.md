# Audit

Date: 2026-12-19 UTC. Baseline inspected: `main` at `fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e`
(equal to `origin/main`). Working branch: `release/production-readiness`.

## Method

- Full read of every file in `src/`, `public/`, `test/`, `package.json`, `README.md`,
  `runs/`, `replay.json`, `regression.md`.
- Baseline commands: `npm ci --ignore-scripts`, `npm run build`, `npm test`.
- Environment verification: Node 22.24.0, npm 10.9.9, git 2.47.3, Playwright
  Chromium 1259 present in `~/.cache/ms-playwright`, `/usr/bin/git`, curl, ffmpeg.
  Missing: system Chromium, llama.cpp (`llama-server`), `tirion`, `kane-cli`.
- Browser integration run with Account Desk checkouts `40e94ec` (baseline) and
  `57f25a1` (candidate) cloned read-only as sibling directories.
- Live SonarQube verification for main: `node src/sonar.mjs fc5c3d1...` → passed,
  analysis `8553ca8b-c12a-4011-902e-ffc6ca0ab3c7`, 2026-12-18T18:09:12Z.

## Findings

| ID | Sev | Area | Finding | Evidence | Root cause | Status |
| --- | --- | --- | --- | --- | --- | --- |
| F-01 | P1 | Runner | A resumed overnight run could never reach `done`: the first exception exit exported `runs/<id>.jsonl` via `finally`, and the restart's final `identity('overnight')` clean-checkout check rejected that untracked file as a dirty tree. | `src/identity.mjs` (`git status --porcelain` check), `src/sweep.mjs` (`initialize` + final identity compare), `src/exportlog.mjs` | Cleanliness check had no allowlist for the run's own public log. | **VERIFIED** — fix `3247d35`, test `test/identity.test.mjs` "overnight allows only its own exported log". Resumed logs remain ineligible evidence (`checkWindow` rejects any resume event). |
| F-02 | P1 | Tirion | Cold local model start (~125 s documented) exceeded the hard-coded 120 s Tirion timeout with no configuration path; an unreachable model failed only after the full timeout. | `src/action.mjs` `timeout: 120000`; README "cold two-core runner… about 125 seconds" | Timeout not configurable; no readiness probe. | **VERIFIED** — `SHIFT_TIRION_TIMEOUT_MS` (default 120 s, floor 1 s) and `modelReady` preflight before overnight gate check; `SHIFT_LOCAL_URL` override; tests in `test/io.test.mjs`, `test/model.test.mjs`. Commit `3247d35`. |
| F-03 | P1 | Dashboard | `loadReport` read one hard-coded file (`runs/recovery-sample-2026-12-17.jsonl`); a published overnight log would never be shown, and the footer raw-log link was hard-coded. | `src/evidence.mjs`, `public/index.html`, `public/client.mjs` | No run discovery or source metadata. | **VERIFIED** — `loadReport` scans `runs/*.jsonl`, validates each with `inspectLog`, prefers completed overnight > resumed overnight > sample, newest finish wins ties; `source` metadata (file, mode, resumed, start, finish, seconds, label) drives dashboard labels, Steel answers and raw-log link. Commit `2e9a3f2`, tests `test/evidence.test.mjs`. |
| F-04 | P1 | Steel | `verifyRecovery` required exactly one resume event, so Steel's "check recovery"/"verify all" threw on a valid uninterrupted overnight log. | `public/steel-core.mjs` | Recovery validation assumed the sample shape. | **VERIFIED** — uninterrupted logs are validated (contiguous, finish last, unique cases, distinct traces) and described as "No restart was recorded"; sample wording unchanged. Test `test/evidence.test.mjs`. |
| F-05 | P1 | CI/CD | No `.github/` directory: no automated build, test or browser integration on push/PR. | repository listing | CI never added. | **IMPLEMENTED** — `.github/workflows/ci.yml`: Node 22/24 build+test matrix and a browser+MCP job that installs pinned Chromium 1259 and clones both Account Desk checkouts. Commit `c54ce91`. **Not yet exercised on GitHub** (branch not pushed). |
| F-06 | P2 | Dashboard QA | No committed browser regression coverage for the public dashboard. | `test/` | Browser checks were ad hoc. | **VERIFIED** — `test/dashboard.test.mjs`: Playwright drives the real server at 375/390/768/1280/1440 px; Steel conversation and follow-ups, unsupported-request honesty, case expansion, timeline filter, auto-check start/pause scope text, skip-link keyboard navigation, Markdown download, missing-evidence error state. Commit `2e9a3f2`. |
| F-07 | P2 | Server | No graceful shutdown on `SIGTERM`/`SIGINT` for the public server (Render redeploys send `SIGTERM`). | `src/console.mjs` | Server started without signal handlers. | **VERIFIED** — `server.close()` then exit 0 on first signal. Commit `2e9a3f2`. |
| F-08 | Confirmed design | Steel | Public Steel uses predefined intent-based responses in the browser, not a model. | `public/steel-core.mjs` `intent()`/`respond()`; README and `index.html` copy | Deliberate: public dashboard has no model credentials. | **ACCURATE AS DISCLOSED** — UI says "Evidence assistant", README states it does not call a model. No simulated AI claims found. |
| F-09 | Confirmed design | Auto-check | Auto-check repeats every 3–4 h only while the tab is open. | `public/steel-ui.mjs` `scheduleChecks` | Browser-only scheduler. | **ACCURATE AS DISCLOSED** — UI text "Checks run in this tab only", README explains; does not start the Omega runner. |
| F-10 | Confirmed limitation | Runner | No persistent background worker; the overnight run requires a dedicated machine running `node src/shift.mjs <id> overnight`. | `src/shift.mjs`, `src/sweep.mjs` | Architecture choice; public Render service is read-only and ephemeral. | **DOCUMENTED** — `docs/PRODUCTION-READINESS.md`, `docs/KNOWN-LIMITATIONS.md`. Not required to change for the hackathon; it is the documented operating model. |
| F-11 | Confirmed | Evidence | Published evidence covers a 65.724 s recovery sample (8 cases, 1 batch, 2 distinct traces, Tirion verified); 32-case replay; overnight target 365 min. | `node src/check-log.mjs runs/recovery-sample-2026-12-17.jsonl`; `replay.json` length 32; `src/sweep.mjs` `duration=365*60*1000` | Overnight run not yet executed. | **BLOCKED** — needs Tirion + local llama.cpp model server + a 6 h uninterrupted machine. Not fabricated. |
| F-12 | Confirmed | Runner | Hackathon event-window restrictions are enforced in code. | `src/sweep.mjs` `deadline=2026-12-23T18:29:00Z`, start gate `2026-12-16T18:31:00Z`; `src/logreview.mjs` `checkWindow` | Eligibility rules. | **BY DESIGN** — window still open on 2026-12-19; an overnight run must start before ~2026-12-23T12:24Z to fit 365 min. |
| F-13 | Environment | Tooling | `kane-cli`, `tirion`, `llama-server` are not installed in this workspace. | `command -v` checks | Tools not provisioned here. | **BLOCKED** — Kane CLI requires an external LambdaTest account/credentials; Tirion + llama.cpp require downloads (~1 GB model) and a 6 h machine commitment. Playwright used for browser QA instead. |
| F-14 | Verified | SonarQube | Main gate verified for `fc5c3d1`: `Sonar way`, OK, analysis `8553ca8b-...` 2026-12-18T18:09:12Z. | `node src/sonar.mjs <sha>` exit 0; analysis API | — | **VERIFIED** for main. Branch commits not yet analyzed (not pushed). |

## Notes on correctness reviewed without change

- `inspectLog` recomputes every case input from `scenario(id)` and rejects any
  unreported drift; `checkWindow` enforces window, 6 h, gap ≤ 5 min, Sonar receipt.
- SQLite case commit and event insert share one transaction; `exportLog` writes
  `.tmp` then renames; `lock()` uses an exclusive SQLite transaction released by the
  OS on process death.
- `project()` strips titles, users and non-ranking labels; verified by `test/io.test.mjs`.
- Studio origin/host/loopback checks are strict; verified by `test/steel.test.mjs`.
