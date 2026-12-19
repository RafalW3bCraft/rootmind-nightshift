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
| F-11 | Confirmed | Evidence | Published evidence covers a 65.724 s recovery sample (8 cases, 1 batch, 2 distinct traces, Tirion verified); 32-case replay; overnight target 365 min. | `node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` exit 0; `replay.json` length 32; `src/sweep.mjs` `duration=365*60*1000` | Overnight run requires 6 h uninterrupted execution on a clean main checkout. | **VERIFIED** — `overnight-2026-12-19` completed 2026-12-19T12:28:50.728Z on clean `fc5c3d1`: 16,320 cases, 510 batches, 0 mismatches, 1,020 traces, 6 h 7 m duration, max gap 2 m 25 s, uninterrupted, `tirion: verified`, Sonar receipt `8553ca8b-...` for `fc5c3d1`. Published at `runs/overnight-2026-12-19.jsonl`. |
| F-12 | Confirmed | Runner | Hackathon event-window restrictions are enforced in code. | `src/sweep.mjs` `deadline=2026-12-23T18:29:00Z`, start gate `2026-12-16T18:31:00Z`; `src/logreview.mjs` `checkWindow` | Eligibility rules. | **BY DESIGN** — window still open on 2026-12-19; an overnight run must start before ~2026-12-23T12:24Z to fit 365 min. |
| F-13 | Environment | Tooling | `kane-cli`, `tirion`, `llama-server` are not installed in this workspace. | `command -v` checks | Tools not provisioned here. | **RESOLVED** — provisioned 2026-12-19: llama.cpp b13494 + Qwen2.5-Coder-1.5B-Instruct Q4_K_M on 9931 (grammar) and 9932 (unrestricted); Tirion 0.5.0.983 (`local-qwen` profile); kane-cli 0.10.20 authenticated. Live sample, SIGKILL recovery and Kane run all passed (see `docs/TEST-REPORT.md`, `docs/RECOVERY.md`, `docs/evidence/`). |
| F-14 | Verified | SonarQube | Main gate verified for `fc5c3d1`: `Sonar way`, OK, analysis `8553ca8b-...` 2026-12-18T18:09:12Z. | `node src/sonar.mjs <sha>` exit 0; analysis API | — | **VERIFIED** for current main `360ddc4`: analysis `c2e4c6fe-...`, `Sonar way` OK, 0 open issues; first pushed main `8385e1b` was red (F-25) and fixed. |
| F-15 | P2 | Tests | `test/model.test.mjs` assumed port 9931 was closed, so the suite failed whenever the local model server was running (as it must be for live runs). | `test/model.test.mjs:21`; failure observed with llama-server live on 9931 | Test asserted on the environment instead of a controlled endpoint. | **VERIFIED** — test reserves and releases an ephemeral port for the rejection case; `modelReady` now reports unreachable servers consistently and forwards a provider key when configured. Commit `bbbff88`. |
| F-16 | P2 | Dashboard | `loadReport` parsed each `runs/*.jsonl` outside its try/catch, so one malformed log crashed the whole dashboard instead of being skipped. | `src/evidence.mjs` | Read/parse sat before the validation try block. | **VERIFIED** — parse and validation share the try block; malformed/empty logs are skipped while valid runs still load. Test in `test/evidence.test.mjs`. Commit `bbbff88`. |
| F-17 | P2 | Verifier | The overnight verifier only had a negative test (rejecting the resumed sample), not a positive six-hour acceptance case or gap/error rejection cases. | `test/overnight.test.mjs` | Coverage gap. | **VERIFIED** — tests cover a valid uninterrupted six-hour log and rejection of errors, gaps, short duration and wrong revision. Commit `bbbff88`. |
| F-18 | P2 | Report verifier | `src/check-report.mjs` assumed the first Tab stop was the compare link; an overnight report puts the SonarQube gate link first, so the layout/keyboard check failed on overnight reports. | `src/check-report.mjs`; reproduced on a live overnight-mode `report.html` at 320 px | Checker assumed the sample-mode link order. | **VERIFIED** — first focusable link may be the gate link, then Tab reaches compare; re-run passed at 320/375/768/1280 px. |
| F-19 | P2 | Report | The HTML morning report's human-review section always said "SonarQube gate unverified" even when the overnight runner had recorded a passing gate receipt. | `src/report.mjs` | Static wording ignored `result.gate`. | **VERIFIED** — wording reflects a passing runner gate when present; still states no merge or deployment. |
| F-20 | P1 | Dashboard | README claimed the dashboard showed the evidence source file, start and finish times and duration, but the UI rendered only the label, start time and duration; the source file appeared only in the raw-log link target and finish time was unused. | Independent review of `README.md` vs `public/client.mjs` `activity()`; `source.finishedAt` unused | UI did not render the metadata it exposed. | **VERIFIED** — stamp now shows the start–finish time range (with both dates when they differ) and the raw-log link names the source file; dashboard test asserts both. |
| F-21 | P2 | Runner | `tirionTimeout` accepted values above the 32-bit timer limit, which Node overflows to ~1 ms, making every Tirion request fail immediately. | `src/action.mjs`; `TimeoutOverflowWarning` reproduced | Missing upper bound. | **VERIFIED** — timeout is clamped to `2**31-1`; tests cover oversized values. |
| F-22 | P2 | Dashboard | The Event-log hint always said the runner restarted between analyst and reviewer, which is false for an uninterrupted overnight log. | `public/client.mjs` `selectView` | Static hint ignored `stats.resumed`. | **VERIFIED** — resumed logs keep the restart hint; uninterrupted logs say no restart was recorded. |
| F-23 | P2 | Evidence | `loadReport` labelled any structurally valid overnight-mode log "Overnight run" and ranked it above the recovery sample without applying the six-hour/gap/error/Sonar receipt checks. | `src/evidence.mjs` `selectRun`, `buildReport` | Qualification was not checked at selection time. | **VERIFIED** — `source.qualifying` applies `checkWindow`; unqualified overnight logs are labelled "Unverified overnight attempt" and rank below valid sample evidence. Tests in `test/evidence.test.mjs`. |
| F-24 | P2 | CI / tests | Browser CI installed Chromium without system dependencies; the missing-evidence dashboard test waited a fixed 1.5 s for its server. | `.github/workflows/ci.yml`; `test/dashboard.test.mjs` | Reliability gaps in not-yet-run CI. | **VERIFIED** — CI now uses `install --with-deps chromium`; the test polls `/healthz` until ready. First GitHub Actions run on main (`50489476539`) passed all three jobs. |
| F-25 | P1 | SonarQube | First analysis of the pushed main (`8385e1b`) failed the gate: 1 vulnerability (`spawnSync('ffmpeg')` resolved through PATH in `submission/record-demo.mjs`) and 1 major code smell (super-linear regex in `src/model.mjs`). | Sonar analysis `c29d9832-...`; issues `javascript:S4036`, `javascript:S8786` | New submission tooling and model URL normalization had not been scanned before push. | **VERIFIED** — ffmpeg/ffprobe use fixed `/usr/bin` paths; trailing-slash normalization uses a loop without regex. Push `360ddc4` re-analyzed (`c2e4c6fe-...`): gate OK, 0 open issues; CI run `50491320102` passed all jobs. |
| F-26 | P1 | SonarQube | Second pushed main (`d5c1054`) failed the gate on `submission/narrate-demo.mjs`: critical vulnerability `javascript:S5443` (dynamic import from `/tmp`). | Sonar analysis `00b1f751-...`; issue `javascript:S5443` line 19 | Narration helper loaded a module from a world-writable temp directory. | **VERIFIED** — `@andresaya/edge-tts` added as a dev dependency with a static import; push `360ddc4` re-analyzed (`c2e4c6fe-...`): gate OK, 0 open issues; CI run `50491320102` passed all jobs. |

