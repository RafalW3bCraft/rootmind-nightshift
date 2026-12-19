# Test report

Date: 2026-12-19 UTC. Branch `release/production-readiness` (first pass at `c54ce91`;
regression pass at `bbbff88`; review fixes after `e81d081`). The first table below
records the historical first pass; the regression table is the current result.
Runner: Node v22.24.0, npm 10.9.9, Playwright Chromium 1259
(`~/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome`), Linux (Parrot, 3 cores, 12 GB RAM).

## Commands and exact results

| Suite | Command | Tests | Pass | Fail | Skip | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Build | `npm run build` | — | OK | — | — | "Checked client, server and evidence for 8 cases and 32 comparisons." |
| Unit / default env | `npm test` | 40 | 39 | 0 | 1 | Skip: `test/probe.test.mjs` needs `DESK_ROOT`. Dashboard Playwright tests ran (Chromium auto-resolved). |
| Baseline checkout | `DESK_BEFORE=../desk-before DESK_ROOT=../desk-before DESK_BASELINE=1 npm test` | 40 | 40 | 0 | 0 | Account Desk at `40e94ec`. |
| Candidate checkout | `DESK_BEFORE=../desk-before DESK_ROOT=../desk-review npm test` | 40 | 40 | 0 | 0 | Account Desk at `57f25a1`. |
| Overnight verifier | `node --test test/overnight.test.mjs` | 3 | 3 | 0 | 0 | Rejects the resumed sample; accepts a valid six-hour log; rejects errors, gaps, short duration and wrong revision (expanded in `bbbff88`). |
| Log check | `node src/check-log.mjs runs/recovery-sample-2026-12-17.jsonl` | — | OK | — | — | 65,724 ms, resumed, sample, 8 cases, 1 batch, 0 mismatches, 2 traces, Tirion verified. |
| SonarQube main | `node src/sonar.mjs fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` | — | OK | — | — | `Sonar way` passed; analysis `8553ca8b-c12a-4011-902e-ffc6ca0ab3c7` 2026-12-18T18:09:12Z. |

Blocked / not executed at the time of the first pass (since resolved for Kane CLI
and live model integration): Kane CLI (`kane-cli` not installed; requires
LambdaTest account), live model integration (`tirion` and `llama-server` not
installed), CI on GitHub (branch not pushed; still not exercised on GitHub).

## Live integration pass (2026-12-19 UTC, after toolchain install)

Toolchain provisioned: llama.cpp b13494 (official ubuntu-x64 release) with
Qwen2.5-Coder-1.5B-Instruct Q4_K_M GGUF; grammar-constrained server on 9931,
unrestricted on 9932; Tirion 0.5.0.983 with `local-qwen` model profile; kane-cli
0.10.20 authenticated (OAuth, LambdaTest); Playwright Chromium 1259.

| Check | Result | Evidence |
| --- | --- | --- |
| Tirion warm-up prompt (clean checkout `fc5c3d1`) | Pass — 1m37s, valid permutation | session `sess_48b0f54ff4977c94`, checkout left clean |
| Tirion warm-cache runner prompt | Pass — 58 s, `["unassigned","unknown","assigned"]` | session `sess_df727631461b3ea3` |
| `node src/shift.mjs example sample` | Pass — exit 0, 8/8 cases, 0 drift, `tirion: verified`, 2 traces | `check-log.mjs` OK; `check-report.mjs` OK at 320/375/768/1280 |
| `node src/shift-recovery.mjs` (live SIGKILL, Omega batch) | Pass — exit 0, resumed at reviewer, no repeated work | 60 s; "Recovered the native Omega workflow." |
| `node src/recovery.mjs` (live SIGKILL, CLI workflow) | Pass — exit 0, only reviewer retried | 37 s |
| Kane CLI run 1 — dashboard load, evidence label, 32 cases, gate badge | Pass — `result_code 100`, `success.complete`, exit 0 | session `347cf74f-1793-496c-963b-b26df1eb0b7f`; 12.68 credits; evidence pack under `~/.testmuai/kaneai/sessions/.../evidence/` |

