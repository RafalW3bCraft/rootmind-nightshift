# Changelog

## Unreleased — release/production-readiness (2026-12-19)

### Fixed

- `loadReport` skips malformed or empty `runs/*.jsonl` files instead of crashing
  the dashboard, while still loading valid evidence.
- `modelReady` reports an unreachable model server consistently and sends a
  provider key when probing a non-local endpoint; the readiness test no longer
  depends on port 9931 being closed, so the suite passes while the model servers
  run.
- `src/check-report.mjs` handles overnight reports whose first focusable link is
  the SonarQube gate link rather than the compare link.
- The HTML morning report states a passing runner gate accurately instead of
  always saying the gate is unverified.
- The dashboard stamp now shows the evidence start–finish time range (both dates
  when they differ) and the raw-log link names the source file; the Event-log hint
  says "No restart was recorded" for uninterrupted runs.
- `loadReport` requires `checkWindow` to pass before labelling/ranking an overnight
  log as "Overnight run"; unqualified overnight logs are labelled "Unverified
  overnight attempt" and never displace valid sample evidence.
- `tirionTimeout` clamps oversized values to the 32-bit timer limit instead of
  overflowing to a ~1 ms timeout.
- Narration uses `@andresaya/edge-tts` as a dev dependency with a static import
  (fixes SonarQube `javascript:S5443`); ffmpeg/ffprobe use fixed `/usr/bin` paths
  (fixes `javascript:S4036`); URL trimming avoids regex backtracking (`S8786`).
- CI installs Chromium with `--with-deps`; the missing-evidence dashboard test
  polls `/healthz` instead of sleeping a fixed interval.
- Resumed overnight runs can finish: the clean-checkout identity check permits the
  run's own exported `runs/<id>.jsonl` (and `.tmp`) as untracked while still
  rejecting any other untracked or modified file. Resumed logs remain ineligible as
  uninterrupted evidence (`checkWindow` unchanged).
- Cold local model startups no longer fail only after a fixed 120 s timeout:
  `SHIFT_TIRION_TIMEOUT_MS` configures the Tirion request timeout (default 120 s,
  floor 1 s), and overnight preflight probes the model server before the Sonar gate
  (`modelReady`, `SHIFT_LOCAL_URL` override).
- Steel no longer throws on a valid uninterrupted log when asked to check recovery
  or verify everything; it reports "No restart was recorded" instead of claiming a
  recovery.
- Public server closes cleanly on `SIGTERM`/`SIGINT`.

### Changed

- The dashboard no longer reads one hard-coded log. `loadReport` validates every
  `runs/*.jsonl`, prefers a completed overnight run, then a resumed overnight log,
  then the newest sample, and exposes a `source` block (file, mode, resumed, start,
  finish, duration, label) used by the stamp, duration, resume note, Steel answers
  and the raw-log footer link.
- README documents dynamic evidence selection, CI, and the new environment
  variables.

### Added

- `runs/overnight-2026-12-19.jsonl`: verified six-hour qualifying run on clean
  `fc5c3d1` — 16,320 cases, 510 batches, 0 mismatches, 1,020 traces, 6 h 7 m,
  max gap 2 m 25 s, uninterrupted, `tirion: verified`, Sonar gate receipt.
- `submission/record-demo.mjs`, `submission/narrate-demo.mjs` and
  `submission/demo.mp4`: real-capture narrated demo (62.48 s, voice
  `en-US-AndrewMultilingualNeural`) from the live dashboard, recovery sample and
  verifier output; script in `submission/DEMO-NARRATION.md`.
- `.github/workflows/ci.yml`: Node 22/24 build+test matrix and a browser+MCP
  integration job using pinned Playwright Chromium and both Account Desk checkouts.
- `test/dashboard.test.mjs`: Playwright regression coverage for the dashboard at
  375/390/768/1280/1440 px.
- `test/evidence.test.mjs` (including malformed-log skipping), plus new cases in
  `test/identity.test.mjs`, `test/model.test.mjs`, `test/io.test.mjs` and positive
  plus negative `checkWindow` cases in `test/overnight.test.mjs`.
- `docs/evidence/kane-dashboard-2026-12-19.ndjson`: authentic Kane CLI run 1
  transcript.
- `docs/` (architecture, audit, plan, test report, production readiness,
  deployment, recovery, limitations) and `submission/` package.

## Prior history

See `git log` — latest before this branch: `fc5c3d1` (test rejection of resumed
overnight evidence), `c55c8c7`, `b419532`, `f9e07df`, `8dd9ea7`.