## Live verification pass (2026-12-19 UTC)

- Provisioned the full local toolchain listed under F-13 and ran the documented
  Tirion warm-up on the clean runner checkout (1m37s cold, 58 s warm, 2m54s on a
  fresh server; valid permutation each time; checkout stayed clean).
- `node src/shift.mjs example sample` on the clean checkout: exit 0, 8/8 cases,
  0 drift, `tirion: verified`, 2 distinct traces; `check-log.mjs` and
  `check-report.mjs` passed.
- `node src/shift-recovery.mjs` (live SIGKILL after analyst checkpoint, Omega
  workflow): exit 0 in 60 s, resumed at reviewer, no repeated work.
  `node src/recovery.mjs` (live SIGKILL, CLI workflow): exit 0 in 37 s, only the
  reviewer retried.
- Kane CLI run 1 against the local dashboard: `result_code 100`,
  `success.complete`, exit 0, session `347cf74f-1793-496c-963b-b26df1eb0b7f`
  (raw transcript preserved at `docs/evidence/kane-dashboard-2026-12-19.ndjson`).
- A first overnight attempt (`first-night`) was interrupted at batch 14 when the
  launching session's process group was torn down; it never completed and is not
  evidence. Because a resumed run cannot qualify as uninterrupted evidence, a fresh
  detached run `overnight-2026-12-19` was started at 2026-12-19T06:21:36Z on the
  same clean `fc5c3d1` checkout (HEAD == `origin/main`, branch `main`, clean tree).