Kane run note: `KANE_CLI_CHROME_PATH` pointed at the Playwright Chromium 1259
(Chrome for Testing 160) because no system Google Chrome is installed. Kane
reported verified "Recovery sample · 17 Dec 2026 · UTC", 32 cases, and
"SonarQube ✓ Main fc5c3d1" on the local dashboard.

Remaining Kane objectives and the qualifying overnight run results are recorded
below once executed.

## Regression pass after fixes (2026-12-19 UTC, branch `bbbff88`)

With both local llama.cpp servers running (9931 grammar, 9932 unrestricted):

| Suite | Command | Tests | Pass | Fail | Skip | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Build | `npm run build` | — | OK | — | — | 8 recovery cases, 32 comparisons |
| Unit / default env | `CHROMIUM=<chromium> npm test` | 44 | 43 | 0 | 1 | Skip: `test/probe.test.mjs` needs `DESK_ROOT` |
| Baseline checkout | `DESK_BEFORE=../desk-before DESK_ROOT=../desk-before DESK_BASELINE=1 CHROMIUM=<chromium> npm test` | 44 | 44 | 0 | 0 | Account Desk at `40e94ec` |
| Candidate checkout | `DESK_BEFORE=../desk-before DESK_ROOT=../desk-review CHROMIUM=<chromium> npm test` | 44 | 44 | 0 | 0 | Account Desk at `57f25a1` |
| Log check | `node src/check-log.mjs runs/recovery-sample-2026-12-17.jsonl` | — | OK | — | — | 65,724 ms, resumed, 8 cases, 1 batch, 0 mismatches, 2 traces, Tirion verified |
| SonarQube main | `node src/sonar.mjs fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` | — | OK | — | — | `Sonar way passed on the requested main revision` (re-verified 2026-12-19) |
| Node 24 default env | `PATH=<node24>/bin:$PATH CHROMIUM=<chromium> npm test` | 44 | 43 | 0 | 1 | Node v24.24.0; skip: `probe.test.mjs` needs `DESK_ROOT` |
| Node 24 candidate checkout | `PATH=<node24>/bin:$PATH DESK_BEFORE=../desk-before DESK_ROOT=../desk-review CHROMIUM=<chromium> npm test` | 44 | 44 | 0 | 0 | Node v24.24.0; build OK |
| Report layout / keyboard | `CHROMIUM=<chromium> node src/check-report.mjs .state/shift-first-night/report.html` | — | OK | — | — | Overnight-mode report with gate link; 320/375/768/1280 px, 0 overflow, keyboard disclosure |

Fixes covered by this pass (`bbbff88`):

- `test/model.test.mjs` failed whenever port 9931 was live; it now reserves a
  closed ephemeral port for the rejection case and matches the error message.
- `modelReady` reports an unreachable endpoint consistently and sends the provider
  key when probing a non-local endpoint.
- `loadReport` now parses inside its try block, so malformed or empty
  `runs/*.jsonl` files are skipped while valid runs still load.
- `test/overnight.test.mjs` now accepts a synthetic uninterrupted six-hour log and
  rejects errors, gaps, short duration and wrong revision.

### Qualifying overnight run — VERIFIED

An initial attempt (`first-night`) was terminated at batch 14 when the launching
session's process group was torn down (llama servers exited at the same moment;
Node reported an unsettled top-level await). It is not evidence. A fresh detached
run `overnight-2026-12-19` was started at 2026-12-19T06:21:36Z on the clean
`~/Desktop/nightshift-runner` checkout (`fc5c3d1`, `main` == `origin/main`). Its
preflight passed with `tirion: verified` and the Sonar gate receipt.

The run completed at 2026-12-19T12:28:50.728Z and passed verification:

| Check | Result |
| --- | --- |
| `node src/check-log.mjs runs/overnight-2026-12-19.jsonl fc5c3d1066d5f270cc18ebc5d900fdc9ef0f284e` | exit 0 |
| Session window | 2026-12-19T06:21:36.100Z → 12:28:50.728Z (22,034,628 ms; 21,945 s comparison loop) |
| Batches / cases | 510 batches of 32 / 16,320 unique cases |
| Mismatches / drift | 0 |
| Agent traces | 1,020 distinct (analyst + reviewer per batch) |
| Max gap | 145,478 ms (under the 5-minute threshold) |
| Resumed / uninterrupted | false / true |
| Tirion | `verified`; Sonar gate `8553ca8b-c12a-4011-902e-ffc6ca0ab3c7` on `fc5c3d1` |
| `node src/check-report.mjs .state/shift-overnight-2026-12-19/report.html` | exit 0 at 320/375/768/1280 px, 0 overflow, keyboard disclosure |
| Published | `runs/overnight-2026-12-19.jsonl`; dashboard selects it as "Overnight run" |

Release-branch live re-verification after the review fixes (2026-12-19, with the
two llama.cpp servers and Tirion live): `node src/shift.mjs example sample` exit 0
(8/8 cases, 0 drift, `tirion: verified`, 11 s comparison loop), `check-log.mjs` and
`check-report.mjs` passed; `node src/shift-recovery.mjs` exit 0 (native Omega
SIGKILL recovery, no repeated work); `node src/recovery.mjs` exit 0 (CLI recovery,
only reviewer retried).

Final verification with `runs/overnight-2026-12-19.jsonl` published:

| Suite | Command | Tests | Pass | Fail | Skip | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Build | `npm run build` | — | OK | — | — | "Checked client, server and evidence for 16320 cases and 32 comparisons." |
| Unit / default env | `CHROMIUM=<chromium> npm test` | 44 | 43 | 0 | 1 | Dashboard test runs against "Overnight run" evidence |
| Candidate checkout | `DESK_BEFORE=../desk-before DESK_ROOT=../desk-review CHROMIUM=<chromium> npm test` | 44 | 44 | 0 | 0 | `test/steel.test.mjs` pinned to the recovery sample so it is independent of `runs/` contents |
| Kane CLI run 3 | `kane-cli run --agent --headless --url http://127.0.0.1:3000 ...` | — | OK | — | — | `result_code 100`, `success.complete`, exit 0; session `fb44597d-2628-45dc-b6d1-4d9147100d38`; verified overnight label, 6 h 7 m 14 s, 16,320 cases, 0 differences, gate `Main fc5c3d1`, Steel `verify all` reply |
| Kane CLI attempts 1–2 | same dashboard | — | — | automation misstep / wrong expected duration | — | Attempt 1 asserted the stamp without scrolling; attempt 2 caught a documentation rounding error (dashboard shows 6 h 7 m 14 s). Both transcripts preserved under `docs/evidence/`; no product defect. |
| Demo capture | `CHROMIUM=<chromium> node submission/record-demo.mjs` then `node submission/narrate-demo.mjs` | — | OK | — | — | 4 real segments, narrated 62.48 s → `submission/demo.mp4`; voice `en-US-AndrewMultilingualNeural` (ElevenLabs key unavailable) |
| GitHub Actions on main | runs `50489476539`, `50489840666`, `50491111461`, `50491320102` | — | OK | — | — | All jobs passed: Build/test Node 22, Node 24, Browser+MCP integration |
| SonarQube main (`360ddc4`) | `node src/sonar.mjs 360ddc4f8690fe9e371dff538e8be30aa0a100fd` | — | OK | — | — | `Sonar way passed`; analysis `c2e4c6fe-...`; 0 open issues after fixing `javascript:S4036` and `javascript:S8786` |
| Controlled replay | `node src/compare.mjs 322528 32` | 32 | 32 | 0 | 0 | Baseline differed in 32/32; review branch 0/32; case 322528 MCP order `6,4,7,3,2` |
| Submission links | `curl -L` on rootmind.cv, GitHub repo, SonarCloud main | — | 200 | — | — | All three resolve; live `rootmind.cv` `/healthz` 200, `/api/mode` local:false, `/api/gate` verified deployment revision `fc5c3d1` |