- `overnight-2026-12-19` finished at 2026-12-19T12:28:50.728Z: 510 batches, 16,320
  unique cases, 0 mismatches, 1,020 distinct agent traces, 22,034,628 ms total
  (21,945 s comparison loop), max gap 145,478 ms, uninterrupted, `tirion: verified`,
  Sonar gate `8553ca8b-c12a-4011-902e-ffc6ca0ab3c7` on `fc5c3d1`. `check-log.mjs`
  with revision `fc5c3d1` passed; `check-report.mjs` passed at 320/375/768/1280 px;
  the log is published at `runs/overnight-2026-12-19.jsonl` and the dashboard now
  selects and labels it "Overnight run".
- Release-branch live re-verification after the review fixes: `node src/shift.mjs
  example sample` exit 0 (8/8 cases, 0 drift, `tirion: verified`),
  `node src/shift-recovery.mjs` exit 0 (native Omega SIGKILL recovery), and
  `node src/recovery.mjs` exit 0 (CLI SIGKILL recovery).
- Kane CLI run 3 against the published overnight evidence passed (`result_code
  100`, `success.complete`, session `fb44597d-...`; transcript in `docs/evidence/`),
  confirming the "Overnight run" stamp, 6 h 7 m 14 s duration, 16,320 cases, 0
  differences, gate `Main fc5c3d1` and Steel's `verify all` reply. Two earlier
  attempts (assertion without scrolling; documentation duration rounded to 15 s
  instead of the displayed 14 s) were automation/expectation issues; docs corrected
  and all transcripts preserved.
- `submission/demo.mp4` recorded from the real dashboard, recovery sample and
  `check-log.mjs` output (48.28 s, 4 segments).

## Notes on correctness reviewed without change

- `inspectLog` recomputes every case input from `scenario(id)` and rejects any
  unreported drift; `checkWindow` enforces window, 6 h, gap ≤ 5 min, Sonar receipt.
- SQLite case commit and event insert share one transaction; `exportLog` writes
  `.tmp` then renames; `lock()` uses an exclusive SQLite transaction released by the
  OS on process death.
- `project()` strips titles, users and non-ranking labels; verified by `test/io.test.mjs`.
- Studio origin/host/loopback checks are strict; verified by `test/steel.test.mjs`.