## Baseline before changes

`npm ci --ignore-scripts` → 5 packages, 0 vulnerabilities. `npm run build` OK.
`npm test` → 32 tests, 31 pass, 0 fail, 1 skip (browser probe). Full browser run
against both Account Desk checkouts → 32/32, 0 skip.

## New regression coverage added

- `test/identity.test.mjs` — overnight permits only its own `runs/<id>.jsonl`
  (and `.tmp`); rejects other untracked logs and files.
- `test/model.test.mjs` — `modelReady` probes `/v1/models`; `SHIFT_LOCAL_URL`.
- `test/io.test.mjs` — `tirionTimeout` default/override/floor/invalid values.
- `test/evidence.test.mjs` — source metadata, run selection precedence, Steel on
  uninterrupted overnight logs.
- `test/dashboard.test.mjs` — Playwright at 375, 390, 768, 1280, 1440 px:
  report load, source label, no horizontal overflow, Steel compare/next/unsupported,
  case expansion, timeline + recovery filter, auto-check start/pause scope text,
  skip-link keyboard focus, `steel-review.md` download, honest error on missing evidence.

## Browser QA evidence (Playwright, local server)

All checks in `test/dashboard.test.mjs` passed against `node src/console.mjs` with
the published recovery sample. Screenshots were not stored in the repository; rerun
the suite to reproduce. Viewports covered: 375, 390, 768, 1280, 1440.

| Check | Status |
| --- | --- |
| Application initialization / report load | Pass |
| Desktop and mobile dashboard, no horizontal scroll | Pass (5 viewports) |
| Steel conversation, suggested flow, follow-up context | Pass |
| Unsupported request answered honestly (no action) | Pass |
| Case expansion | Pass |
| Event timeline + Recovery filter | Pass |
| Auto-check start/pause and tab-only scope text | Pass |
| Download / export (`steel-review.md`) | Pass |
| Keyboard navigation (skip link) | Pass |
| Missing report handling (503 → honest error, gate "Check unavailable") | Pass |
| Stale/mismatched deployment revision reporting | Covered by unit tests `test/display.test.mjs`, `test/sonar.test.mjs` |
| Report refresh / stale gate cache | Covered by `gateCache` 60 s / 10 s logic; unit-tested in `test/display.test.mjs` |

Not run here: live "Verify all" against Sonar through the browser (server-side
`/api/gate` was reachable via `node src/sonar.mjs`; the dashboard gate path uses the
same `readGate` with GitHub main lookup).

## Three verification passes

1. **Functional correctness** — build OK; default suite 43 pass / 1 documented
   skip out of 44; baseline and candidate suites 44/44 each with zero skips;
   dashboard Playwright suite 2/2; Omega recovery sample validates; Sonar main
   gate OK. Independent review findings F-20–F-24 addressed and covered by tests.
2. **Reliability and recovery** — resumed-overnight defect fixed and tested; model
   readiness fails fast; missing evidence → 503 and honest UI; lock exclusivity and
   atomic exports covered by tests; malformed evidence logs skipped. Live SIGKILL
   recovery reproduction (`src/shift-recovery.mjs`, `src/recovery.mjs`) passed in
   the 2026-12-19 live integration pass (60 s and 37 s).
3. **Release and submission validation** — clean checkout install/build/tests
   reproducible; CI workflow defined (not yet run on GitHub); Sonar main revision
   verified; docs accurate; live Tirion/Omega/SIGKILL/Kane evidence recorded;
   qualifying overnight run in progress; deployment and push/merge remain blocked
   on authorization as listed above.
